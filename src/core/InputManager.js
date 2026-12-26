import { clientToView } from '../rendering/layout.js';

/**
 * Mouse, touch and keyboard. Shots come only from presses on the game canvas;
 * menus and buttons are separate elements above it, so using them cannot shoot.
 *
 * Direct aiming follows the system cursor. With adjustable sensitivity the
 * browser captures the mouse (pointer lock) and only its movement counts. If
 * capture is unavailable or refused, aiming stays direct, so the game is always
 * playable. Touch always aims directly.
 */
export class InputManager {
  /** Aiming point in virtual pixels, or null while it is off the canvas. */
  pointer = null;

  #aimMode = 'direct';
  #sensitivity = 1;
  #releasing = false;
  #usesTouch = false;
  #lastPoint = null;

  constructor({ canvas, getView, onShoot, onKey, onGesture, onCaptureLost }) {
    this.canvas = canvas;
    this.getView = getView;

    canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      this.#track(event);
      if (this.pointer) onShoot({ ...this.pointer });
    });
    window.addEventListener('pointermove', (event) => this.#track(event));
    document.addEventListener('pointerleave', () => { if (!this.isCaptured) this.pointer = null; });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    document.addEventListener('pointerlockchange', () => {
      if (this.isCaptured) {
        this.pointer ??= this.#lastPoint ?? { x: getView().width / 2, y: getView().height / 2 };
        return;
      }
      // Escape and switching windows end the capture without asking the game.
      if (!this.#releasing) onCaptureLost();
      this.#releasing = false;
    });

    window.addEventListener('keydown', (event) => {
      if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) onKey(event.key);
    });
    for (const type of ['pointerdown', 'pointerup', 'keydown']) {
      window.addEventListener(type, (event) => {
        if (event.pointerType) this.#usesTouch = event.pointerType === 'touch';
        onGesture();
      }, { capture: true });
    }
  }

  get isCaptured() {
    return document.pointerLockElement === this.canvas;
  }

  setAiming({ aimMode, sensitivity }) {
    this.#aimMode = aimMode;
    this.#sensitivity = sensitivity;
    if (aimMode === 'direct') this.release();
  }

  /** Captures the mouse if the player chose that. Only works during a click or key press. */
  capture() {
    if (this.#aimMode !== 'sensitivity' || this.#usesTouch || this.isCaptured) return;
    try {
      // Older browsers return nothing instead of a promise.
      Promise.resolve(this.canvas.requestPointerLock?.()).catch(() => {});
    } catch {
      // Direct aiming takes over.
    }
  }

  release() {
    if (!this.isCaptured) return;
    this.#releasing = true;
    document.exitPointerLock();
  }

  /** Keeps the aim at the same spot of the picture when the window changes size. */
  rescale(before, after) {
    for (const point of new Set([this.pointer, this.#lastPoint])) {
      if (!point) continue;
      point.x *= after.width / before.width;
      point.y *= after.height / before.height;
    }
  }

  #track(event) {
    const view = this.getView();
    if (this.isCaptured && event.pointerType !== 'touch') {
      if (event.type !== 'pointermove' || !this.pointer) return;
      const scale = this.#sensitivity / view.cssScale;
      this.pointer = {
        x: clamp(this.pointer.x + event.movementX * scale, view.width - 1),
        y: clamp(this.pointer.y + event.movementY * scale, view.height - 1),
      };
      this.#lastPoint = this.pointer;
      return;
    }
    const point = clientToView(event.clientX, event.clientY, this.canvas.getBoundingClientRect(), view);
    this.#lastPoint = point;
    this.pointer = event.target === this.canvas ? point : null;
  }
}

const clamp = (value, max) => Math.min(max, Math.max(0, value));
