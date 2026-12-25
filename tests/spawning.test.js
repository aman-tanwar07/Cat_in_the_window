import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/config/levels.js';
import { Random, seededSource } from '../src/core/Random.js';
import { Building } from '../src/gameplay/Building.js';
import { LightingSystem } from '../src/gameplay/LightingSystem.js';
import { WindowVisual } from '../src/gameplay/Window.js';
import { FRAME, makeLevel, playPerfectly, startPlaying, waitForTarget } from './helpers.js';

/** Plays one level, letting each cat live for holdMs before it is hit. */
function recordLevel(level, seed, holdMs) {
  const session = startPlaying({ levels: [level], seed });
  const spawns = [];
  let peak = 0;
  session.on('spawn', ({ target }) => spawns.push(target));
  while (session.state === 'PLAYING') {
    session.update(FRAME);
    const active = session.level.building.activeTargets;
    assert.equal(new Set(active.map((t) => t.windowId)).size, active.length);
    peak = Math.max(peak, active.length);
    for (const target of active) {
      assert.equal(session.level.building.getWindow(target.windowId).visual, WindowVisual.ON_TARGET);
      if (session.clock.now - target.appearedAt >= holdMs) session.shoot(target.windowId);
    }
  }
  return { spawns, peak, session };
}

LEVELS.forEach((level, index) => {
  test(`level ${index + 1} spawns follow its configuration`, () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const { spawns, peak, session } = recordLevel(level, seed, level.targetDurationMs - 100);
      assert.equal(spawns.length, level.totalTargets);
      assert.equal(session.level.building.windows.length, level.rows * level.cols);
      assert.ok(peak <= level.maxActiveTargets, `peak ${peak}`);
      const longest = level.spawnIntervalMs[1] + level.targetDurationMs;
      spawns.forEach((target, i) => {
        assert.equal(target.expiresAt - target.appearedAt, level.targetDurationMs);
        if (i === 0) return;
        const gap = target.appearedAt - spawns[i - 1].appearedAt;
        assert.ok(gap >= level.spawnIntervalMs[0], `gap ${gap}`);
        assert.ok(gap <= longest, `gap ${gap}`);
        assert.notEqual(target.windowId, spawns[i - 1].windowId);
      });
    }
  });

  test(`level ${index + 1} spreads cats across the building`, () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const { session } = recordLevel(level, seed, 300);
      const most = Math.max(...session.level.building.windows.map((w) => w.appearances));
      assert.ok(most <= 3, `one window was used ${most} times`);
    }
  });
});

test('higher levels actually reach their simultaneous limit', () => {
  const { peak } = recordLevel(LEVELS[4], 3, 1400);
  assert.equal(peak, 3);
});

test('light changes never remove or replace an active cat', () => {
  const session = startPlaying({
    levels: [makeLevel({ lightIntervalMs: [1, 5], targetDurationMs: 2000 })],
  });
  const target = waitForTarget(session);
  const window = session.level.building.getWindow(target.windowId);
  while (session.clock.now + 5 < target.expiresAt) {
    session.update(5);
    assert.equal(window.visual, WindowVisual.ON_TARGET);
    assert.equal(window.target, target);
  }
});

test('cats appear in both dark and lit windows', () => {
  const before = new Set();
  for (let seed = 1; seed <= 10; seed += 1) {
    const session = startPlaying({ seed });
    let lights = session.level.building.windows.map((w) => w.lit);
    session.on('spawn', ({ target }) => before.add(lights[target.windowId]));
    while (session.level.spawner.spawnedCount < 5 && session.state === 'PLAYING') {
      lights = session.level.building.windows.map((w) => w.lit);
      session.update(FRAME);
      for (const target of session.level.building.activeTargets) session.shoot(target.windowId);
    }
  }
  assert.deepEqual([...before].sort(), [false, true]);
});

test('levels begin with a mixture of lights that do not switch together', () => {
  const building = new Building({ rows: 3, cols: 3 });
  const lighting = new LightingSystem({
    building,
    intervalMs: [2500, 5000],
    random: new Random(seededSource(5)),
  });
  lighting.initialise(0);
  const lit = building.windows.filter((w) => w.lit).length;
  assert.ok(lit > 0 && lit < 9);
  assert.equal(new Set(building.windows.map((w) => w.nextLightChangeAt)).size, 9);
});

test('the same seed replays the same level', () => {
  const run = () => {
    const session = startPlaying({ seed: 42 });
    const log = [];
    session.on('spawn', ({ target }) => log.push([target.windowId, target.appearedAt]));
    playPerfectly(session);
    return log;
  };
  assert.deepEqual(run(), run());
});
