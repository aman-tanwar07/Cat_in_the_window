import { clientToView } from '../rendering/layout.js';

/**
 * Mouse, touch and keyboard. Shots come only from presses on the game canvas;
 * menus and buttons are separate elements above it, so using them cannot shoot.
 */
export class InputManager {
  /** Pointer position in virtual pixels, or null while it is off the canvas. */
  pointer = null;

  constructor({ canvas, getView, onShoot, onKey, onGesture }) {
    this.canvas = canvas;
    this.getView = getView;

    canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      this.#track(event);
      onShoot(this.pointer);
    });
    window.addEventListener('pointermove', (event) => this.#track(event));
    document.addEventListener('pointerleave', () => { this.pointer = null; });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    window.addEventListener('keydown', (event) => {
      if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) onKey(event.key);
    });
    for (const type of ['pointerdown', 'pointerup', 'keydown']) {
      window.addEventListener(type, onGesture, { capture: true });
    }
  }

  #track(event) {
    this.pointer = event.target === this.canvas
      ? clientToView(event.clientX, event.clientY, this.canvas.getBoundingClientRect(), this.getView())
      : null;
  }
}
