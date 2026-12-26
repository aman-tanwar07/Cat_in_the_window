import { DEFAULT_DIFFICULTY, DIFFICULTIES } from '../config/difficulty.js';
import { AIM_MODES, DEFAULT_PREFERENCES, SENSITIVITY } from '../config/settings.js';

const KEY = 'cat-in-the-window';

/** Resolves localStorage defensively: merely reading it can throw when blocked. */
function browserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * High scores per difficulty and preferences. Without usable storage, values
 * last for the session.
 */
export class SaveManager {
  constructor(storage = browserStorage()) {
    this.storage = storage;
    const saved = this.#read();
    this.highScores = sanitiseHighScores(saved);
    this.preferences = sanitisePreferences(saved.preferences);
  }

  highScore(difficulty) {
    return this.highScores[difficulty] ?? 0;
  }

  /** Returns true when the score is a new record for that difficulty. */
  submitScore(score, difficulty) {
    if (score <= this.highScore(difficulty)) return false;
    this.highScores[difficulty] = score;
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
    const data = { highScores: this.highScores, preferences: this.preferences };
    try {
      this.storage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // Storage full or blocked: keep playing with the in-memory values.
    }
  }
}

const validScore = (value) => (Number.isFinite(value) ? Math.max(0, value) : 0);

/** Version 1 had one highScore. It was earned under today's Normal rules. */
function sanitiseHighScores({ highScore, highScores }) {
  const scores = Object.fromEntries(
    Object.keys(DIFFICULTIES).map((id) => [id, validScore(highScores?.[id])]),
  );
  scores[DEFAULT_DIFFICULTY] = Math.max(scores[DEFAULT_DIFFICULTY], validScore(highScore));
  return scores;
}

function sanitisePreferences(value) {
  const saved = value ?? {};
  const preferences = { ...DEFAULT_PREFERENCES };
  const between = (number, min, max) => Math.min(max, Math.max(min, number));
  if (Number.isFinite(saved.volume)) preferences.volume = between(saved.volume, 0, 1);
  if (typeof saved.muted === 'boolean') preferences.muted = saved.muted;
  if (typeof saved.reduceMotion === 'boolean') preferences.reduceMotion = saved.reduceMotion;
  if (Object.hasOwn(DIFFICULTIES, saved.difficulty)) preferences.difficulty = saved.difficulty;
  if (AIM_MODES.includes(saved.aimMode)) preferences.aimMode = saved.aimMode;
  if (Number.isFinite(saved.sensitivity)) {
    preferences.sensitivity = between(saved.sensitivity, SENSITIVITY.min, SENSITIVITY.max);
  }
  return preferences;
}
