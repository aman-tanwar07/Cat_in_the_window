import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { ShuffleBag } from '../src/audio/ShuffleBag.js';
import { SOUNDS } from '../src/audio/sounds.js';
import { RECORDED_SOUNDS } from '../src/config/audio.js';
import { Random, seededSource } from '../src/core/Random.js';

const FOLDER = new URL('../public/assets/audio/', import.meta.url);

test('every sound of a group is used and none plays twice in a row', () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const bag = new ShuffleBag(['a', 'b', 'c', 'd'], new Random(seededSource(seed)));
    const played = Array.from({ length: 200 }, () => bag.next());
    played.forEach((sound, i) => { if (i > 0) assert.notEqual(sound, played[i - 1]); });
    for (let i = 0; i < played.length; i += 4) assert.equal(new Set(played.slice(i, i + 4)).size, 4);
  }
});

test('a group with a single sound works', () => {
  const bag = new ShuffleBag(['only'], new Random(seededSource(1)));
  assert.deepEqual([bag.next(), bag.next(), bag.next()], ['only', 'only', 'only']);
});

test('the manifest and the audio folder match exactly', () => {
  const listed = Object.values(RECORDED_SOUNDS).flatMap(({ files }) => files);
  for (const file of listed) assert.ok(existsSync(new URL(file, FOLDER)), file);
  const present = readdirSync(FOLDER, { recursive: true }).filter((name) => name.endsWith('.mp3'));
  assert.equal(present.length, listed.length);
  assert.equal(listed.length, 19);
});

test('every group has a synthesised stand-in', () => {
  for (const [name, { fallback }] of Object.entries(RECORDED_SOUNDS)) assert.ok(SOUNDS[fallback], name);
});
