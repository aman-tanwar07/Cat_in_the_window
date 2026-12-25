export const GameState = Object.freeze({
  MAIN_MENU: 'MAIN_MENU',
  HOW_TO_PLAY: 'HOW_TO_PLAY',
  SETTINGS: 'SETTINGS',
  COUNTDOWN: 'COUNTDOWN',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

const S = GameState;

const ALLOWED = Object.freeze({
  [S.MAIN_MENU]: [S.HOW_TO_PLAY, S.SETTINGS, S.COUNTDOWN],
  [S.HOW_TO_PLAY]: [S.MAIN_MENU],
  [S.SETTINGS]: [S.MAIN_MENU],
  [S.COUNTDOWN]: [S.PLAYING, S.PAUSED],
  [S.PLAYING]: [S.PAUSED, S.LEVEL_COMPLETE, S.GAME_OVER, S.VICTORY],
  // A pause returns to whichever state it interrupted, restarts, or quits.
  [S.PAUSED]: [S.PLAYING, S.COUNTDOWN, S.MAIN_MENU],
  [S.LEVEL_COMPLETE]: [S.COUNTDOWN, S.MAIN_MENU],
  [S.GAME_OVER]: [S.COUNTDOWN, S.MAIN_MENU],
  [S.VICTORY]: [S.COUNTDOWN, S.MAIN_MENU],
});

export class StateMachine {
  #onChange;

  constructor(onChange = () => {}) {
    this.current = S.MAIN_MENU;
    this.#onChange = onChange;
  }

  is(...states) {
    return states.includes(this.current);
  }

  can(next) {
    return ALLOWED[this.current].includes(next);
  }

  /** Returns false and changes nothing when the transition is not allowed. */
  go(next) {
    if (!this.can(next)) return false;
    const previous = this.current;
    this.current = next;
    this.#onChange({ state: next, previous });
    return true;
  }
}
