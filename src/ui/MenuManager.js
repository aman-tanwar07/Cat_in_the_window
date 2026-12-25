import { PALETTE as P } from '../config/palette.js';
import { GameState } from '../core/GameState.js';
import { FRAME_SIZE } from '../rendering/layout.js';
import { createLayer } from '../rendering/PixelArt.js';
import { getIcon } from '../rendering/sprites.js';
import { drawWindow, drawWindowSurround } from '../rendering/WindowArt.js';
import { el, pixelText, sized } from './dom.js';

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
    this.screen.querySelector('button, input')?.focus({ preventScroll: true });
    this.silentFocus = false;
  }

  refreshPreferences() {
    const { muted, volume } = this.getPreferences();
    const silent = muted || volume === 0;
    this.soundButton.replaceChildren(sized(cloneCanvas(getIcon(silent ? 'soundOff' : 'soundOn')), 11, 10));
    this.soundButton.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute sound');
    this.syncAudioControls?.();
  }

  // --- Screens --------------------------------------------------------------

  #mainMenu({ highScore }) {
    return el('div', { className: 'main-menu' },
      el('h1', { className: 'title', attrs: { 'aria-label': 'Cat in the Window' } },
        pixelText('CAT', { scale: 8, color: P.gold, shadow: '#7d3222' }),
        pixelText('IN THE', { scale: 4, color: P.cream, shadow: '#3f3427' }),
        pixelText('WINDOW', { scale: 4, color: P.cream, shadow: '#3f3427' })),
      el('div', { className: 'stack' },
        this.#button('Play', this.actions.play, 'primary'),
        this.#button('How to play', this.actions.howTo),
        this.#button('Settings', this.actions.settings)),
      pixelText(`Best ${highScore}`, { color: P.amber }));
  }

  #howToPlay() {
    const examples = [
      [{ lightLevel: 1, silhouette: 'cat' }, 'Cat', 'Shoot!', P.gold],
      [{ lightLevel: 1 }, 'Empty', "Don't shoot", '#ff8f7d'],
      [{ lightLevel: 0 }, 'Dark', "Don't shoot", '#ff8f7d'],
    ].map(([look, name, advice, color]) => el('div', { className: 'example' },
      windowPicture(look), pixelText(name), pixelText(advice, { color })));
    const rules = [
      'Shoot cats before they disappear.',
      'A wrong window or an escaped cat costs one life.',
      'Three lives must last five levels.',
      'Combo of 5 pays ×2, 10 pays ×3.',
    ].map((rule) => pixelText(rule, { tag: 'li' }));
    return this.#panel('How to play',
      el('div', { className: 'examples' }, ...examples),
      el('ul', { className: 'rules' }, ...rules),
      this.#button('Back to menu', this.actions.menu, 'primary'));
  }

  #settings() {
    return this.#panel('Settings',
      ...this.#audioControls(),
      this.#toggle('Reduce motion', () => this.getPreferences().reduceMotion,
        (reduceMotion) => this.actions.setPreferences({ reduceMotion })),
      this.#button('Back to menu', this.actions.menu, 'primary'));
  }

  #paused() {
    return this.#panel('Paused',
      el('div', { className: 'stack' },
        this.#button('Resume', this.actions.resume, 'primary'),
        this.#button('Restart game', this.actions.play),
        this.#button('Main menu', this.actions.menu)),
      ...this.#audioControls());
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

  #gameOver({ stats, isRecord }) {
    return this.#panel('Game over', isRecord && newRecord(), finalStats(stats), this.#endButtons());
  }

  #victory({ stats, isRecord }) {
    return this.#panel('You did it!',
      pixelText('Every cat on the block, spotted.', { color: P.amber }),
      isRecord && newRecord(), finalStats(stats), this.#endButtons());
  }

  // --- Parts ----------------------------------------------------------------

  #endButtons() {
    return el('div', { className: 'row' },
      this.#button('Play again', this.actions.play, 'primary'),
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
    return el('button', {
      className: `button ${variant}`,
      attrs: { type: 'button' },
      on: { ...this.#sounds(), click: () => { this.actions.select(); onClick(); } },
    }, pixelText(label));
  }

  #iconButton(label, onClick) {
    return el('button', {
      className: 'icon-button',
      attrs: { type: 'button', 'aria-label': label },
      on: { click: (event) => { event.currentTarget.blur(); this.actions.select(); onClick(); } },
    });
  }

  #toggle(label, isOn, onChange) {
    const state = el('span', { className: 'toggle-state' });
    const button = el('button', {
      className: 'button toggle',
      attrs: { type: 'button', role: 'switch', 'aria-label': label },
      on: { ...this.#sounds(), click: () => { onChange(!isOn()); this.actions.select(); sync(); } },
    }, pixelText(label), state);
    const sync = () => {
      button.setAttribute('aria-checked', String(isOn()));
      state.replaceChildren(pixelText(isOn() ? 'On' : 'Off', { color: isOn() ? P.gold : P.muted }));
    };
    button.sync = sync;
    sync();
    return button;
  }

  #audioControls() {
    const value = el('span', { className: 'volume-value' });
    const slider = el('input', {
      attrs: { type: 'range', min: 0, max: 100, step: 5, 'aria-label': 'Volume' },
      on: {
        input: () => this.actions.setPreferences({ volume: slider.valueAsNumber / 100, muted: false }),
        change: () => this.actions.select(),
      },
    });
    const sound = this.#toggle('Sound', () => !this.getPreferences().muted,
      (on) => this.actions.setPreferences({ muted: !on }));
    this.syncAudioControls = () => {
      const { volume } = this.getPreferences();
      slider.value = Math.round(volume * 100);
      slider.style.setProperty('--fill', percent(volume));
      value.replaceChildren(pixelText(percent(volume)));
      sound.sync();
    };
    this.syncAudioControls();
    return [sound, el('label', { className: 'volume' }, pixelText('Volume'), slider, value)];
  }
}

function newRecord() {
  return pixelText('New high score!', { color: P.gold, className: 'record' });
}

function finalStats(stats) {
  return statList([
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
