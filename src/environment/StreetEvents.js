import { BUS_STOP_X, FRIEND_DISTANCE, REACTIONS, STREET } from '../config/street.js';
import { Random } from '../core/Random.js';

/** Distances along the bus, measured from its centre. */
export const BUS_LENGTH = 164;
export const FRONT_DOOR_X = 66;

/** Depth of the sidewalk below the building line. */
const SIDEWALK_Y = [24, 26];
const DOOR_Y = 18;
const BRAKE_MS = 2600;
const DOOR_MS = 550;
/** Half the width and the height of the area where water hits a person. */
const BODY = { halfWidth: 9, height: 36 };
const FLEE_SPEED = 2.6;

/**
 * Plays one street event at a time. Positions are scene pixels from the centre
 * of the screen, so resizing never misplaces anyone.
 *
 * Each event is a generator: it moves things a little, yields, and receives the
 * time that has passed. Nothing here uses timers, so not calling update()
 * freezes the street, and reset() clears it completely.
 */
export class StreetEvents {
  constructor({ config = STREET, random = new Random() } = {}) {
    this.config = config;
    this.random = random;
    this.edge = 240;
    this.lastReaction = null;
    this.reset();
  }

  reset() {
    this.actors = [];
    this.bus = null;
    this.current = null;
    this.script = null;
    this.waitMs = this.random.range(this.config.firstDelayMs);
  }

  /** halfWidth: distance from the centre of the screen to its edge. */
  update(deltaMs, halfWidth) {
    this.edge = halfWidth + 24;
    this.#updateReactions(deltaMs);
    if (!this.script) {
      this.waitMs -= deltaMs;
      if (this.waitMs <= 0) this.start(this.random.weighted(this.config.events, (e) => e.weight).id);
      return;
    }
    if (this.script.next(deltaMs).done) this.#finish();
  }

  /** Starts an event by id, replacing whatever was going on. */
  start(id) {
    this.actors = [];
    this.bus = null;
    this.current = id;
    this.script = this[id]();
    this.script.next();
  }

  // --- Reactions to water ---------------------------------------------------

  /**
   * Water lands at x, y (y measured down from the building line). Returns the
   * person it hit, or null. Someone who is still reacting just gets wetter.
   */
  splash(x, y) {
    const actor = [...this.actors].sort((a, b) => b.y - a.y).find((a) => (
      Math.abs(x - a.x) <= BODY.halfWidth && y <= a.y + 1 && y >= a.y - BODY.height
    ));
    if (!actor) return null;
    if (this.#canReact(actor)) this.#react(actor);
    return actor;
  }

  #canReact({ reaction, animation }) {
    return !reaction && animation !== 'board';
  }

  #react(actor) {
    const isWalking = ['walk', 'run'].includes(actor.animation);
    const options = REACTIONS.filter((r) => r.id !== this.lastReaction && (isWalking || !r.walking));
    const reaction = this.random.weighted(options, (r) => r.weight);
    this.lastReaction = reaction.id;
    actor.reaction = { ...reaction, age: 0, isWet: true };

    const friend = this.actors.find((a) => a !== actor && Math.abs(a.x - actor.x) <= FRIEND_DISTANCE);
    if (!friend || !reaction.friend || !this.#canReact(friend)) return;
    // The same duration keeps the two together.
    const { stops, durationMs } = reaction;
    friend.reaction = { id: reaction.friend, stops, durationMs, age: 0, isWet: false };
  }

  #updateReactions(deltaMs) {
    for (const actor of this.actors) {
      if (!actor.reaction) continue;
      actor.reaction.age += deltaMs;
      if (actor.reaction.age >= actor.reaction.durationMs) actor.reaction = null;
    }
  }

  #finish() {
    const { delayMs, quietChance, quietFactor } = this.config;
    this.actors = [];
    this.bus = null;
    this.current = null;
    this.script = null;
    this.waitMs = this.random.range(delayMs) * (this.random.next() < quietChance ? quietFactor : 1);
  }

  // --- Events ---------------------------------------------------------------

  * kentaAlone() {
    yield* this.#stroll([this.#actor('kenta', this.#side())]);
  }

  * amanAlone() {
    yield* this.#stroll([this.#actor('aman', this.#side())]);
  }

  * together() {
    const side = this.#side();
    const [first, second] = this.random.shuffled(['aman', 'kenta']);
    const leader = this.#actor(first, side);
    if (this.random.next() < this.config.waitForFriendChance) {
      yield* this.#meetFirst(leader, second, side);
      return;
    }
    const follower = this.#actor(second, side, { behind: 20 + this.random.next() * 8, y: SIDEWALK_Y[1] });
    follower.speed = leader.speed;
    yield* this.#stroll([leader, follower]);
  }

  /** One arrives early, waits, and they go on together. */
  * #meetFirst(early, lateWho, side) {
    const spot = side * -(20 + this.random.next() * 60);
    yield* this.#all([this.#walkTo(early, spot)]);
    this.#stand(early, 'wait');
    yield* this.#pause(this.random.range([1500, 3000]));
    const late = this.#actor(lateWho, side, { y: SIDEWALK_Y[1] });
    late.speed = this.random.range(this.config.walkSpeed) * 1.25;
    early.facing = side;
    this.#stand(early, 'idle');
    yield* this.#all([this.#walkTo(late, spot + side * 22)]);
    this.#stand(late, 'idle');
    yield* this.#pause(700);
    late.speed = early.speed;
    early.facing = -side;
    yield* this.#stroll([early, late]);
  }

  * crossing() {
    yield* this.#stroll([
      this.#actor('aman', -1, { y: SIDEWALK_Y[1] }),
      this.#actor('kenta', 1),
    ]);
  }

  * busPassing() {
    const direction = this.#side();
    const bus = this.#createBus(direction);
    const speed = this.random.range(this.config.busSpeed);
    while (bus.x * direction < this.edge + BUS_LENGTH / 2) {
      this.#rollBus(bus, direction * speed * ((yield) / 1000));
    }
  }

  * catchBus() {
    const late = this.random.next() < this.config.runForBusChance;
    const side = this.#side();
    const actors = [
      this.#actor('aman', side),
      this.#actor('kenta', side, { behind: 20, y: SIDEWALK_Y[1] }),
    ];
    const spots = [BUS_STOP_X - 4, BUS_STOP_X - 26];
    if (side > 0) spots.reverse();

    if (late) {
      const bus = this.#createBus(1);
      // They hear the bus, start running, and it waits for them.
      const arrival = this.#busArrives(bus);
      yield* this.#pause(500, [arrival]);
      const speed = this.random.range(this.config.runSpeed);
      yield* this.#all([
        arrival,
        ...actors.map((actor, i) => this.#walkTo(actor, spots[i], { speed, animation: 'run' })),
      ]);
      yield* this.#board(bus, actors);
      return;
    }
    actors[1].speed = actors[0].speed;
    yield* this.#all(actors.map((actor, i) => this.#walkTo(actor, spots[i])));
    actors[0].facing = -1;
    this.#stand(actors[0], 'wait');
    this.#stand(actors[1], 'idle');
    yield* this.#pause(this.random.range([1800, 3600]));
    // The bus comes from the left, so both look that way.
    actors.forEach((actor) => { actor.facing = -1; this.#stand(actor, 'look'); });
    const bus = this.#createBus(1);
    yield* this.#busArrives(bus);
    yield* this.#board(bus, actors);
  }

  // --- Bus ------------------------------------------------------------------

  #createBus(direction) {
    this.bus = {
      x: -direction * (this.edge + BUS_LENGTH / 2),
      direction,
      wheelTurn: 0,
      door: 0,
      braking: false,
      passengers: [],
    };
    return this.bus;
  }

  #rollBus(bus, distance) {
    bus.x += distance;
    bus.wheelTurn += distance;
  }

  /** Drives in and slows down evenly until the front door is at the stop. */
  * #busArrives(bus) {
    const speed = this.random.range(this.config.busSpeed);
    const stopAt = BUS_STOP_X - FRONT_DOOR_X;
    // Distance covered while braking evenly from speed to standstill.
    const brakeDistance = (speed * BRAKE_MS) / 2000;
    while (bus.x < stopAt - brakeDistance) {
      this.#rollBus(bus, Math.min(speed * ((yield) / 1000), stopAt - brakeDistance - bus.x));
      if (stopAt - brakeDistance - bus.x < 0.01) break;
    }
    bus.braking = true;
    const from = bus.x;
    for (let t = 0; t < BRAKE_MS;) {
      t = Math.min(BRAKE_MS, t + (yield));
      const left = 1 - t / BRAKE_MS;
      this.#rollBus(bus, from + (stopAt - from) * (1 - left * left) - bus.x);
    }
  }

  * #busLeaves(bus) {
    bus.braking = false;
    const top = this.random.range(this.config.busSpeed);
    let speed = 0;
    while (bus.x < this.edge + BUS_LENGTH / 2) {
      const seconds = (yield) / 1000;
      speed = Math.min(top, speed + 55 * seconds);
      this.#rollBus(bus, speed * seconds);
    }
  }

  * #doors(bus, open) {
    for (let t = 0; t < DOOR_MS;) {
      t = Math.min(DOOR_MS, t + (yield));
      bus.door = open ? t / DOOR_MS : 1 - t / DOOR_MS;
    }
  }

  * #board(bus, actors) {
    yield* this.#pause(250);
    yield* this.#doors(bus, true);
    // Whoever stands closest gets on first.
    const queue = [...actors].sort((a, b) => Math.abs(a.x - BUS_STOP_X) - Math.abs(b.x - BUS_STOP_X));
    for (const actor of queue) {
      yield* this.#walkTo(actor, BUS_STOP_X);
      while (actor.reaction?.stops) yield;
      actor.reaction = null;
      actor.animation = 'board';
      actor.phase = 0;
      const from = actor.y;
      for (let t = 0; t < 1;) {
        const ms = yield;
        t = Math.min(1, t + ms / 750);
        actor.phase += ms / 170;
        actor.y = from + (DOOR_Y - from) * Math.min(1, t / 0.7);
        actor.fade = Math.max(0, (t - 0.65) / 0.35);
      }
      this.actors = this.actors.filter((a) => a !== actor);
      bus.passengers.push(actor.who);
    }
    yield* this.#pause(500);
    yield* this.#doors(bus, false);
    yield* this.#pause(350);
    yield* this.#busLeaves(bus);
  }

  // --- People ---------------------------------------------------------------

  /** Left or right edge of the screen, as -1 or 1. */
  #side() {
    return this.random.next() < 0.5 ? -1 : 1;
  }

  #actor(who, side, { behind = 0, y = SIDEWALK_Y[0] } = {}) {
    const actor = {
      who,
      x: side * (this.edge + behind),
      y,
      facing: -side,
      animation: 'walk',
      phase: this.random.next() * 8,
      speed: this.random.range(this.config.walkSpeed),
      fade: 0,
      /** While reacting to water: { id, age, durationMs, stops, isWet }. */
      reaction: null,
    };
    this.actors.push(actor);
    return actor;
  }

  #stand(actor, animation) {
    actor.animation = animation;
    actor.phase = 0;
  }

  /** Everyone walks on, the way they are facing, until they are out of sight. */
  * #stroll(actors) {
    yield* this.#all(actors.map((actor) => this.#walkTo(actor, actor.facing * (this.edge + 30))));
  }

  * #walkTo(actor, x, { speed = actor.speed, animation = 'walk' } = {}) {
    actor.animation = animation;
    while (Math.abs(x - actor.x) > 0.01) {
      actor.facing = Math.sign(x - actor.x);
      const ms = yield;
      if (actor.reaction?.stops) continue;
      const isFleeing = actor.reaction?.id === 'flee';
      const pace = isFleeing ? Math.max(speed, actor.speed * FLEE_SPEED) : speed;
      // One full step cycle covers this many pixels, which keeps feet from sliding.
      const stride = isFleeing || animation === 'run' ? 30 : 19;
      const step = Math.min(Math.abs(x - actor.x), pace * (ms / 1000));
      actor.x += actor.facing * step;
      actor.phase += (step / stride) * 8;
    }
  }

  // --- Script helpers -------------------------------------------------------

  /** Runs several scripts side by side until all are done. */
  * #all(scripts) {
    let running = scripts.filter((script) => !script.next(0).done);
    while (running.length > 0) {
      const ms = yield;
      running = running.filter((script) => !script.next(ms).done);
      this.#advanceStanding(ms);
    }
  }

  * #pause(duration, alongside = []) {
    let running = alongside.filter((script) => !script.next(0).done);
    for (let t = 0; t < duration;) {
      const ms = yield;
      t += ms;
      running = running.filter((script) => !script.next(ms).done);
      this.#advanceStanding(ms);
    }
  }

  #advanceStanding(ms) {
    for (const actor of this.actors) {
      if (['idle', 'wait', 'look'].includes(actor.animation)) actor.phase += ms / 400;
    }
  }
}
