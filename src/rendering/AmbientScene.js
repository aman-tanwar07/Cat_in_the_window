import { Random } from '../core/Random.js';
import { Building } from '../gameplay/Building.js';
import { LightingSystem } from '../gameplay/LightingSystem.js';
import { Target } from '../gameplay/Target.js';

/**
 * A living backdrop for menus and the victory screen. It uses the same window
 * model as the game but has its own clock and is not connected to any rules.
 */
export class AmbientScene {
  constructor({ rows, cols, facade, lightIntervalMs, catIntervalMs, catDurationMs, maxCats }) {
    this.random = new Random();
    this.facade = facade;
    this.building = new Building({ rows, cols });
    this.lighting = new LightingSystem({
      building: this.building, intervalMs: lightIntervalMs, random: this.random,
    });
    this.options = { catIntervalMs, catDurationMs, maxCats };
    this.now = 0;
    this.nextCatAt = 0;
    this.lighting.initialise(0);
  }

  update(deltaMs) {
    this.now += deltaMs;
    const { windows, activeTargets } = this.building;
    for (const target of activeTargets) {
      if (this.now >= target.expiresAt) windows[target.windowId].clearTarget();
    }
    this.lighting.update(this.now);
    if (this.now < this.nextCatAt || activeTargets.length >= this.options.maxCats) return;
    const free = windows.filter((w) => !w.hasActiveTarget);
    if (free.length === 0) return;
    const window = this.random.weighted(free, () => 1);
    window.showTarget(new Target({
      id: 0,
      type: 'cat',
      pose: 'cat',
      windowId: window.id,
      appearedAt: this.now,
      durationMs: this.options.catDurationMs,
    }));
    this.nextCatAt = this.now + this.random.range(this.options.catIntervalMs);
  }
}
