import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIFFICULTIES, MECHANICS, applyDifficulty } from '../src/config/difficulty.js';
import { LEVELS } from '../src/config/levels.js';
import { SILHOUETTES } from '../src/config/silhouettes.js';
import { GameSession } from '../src/core/GameSession.js';
import { GameState } from '../src/core/GameState.js';
import { finishCountdown, playPerfectly, startPlaying, step, stepUntil } from './helpers.js';

const activeOf = (session, wanted) => session.level.building.activeTargets.find(wanted);

/** Plays on, hitting required cats, until a target of the wanted kind shows. */
function playUntil(session, wanted) {
  stepUntil(session, () => {
    if (activeOf(session, wanted)) return true;
    for (const target of session.level.building.activeTargets) {
      if (target.required && !target.move) session.shoot(target.windowId);
    }
    if (session.state === GameState.LEVEL_COMPLETE) {
      session.level.load(session.level.index, session.difficulty);
      session.startNextLevel();
      finishCountdown(session);
    }
    return false;
  });
  return activeOf(session, wanted);
}

test('Normal is exactly the original game', () => {
  LEVELS.forEach((level, index) => {
    const { mechanics, ...rest } = applyDifficulty(level, index, 'normal');
    assert.deepEqual(rest, { ...level });
    assert.deepEqual(mechanics, {});
  });
});

test('Easy is gentler and Hard and Expert are faster than Normal on every level', () => {
  LEVELS.forEach((level, index) => {
    const [easy, normal, hard, expert] = Object.keys(DIFFICULTIES).map((id) => applyDifficulty(level, index, id));
    assert.ok(easy.targetDurationMs > normal.targetDurationMs);
    assert.ok(hard.targetDurationMs < normal.targetDurationMs || normal.targetDurationMs <= 1300);
    assert.ok(expert.targetDurationMs < hard.targetDurationMs);
    assert.ok(easy.maxActiveTargets >= 1);
    assert.ok(expert.spawnIntervalMs[0] < hard.spawnIntervalMs[0]);
  });
});

test('Easy and Normal contain nothing but the original cat', () => {
  for (const difficulty of ['easy', 'normal']) {
    const session = new GameSession();
    session.on('spawn', ({ target }) => assert.deepEqual([target.type, target.pose, target.required], ['cat', 'cat', true]));
    session.startNewGame(difficulty);
    for (let level = 1; level <= 5; level += 1) {
      finishCountdown(session);
      assert.ok(session.level.building.windows.every((w) => w.curtain === null));
      playPerfectly(session);
      session.startNextLevel();
    }
    assert.equal(session.state, GameState.VICTORY);
  }
});

test('every difficulty can be completed from start to finish', () => {
  for (const difficulty of Object.keys(DIFFICULTIES)) {
    const session = new GameSession();
    session.startNewGame(difficulty);
    for (let level = 1; level <= 5; level += 1) {
      assert.equal(session.difficulty, difficulty);
      finishCountdown(session);
      playPerfectly(session);
      assert.equal(session.level.outcomes.length, LEVELS[level - 1].totalTargets);
      session.startNextLevel();
    }
    assert.equal(session.state, GameState.VICTORY, difficulty);
    assert.equal(session.score.lives, 3);
  }
});

test('shooting a decoy costs one life and the combo; letting it leave is free', () => {
  const session = startPlaying({ levels: LEVELS, difficulty: 'hard', levelIndex: 1 });
  const isDecoy = (t) => !SILHOUETTES[t.type].shootable;
  const decoy = playUntil(session, isDecoy);
  const events = [];
  session.on('incorrect', ({ target }) => events.push(target.type));
  assert.equal(session.shoot(decoy.windowId), 'incorrect');
  assert.deepEqual(events, ['dog']);
  assert.equal(session.score.lives, 2);
  assert.equal(session.score.combo, 0);

  let missed = 0;
  session.on('missed', ({ target }) => { if (isDecoy(target)) missed += 1; });
  stepUntil(session, () => {
    const cat = activeOf(session, (t) => t.required);
    if (cat) session.shoot(cat.windowId);
    return !decoy.isActive;
  });
  assert.equal(missed, 0);
  assert.equal(session.score.lives, 2);
  assert.ok(session.level.outcomes.length <= session.level.config.totalTargets);
});

test('a golden cat pays 300 times the multiplier and may leave without harm', () => {
  const isGolden = (t) => t.type === 'goldenCat';
  const hitSession = startPlaying({ levels: LEVELS, difficulty: 'hard', levelIndex: 2 });
  const golden = playUntil(hitSession, isGolden);
  const before = hitSession.score.snapshot();
  const outcomes = hitSession.level.outcomes.length;
  let award;
  hitSession.on('hit', (event) => { award = event; });
  assert.equal(hitSession.shoot(golden.windowId), 'hit');
  assert.equal(award.points, 300 * award.multiplier);
  assert.equal(hitSession.score.score, before.score + award.points);
  assert.equal(hitSession.level.outcomes.length, outcomes);

  const missSession = startPlaying({ levels: LEVELS, difficulty: 'hard', levelIndex: 2, seed: 5 });
  const escaping = playUntil(missSession, isGolden);
  assert.ok(escaping.expiresAt - escaping.appearedAt < missSession.level.config.targetDurationMs);
  stepUntil(missSession, () => {
    const cat = activeOf(missSession, (t) => t.required);
    if (cat) missSession.shoot(cat.windowId);
    return !escaping.isActive;
  });
  assert.equal(missSession.score.lives, 3);
  assert.equal(missSession.score.missedTargets, 0);
});

/** A session with a cat that has just set off, found by trying several seeds. */
function findMove() {
  for (let seed = 1; seed < 60; seed += 1) {
    const session = startPlaying({ levels: LEVELS, difficulty: 'expert', levelIndex: 4, seed });
    let moving = null;
    session.on('move', ({ target }) => { moving ??= target; });
    for (let t = 0; t < 20_000 && !moving && session.state === GameState.PLAYING; t += 16) {
      session.update(16);
      for (const target of session.level.building.activeTargets) {
        if (target.required && target.moveAt === Infinity && !target.move) session.shoot(target.windowId);
      }
    }
    if (moving && session.state === GameState.PLAYING) return { session, cat: moving };
  }
  throw new Error('No cat moved');
}

test('a moving cat is one cat: it can be hit in either window, but only once', () => {
  for (const end of ['from', 'to']) {
    const { session, cat } = findMove();
    const { fromId } = cat.move;
    const { building } = session.level;
    const [from, to] = [building.getWindow(fromId), building.getWindow(cat.windowId)];
    assert.equal(from.row, to.row);
    assert.equal(Math.abs(from.col - to.col), 1);
    const hits = session.score.hits;
    assert.equal(session.shoot(end === 'from' ? fromId : cat.windowId), 'hit');
    assert.equal(session.shoot(fromId), 'ignored');
    assert.equal(session.shoot(to.id), 'ignored');
    assert.equal(session.score.hits, hits + 1);
    assert.equal(from.departing, null);
    assert.equal(to.hasActiveTarget, false);
  }
});

test('a cat that moved stays long enough to be hit and is missed only once', () => {
  const { session, cat } = findMove();
  const arrivesAt = cat.move.endsAt;
  assert.ok(cat.expiresAt - arrivesAt >= MECHANICS.minAfterMoveMs);
  let missed = 0;
  session.on('missed', ({ target }) => { if (target === cat) missed += 1; });
  stepUntil(session, () => !cat.isActive || session.state !== GameState.PLAYING);
  step(session, 1000);
  assert.equal(missed, 1);
});

test('a blackout freezes everything, ignores shots and always ends', () => {
  for (let seed = 1; seed < 40; seed += 1) {
    const session = startPlaying({ levels: LEVELS, difficulty: 'expert', levelIndex: 4, seed });
    const events = [];
    session.on('blackout', ({ active }) => events.push(active));
    for (let t = 0; t < 40_000 && events.length === 0 && session.state === GameState.PLAYING; t += 16) {
      session.update(16);
      for (const target of session.level.building.activeTargets) if (target.required) session.shoot(target.windowId);
    }
    if (events.length === 0) continue;

    const before = [session.clock.now, session.score.lives, session.level.spawner.spawnedCount];
    for (const window of session.level.building.windows) assert.equal(session.shoot(window.id), 'ignored');
    step(session, MECHANICS.blackoutMs - 50);
    assert.ok(session.isBlackout);
    assert.deepEqual([session.clock.now, session.score.lives, session.level.spawner.spawnedCount], before);

    session.pause();
    step(session, 5000);
    assert.ok(session.isBlackout, 'pausing holds the blackout too');
    session.resume();
    step(session, 60);
    assert.equal(session.isBlackout, false);
    assert.deepEqual(events, [true, false]);
    return;
  }
  assert.fail('No blackout happened');
});

test('only one blackout can happen in a level', () => {
  for (let seed = 1; seed <= 15; seed += 1) {
    const session = startPlaying({ levels: LEVELS, difficulty: 'expert', levelIndex: 4, seed });
    let started = 0;
    session.on('blackout', ({ active }) => { if (active) started += 1; });
    playPerfectly(session);
    assert.ok(started <= 1);
    assert.equal(session.state, GameState.VICTORY);
  }
});

test('the difficulty of a run is fixed until a new game starts', () => {
  const session = startPlaying({ levels: LEVELS, difficulty: 'easy' });
  playPerfectly(session);
  session.startNextLevel();
  assert.equal(session.difficulty, 'easy');
  assert.equal(session.level.config.targetDurationMs, LEVELS[1].targetDurationMs * 1.5);
  session.pause();
  session.startNewGame('hard');
  assert.equal(session.difficulty, 'hard');
  assert.equal(session.level.number, 1);
});
