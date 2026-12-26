import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SaveManager } from '../src/storage/SaveManager.js';
import { memoryStorage } from './helpers.js';

test('high score and audio settings survive a reload', () => {
  const storage = memoryStorage();
  const save = new SaveManager(storage);
  assert.equal(save.submitScore(1200, 'normal'), true);
  save.updatePreferences({ volume: 0.25, muted: true });
  const reloaded = new SaveManager(storage);
  assert.equal(reloaded.highScore('normal'), 1200);
  assert.equal(reloaded.preferences.volume, 0.25);
  assert.equal(reloaded.preferences.muted, true);
});

test('only a higher score replaces the record', () => {
  const save = new SaveManager(memoryStorage());
  assert.equal(save.submitScore(0, 'normal'), false);
  save.submitScore(500, 'normal');
  assert.equal(save.submitScore(500, 'normal'), false);
  assert.equal(save.submitScore(400, 'normal'), false);
  assert.equal(save.highScore('normal'), 500);
});

test('corrupt or unavailable storage falls back to defaults', () => {
  const corrupt = new SaveManager(memoryStorage({ 'cat-in-the-window': '{oops' }));
  assert.equal(corrupt.highScore('normal'), 0);
  const invalid = new SaveManager(memoryStorage({
    'cat-in-the-window': '{"highScore":"x","preferences":{"volume":9,"muted":"no"}}',
  }));
  assert.equal(invalid.highScore('normal'), 0);
  assert.equal(invalid.preferences.volume, 1);
  assert.equal(invalid.preferences.muted, false);
  const blocked = new SaveManager({
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
  });
  assert.equal(blocked.submitScore(100, 'normal'), true);
  assert.equal(blocked.highScore('normal'), 100);
});

test('each difficulty keeps its own record', () => {
  const storage = memoryStorage();
  const save = new SaveManager(storage);
  save.submitScore(900, 'easy');
  assert.equal(save.submitScore(300, 'expert'), true);
  const reloaded = new SaveManager(storage);
  assert.deepEqual(reloaded.highScores, { easy: 900, normal: 0, hard: 0, expert: 300 });
});

test('a version 1 high score becomes the Normal record and is not lost later', () => {
  const storage = memoryStorage({
    'cat-in-the-window': '{"highScore":7300,"preferences":{"volume":0.4,"muted":true,"reduceMotion":true}}',
  });
  const save = new SaveManager(storage);
  assert.equal(save.highScore('normal'), 7300);
  assert.equal(save.highScore('hard'), 0);
  assert.equal(save.preferences.volume, 0.4);
  assert.equal(save.preferences.reduceMotion, true);
  save.submitScore(10, 'hard');
  assert.equal(new SaveManager(storage).highScore('normal'), 7300);
});

test('difficulty and aiming are saved, defaulted and kept in range', () => {
  const storage = memoryStorage();
  const save = new SaveManager(storage);
  assert.equal(save.preferences.difficulty, 'normal');
  assert.equal(save.preferences.aimMode, 'direct');
  assert.equal(save.preferences.sensitivity, 1);
  save.updatePreferences({ difficulty: 'hard', aimMode: 'sensitivity', sensitivity: 1.35 });
  const { preferences } = new SaveManager(storage);
  assert.deepEqual([preferences.difficulty, preferences.aimMode, preferences.sensitivity], ['hard', 'sensitivity', 1.35]);
  const tooHigh = save.updatePreferences({ sensitivity: 99, difficulty: 'toString', aimMode: 'laser' });
  assert.deepEqual([tooHigh.sensitivity, tooHigh.difficulty, tooHigh.aimMode], [2.5, 'normal', 'direct']);
});
