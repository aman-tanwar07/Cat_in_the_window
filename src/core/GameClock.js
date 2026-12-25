/**
 * Gameplay time in milliseconds. It only moves when advance() is called, so
 * pausing is simply not advancing it. Every deadline in the rules is compared
 * with this clock; none uses setTimeout or wall-clock time.
 */
export class GameClock {
  now = 0;

  advance(deltaMs) {
    if (deltaMs > 0) this.now += deltaMs;
  }

  reset() {
    this.now = 0;
  }
}
