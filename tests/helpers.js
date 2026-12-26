import { GameSession } from '../src/core/GameSession.js';
import { GameState } from '../src/core/GameState.js';
import { seededSource } from '../src/core/Random.js';

export const FRAME = 16;

export function makeLevel(overrides = {}) {
  return {
    name: 'Test',
    rows: 3,
    cols: 3,
    totalTargets: 5,
    targetDurationMs: 1000,
    maxActiveTargets: 1,
    spawnIntervalMs: [300, 500],
    lightIntervalMs: [200, 600],
    silhouettes: [{ type: 'cat', weight: 1 }],
    ...overrides,
  };
}

export function step(session, ms) {
  for (let t = 0; t < ms; t += FRAME) session.update(Math.min(FRAME, ms - t));
}

export function stepUntil(session, condition, limitMs = 120_000) {
  for (let t = 0; t < limitMs; t += FRAME) {
    if (condition()) return;
    session.update(FRAME);
  }
  throw new Error('Condition was not reached in time');
}

/** A session that has finished its countdown and is in play. */
export function startPlaying({
  levels = [makeLevel()], seed = 1, silhouettes, difficulty = 'normal', levelIndex = 0,
} = {}) {
  const session = new GameSession({ levels, silhouettes, randomSource: seededSource(seed) });
  session.startNewGame(difficulty);
  if (levelIndex > 0) session.level.load(levelIndex, difficulty);
  finishCountdown(session);
  return session;
}

export function finishCountdown(session) {
  stepUntil(session, () => session.state === GameState.PLAYING);
}

export function waitForTarget(session) {
  stepUntil(session, () => session.level.building.activeTargets.length > 0);
  return session.level.building.activeTargets[0];
}

export function emptyWindow(session) {
  return session.level.building.windows.find(
    (w) => !w.hasActiveTarget && !w.isLocked(session.clock.now),
  );
}

/** Hits cats as they appear until the state leaves PLAYING. */
export function playPerfectly(session) {
  stepUntil(session, () => {
    for (const target of session.level.building.activeTargets) {
      if (session.silhouettes[target.type].shootable) session.shoot(target.windowId);
    }
    return session.state !== GameState.PLAYING;
  });
}

export function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
  };
}
