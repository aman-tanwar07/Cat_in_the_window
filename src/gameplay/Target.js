export const TargetStatus = Object.freeze({
  ACTIVE: 'ACTIVE',
  HIT: 'HIT',
  MISSED: 'MISSED',
});

/** One silhouette appearance. It leaves ACTIVE exactly once. */
export class Target {
  constructor({ id, type, windowId, appearedAt, durationMs }) {
    this.id = id;
    this.type = type;
    this.windowId = windowId;
    this.appearedAt = appearedAt;
    this.expiresAt = appearedAt + durationMs;
    this.resolvedAt = null;
    this.status = TargetStatus.ACTIVE;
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
