import { DEFAULT_DIFFICULTY, MECHANICS } from '../config/difficulty.js';
import { LEVELS } from '../config/levels.js';
import { SILHOUETTES } from '../config/silhouettes.js';
import { COUNTDOWN, RULES } from '../config/settings.js';
import { LevelManager } from '../gameplay/LevelManager.js';
import { ScoreManager } from '../gameplay/ScoreManager.js';
import { TargetStatus } from '../gameplay/Target.js';
import { Emitter } from './Emitter.js';
import { GameClock } from './GameClock.js';
import { GameState, StateMachine } from './GameState.js';
import { Random } from './Random.js';

/**
 * The complete rules of the game, with no knowledge of Canvas, DOM or audio.
 *
 * Events: state, countdown, spawn, move, hit, incorrect, missed, lifeLost,
 * blackout. The caller drives it with update(deltaMs) and shoot(windowId).
 */
export class GameSession extends Emitter {
  constructor({ levels = LEVELS, silhouettes = SILHOUETTES, randomSource } = {}) {
    super();
    this.silhouettes = silhouettes;
    this.clock = new GameClock();
    this.score = new ScoreManager();
    this.level = new LevelManager({
      levels, silhouettes, random: new Random(randomSource), difficulty: DEFAULT_DIFFICULTY,
    });
    this.machine = new StateMachine((change) => this.emit('state', change));
    this.countdownElapsed = 0;
    this.pausedFrom = null;
  }

  get state() {
    return this.machine.current;
  }

  /** Fixed for a whole run; it can only change by starting a new game. */
  get difficulty() {
    return this.level.difficulty;
  }

  get isBlackout() {
    return this.level.blackout.isActive;
  }

  // --- Navigation -----------------------------------------------------------

  openHowToPlay() {
    return this.machine.go(GameState.HOW_TO_PLAY);
  }

  openSettings() {
    return this.machine.go(GameState.SETTINGS);
  }

  goToMenu() {
    return this.machine.go(GameState.MAIN_MENU);
  }

  /** Starts, or restarts, a run from level one with everything cleared. */
  startNewGame(difficulty = this.difficulty) {
    if (!this.machine.can(GameState.COUNTDOWN)) return false;
    this.score.reset();
    return this.#beginLevel(0, difficulty);
  }

  startNextLevel() {
    if (!this.machine.is(GameState.LEVEL_COMPLETE)) return false;
    return this.#beginLevel(this.level.index + 1, this.difficulty);
  }

  pause() {
    if (!this.machine.is(GameState.PLAYING, GameState.COUNTDOWN)) return false;
    this.pausedFrom = this.state;
    return this.machine.go(GameState.PAUSED);
  }

  resume() {
    if (!this.machine.is(GameState.PAUSED)) return false;
    return this.machine.go(this.pausedFrom);
  }

  #beginLevel(index, difficulty) {
    this.clock.reset();
    this.level.load(index, difficulty);
    this.score.highestLevel = Math.max(this.score.highestLevel, this.level.number);
    this.countdownElapsed = 0;
    this.pausedFrom = null;
    this.machine.go(GameState.COUNTDOWN);
    this.emit('countdown', { count: this.countdownNumber });
    return true;
  }

  get countdownNumber() {
    return COUNTDOWN.steps - Math.floor(this.countdownElapsed / COUNTDOWN.stepMs);
  }

  // --- Simulation -----------------------------------------------------------

  update(deltaMs) {
    if (this.machine.is(GameState.COUNTDOWN)) this.#updateCountdown(deltaMs);
    else if (this.machine.is(GameState.PLAYING)) this.#updatePlaying(deltaMs);
  }

  #updateCountdown(deltaMs) {
    const before = this.countdownNumber;
    this.countdownElapsed += deltaMs;
    const count = this.countdownNumber;
    if (count <= 0) {
      this.machine.go(GameState.PLAYING);
      this.emit('countdown', { count: 0 });
    } else if (count !== before) {
      this.emit('countdown', { count });
    }
  }

  #updatePlaying(deltaMs) {
    const { building, lighting, spawner, extras, movement, blackout } = this.level;
    if (blackout.isActive) {
      // The game clock stands still, which freezes every cat, light and spawn.
      if (blackout.update(deltaMs)) this.#endBlackout();
      return;
    }
    this.clock.advance(deltaMs);
    const { now } = this.clock;

    for (const target of building.activeTargets) {
      if (now >= target.expiresAt) this.#expire(target);
      // Losing the last life ends the run at once: nothing else may resolve.
      if (!this.machine.is(GameState.PLAYING)) return;
    }

    lighting.update(now);
    for (const target of movement.update(now)) this.emit('move', { target });
    const spawned = spawner.update(now);
    if (spawned) this.emit('spawn', { target: spawned });
    // Nothing optional arrives once the last required cat is out.
    if (!spawner.isFinished) {
      for (const target of extras.update(now)) this.emit('spawn', { target });
      if (blackout.tryStart(spawner.spawnedCount)) this.emit('blackout', { active: true });
    }
  }

  #endBlackout() {
    for (const target of this.level.building.activeTargets) {
      target.expiresAt += MECHANICS.blackoutGraceMs;
    }
    this.emit('blackout', { active: false });
  }

  /**
   * Fires at a window and returns what happened: 'hit', 'incorrect', or
   * 'ignored' (not playing, power cut, no such window, or briefly locked).
   */
  shoot(windowId) {
    if (!this.machine.is(GameState.PLAYING) || this.isBlackout) return 'ignored';
    const window = this.level.building.getWindow(windowId);
    if (!window || window.isLocked(this.clock.now)) return 'ignored';

    const target = window.hasActiveTarget ? window.target : window.departing;
    if (target && this.silhouettes[target.type].shootable) {
      this.#hit(window, target);
      return 'hit';
    }
    this.score.registerIncorrectShot();
    this.emit('incorrect', { window, target });
    this.#afterLifeLost();
    return 'incorrect';
  }

  #hit(window, target) {
    if (!target.resolve(TargetStatus.HIT, this.clock.now)) return;
    const award = this.score.registerHit(this.silhouettes[target.type].points);
    this.#release(target, RULES.hitLockMs);
    if (target.required) this.level.outcomes.push(TargetStatus.HIT);
    this.emit('hit', { window, target, ...award });
    this.#checkLevelComplete();
  }

  #expire(target) {
    if (!target.resolve(TargetStatus.MISSED, this.clock.now)) return;
    this.#release(target, RULES.missGraceMs);
    if (target.required) this.level.outcomes.push(TargetStatus.MISSED);
    if (this.silhouettes[target.type].escapeCostsLife) {
      this.score.registerMissedTarget();
      this.emit('missed', { window: this.level.building.getWindow(target.windowId), target });
      this.#afterLifeLost();
    }
    this.#checkLevelComplete();
  }

  /** Empties a target's window after it resolved and restarts the light schedule. */
  #release(target, lockMs) {
    const { now } = this.clock;
    this.level.movement.finish(target, now, lockMs);
    const window = this.level.building.getWindow(target.windowId);
    window.clearTarget();
    window.lockUntil(now + lockMs);
    this.level.lighting.reschedule(window, now + lockMs);
  }

  #afterLifeLost() {
    this.emit('lifeLost', { lives: this.score.lives });
    if (this.score.isOutOfLives) this.machine.go(GameState.GAME_OVER);
  }

  #checkLevelComplete() {
    if (!this.machine.is(GameState.PLAYING) || !this.level.isComplete) return;
    this.machine.go(this.level.isLast ? GameState.VICTORY : GameState.LEVEL_COMPLETE);
  }
}
