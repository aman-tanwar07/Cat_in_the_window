import { MECHANICS } from '../config/difficulty.js';
import { LIGHTING } from '../config/settings.js';

/** Ordinary light switching. Each window keeps its own randomised schedule. */
export class LightingSystem {
  constructor({ building, intervalMs, random, flicker = null }) {
    this.building = building;
    this.intervalMs = intervalMs;
    this.random = random;
    this.flicker = flicker;
    this.nextFlickerAt = flicker ? random.range(flicker.intervalMs) : Infinity;
  }

  /** Starts with a guaranteed mixture of dark and lit windows. */
  initialise(now) {
    const { windows } = this.building;
    const wanted = Math.round(windows.length * LIGHTING.initialLitRatio);
    const litCount = Math.min(windows.length - 1, Math.max(1, wanted));
    this.random.shuffled(windows).forEach((window, index) => {
      window.lit = index < litCount;
      // A random head start keeps windows from switching in step.
      window.nextLightChangeAt = now + this.random.range([0, this.intervalMs[1]]);
    });
  }

  update(now) {
    for (const window of this.building.windows) {
      if (now < window.nextLightChangeAt) continue;
      // With a cat inside, the switch is skipped and simply scheduled again.
      window.toggleLight();
      this.reschedule(window, now);
    }
    if (now >= this.nextFlickerAt) this.#startFlicker(now);
  }

  /** Makes one lit, empty window unsteady. It still counts as lit throughout. */
  #startFlicker(now) {
    this.nextFlickerAt = now + this.random.range(this.flicker.intervalMs);
    const options = this.building.windows.filter((w) => w.lit && w.isFree(now));
    if (options.length === 0) return;
    const window = this.random.weighted(options, () => 1);
    window.flicker = { startedAt: now, endsAt: now + MECHANICS.flickerMs };
    // The light does not also switch off in the middle of a flicker.
    window.nextLightChangeAt = Math.max(window.nextLightChangeAt, window.flicker.endsAt + 200);
  }

  reschedule(window, now) {
    window.nextLightChangeAt = now + this.random.range(this.intervalMs);
  }
}
