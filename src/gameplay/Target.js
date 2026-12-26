export const TargetStatus = Object.freeze({
  ACTIVE: 'ACTIVE',
  HIT: 'HIT',
  MISSED: 'MISSED',
});

/** One silhouette appearance. It leaves ACTIVE exactly once, even if it moves. */
export class Target {
  constructor({ id, type, pose, required = true, windowId, appearedAt, durationMs, moveAt = Infinity }) {
    this.id = id;
    this.type = type;
    this.pose = pose;
    this.required = required;
    this.windowId = windowId;
    this.appearedAt = appearedAt;
    this.expiresAt = appearedAt + durationMs;
    this.resolvedAt = null;
    this.status = TargetStatus.ACTIVE;
    /** When it will set off for a neighbouring window. Infinity: it stays. */
    this.moveAt = moveAt;
    /** While it is between two windows: { fromId, startedAt, endsAt }. */
    this.move = null;
  }

  get isActive() {
    return this.status === TargetStatus.ACTIVE;
  }

  /**
   * The single gate for ending a target. A false result means it was already
   * resolved, and the caller must not score or penalise it again.
   */
  resolve(status, now) {
    if (!this.isActive) return false;
    this.status = status;
    this.resolvedAt = now;
    return true;
  }
}
