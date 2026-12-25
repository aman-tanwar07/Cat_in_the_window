export const WindowVisual = Object.freeze({
  OFF: 'OFF',
  ON_EMPTY: 'ON_EMPTY',
  ON_TARGET: 'ON_TARGET',
});

/**
 * Lighting and silhouette are stored separately; the visual state is derived.
 * That is what stops a light switch from ever wiping out a cat.
 */
export class Window {
  constructor({ id, row, col }) {
    this.id = id;
    this.row = row;
    this.col = col;
    this.lit = false;
    this.target = null;
    this.nextLightChangeAt = Infinity;
    this.lockedUntil = 0;
    this.appearances = 0;
  }

  get hasActiveTarget() {
    return this.target !== null && this.target.isActive;
  }

  get visual() {
    if (this.hasActiveTarget) return WindowVisual.ON_TARGET;
    return this.lit ? WindowVisual.ON_EMPTY : WindowVisual.OFF;
  }

  /** Normal light switching. Refused while a silhouette is showing. */
  toggleLight() {
    if (this.hasActiveTarget) return false;
    this.lit = !this.lit;
    return true;
  }

  showTarget(target) {
    if (this.hasActiveTarget) throw new Error(`Window ${this.id} already has an active target`);
    this.lit = true;
    this.target = target;
    this.appearances += 1;
  }

  clearTarget() {
    this.target = null;
  }

  lockUntil(time) {
    this.lockedUntil = Math.max(this.lockedUntil, time);
  }

  isLocked(now) {
    return now < this.lockedUntil;
  }
}
