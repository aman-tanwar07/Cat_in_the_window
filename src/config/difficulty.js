/**
 * Difficulty modes. Each one adjusts the shared levels in levels.js; there is
 * only one set of game rules.
 *
 * targetDuration, spawnInterval, lightInterval   Multipliers on the level values.
 * minTargetDurationMs   No cat is ever visible for less than this.
 * extraActiveTargets    Added to the level's simultaneous limit, per level.
 * mechanics             One entry per level, so new ideas arrive gradually.
 *                       A level beyond the list uses the last entry.
 *
 * Mechanics:
 * poses            Cats use all their poses instead of the original one.
 * decoys           Animals that must not be shot: { types, intervalMs, maxActive }
 * golden           Bonus cat: { intervalMs, chance } (chance per interval)
 * flicker          { intervalMs } between flickers somewhere in the building.
 * movingChance     Share of cats that move to a neighbouring window once.
 * curtainRatio     Share of windows with one half-drawn curtain.
 * blackoutChance   Chance of one blackout during the level.
 */
export const DEFAULT_DIFFICULTY = 'normal';

export const DIFFICULTIES = Object.freeze({
  easy: {
    label: 'Easy',
    description: 'A quiet night with plenty of time to react.',
    targetDuration: 1.5,
    spawnInterval: 1.25,
    lightInterval: 1.4,
    minTargetDurationMs: 0,
    extraActiveTargets: [0, 0, -1, -1, -1],
    mechanics: [{}],
  },
  normal: {
    label: 'Normal',
    description: 'The classic Cat in the Window experience.',
    targetDuration: 1,
    spawnInterval: 1,
    lightInterval: 1,
    minTargetDurationMs: 0,
    extraActiveTargets: [0],
    mechanics: [{}],
  },
  hard: {
    label: 'Hard',
    description: 'Faster cats and deceptive animal shadows.',
    targetDuration: 0.75,
    spawnInterval: 0.85,
    lightInterval: 0.75,
    minTargetDurationMs: 1300,
    extraActiveTargets: [0, 1, 0, 0, 0],
    mechanics: [
      { poses: true },
      { poses: true, decoys: { types: ['dog'], intervalMs: [2600, 4600], maxActive: 1 } },
      {
        poses: true,
        decoys: { types: ['dog', 'fish'], intervalMs: [2200, 4000], maxActive: 1 },
        golden: { intervalMs: [5000, 9000], chance: 0.5 },
      },
      {
        poses: true,
        decoys: { types: ['dog', 'fish'], intervalMs: [2000, 3600], maxActive: 2 },
        golden: { intervalMs: [5000, 9000], chance: 0.5 },
        flicker: { intervalMs: [2500, 5000] },
      },
      {
        poses: true,
        decoys: { types: ['dog', 'fish'], intervalMs: [1800, 3200], maxActive: 2 },
        golden: { intervalMs: [5000, 9000], chance: 0.5 },
        flicker: { intervalMs: [2000, 4000] },
      },
    ],
  },
  expert: {
    label: 'Expert',
    description: 'Chaotic windows, moving targets, and advanced challenges.',
    targetDuration: 0.55,
    spawnInterval: 0.75,
    lightInterval: 0.6,
    minTargetDurationMs: 1200,
    extraActiveTargets: [0, 1, 1, 1, 1],
    mechanics: [
      { poses: true, decoys: { types: ['dog'], intervalMs: [2400, 4200], maxActive: 1 } },
      {
        poses: true,
        decoys: { types: ['dog', 'fish'], intervalMs: [2200, 3800], maxActive: 1 },
        golden: { intervalMs: [5000, 9000], chance: 0.5 },
        flicker: { intervalMs: [2500, 5000] },
      },
      {
        poses: true,
        decoys: { types: ['dog', 'fish', 'rabbit'], intervalMs: [2000, 3400], maxActive: 2 },
        golden: { intervalMs: [5000, 9000], chance: 0.5 },
        flicker: { intervalMs: [2200, 4500] },
        movingChance: 0.15,
        curtainRatio: 0.2,
      },
      {
        poses: true,
        decoys: { types: ['dog', 'fish', 'rabbit'], intervalMs: [1800, 3000], maxActive: 2 },
        golden: { intervalMs: [5000, 9000], chance: 0.5 },
        flicker: { intervalMs: [2000, 4000] },
        movingChance: 0.2,
        curtainRatio: 0.25,
        blackoutChance: 0.7,
      },
      {
        poses: true,
        decoys: { types: ['dog', 'fish', 'rabbit'], intervalMs: [1700, 2800], maxActive: 2 },
        golden: { intervalMs: [5000, 9000], chance: 0.5 },
        flicker: { intervalMs: [1800, 3600] },
        movingChance: 0.25,
        curtainRatio: 0.3,
        blackoutChance: 0.8,
      },
    ],
  },
});

/** Timings of the advanced mechanics, shared by all difficulties. */
export const MECHANICS = Object.freeze({
  /** A golden cat stays for this share of an ordinary cat's time. */
  goldenDuration: 0.9,
  /** A decoy leaves by itself after this share of an ordinary cat's time. */
  decoyDuration: 1.1,
  /** When a moving cat sets off, as a share of its lifetime. */
  moveAt: [0.35, 0.5],
  moveMs: 420,
  /** Time a cat is guaranteed to stay after it arrives next door. */
  minAfterMoveMs: 850,
  /** Two dips of 240 ms each: visible, but far from a strobe. */
  flickerMs: 960,
  blackoutMs: 1500,
  /** Extra time each visible cat gets when the light returns. */
  blackoutGraceMs: 350,
  /** A blackout happens somewhere in this part of the level's cats. */
  blackoutWindow: [0.35, 0.7],
});

const pick = (list, index) => list[Math.min(index, list.length - 1)];

/** The effective settings of one level in one difficulty mode. */
export function applyDifficulty(level, index, difficultyId) {
  const mode = DIFFICULTIES[difficultyId];
  const scale = ([min, max], factor) => [min * factor, max * factor];
  return {
    ...level,
    targetDurationMs: Math.max(
      Math.min(level.targetDurationMs, mode.minTargetDurationMs),
      level.targetDurationMs * mode.targetDuration,
    ),
    maxActiveTargets: Math.max(1, level.maxActiveTargets + pick(mode.extraActiveTargets, index)),
    spawnIntervalMs: scale(level.spawnIntervalMs, mode.spawnInterval),
    lightIntervalMs: scale(level.lightIntervalMs, mode.lightInterval),
    mechanics: pick(mode.mechanics, index),
  };
}
