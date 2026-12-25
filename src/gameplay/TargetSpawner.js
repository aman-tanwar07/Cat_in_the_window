import { SPAWNING } from '../config/settings.js';
import { Target } from './Target.js';

/** Decides when and where silhouettes appear. It never scores or resolves them. */
export class TargetSpawner {
  constructor({ building, level, random, now = 0 }) {
    this.building = building;
    this.level = level;
    this.random = random;
    this.spawnedCount = 0;
    this.recentWindowIds = [];
    this.nextSpawnAt = now + random.range(SPAWNING.firstSpawnMs);
  }

  get isFinished() {
    return this.spawnedCount >= this.level.totalTargets;
  }

  /** Returns the new target, or null when nothing should appear yet. */
  update(now) {
    if (this.isFinished) return null;

    if (this.building.activeTargets.length >= this.level.maxActiveTargets) {
      // While the building is full the next cat stays at least a beat away, so
      // it never pops up in the same instant a place frees up.
      this.nextSpawnAt = Math.max(this.nextSpawnAt, now + SPAWNING.gapAfterLimitMs);
      return null;
    }
    if (now < this.nextSpawnAt) return null;

    const window = this.#pickWindow(now);
    if (!window) return null;

    const target = new Target({
      id: this.spawnedCount,
      type: this.random.weighted(this.level.silhouettes, (s) => s.weight).type,
      windowId: window.id,
      appearedAt: now,
      durationMs: this.level.targetDurationMs,
    });
    window.showTarget(target);
    this.spawnedCount += 1;
    this.#remember(window.id);
    this.nextSpawnAt = now + this.random.range(this.level.spawnIntervalMs);
    return target;
  }

  #pickWindow(now) {
    // Locked windows are skipped so a cat never appears where clicks are ignored.
    const free = this.building.windows.filter((w) => !w.hasActiveTarget && !w.isLocked(now));
    if (free.length === 0) return null;
    const fresh = free.filter((w) => !this.recentWindowIds.includes(w.id));
    const candidates = fresh.length > 0 ? fresh : free;
    // Windows with fewer appearances are strongly preferred, which spreads
    // cats over the building without making the next one predictable.
    return this.random.weighted(candidates, (w) => 1 / (1 + w.appearances) ** 3);
  }

  #remember(windowId) {
    this.recentWindowIds.push(windowId);
    if (this.recentWindowIds.length > SPAWNING.recentWindowMemory) this.recentWindowIds.shift();
  }
}
