/** Minimal event emitter that keeps the game rules unaware of sound and visuals. */
export class Emitter {
  #listeners = new Map();

  on(type, listener) {
    if (!this.#listeners.has(type)) this.#listeners.set(type, new Set());
    this.#listeners.get(type).add(listener);
    return () => this.#listeners.get(type).delete(listener);
  }

  emit(type, detail = {}) {
    for (const listener of this.#listeners.get(type) ?? []) listener(detail);
  }
}
