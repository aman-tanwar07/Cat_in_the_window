import { DEFAULT_DIFFICULTY } from './difficulty.js';

/** Rules and timings that apply to every level. All durations are in milliseconds. */
export const RULES = Object.freeze({
  startingLives: 3,

  /** After a hit, extra clicks on that window are ignored for this long. */
  hitLockMs: 400,
  /** After a cat escapes, a click that was already on its way is not punished twice. */
  missGraceMs: 350,

  /** Combo tiers, highest first. The combo count includes the current hit. */
  comboTiers: Object.freeze([
    Object.freeze({ minCombo: 10, multiplier: 3 }),
    Object.freeze({ minCombo: 5, multiplier: 2 }),
    Object.freeze({ minCombo: 1, multiplier: 1 }),
  ]),
});

export const COUNTDOWN = Object.freeze({
  steps: 3,
  stepMs: 750,
});

export const SPAWNING = Object.freeze({
  /** Delay before the first cat of a level. */
  firstSpawnMs: Object.freeze([700, 1300]),
  /** Breathing room after a target resolves when the simultaneous limit was reached. */
  gapAfterLimitMs: 300,
  /** Recently used windows are skipped when enough alternatives exist. */
  recentWindowMemory: 3,
});

export const LIGHTING = Object.freeze({
  /** Share of windows lit when a level begins. */
  initialLitRatio: 0.45,
});

/** The longest step the simulation takes in one frame, so a stall never eats a cat's time. */
export const MAX_FRAME_MS = 100;

export const DEFAULT_PREFERENCES = Object.freeze({
  volume: 0.6,
  muted: false,
  reduceMotion: false,
  difficulty: DEFAULT_DIFFICULTY,
  aimMode: 'direct',
  sensitivity: 1,
});

/** 'direct' follows the system cursor; 'sensitivity' moves a crosshair of its own. */
export const AIM_MODES = Object.freeze(['direct', 'sensitivity']);
export const SENSITIVITY = Object.freeze({ min: 0.25, max: 2.5, step: 0.05 });
