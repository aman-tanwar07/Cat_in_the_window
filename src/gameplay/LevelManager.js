import { applyDifficulty } from '../config/difficulty.js';
import { Blackout } from './Blackout.js';
import { Building } from './Building.js';
import { ExtrasSpawner } from './ExtrasSpawner.js';
import { LightingSystem } from './LightingSystem.js';
import { MovementSystem } from './MovementSystem.js';
import { TargetSpawner, WindowPicker } from './TargetSpawner.js';

/** Tracks the current level and builds its playfield. */
export class LevelManager {
  constructor({ levels, silhouettes, random, difficulty }) {
    this.levels = levels;
    this.silhouettes = silhouettes;
    this.random = random;
    this.load(0, difficulty);
  }

  load(index, difficulty = this.difficulty) {
    const { random, silhouettes } = this;
    this.index = index;
    this.difficulty = difficulty;
    this.config = applyDifficulty(this.levels[index], index, difficulty);
    this.building = new Building(this.config);
    const { building, config: level } = this;
    const { flicker, curtainRatio = 0 } = level.mechanics;

    this.lighting = new LightingSystem({ building, intervalMs: level.lightIntervalMs, random, flicker });
    this.lighting.initialise(0);
    const picker = new WindowPicker({ building, random });
    this.spawner = new TargetSpawner({ building, level, random, silhouettes, picker });
    this.extras = new ExtrasSpawner({ building, level, random, silhouettes, picker });
    this.movement = new MovementSystem({ building, random });
    this.blackout = new Blackout({ level, random });
    if (curtainRatio > 0) {
      random.shuffled(building.windows)
        .slice(0, Math.round(building.windows.length * curtainRatio))
        .forEach((window) => { window.curtain = random.next() < 0.5 ? 'left' : 'right'; });
    }
    /** Outcome of each resolved required cat in order, for the progress display. */
    this.outcomes = [];
  }

  get number() {
    return this.index + 1;
  }

  get isLast() {
    return this.index === this.levels.length - 1;
  }

  /**
   * True when every required cat has appeared and been resolved. A golden cat
   * still on show may be shot first; decoys never hold a level open.
   */
  get isComplete() {
    return this.spawner.isFinished
      && this.building.activeTargets.every((t) => !this.silhouettes[t.type].shootable);
  }
}
