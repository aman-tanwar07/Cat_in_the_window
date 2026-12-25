import { PALETTE as P } from '../config/palette.js';
import { rect } from './PixelArt.js';
import { drawText } from './PixelFont.js';

/** Short-lived visuals. They hold no game state and never affect the rules. */
export class Effects {
  constructor() {
    this.reduceMotion = false;
    this.clear();
  }

  clear() {
    this.items = [];
    this.recoil = 0;
    this.errorFlash = 0;
  }

  update(deltaMs) {
    this.recoil = Math.max(0, this.recoil - deltaMs / 160);
    this.errorFlash = Math.max(0, this.errorFlash - deltaMs / 320);
    for (const item of this.items) item.age += deltaMs;
    this.items = this.items.filter((item) => item.age < item.life);
  }

  draw(ctx) {
    for (const item of this.items) {
      if (item.age >= 0) item.draw(ctx, item.age / item.life, item.age);
    }
  }

  #add(life, draw, delay = 0) {
    this.items.push({ age: -delay, life, draw });
  }

  shot(x, y) {
    this.recoil = 1;
    this.#add(130, (ctx, t) => {
      const near = 3 + t * 6;
      const length = 5 * (1 - t) + 1;
      for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        for (let i = 0; i < length; i += 1) {
          rect(ctx, t < 0.5 ? P.cream : P.amber, x + dx * (near + i), y + dy * (near + i), 1, 1);
        }
      }
    });
  }

  hit(frame, x, y, points, multiplier) {
    this.#frameFlash(frame, P.cream, 170);
    this.#burst(x, y, [P.cream, P.gold, P.silhouette], 12);
    this.floatText(`+${points}`, frame, multiplier > 1 ? P.gold : P.cream);
  }

  incorrect(frame) {
    this.errorFlash = 1;
    this.#frameFlash(frame, P.red, 380);
    const { x, y, width, height } = frame;
    this.#add(380, (ctx, t) => {
      if (t > 0.75) return;
      for (let i = -6; i <= 6; i += 1) {
        const cx = x + width / 2 + i - 1;
        rect(ctx, P.red, cx, y + height / 2 + i, 3, 1);
        rect(ctx, P.red, cx, y + height / 2 - i, 3, 1);
      }
    });
  }

  missed(frame) {
    this.errorFlash = 0.7;
    this.#frameFlash(frame, P.redDark, 420);
    this.floatText('MISSED', frame, '#ff8f7d');
  }

  floatText(text, frame, color) {
    const rise = this.reduceMotion ? 0 : 9;
    this.#add(650, (ctx, t) => {
      ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      // Above the window and outlined, so it reads against brick and lit glass
      // and is not hidden by the crosshair.
      const x = frame.x + frame.width / 2;
      const y = frame.y - 5 - rise * t;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) {
        drawText(ctx, text, x + dx, y + dy, { color: P.ink, align: 'center' });
      }
      drawText(ctx, text, x, y, { color, align: 'center' });
      ctx.globalAlpha = 1;
    });
  }

  firework(x, y, color) {
    const count = 22;
    this.#add(1100, (ctx, t) => {
      ctx.globalAlpha = 1 - t;
      const radius = 34 * (1 - (1 - t) ** 3);
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2;
        const reach = radius * (i % 2 ? 1 : 0.62);
        rect(ctx, i % 3 ? color : P.cream, x + Math.cos(angle) * reach,
          y + Math.sin(angle) * reach + 14 * t * t, 2, 2);
      }
      ctx.globalAlpha = 1;
    });
  }

  #frameFlash({ x, y, width, height }, color, life) {
    this.#add(life, (ctx, t) => {
      ctx.globalAlpha = 1 - t;
      rect(ctx, color, x - 1, y - 1, width + 2, 2);
      rect(ctx, color, x - 1, y + height - 1, width + 2, 2);
      rect(ctx, color, x - 1, y - 1, 2, height + 2);
      rect(ctx, color, x + width - 1, y - 1, 2, height + 2);
      ctx.globalAlpha = 1;
    });
  }

  #burst(x, y, colors, count) {
    if (this.reduceMotion) return;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 12 + Math.random() * 14;
      const size = i % 3 === 0 ? 2 : 1;
      this.#add(320, (ctx, t) => {
        const reach = 3 + speed * (1 - (1 - t) ** 2);
        rect(ctx, colors[i % colors.length], x + Math.cos(angle) * reach,
          y + Math.sin(angle) * reach + 6 * t * t, size, size);
      });
    }
  }
}
