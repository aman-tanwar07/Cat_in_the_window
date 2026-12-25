import { LIGHTING } from '../config/settings.js';

/** Ordinary light switching. Each window keeps its own randomised schedule. */
export class LightingSystem {
  constructor({ building, intervalMs, random }) {
    this.building = building;
    this.intervalMs = intervalMs;
    this.random = random;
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
  }

  reschedule(window, now) {
    window.nextLightChangeAt = now + this.random.range(this.intervalMs);
  }
}
