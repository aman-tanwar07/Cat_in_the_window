import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SaveManager } from '../src/storage/SaveManager.js';
import { memoryStorage } from './helpers.js';

test('high score and audio settings survive a reload', () => {
  const storage = memoryStorage();
  const save = new SaveManager(storage);
  assert.equal(save.submitScore(1200), true);
  save.updatePreferences({ volume: 0.25, muted: true });
  const reloaded = new SaveManager(storage);
  assert.equal(reloaded.highScore, 1200);
  assert.equal(reloaded.preferences.volume, 0.25);
  assert.equal(reloaded.preferences.muted, true);
});

test('only a higher score replaces the record', () => {
  const save = new SaveManager(memoryStorage());
  assert.equal(save.submitScore(0), false);
  save.submitScore(500);
  assert.equal(save.submitScore(500), false);
  assert.equal(save.submitScore(400), false);
  assert.equal(save.highScore, 500);
});

test('corrupt or unavailable storage falls back to defaults', () => {
  const corrupt = new SaveManager(memoryStorage({ 'cat-in-the-window': '{oops' }));
  assert.equal(corrupt.highScore, 0);
  const invalid = new SaveManager(memoryStorage({
    'cat-in-the-window': '{"highScore":"x","preferences":{"volume":9,"muted":"no"}}',
  }));
  assert.equal(invalid.highScore, 0);
  assert.equal(invalid.preferences.volume, 1);
  assert.equal(invalid.preferences.muted, false);
  const blocked = new SaveManager({
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
  });
  assert.equal(blocked.submitScore(100), true);
  assert.equal(blocked.highScore, 100);
});
