import { AudioManager } from '../audio/AudioManager.js';
import { SILHOUETTES } from '../config/silhouettes.js';
import { MAX_FRAME_MS } from '../config/settings.js';
import { StreetEvents } from '../environment/StreetEvents.js';
import { AmbientScene } from '../rendering/AmbientScene.js';
import { Effects } from '../rendering/Effects.js';
import { groundLevel, windowAt } from '../rendering/layout.js';
import { Renderer } from '../rendering/Renderer.js';
import { SaveManager } from '../storage/SaveManager.js';
import { HUD } from '../ui/HUD.js';
import { MenuManager } from '../ui/MenuManager.js';
import { GameSession } from './GameSession.js';
import { GameState as S } from './GameState.js';
import { InputManager } from './InputManager.js';

const FADE_MS = 200;
/** Result screens wait a moment, so the last shot is seen and a stray click hits nothing. */
const RESULT_DELAY_MS = 850;
const WIDE_VIEW = 600;
/** The hit or miss sound starts just after the shot, in step with the splash. */
const ANSWER_DELAY_S = 0.06;
/** Browsers may send Escape to the page as well after ending the mouse capture. */
const CAPTURE_LOST_GRACE_MS = 300;
const FIREWORK_COLORS = ['#ffcb58', '#d9534f', '#9c8040', '#fff0c9'];

const IN_RUN = [S.COUNTDOWN, S.PLAYING, S.PAUSED, S.LEVEL_COMPLETE, S.GAME_OVER];

/** Connects the rules to input, drawing, menus, sound and storage, and runs the loop. */
export class Game {
  constructor({ canvas, uiRoot }) {
    this.save = new SaveManager();
    this.audio = new AudioManager(this.save.preferences);
    this.session = new GameSession();
    this.renderer = new Renderer(canvas, SILHOUETTES);
    this.effects = new Effects();
    this.hud = new HUD();
    this.street = new StreetEvents();
    this.systemReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    this.transition = null;
    this.pendingResult = null;
    this.party = null;
    this.captureLostAt = -Infinity;
    this.menuScene = new AmbientScene({
      rows: 4, cols: 4, facade: ['terracotta'], lightIntervalMs: [2500, 8000], catIntervalMs: [1200, 3000], catDurationMs: 3800, maxCats: 2,
    });

    this.menus = new MenuManager({
      root: uiRoot,
      getPreferences: () => this.save.preferences,
      actions: this.#createActions(),
    });
    this.input = new InputManager({
      canvas,
      getView: () => this.renderer.view,
      onShoot: (point) => this.#shoot(point),
      onKey: (key) => this.#handleKey(key),
      onGesture: () => this.audio.unlock(),
      onCaptureLost: () => {
        this.captureLostAt = performance.now();
        this.session.pause();
      },
    });
    this.input.setAiming(this.save.preferences);

    this.#listenToSession();
    this.#listenToBrowser();
    this.#applyMotionPreference();
    this.#applyScale();
    this.#enterState(S.MAIN_MENU);
  }

  /** Safe to call twice: only one loop can ever run. */
  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const frame = (time) => {
      const delta = Math.min(MAX_FRAME_MS, Math.max(0, time - last));
      last = time;
      this.#update(delta);
      this.#render(delta);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // --- Loop -----------------------------------------------------------------

  #update(delta) {
    this.#updateTransition(delta);
    this.session.update(delta);

    if (this.session.state !== S.PAUSED) {
      this.effects.update(delta);
      this.hud.update(delta);
      this.street.update(delta, this.renderer.view.width / 2);
    }
    if (this.pendingResult && !this.transition) {
      this.pendingResult.wait -= delta;
      if (this.pendingResult.wait <= 0) this.#showResult();
    }
    if (this.party) this.#updateParty(delta);
    else if (!IN_RUN.includes(this.session.state)) this.menuScene.update(delta);
  }

  #render(delta) {
    const { state, level } = this.session;
    const { view } = this.renderer;
    const inRun = !this.party && (IN_RUN.includes(state) || state === S.VICTORY);
    const scene = this.party ?? this.menuScene;
    this.renderer.render({
      building: inRun ? level.building : scene.building,
      facade: inRun ? level.config.facade : scene.facade,
      centreX: inRun || view.width < WIDE_VIEW ? view.width / 2 : view.width * 0.69,
      effects: this.effects,
      street: this.street,
      now: inRun ? this.session.clock.now : 0,
      blackout: state === S.PAUSED || state === S.COUNTDOWN || (inRun && this.session.isBlackout),
      powerCut: inRun && this.session.isBlackout,
      fade: this.#fadeLevel(),
      crosshair: state === S.PLAYING || this.input.isCaptured ? this.input.pointer : null,
      drawOverlay: inRun
        ? (ctx) => {
          this.hud.draw(ctx, view, this.session);
          if (state === S.COUNTDOWN) this.hud.drawCountdown(ctx, view, this.session);
        }
        : null,
    }, delta);
  }

  /** Fades to black, runs the action, then fades back in. Repeat clicks change nothing. */
  #fadeTo(action) {
    if (this.transition?.action) return;
    this.menus.hide();
    // A click while the last fade is still clearing continues from that darkness.
    this.transition = { action, elapsed: this.#fadeLevel() * FADE_MS };
  }

  #updateTransition(delta) {
    const { transition } = this;
    if (!transition) return;
    transition.elapsed += delta;
    if (transition.action && transition.elapsed >= FADE_MS) {
      const { action } = transition;
      transition.action = null;
      action();
    }
    if (transition.elapsed >= FADE_MS * 2) this.transition = null;
  }

  #fadeLevel() {
    if (!this.transition) return 0;
    return Math.max(0, 1 - Math.abs(this.transition.elapsed / FADE_MS - 1));
  }

  // --- Player actions -------------------------------------------------------

  #createActions() {
    return {
      play: () => {
        this.input.capture();
        this.#fadeTo(() => {
          this.#recordScore();
          this.street.reset();
          this.audio.stopAll();
          this.audio.play('gameStart');
          this.session.startNewGame(this.save.preferences.difficulty);
        });
      },
      nextLevel: () => {
        this.input.capture();
        this.#fadeTo(() => this.session.startNextLevel());
      },
      menu: () => this.#goToMenu(),
      howTo: () => this.session.openHowToPlay(),
      settings: () => this.session.openSettings(),
      pause: () => this.session.pause(),
      resume: () => this.#resume(),
      setPreferences: (changes) => this.#setPreferences(changes),
      navigate: () => this.audio.play('navigate'),
      select: () => this.audio.play('select'),
    };
  }

  #goToMenu() {
    // Sub-menus share the menu's backdrop, so they switch without a fade.
    if (this.session.machine.is(S.HOW_TO_PLAY, S.SETTINGS)) {
      this.session.goToMenu();
      return;
    }
    this.#fadeTo(() => {
      this.#recordScore();
      this.street.reset();
      this.audio.stopAll();
      this.session.goToMenu();
    });
  }

  #resume() {
    this.input.capture();
    this.session.resume();
  }

  #shoot(point) {
    if (this.session.state !== S.PLAYING || this.transition?.action) return;
    // Captures the mouse again if the browser had let go of it.
    this.input.capture();
    if (this.session.isBlackout) return;
    const { view } = this.renderer;
    const layout = this.#runLayout();
    const windowId = windowAt(layout, point.x, point.y);
    this.lastShot = point;
    this.effects.shot(point.x, point.y, {
      muzzle: { x: view.width / 2 + (point.x - view.width / 2) * 0.4, y: view.height },
      frame: layout.windows[windowId],
    });
    this.session.shoot(windowId);
    this.street.splash(point.x - view.width / 2, point.y - groundLevel(view));
  }

  #runLayout() {
    const { building, config } = this.session.level;
    return this.renderer.layoutFor(building, this.renderer.view.width / 2, config.facade);
  }

  #handleKey(key) {
    if (this.transition?.action) return;
    const { state } = this.session;
    if (key === 'Escape' || key.toLowerCase() === 'p') {
      if (key === 'Escape' && performance.now() - this.captureLostAt < CAPTURE_LOST_GRACE_MS) return;
      if (state === S.PAUSED) this.#resume();
      else if (state === S.PLAYING || state === S.COUNTDOWN) this.session.pause();
      else if (key === 'Escape' && (state === S.HOW_TO_PLAY || state === S.SETTINGS)) this.session.goToMenu();
    } else if (key.toLowerCase() === 'm') {
      this.#setPreferences({ muted: !this.save.preferences.muted });
    }
  }

  #setPreferences(changes) {
    this.audio.setPreferences(this.save.updatePreferences(changes));
    this.input.setAiming(this.save.preferences);
    this.menus.refreshPreferences();
    this.#applyMotionPreference();
  }

  // --- Reactions to the rules -----------------------------------------------

  #listenToSession() {
    const { session, effects, hud, audio } = this;
    const frameOf = (window) => this.#runLayout().windows[window.id];

    session.on('state', ({ state }) => this.#enterState(state));
    session.on('countdown', ({ count }) => audio.play(count > 0 ? 'countdown' : 'go'));
    session.on('hit', ({ window, target, points, multiplier, reachedNewTier }) => {
      audio.play('hit', { delay: ANSWER_DELAY_S });
      const { golden } = SILHOUETTES[target.type];
      effects.hit(frameOf(window), this.lastShot, { points, multiplier, golden });
      this.street.comment(true);
      if (reachedNewTier) {
        audio.play('combo');
        hud.announce(`COMBO ×${multiplier}`);
      }
    });
    session.on('incorrect', ({ window }) => {
      audio.play('miss', { delay: ANSWER_DELAY_S });
      effects.incorrect(frameOf(window));
      this.street.comment(false);
    });
    session.on('missed', ({ window }) => {
      audio.play('miss');
      effects.missed(frameOf(window));
      this.street.comment(false);
    });
    session.on('lifeLost', () => hud.loseHeart());
    session.on('blackout', ({ active }) => { if (active) hud.announce('POWER CUT!'); });
  }

  #enterState(state) {
    const isResult = [S.LEVEL_COMPLETE, S.GAME_OVER, S.VICTORY].includes(state);
    this.menus.setPauseVisible(state === S.PLAYING || state === S.COUNTDOWN);
    document.body.classList.toggle('playing', state === S.PLAYING);
    if (state !== S.PLAYING && state !== S.COUNTDOWN) this.input.release();
    this.pendingResult = null;

    if (isResult) {
      this.menus.hide();
      const stats = this.session.score.snapshot();
      const isRecord = state === S.LEVEL_COMPLETE ? false : this.#recordScore();
      this.pendingResult = { state, wait: RESULT_DELAY_MS, stats, isRecord };
      return;
    }
    // A countdown at zero is a new level or a restart, not a resumed pause.
    const isFreshCountdown = state === S.COUNTDOWN && this.session.countdownElapsed === 0;
    if (isFreshCountdown || state === S.MAIN_MENU) this.#clearRunVisuals();
    this.menus.show(state, { highScores: this.save.highScores });
  }

  #clearRunVisuals() {
    this.party = null;
    this.effects.clear();
    this.hud.reset();
  }

  #showResult() {
    const { state, stats, isRecord } = this.pendingResult;
    this.pendingResult = null;
    const show = () => this.menus.show(state, {
      stats,
      isRecord,
      levelNumber: this.session.level.number,
      levelName: this.session.level.config.name,
      difficulty: this.session.difficulty,
    });
    if (state === S.VICTORY) {
      this.#fadeTo(() => {
        this.#startParty();
        this.audio.play('win');
        show();
      });
      return;
    }
    this.audio.play(state === S.GAME_OVER ? 'lose' : 'win');
    show();
  }

  #recordScore() {
    return this.save.submitScore(this.session.score.score, this.session.difficulty);
  }

  // --- Victory celebration --------------------------------------------------

  #startParty() {
    const calm = this.effects.reduceMotion;
    this.effects.clear();
    this.party = new AmbientScene({
      rows: 5,
      cols: 5,
      facade: this.session.level.config.facade,
      lightIntervalMs: calm ? [3000, 8000] : [900, 2600],
      catIntervalMs: calm ? [600, 1200] : [90, 260],
      catDurationMs: 4200,
      maxCats: 13,
    });
    this.nextFireworkIn = 0;
  }

  #updateParty(delta) {
    this.party.update(delta);
    if (this.effects.reduceMotion) return;
    this.nextFireworkIn -= delta;
    if (this.nextFireworkIn > 0) return;
    const { width } = this.renderer.view;
    const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    this.effects.firework(width * (0.05 + Math.random() * 0.9), 25 + Math.random() * 70, color);
    this.nextFireworkIn = 350 + Math.random() * 500;
  }

  // --- Browser --------------------------------------------------------------

  #listenToBrowser() {
    window.addEventListener('resize', () => {
      const before = this.renderer.view;
      this.renderer.resize();
      this.input.rescale(before, this.renderer.view);
      this.#applyScale();
    });
    // Nobody should lose a life because of another tab or window.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.session.pause();
    });
    window.addEventListener('blur', () => this.session.pause());
    window.addEventListener('pagehide', () => this.#recordScore());
    this.systemReduceMotion.addEventListener('change', () => this.#applyMotionPreference());
  }

  #applyMotionPreference() {
    const reduce = this.save.preferences.reduceMotion || this.systemReduceMotion.matches;
    this.renderer.reduceMotion = reduce;
    this.effects.reduceMotion = reduce;
    this.hud.reduceMotion = reduce;
    document.body.classList.toggle('reduce-motion', reduce);
  }

  /** --u is one scene pixel. --m is one menu pixel, kept large enough to read. */
  #applyScale() {
    const { cssScale, width } = this.renderer.view;
    document.documentElement.style.setProperty('--u', `${cssScale}px`);
    document.documentElement.style.setProperty('--m', `${Math.max(1.25, cssScale)}px`);
    document.body.classList.toggle('wide', width >= WIDE_VIEW);
  }
}
