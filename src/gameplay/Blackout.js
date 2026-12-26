import { MECHANICS } from '../config/difficulty.js';

/**
 * At most one brief power cut per level. While it lasts the session does not
 * advance the game clock, so every deadline waits and nobody loses anything.
 */
export class Blackout {
  constructor({ level, random }) {
    this.remainingMs = 0;
    const chance = level.mechanics?.blackoutChance ?? 0;
    this.atTargetCount = random.next() < chance
      ? Math.ceil(level.totalTargets * random.range(MECHANICS.blackoutWindow))
      : Infinity;
  }

  get isActive() {
    return this.remainingMs > 0;
  }

  /** Starts once the planned number of cats has appeared. */
  tryStart(spawnedCount) {
    if (this.isActive || spawnedCount < this.atTargetCount) return false;
    this.atTargetCount = Infinity;
    this.remainingMs = MECHANICS.blackoutMs;
    return true;
  }

  /** Counts down in real play time. Returns true at the moment it ends. */
  update(deltaMs) {
    this.remainingMs = Math.max(0, this.remainingMs - deltaMs);
    return this.remainingMs === 0;
  }
}
