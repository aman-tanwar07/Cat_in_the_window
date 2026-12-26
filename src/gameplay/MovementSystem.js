import { MECHANICS } from '../config/difficulty.js';
import { RULES } from '../config/settings.js';

/**
 * Walks cats to a neighbouring window. The same Target object changes windows,
 * so a moving cat can never be counted, scored or missed twice. During the walk
 * it can be hit in either window.
 */
export class MovementSystem {
  constructor({ building, random }) {
    this.building = building;
    this.random = random;
  }

  update(now) {
    const started = [];
    for (const target of this.building.activeTargets) {
      if (target.move && now >= target.move.endsAt) this.#arrive(target, now);
      if (now >= target.moveAt && this.#depart(target, now)) started.push(target);
    }
    return started;
  }

  #depart(target, now) {
    target.moveAt = Infinity;
    const from = this.building.getWindow(target.windowId);
    // An occupied or busy neighbour would make the move ambiguous.
    const options = this.building.neighboursOf(from).filter((w) => w.isFree(now));
    if (options.length === 0) return false;
    const to = this.random.weighted(options, () => 1);
    from.clearTarget();
    from.departing = target;
    target.windowId = to.id;
    target.move = { fromId: from.id, startedAt: now, endsAt: now + MECHANICS.moveMs };
    target.expiresAt = Math.max(target.expiresAt, target.move.endsAt + MECHANICS.minAfterMoveMs);
    to.showTarget(target);
    return true;
  }

  #arrive(target, now) {
    this.finish(target, now, RULES.missGraceMs);
  }

  /** Ends a walk, on arrival or because the cat was resolved on the way. */
  finish(target, now, lockMs) {
    if (!target.move) return;
    const from = this.building.getWindow(target.move.fromId);
    from.departing = null;
    from.lockUntil(now + lockMs);
    target.move = null;
  }
}
