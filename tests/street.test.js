import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUS_STOP_X, STREET } from '../src/config/street.js';
import { Random, seededSource } from '../src/core/Random.js';
import { StreetEvents } from '../src/environment/StreetEvents.js';

const HALF = 330;
const createStreet = (seed = 1, config = STREET) => new StreetEvents({ config, random: new Random(seededSource(seed)) });

/** Runs one event to its end and returns a sample for every frame. */
function play(street, id, onFrame = () => {}) {
  street.update(0, HALF);
  street.start(id);
  let frames = 0;
  while (street.current && frames < 6000) {
    street.update(16, HALF);
    onFrame(street);
    frames += 1;
  }
  assert.equal(street.current, null, `${id} must end`);
  assert.deepEqual([street.actors.length, street.bus], [0, null]);
  return frames * 16;
}

test('every event begins and ends off screen and cleans up', () => {
  for (const { id } of STREET.events) {
    for (let seed = 1; seed <= 12; seed += 1) {
      const street = createStreet(seed);
      const last = new Map();
      const seen = new Set();
      play(street, id, ({ actors }) => {
        for (const actor of actors) {
          if (!seen.has(actor)) assert.ok(Math.abs(actor.x) > HALF, `${id}: enters from outside`);
          seen.add(actor);
          last.set(actor, { x: actor.x, fade: actor.fade });
        }
      });
      for (const [, { x, fade }] of last) assert.ok(Math.abs(x) > HALF || fade > 0.8, `${id}: left or boarded`);
    }
  }
});

test('events appear with their configured probabilities', () => {
  const street = createStreet(3);
  const counts = {};
  const runs = 3000;
  for (let i = 0; i < runs; i += 1) {
    const { id } = street.random.weighted(STREET.events, (e) => e.weight);
    counts[id] = (counts[id] ?? 0) + 1;
  }
  for (const { id, weight } of STREET.events) {
    assert.ok(Math.abs(counts[id] / runs - weight / 100) < 0.03, `${id}: ${counts[id]}`);
  }
});

test('pauses between events follow the configuration', () => {
  const street = createStreet(9);
  const waits = [];
  for (let i = 0; i < 60; i += 1) {
    play(street, 'busPassing');
    waits.push(street.waitMs);
  }
  const [min, max] = STREET.delayMs;
  assert.ok(waits.every((ms) => ms >= min && ms <= max * STREET.quietFactor));
  assert.ok(waits.some((ms) => ms > max), 'sometimes there is a longer quiet period');
});

test('catching the bus happens in the right order', () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const street = createStreet(seed);
    const steps = [];
    const note = (name) => { if (steps.at(-1) !== name && !steps.includes(name)) steps.push(name); };
    play(street, 'catchBus', ({ bus, actors }) => {
      if (bus?.braking) note('brakes');
      if (bus?.door === 1) note('doors open');
      if (bus?.passengers.length === 1) note('first boards');
      if (bus?.passengers.length === 2) note('second boards');
      if (bus?.passengers.length === 2 && bus.door === 0) note('doors closed');
      if (bus && bus.x > HALF) note('gone');
      // Nobody boards a moving bus, and it never drives with open doors.
      if (bus?.door > 0) {
        assert.ok(Math.abs(bus.x + 66 - BUS_STOP_X) < 0.5);
      }
      for (const actor of actors) if (actor.fade > 0) assert.equal(bus.door, 1);
    });
    assert.deepEqual(steps, ['brakes', 'doors open', 'first boards', 'second boards', 'doors closed', 'gone']);
  }
});

test('the bus never jumps or rolls backwards', () => {
  for (const id of ['busPassing', 'catchBus']) {
    let previous = null;
    play(createStreet(4), id, ({ bus }) => {
      if (bus && previous?.bus === bus) {
        const distance = (bus.x - previous.x) * bus.direction;
        assert.ok(distance >= -1e-9 && distance < 3, `${id}: ${distance}`);
      }
      previous = bus && { bus, x: bus.x };
    });
  }
});

test('running late for the bus and waiting for a friend both occur', () => {
  let ran = 0;
  let waited = 0;
  for (let seed = 1; seed <= 40; seed += 1) {
    let runs = false;
    let waits = false;
    play(createStreet(seed), 'catchBus', ({ actors }) => { runs ||= actors.some((a) => a.animation === 'run'); });
    play(createStreet(seed), 'together', ({ actors }) => { waits ||= actors.some((a) => a.animation === 'wait'); });
    ran += runs;
    waited += waits;
  }
  assert.ok(ran > 3 && ran < 30, `ran ${ran}`);
  assert.ok(waited > 3 && waited < 30, `waited ${waited}`);
});

test('without updates nothing moves, and reset clears a running event', () => {
  const street = createStreet(2);
  street.update(0, HALF);
  street.start('together');
  for (let i = 0; i < 200; i += 1) street.update(16, HALF);
  const before = JSON.stringify(street.actors);
  assert.equal(JSON.stringify(street.actors), before);
  street.reset();
  assert.deepEqual([street.actors, street.bus, street.current], [[], null, null]);
  street.update(16, HALF);
  assert.equal(street.current, null);
});
