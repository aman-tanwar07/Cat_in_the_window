import { MECHANICS } from '../config/difficulty.js';
import { Target } from './Target.js';
import { choosePose } from './TargetSpawner.js';

/**
 * Optional silhouettes: decoys and golden cats. They never count towards the
 * level's cats, its simultaneous limit or its completion.
 */
export class ExtrasSpawner {
  constructor({ building, level, random, silhouettes, picker }) {
    this.building = building;
    this.level = level;
    this.random = random;
    this.silhouettes = silhouettes;
    this.picker = picker;
    this.count = 0;
    const { decoys, golden } = level.mechanics ?? {};
    this.schedules = [
      decoys && { ...decoys, chance: 1, duration: MECHANICS.decoyDuration },
      golden && { ...golden, types: ['goldenCat'], maxActive: 1, duration: MECHANICS.goldenDuration },
    ].filter(Boolean).map((schedule) => ({ ...schedule, nextAt: random.range(schedule.intervalMs) }));
  }

  update(now) {
    const spawned = [];
    for (const schedule of this.schedules) {
      if (now < schedule.nextAt) continue;
      schedule.nextAt = now + this.random.range(schedule.intervalMs);
      const active = this.building.activeTargets.filter((t) => schedule.types.includes(t.type)).length;
      if (active >= schedule.maxActive || this.random.next() >= schedule.chance) continue;
      const window = this.picker.pick(now);
      if (window) spawned.push(this.#show(window, schedule, now));
    }
    return spawned;
  }

  #show(window, schedule, now) {
    const type = this.random.weighted(schedule.types, () => 1);
    const target = new Target({
      id: `extra-${this.count}`,
      type,
      pose: choosePose(this.silhouettes[type], this.level.mechanics.poses, this.random),
      required: false,
      windowId: window.id,
      appearedAt: now,
      durationMs: this.level.targetDurationMs * schedule.duration,
    });
    this.count += 1;
    window.showTarget(target);
    return target;
  }
}
