import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ScoreManager, multiplierFor } from '../src/gameplay/ScoreManager.js';

test('multiplier tiers include the current hit', () => {
  assert.deepEqual([1, 4, 5, 9, 10, 50].map(multiplierFor), [1, 1, 2, 2, 3, 3]);
});

test('combo points add up and new tiers are announced once', () => {
  const score = new ScoreManager();
  const awards = Array.from({ length: 11 }, () => score.registerHit(100));
  assert.deepEqual(awards.map((a) => a.points), [100, 100, 100, 100, 200, 200, 200, 200, 200, 300, 300]);
  assert.deepEqual(awards.filter((a) => a.reachedNewTier).map((a) => a.combo), [5, 10]);
  assert.equal(score.score, 2000);
});

test('accuracy and capture rate use their own denominators', () => {
  const score = new ScoreManager();
  assert.equal(score.accuracy, 0);
  assert.equal(score.captureRate, 0);
  for (let i = 0; i < 3; i += 1) score.registerHit(100);
  score.registerIncorrectShot();
  assert.equal(score.accuracy, 0.75);
  assert.equal(score.captureRate, 1);
  score.registerMissedTarget();
  assert.equal(score.accuracy, 0.75);
  assert.equal(score.captureRate, 0.75);
});
