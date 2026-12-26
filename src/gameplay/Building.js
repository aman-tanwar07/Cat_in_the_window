import { Window } from './Window.js';

export class Building {
  constructor({ rows, cols }) {
    this.rows = rows;
    this.cols = cols;
    this.windows = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        this.windows.push(new Window({ id: this.windows.length, row, col }));
      }
    }
  }

  getWindow(id) {
    return this.windows[id] ?? null;
  }

  /** Windows directly left and right of the given one. */
  neighboursOf(window) {
    return this.windows.filter((w) => w.row === window.row && Math.abs(w.col - window.col) === 1);
  }

  get activeTargets() {
    return this.windows.filter((w) => w.hasActiveTarget).map((w) => w.target);
  }
}
