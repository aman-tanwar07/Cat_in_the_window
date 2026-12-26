import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SILHOUETTES } from '../src/config/silhouettes.js';
import { RULES } from '../src/config/settings.js';
import { GameSession } from '../src/core/GameSession.js';
import { GameState } from '../src/core/GameState.js';
import { TargetStatus } from '../src/gameplay/Target.js';
import {
  emptyWindow, finishCountdown, makeLevel, playPerfectly, startPlaying, step, stepUntil, waitForTarget,
} from './helpers.js';

test('hitting a cat awards 100 points and resolves it', () => {
  const session = startPlaying();
  const target = waitForTarget(session);
  assert.equal(session.shoot(target.windowId), 'hit');
  assert.equal(session.score.score, 100);
  assert.equal(session.score.hits, 1);
  assert.equal(session.score.lives, 3);
  assert.equal(target.status, TargetStatus.HIT);
  assert.equal(session.level.building.activeTargets.length, 0);
});

test('a double-click on a hit cat neither scores twice nor costs a life', () => {
  const session = startPlaying();
  const target = waitForTarget(session);
  session.shoot(target.windowId);
  assert.equal(session.shoot(target.windowId), 'ignored');
  assert.equal(session.score.score, 100);
  assert.equal(session.score.lives, 3);
  assert.equal(session.score.incorrectShots, 0);
});

test('the post-hit lock ends, after which the empty window is a mistake again', () => {
  const session = startPlaying({ levels: [makeLevel({ spawnIntervalMs: [5000, 5000] })] });
  const target = waitForTarget(session);
  session.shoot(target.windowId);
  step(session, RULES.hitLockMs + 20);
  assert.equal(session.shoot(target.windowId), 'incorrect');
});

for (const lit of [false, true]) {
  test(`shooting ${lit ? 'a lit empty' : 'a dark'} window costs exactly one life`, () => {
    const session = startPlaying();
    const window = emptyWindow(session);
    window.lit = lit;
    assert.equal(session.shoot(window.id), 'incorrect');
    assert.equal(session.score.lives, 2);
    assert.equal(session.score.incorrectShots, 1);
    assert.equal(session.score.score, 0);
  });
}

test('shooting outside any window costs nothing and is not a counted shot', () => {
  const session = startPlaying();
  assert.equal(session.shoot(null), 'ignored');
  assert.equal(session.shoot(999), 'ignored');
  assert.equal(session.score.lives, 3);
  assert.equal(session.score.accuracy, 0);
});

test('a missed cat costs exactly one life and is reported once', () => {
  const session = startPlaying({ levels: [makeLevel({ spawnIntervalMs: [5000, 5000] })] });
  let missed = 0;
  session.on('missed', () => { missed += 1; });
  const target = waitForTarget(session);
  step(session, 1500);
  assert.equal(target.status, TargetStatus.MISSED);
  assert.equal(session.score.lives, 2);
  assert.equal(session.score.missedTargets, 1);
  assert.equal(missed, 1);
});

test('a cat stays visible for its full duration', () => {
  const session = startPlaying();
  const target = waitForTarget(session);
  while (session.clock.now + 1 < target.expiresAt) {
    session.update(1);
    assert.ok(target.isActive);
  }
  session.update(2);
  assert.equal(target.isActive, false);
});

test('a click just after a cat escapes does not cost a second life', () => {
  const session = startPlaying({ levels: [makeLevel({ spawnIntervalMs: [5000, 5000] })] });
  const target = waitForTarget(session);
  stepUntil(session, () => !target.isActive);
  assert.equal(session.shoot(target.windowId), 'ignored');
  assert.equal(session.score.lives, 2);
});

test('a hit cat can never expire later', () => {
  const session = startPlaying({ levels: [makeLevel({ spawnIntervalMs: [9000, 9000] })] });
  const target = waitForTarget(session);
  session.shoot(target.windowId);
  step(session, 3000);
  assert.equal(target.status, TargetStatus.HIT);
  assert.equal(target.resolve(TargetStatus.MISSED, 0), false);
  assert.equal(session.score.lives, 3);
});

test('a mistake resets the combo', () => {
  const session = startPlaying();
  session.shoot(waitForTarget(session).windowId);
  assert.equal(session.score.combo, 1);
  session.shoot(emptyWindow(session).id);
  assert.equal(session.score.combo, 0);
  assert.equal(session.score.highestCombo, 1);
});

test('a missed cat resets the combo', () => {
  const session = startPlaying();
  session.shoot(waitForTarget(session).windowId);
  const next = waitForTarget(session);
  stepUntil(session, () => !next.isActive);
  assert.equal(session.score.combo, 0);
});

test('a level does not end while its last cat is unresolved', () => {
  const session = startPlaying({ levels: [makeLevel({ totalTargets: 1 }), makeLevel()] });
  const target = waitForTarget(session);
  assert.ok(session.level.spawner.isFinished);
  step(session, 500);
  assert.equal(session.state, GameState.PLAYING);
  session.shoot(target.windowId);
  assert.equal(session.state, GameState.LEVEL_COMPLETE);
});

test('missing the last cat with lives left still completes the level', () => {
  const session = startPlaying({ levels: [makeLevel({ totalTargets: 1 }), makeLevel()] });
  waitForTarget(session);
  step(session, 1100);
  assert.equal(session.state, GameState.LEVEL_COMPLETE);
  assert.equal(session.score.lives, 2);
});

test('the game ends the instant lives reach zero and nothing changes afterwards', () => {
  const session = startPlaying();
  for (let i = 0; i < 3; i += 1) session.shoot(session.level.building.windows.filter((w) => !w.hasActiveTarget)[i].id);
  assert.equal(session.state, GameState.GAME_OVER);
  const before = JSON.stringify([session.score.snapshot(), session.clock.now, session.level.spawner.spawnedCount]);
  for (const window of session.level.building.windows) session.shoot(window.id);
  step(session, 10_000);
  const after = JSON.stringify([session.score.snapshot(), session.clock.now, session.level.spawner.spawnedCount]);
  assert.equal(after, before);
});

test('several cats expiring together cannot take more lives than remain', () => {
  const session = startPlaying({
    levels: [makeLevel({ maxActiveTargets: 3, spawnIntervalMs: [10, 10], targetDurationMs: 4000 })],
  });
  stepUntil(session, () => session.level.building.activeTargets.length === 3);
  session.shoot(emptyWindow(session).id);
  session.shoot(emptyWindow(session).id);
  session.update(10_000);
  assert.equal(session.state, GameState.GAME_OVER);
  assert.equal(session.score.missedTargets, 1);
});

test('pausing freezes cats, shots and time; resuming continues where it stopped', () => {
  const session = startPlaying();
  const target = waitForTarget(session);
  step(session, 400);
  const { now } = session.clock;
  assert.ok(session.pause());
  step(session, 60_000);
  assert.equal(session.clock.now, now);
  assert.ok(target.isActive);
  assert.equal(session.shoot(target.windowId), 'ignored');
  assert.ok(session.resume());
  assert.equal(session.state, GameState.PLAYING);
  assert.equal(session.shoot(target.windowId), 'hit');
});

test('pausing during the countdown resumes the countdown', () => {
  const session = new GameSession({ levels: [makeLevel()] });
  session.startNewGame();
  step(session, 200);
  session.pause();
  step(session, 10_000);
  session.resume();
  assert.equal(session.state, GameState.COUNTDOWN);
  assert.equal(session.countdownNumber, 3);
});

test('no cats appear and no lights change before the countdown ends', () => {
  const session = new GameSession({ levels: [makeLevel()] });
  session.startNewGame();
  while (session.state === GameState.COUNTDOWN) {
    assert.equal(session.level.spawner.spawnedCount, 0);
    assert.equal(session.clock.now, 0);
    session.update(16);
  }
});

test('restarting clears everything from the previous run', () => {
  const session = startPlaying({ levels: [makeLevel({ totalTargets: 1 }), makeLevel()] });
  playPerfectly(session);
  session.startNextLevel();
  finishCountdown(session);
  session.shoot(waitForTarget(session).windowId);
  session.shoot(emptyWindow(session).id);
  waitForTarget(session);
  session.pause();
  assert.ok(session.startNewGame());
  assert.equal(session.state, GameState.COUNTDOWN);
  assert.equal(session.level.number, 1);
  assert.equal(session.clock.now, 0);
  assert.equal(session.level.spawner.spawnedCount, 0);
  assert.deepEqual(session.level.building.activeTargets, []);
  assert.deepEqual(session.level.outcomes, []);
  assert.deepEqual(session.score.snapshot(), new GameSession().score.snapshot());
});

test('score, combo and lives carry over between levels', () => {
  const session = startPlaying({ levels: [makeLevel(), makeLevel()] });
  session.shoot(emptyWindow(session).id);
  playPerfectly(session);
  assert.equal(session.state, GameState.LEVEL_COMPLETE);
  const before = session.score.snapshot();
  session.startNextLevel();
  assert.deepEqual(session.score.snapshot(), { ...before, highestLevel: 2 });
  assert.equal(before.lives, 2);
  assert.equal(before.combo, 5);
});

test('all five shipped levels can be completed and end in victory', () => {
  const session = new GameSession();
  session.startNewGame();
  for (let level = 1; level <= 5; level += 1) {
    assert.equal(session.level.number, level);
    finishCountdown(session);
    playPerfectly(session);
    if (level < 5) {
      assert.equal(session.state, GameState.LEVEL_COMPLETE);
      session.startNextLevel();
    }
  }
  assert.equal(session.state, GameState.VICTORY);
  assert.equal(session.score.hits, 81);
  // 4 hits at x1, 5 at x2 and 72 at x3.
  assert.equal(session.score.score, 400 + 1000 + 21_600);
});

test('invalid state transitions are refused', () => {
  const session = new GameSession();
  assert.equal(session.pause(), false);
  assert.equal(session.resume(), false);
  assert.equal(session.startNextLevel(), false);
  assert.equal(session.state, GameState.MAIN_MENU);
});

test('a new silhouette type works from configuration alone', () => {
  const silhouettes = {
    ...SILHOUETTES,
    owl: { poses: ['owl'], shootable: false, required: false, escapeCostsLife: false, points: 0 },
  };
  const session = startPlaying({
    silhouettes,
    levels: [makeLevel({ silhouettes: [{ type: 'owl', weight: 1 }], spawnIntervalMs: [5000, 5000] })],
  });
  const owl = waitForTarget(session);
  assert.equal(owl.pose, 'owl');
  assert.equal(session.shoot(owl.windowId), 'incorrect');
  assert.equal(session.score.lives, 2);
  stepUntil(session, () => !owl.isActive);
  assert.equal(session.score.lives, 2);
});
