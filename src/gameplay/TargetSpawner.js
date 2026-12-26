import { MECHANICS } from '../config/difficulty.js';
import { SPAWNING } from '../config/settings.js';
import { Target } from './Target.js';

/** Windows used lately are avoided by everything that appears in the building. */
export class WindowPicker {
  constructor({ building, random }) {
    this.building = building;
    this.random = random;
    this.recentWindowIds = [];
  }

  pick(now) {
    // Locked windows are skipped so a cat never appears where clicks are ignored.
    const free = this.building.windows.filter((w) => w.isFree(now));
    if (free.length === 0) return null;
    const fresh = free.filter((w) => !this.recentWindowIds.includes(w.id));
    const candidates = fresh.length > 0 ? fresh : free;
    // Windows with fewer appearances are strongly preferred, which spreads
    // cats over the building without making the next one predictable.
    const window = this.random.weighted(candidates, (w) => 1 / (1 + w.appearances) ** 3);
    this.recentWindowIds.push(window.id);
    if (this.recentWindowIds.length > SPAWNING.recentWindowMemory) this.recentWindowIds.shift();
    return window;
  }
}

/** Picks a sprite. Without the poses mechanic it is always the original one. */
export function choosePose({ poses }, enabled, random) {
  return enabled ? random.weighted(poses, () => 1) : poses[0];
}

/** Decides when and where required cats appear. It never scores or resolves them. */
export class TargetSpawner {
  constructor({ building, level, random, silhouettes, picker, now = 0 }) {
    this.building = building;
    this.level = level;
    this.random = random;
    this.silhouettes = silhouettes;
    this.picker = picker;
    this.spawnedCount = 0;
    this.nextSpawnAt = now + random.range(SPAWNING.firstSpawnMs);
  }

  get isFinished() {
    return this.spawnedCount >= this.level.totalTargets;
  }

  /** Returns the new target, or null when nothing should appear yet. */
  update(now) {
    if (this.isFinished) return null;

    const active = this.building.activeTargets.filter((t) => t.required).length;
    if (active >= this.level.maxActiveTargets) {
      // While the building is full the next cat stays at least a beat away, so
      // it never pops up in the same instant a place frees up.
      this.nextSpawnAt = Math.max(this.nextSpawnAt, now + SPAWNING.gapAfterLimitMs);
      return null;
    }
    if (now < this.nextSpawnAt) return null;

    const window = this.picker.pick(now);
    if (!window) return null;

    const { mechanics = {}, targetDurationMs } = this.level;
    const type = this.random.weighted(this.level.silhouettes, (s) => s.weight).type;
    const moves = Boolean(mechanics.movingChance) && this.random.next() < mechanics.movingChance;
    const target = new Target({
      id: this.spawnedCount,
      type,
      pose: choosePose(this.silhouettes[type], mechanics.poses, this.random),
      windowId: window.id,
      appearedAt: now,
      durationMs: targetDurationMs,
      moveAt: moves ? now + targetDurationMs * this.random.range(MECHANICS.moveAt) : Infinity,
    });
    window.showTarget(target);
    this.spawnedCount += 1;
    this.nextSpawnAt = now + this.random.range(this.level.spawnIntervalMs);
    return target;
  }
}
