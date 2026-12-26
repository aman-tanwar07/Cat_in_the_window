import { DIFFICULTIES } from '../config/difficulty.js';
import { PALETTE as P } from '../config/palette.js';
import { DEFAULT_PREFERENCES, SENSITIVITY } from '../config/settings.js';
import { GameState } from '../core/GameState.js';
import { FRAME_SIZE } from '../rendering/layout.js';
import { createLayer } from '../rendering/PixelArt.js';
import { getIcon } from '../rendering/sprites.js';
import { drawWindow, drawWindowSurround } from '../rendering/WindowArt.js';
import { el, pixelText, sized } from './dom.js';

const times = (value) => `${value.toFixed(2)}×`;
const percent = (value) => `${Math.round(value * 100)}%`;

/**
 * HTML menus over the canvas. Real buttons bring keyboard and screen-reader
 * support, and keep menu clicks away from the shooting input.
 *
 * actions: play, nextLevel, resume, menu, howTo, settings, pause,
 *          setPreferences(changes), navigate (sound), select (sound)
 */
export class MenuManager {
  constructor({ root, actions, getPreferences }) {
    this.actions = actions;
    this.getPreferences = getPreferences;
    /** Controls on the current screen that show a preference. */
    this.controls = [];
    this.screen = el('div', { className: 'screen' });
    this.pauseButton = this.#iconButton('Pause game', actions.pause);
    this.pauseButton.append(sized(getIcon('pause'), 11, 10));
    this.soundButton = this.#iconButton('Mute sound', () => {
      actions.setPreferences({ muted: !this.getPreferences().muted });
    });
    root.append(
      this.screen,
      el('div', { className: 'corner' }, this.pauseButton, this.soundButton),
    );
    this.refreshPreferences();
  }

  hide() {
    this.controls = [];
    this.screen.replaceChildren();
    this.screen.className = 'screen';
  }

  setPauseVisible(visible) {
    this.pauseButton.style.visibility = visible ? 'visible' : 'hidden';
  }

  show(state, data = {}) {
    const build = {
      [GameState.MAIN_MENU]: () => this.#mainMenu(data),
      [GameState.HOW_TO_PLAY]: () => this.#howToPlay(),
      [GameState.SETTINGS]: () => this.#settings(),
      [GameState.PAUSED]: () => this.#paused(),
      [GameState.LEVEL_COMPLETE]: () => this.#levelComplete(data),
      [GameState.GAME_OVER]: () => this.#gameOver(data),
      [GameState.VICTORY]: () => this.#victory(data),
    }[state];
    this.hide();
    if (!build) return;
    this.screen.classList.add('open', `screen-${state.toLowerCase().replaceAll('_', '-')}`);
    this.screen.append(build());
    // The first control takes focus so the keyboard works at once, silently.
    this.silentFocus = true;
    (this.screen.querySelector('.primary') ?? this.screen.querySelector('button, input'))
      ?.focus({ preventScroll: true });
    this.silentFocus = false;
  }

  refreshPreferences() {
    const { muted, volume } = this.getPreferences();
    const silent = muted || volume === 0;
    this.soundButton.replaceChildren(sized(cloneCanvas(getIcon(silent ? 'soundOff' : 'soundOn')), 11, 10));
    this.soundButton.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute sound');
    for (const control of this.controls) control.sync();
  }

  // --- Screens --------------------------------------------------------------

  #mainMenu({ highScores }) {
    return el('div', { className: 'main-menu' },
      el('h1', { className: 'title', attrs: { 'aria-label': 'Cat in the Window' } },
        pixelText('CAT', { scale: 8, color: P.gold, shadow: '#7d3222' }),
        pixelText('IN THE', { scale: 4, color: P.cream, shadow: '#3f3427' }),
        pixelText('WINDOW', { scale: 4, color: P.cream, shadow: '#3f3427' })),
      this.#difficultyPicker(highScores),
      el('div', { className: 'stack' },
        this.#startButton('Play', 'primary'),
        el('div', { className: 'row' },
          this.#button('How to play', this.actions.howTo),
          this.#button('Settings', this.actions.settings))));
  }

  /** The choice is saved at once and takes effect with the next new game. */
  #difficultyPicker(highScores) {
    const buttons = Object.entries(DIFFICULTIES).map(([id, { label }]) => {
      const button = el('button', {
        className: 'button choice',
        attrs: { type: 'button', role: 'radio', 'aria-label': label },
        on: { ...this.#sounds(), click: () => {
          this.actions.setPreferences({ difficulty: id });
          this.actions.select();
        } },
      }, pixelText(label));
      return [id, button];
    });
    const details = el('div', { className: 'difficulty-details', attrs: { 'aria-live': 'polite' } });
    this.controls.push({
      sync: () => {
        const { difficulty } = this.getPreferences();
        for (const [id, button] of buttons) button.setAttribute('aria-checked', String(id === difficulty));
        details.replaceChildren(
          pixelText(DIFFICULTIES[difficulty].description, { color: '#d8d2bd' }),
          pixelText(`Best ${highScores[difficulty]}`, { color: P.amber }),
        );
      },
    });
    this.controls.at(-1).sync();
    return el('div', { className: 'difficulty' },
      el('div', { className: 'choices', attrs: { role: 'radiogroup', 'aria-label': 'Difficulty' } },
        ...buttons.map(([, button]) => button)),
      details);
  }

  #howToPlay() {
    const examples = [
      [{ lightLevel: 1, silhouette: 'cat' }, 'Cat', 'Shoot!', P.gold],
      [{ lightLevel: 1, silhouette: 'cat', golden: true, sparkle: 100 }, 'Golden', '+300', P.gold],
      [{ lightLevel: 1, silhouette: 'dog' }, 'Others', "Don't shoot", '#ff8f7d'],
      [{ lightLevel: 1 }, 'Empty', "Don't shoot", '#ff8f7d'],
      [{ lightLevel: 0 }, 'Dark', "Don't shoot", '#ff8f7d'],
    ].map(([look, name, advice, color]) => el('div', { className: 'example' },
      windowPicture(look), pixelText(name), pixelText(advice, { color })));
    const rules = [
      'Splash cats with water before they disappear.',
      'A wrong window or an escaped cat costs one life.',
      'Golden cats and other animals appear on Hard and Expert. They may leave for free.',
      'Three lives must last five levels.',
      'Combo of 5 pays ×2, 10 pays ×3.',
    ].map((rule) => pixelText(rule, { tag: 'li' }));
    const panel = this.#panel('How to play',
      el('div', { className: 'examples' }, ...examples),
      el('ul', { className: 'rules' }, ...rules),
      this.#button('Back to menu', this.actions.menu, 'primary'));
    panel.classList.add('wide-panel');
    return panel;
  }

  #settings() {
    return this.#panel('Settings',
      ...this.#audioControls(),
      this.#toggle('Reduce motion', () => this.getPreferences().reduceMotion,
        (reduceMotion) => this.actions.setPreferences({ reduceMotion })),
      ...this.#aimControls(),
      this.#button('Back to menu', this.actions.menu, 'primary'));
  }

  #paused() {
    return this.#panel('Paused',
      el('div', { className: 'stack' },
        this.#button('Resume', this.actions.resume, 'primary'),
        el('div', { className: 'row' },
          this.#startButton('Restart'),
          this.#button('Main menu', this.actions.menu))),
      ...this.#audioControls(),
      ...this.#aimControls());
  }

  #levelComplete({ stats, levelNumber, levelName }) {
    return this.#panel('Level complete',
      pixelText(`${levelNumber}: ${levelName}`, { color: P.amber }),
      statList([
        ['Score', stats.score],
        ['Accuracy', percent(stats.accuracy)],
        ['Cats caught', percent(stats.captureRate)],
        ['Lives left', stats.lives],
      ]),
      this.#button('Next level', this.actions.nextLevel, 'primary'));
  }

  #gameOver({ stats, isRecord, difficulty }) {
    return this.#panel('Game over', isRecord && newRecord(), finalStats(stats, difficulty), this.#endButtons());
  }

  #victory({ stats, isRecord, difficulty }) {
    return this.#panel('You did it!',
      pixelText('Every cat on the block, spotted.', { color: P.amber }),
      isRecord && newRecord(), finalStats(stats, difficulty), this.#endButtons());
  }

  // --- Parts ----------------------------------------------------------------

  #endButtons() {
    return el('div', { className: 'row' },
      this.#startButton('Play again', 'primary'),
      this.#button('Main menu', this.actions.menu));
  }

  #panel(title, ...content) {
    return el('div', { className: 'panel', attrs: { role: 'dialog', 'aria-label': title } },
      pixelText(title, { scale: 2, color: P.gold, shadow: '#5a3420', tag: 'h2' }), ...content);
  }

  #sounds() {
    return {
      pointerenter: () => this.actions.navigate(),
      focus: (event) => {
        if (!this.silentFocus && event.target.matches(':focus-visible')) this.actions.navigate();
      },
    };
  }

  #button(label, onClick, variant = '') {
    return this.#plainButton(label, () => { this.actions.select(); onClick(); }, variant);
  }

  /** Starting a game has its own sound, so this button makes none. */
  #startButton(label, variant) {
    return this.#plainButton(label, this.actions.play, variant);
  }

  #plainButton(label, onClick, variant = '') {
    return el('button', {
      className: `button ${variant}`,
      attrs: { type: 'button' },
      on: { ...this.#sounds(), click: onClick },
    }, pixelText(label));
  }

  #iconButton(label, onClick) {
    return el('button', {
      className: 'icon-button',
      attrs: { type: 'button', 'aria-label': label },
      on: { click: (event) => { event.currentTarget.blur(); this.actions.select(); onClick(); } },
    });
  }

  #toggle(label, isOn, onChange, [on, off] = ['On', 'Off']) {
    const state = el('span', { className: 'toggle-state' });
    const button = el('button', {
      className: 'button toggle',
      attrs: { type: 'button', role: 'switch', 'aria-label': label },
      on: { ...this.#sounds(), click: () => { onChange(!isOn()); this.actions.select(); } },
    }, pixelText(label), state);
    const sync = () => {
      button.setAttribute('aria-checked', String(isOn()));
      state.replaceChildren(pixelText(isOn() ? on : off, { color: isOn() ? P.gold : P.muted }));
    };
    this.controls.push({ sync });
    sync();
    return button;
  }

  #slider(label, { min, max, step, read, write, format }) {
    const value = el('span', { className: 'slider-value' });
    const slider = el('input', {
      attrs: { type: 'range', min, max, step, 'aria-label': label },
      on: { input: () => write(slider.valueAsNumber), change: () => this.actions.select() },
    });
    const sync = () => {
      const current = read();
      slider.value = current;
      slider.setAttribute('aria-valuetext', format(current));
      slider.style.setProperty('--fill', percent((current - min) / (max - min)));
      value.replaceChildren(pixelText(format(current)));
    };
    this.controls.push({ sync });
    sync();
    const row = el('label', { className: 'slider' }, pixelText(label), slider, value);
    row.input = slider;
    return row;
  }

  #audioControls() {
    const { setPreferences } = this.actions;
    return [
      this.#toggle('Sound', () => !this.getPreferences().muted, (on) => setPreferences({ muted: !on })),
      this.#slider('Volume', {
        min: 0, max: 1, step: 0.05, format: percent,
        read: () => this.getPreferences().volume,
        write: (volume) => setPreferences({ volume, muted: false }),
      }),
    ];
  }

  /** Sensitivity only applies to the captured mouse, so it is off for direct aiming. */
  #aimControls() {
    const { setPreferences } = this.actions;
    const isAdjustable = () => this.getPreferences().aimMode === 'sensitivity';
    const slider = this.#slider('Sensitivity', {
      ...SENSITIVITY, format: times,
      read: () => this.getPreferences().sensitivity,
      write: (sensitivity) => setPreferences({ sensitivity }),
    });
    const reset = this.#button('Reset to default',
      () => setPreferences({ sensitivity: DEFAULT_PREFERENCES.sensitivity }), 'small');
    const details = el('div', { className: 'aim-details' }, slider, reset);
    const sync = () => {
      const enabled = isAdjustable();
      details.classList.toggle('disabled', !enabled);
      slider.input.disabled = !enabled;
      reset.disabled = !enabled;
    };
    this.controls.push({ sync });
    sync();
    return [
      this.#toggle('Aiming', isAdjustable,
        (on) => setPreferences({ aimMode: on ? 'sensitivity' : 'direct' }), ['Adjustable', 'Direct mouse']),
      details,
    ];
  }
}

function newRecord() {
  return pixelText('New high score!', { color: P.gold, className: 'record' });
}

function finalStats(stats, difficulty) {
  return statList([
    ['Difficulty', DIFFICULTIES[difficulty].label],
    ['Final score', stats.score],
    ['Highest level', stats.highestLevel],
    ['Cats hit', stats.hits],
    ['Cats missed', stats.missedTargets],
    ['Accuracy', percent(stats.accuracy)],
    ['Best combo', stats.highestCombo],
  ]);
}

function statList(rows) {
  return el('dl', { className: 'stats' }, ...rows.flatMap(([label, value]) => [
    pixelText(label, { color: '#b8b4a4', tag: 'dt' }),
    pixelText(String(value), { tag: 'dd' }),
  ]));
}

/** The How to Play pictures use the game's own window artwork. */
function windowPicture(look) {
  const margin = 5;
  const size = FRAME_SIZE + margin * 2;
  const { canvas, ctx } = createLayer(size, size);
  drawWindowSurround(ctx, { x: margin, y: margin });
  drawWindow(ctx, { x: margin, y: margin }, look);
  canvas.className = 'pixelated';
  return sized(canvas, size, size);
}

function cloneCanvas(source) {
  const { canvas, ctx } = createLayer(source.width, source.height);
  ctx.drawImage(source, 0, 0);
  canvas.className = 'pixelated';
  return canvas;
}
