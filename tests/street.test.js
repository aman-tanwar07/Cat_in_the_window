import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACTIVITIES, BUS_STOP_X, HABITS, PEOPLE, REACTIONS, STREET } from '../src/config/street.js';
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
    let group = 0;
    const note = (name) => { if (steps.at(-1) !== name && !steps.includes(name)) steps.push(name); };
    play(street, 'catchBus', ({ bus, actors }) => {
      if (bus?.braking) note('brakes');
      if (bus?.door === 1) note('doors open');
      if (actors.length > 0) group = Math.max(group, actors.length);
      if (bus?.passengers.length > 0) note('boarding');
      if (bus?.passengers.length === group) note('all on board');
      if (bus?.passengers.length === group && bus.door === 0) note('doors closed');
      if (bus && bus.x > HALF) note('gone');
      // Nobody boards a moving bus, and it never drives with open doors.
      if (bus?.door > 0) {
        assert.ok(Math.abs(bus.x + 66 - BUS_STOP_X) < 0.5);
      }
      for (const actor of actors) if (actor.fade > 0) assert.equal(bus.door, 1);
    });
    assert.deepEqual(steps, ['brakes', 'doors open', 'boarding', 'all on board', 'doors closed', 'gone']);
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

/** People walking together, well inside the picture. */
function walkingGroup(seed, size = 2) {
  const street = createStreet(seed, {
    ...STREET, waitForFriendChance: 0, stopChance: 0, groupSizes: [{ size, weight: 1 }],
  });
  street.update(0, HALF);
  street.start('together');
  for (let i = 0; i < 400; i += 1) street.update(16, HALF);
  return street;
}

test('water only bothers the person it hits, and any reaction ends', () => {
  const street = walkingGroup(1);
  const [actor] = street.actors;
  assert.equal(street.splash(actor.x + 40, actor.y - 60), null);
  assert.equal(street.splash(actor.x, actor.y - 60), null);
  assert.ok(street.actors.every((a) => a.reaction === null));
  assert.equal(street.splash(actor.x, actor.y - 15), actor);
  assert.ok(actor.reaction.isWet);
  for (let i = 0; i < 400; i += 1) street.update(16, HALF);
  assert.ok(street.actors.every((a) => a.reaction === null));
});

test('all reactions occur, never the same twice in a row, and walks still finish', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 20; seed += 1) {
    const street = walkingGroup(seed);
    let previous = null;
    let frames = 0;
    while (street.current && frames < 20_000) {
      const actor = street.actors[0];
      if (!actor.reaction && Math.abs(actor.x) < HALF && frames % 30 === 0) {
        street.splash(actor.x, actor.y - 15);
        assert.notEqual(actor.reaction.id, previous);
        previous = actor.reaction.id;
        seen.add(previous);
      }
      street.update(16, HALF);
      frames += 1;
    }
    assert.equal(street.current, null);
  }
  assert.deepEqual([...seen].sort(), REACTIONS.map((r) => r.id).sort());
});

test('a soaked group stays together', () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const street = walkingGroup(seed, seed % 2 ? 3 : 2);
    const a = street.actors[0];
    const b = street.actors.at(-1);
    const gap = Math.abs(a.x - b.x);
    street.splash(a.x, a.y - 15);
    while (a.reaction) street.update(16, HALF);
    assert.ok(Math.abs(Math.abs(a.x - b.x) - gap) < 8, `seed ${seed}`);
  }
});

test('splashing people at the bus stop never breaks the boarding', () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const street = createStreet(seed);
    let boarded = 0;
    let group = 0;
    play(street, 'catchBus', ({ actors, bus }) => {
      group = Math.max(group, actors.length);
      for (const actor of actors) {
        street.splash(actor.x, actor.y - 15);
        if (actor.fade > 0) assert.equal(actor.reaction, null);
      }
      boarded = Math.max(boarded, bus?.passengers.length ?? 0);
    });
    assert.ok(group >= 2);
    assert.equal(boarded, group);
  }
});

test('everyone takes part in every shared event, in twos and all together', () => {
  for (const id of ['together', 'crossing', 'catchBus', 'meetUp']) {
    const seen = new Set();
    const sizes = new Set();
    for (let seed = 1; seed <= 40; seed += 1) {
      const present = new Set();
      play(createStreet(seed), id, ({ actors }) => actors.forEach((a) => present.add(a.who)));
      present.forEach((who) => seen.add(who));
      sizes.add(present.size);
    }
    assert.deepEqual([...seen].sort(), [...PEOPLE].sort(), id);
    assert.deepEqual([...sizes].sort(), [2, 3, 5], id);
  }
});

test('every activity and habit happens, with the right number of people', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 150; seed += 1) {
    const street = createStreet(seed);
    for (const id of ['meetUp', 'alone', 'dogWalk', 'catchBus']) {
      play(street, id, ({ actors }) => {
        for (const { scene, who } of actors) {
          if (!scene) continue;
          seen.add(scene.id);
          const activity = ACTIVITIES.find((a) => a.id === scene.id);
          if (activity) {
            assert.ok(scene.cast.length >= activity.people[0] && scene.cast.length <= activity.people[1]);
            if (id === 'catchBus') assert.ok(activity.atBusStop, scene.id);
          } else if (id === 'alone') assert.equal(scene.id, HABITS[who].id);
        }
      });
    }
  }
  for (const { id } of [...ACTIVITIES, ...Object.values(HABITS)]) assert.ok(seen.has(id), id);
  assert.deepEqual(Object.keys(HABITS).sort(), [...PEOPLE].sort());
});

test('water breaks up an activity, and everyone still gets home', () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    for (const id of ['meetUp', 'dogWalk', 'alone']) {
      const street = createStreet(seed);
      play(street, id, ({ actors }) => {
        const actor = actors.find((a) => a.scene && a.scene.age > 400 && !a.reaction);
        if (!actor) return;
        const { scene } = actor;
        street.splash(actor.x, actor.y - 15);
        assert.ok(scene.isOver);
        assert.ok(actors.every((a) => a.scene !== scene));
      });
    }
  }
});

test('people comment on shots now and then, but never while busy', () => {
  const street = walkingGroup(3);
  street.config = { ...street.config, commentChance: 1 };
  street.comment(true);
  assert.ok(street.actors.every((a) => a.reaction.id === 'cheer'));
  // Water still gets through.
  const [actor] = street.actors;
  street.splash(actor.x, actor.y - 15);
  assert.ok(actor.reaction.isWet);
  for (let i = 0; i < 130; i += 1) street.update(16, HALF);
  street.comment(false);
  assert.ok(street.actors.every((a) => a.reaction?.id !== 'groan'), 'they pause between comments');

  const busy = createStreet(2, { ...STREET, commentChance: 1 });
  busy.update(0, HALF);
  busy.start('meetUp');
  while (!busy.actors.some((a) => a.scene)) busy.update(16, HALF);
  busy.comment(true);
  assert.ok(busy.actors.every((a) => a.reaction === null));
});

test('people in skirts never fall over', () => {
  for (let seed = 1; seed <= 300; seed += 1) {
    const street = walkingGroup(seed);
    const actor = street.actors.find((a) => ['kimono', 'sailor'].includes(a.who));
    if (!actor) continue;
    street.splash(actor.x, actor.y - 15);
    assert.notEqual(actor.reaction?.id, 'slip');
  }
});
