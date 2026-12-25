import { Building } from './Building.js';
import { LightingSystem } from './LightingSystem.js';
import { TargetSpawner } from './TargetSpawner.js';

/** Tracks the current level and builds its playfield. */
export class LevelManager {
  constructor({ levels, random }) {
    this.levels = levels;
    this.random = random;
    this.load(0);
  }

  load(index) {
    this.index = index;
    this.building = new Building(this.config);
    this.lighting = new LightingSystem({
      building: this.building,
      intervalMs: this.config.lightIntervalMs,
      random: this.random,
    });
    this.lighting.initialise(0);
    this.spawner = new TargetSpawner({
      building: this.building,
      level: this.config,
      random: this.random,
    });
    /** Outcome of each resolved target in order, for the progress display. */
    this.outcomes = [];
  }

  get config() {
    return this.levels[this.index];
  }

  get number() {
    return this.index + 1;
  }

  get isLast() {
    return this.index === this.levels.length - 1;
  }

  /** True only when every scheduled target has appeared and been resolved. */
  get isComplete() {
    return this.spawner.isFinished && this.building.activeTargets.length === 0;
  }
}
