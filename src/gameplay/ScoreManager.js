import { RULES } from '../config/settings.js';

export function multiplierFor(combo) {
  return RULES.comboTiers.find((tier) => combo >= tier.minCombo)?.multiplier ?? 1;
}

const ratio = (part, whole) => (whole === 0 ? 0 : part / whole);

/** Score, combo, lives and run statistics. */
export class ScoreManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.lives = RULES.startingLives;
    this.combo = 0;
    this.highestCombo = 0;
    this.hits = 0;
    this.incorrectShots = 0;
    this.missedTargets = 0;
    this.highestLevel = 1;
  }

  registerHit(basePoints) {
    this.hits += 1;
    this.combo += 1;
    this.highestCombo = Math.max(this.highestCombo, this.combo);
    const multiplier = multiplierFor(this.combo);
    const points = basePoints * multiplier;
    this.score += points;
    const reachedNewTier = multiplier > multiplierFor(this.combo - 1);
    return { points, multiplier, combo: this.combo, reachedNewTier };
  }

  registerIncorrectShot() {
    this.incorrectShots += 1;
    this.#loseLife();
  }

  registerMissedTarget() {
    this.missedTargets += 1;
    this.#loseLife();
  }

  #loseLife() {
    this.lives = Math.max(0, this.lives - 1);
    this.combo = 0;
  }

  get isOutOfLives() {
    return this.lives === 0;
  }

  /** Successful shots / shots that landed on a window. */
  get accuracy() {
    return ratio(this.hits, this.hits + this.incorrectShots);
  }

  /** Cats hit / cats resolved. */
  get captureRate() {
    return ratio(this.hits, this.hits + this.missedTargets);
  }

  snapshot() {
    return {
      score: this.score,
      lives: this.lives,
      combo: this.combo,
      multiplier: multiplierFor(this.combo),
      highestCombo: this.highestCombo,
      hits: this.hits,
      incorrectShots: this.incorrectShots,
      missedTargets: this.missedTargets,
      accuracy: this.accuracy,
      captureRate: this.captureRate,
      highestLevel: this.highestLevel,
    };
  }
}
