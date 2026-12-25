import { DEFAULT_PREFERENCES } from '../config/settings.js';

const KEY = 'cat-in-the-window';

/** Resolves localStorage defensively: merely reading it can throw when blocked. */
function browserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** High score and preferences. Without usable storage, values last for the session. */
export class SaveManager {
  constructor(storage = browserStorage()) {
    this.storage = storage;
    const saved = this.#read();
    this.highScore = Number.isFinite(saved.highScore) ? Math.max(0, saved.highScore) : 0;
    this.preferences = sanitisePreferences(saved.preferences);
  }

  /** Returns true when the score is a new record. */
  submitScore(score) {
    if (score <= this.highScore) return false;
    this.highScore = score;
    this.#write();
    return true;
  }

  updatePreferences(changes) {
    this.preferences = sanitisePreferences({ ...this.preferences, ...changes });
    this.#write();
    return this.preferences;
  }

  #read() {
    try {
      return JSON.parse(this.storage?.getItem(KEY)) ?? {};
    } catch {
      return {};
    }
  }

  #write() {
    const data = { highScore: this.highScore, preferences: this.preferences };
    try {
      this.storage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // Storage full or blocked: keep playing with the in-memory values.
    }
  }
}

function sanitisePreferences(value) {
  const saved = value ?? {};
  const { volume, muted, reduceMotion } = DEFAULT_PREFERENCES;
  return {
    volume: Number.isFinite(saved.volume) ? Math.min(1, Math.max(0, saved.volume)) : volume,
    muted: typeof saved.muted === 'boolean' ? saved.muted : muted,
    reduceMotion: typeof saved.reduceMotion === 'boolean' ? saved.reduceMotion : reduceMotion,
  };
}
