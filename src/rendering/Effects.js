import { PALETTE as P } from '../config/palette.js';
import { GLASS_INSET, GLASS_SIZE } from './layout.js';
import { rect } from './PixelArt.js';
import { drawText } from './PixelFont.js';

const STREAM_MS = 170;
/** The splash starts when the head of the stream arrives. */
const SPLASH_DELAY_MS = 55;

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

  /**
   * A squirt of water from the bottom of the screen to the point aimed at. The
   * shot has already counted when this starts; the water only illustrates it.
   * frame is the window at that point, if there is one.
   */
  shot(x, y, { muzzle, frame = null }) {
    this.recoil = 1;
    this.#stream(muzzle, { x, y });
    this.#splash(x, y);
    if (frame) this.#wetGlass(frame, x, y);
  }

  #stream(from, to) {
    const drops = 64;
    this.#add(STREAM_MS, (ctx, t) => {
      const head = Math.min(1, t * 2.4);
      const tail = Math.max(0, t * 1.7 - 0.7);
      for (let i = 0; i < drops; i += 1) {
        const p = i / (drops - 1);
        if (p < tail || p > head) continue;
        const x = from.x + (to.x - from.x) * p + ((i * 7) % 4) - 2;
        const y = from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * 12;
        const size = i % 5 === 0 ? 3 : 2;
        ctx.globalAlpha = 0.85;
        rect(ctx, i % 3 ? P.water : P.waterDeep, x, y, size, size + 2);
        rect(ctx, P.waterLight, x, y, 1, size);
      }
      ctx.globalAlpha = 1;
    });
  }

  #splash(x, y) {
    this.#add(260, (ctx, t) => {
      const radius = 3 + 8 * (1 - (1 - t) ** 2);
      ctx.globalAlpha = 0.9 * (1 - t);
      for (let i = 0; i < 16; i += 1) {
        const angle = (i / 16) * Math.PI * 2;
        const size = i % 2 ? 1 : 2;
        rect(ctx, i % 4 ? P.waterLight : P.cream,
          x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, size, size);
      }
      ctx.globalAlpha = 1;
    }, SPLASH_DELAY_MS);
    if (this.reduceMotion) return;
    // Drops fly up and outward, then fall.
    for (let i = 0; i < 12; i += 1) {
      const vx = (Math.random() - 0.5) * 60;
      const vy = -14 - Math.random() * 34;
      const color = i % 3 ? P.water : P.waterLight;
      this.#add(520, (ctx, t, age) => {
        const s = age / 1000;
        ctx.globalAlpha = 1 - t * t;
        rect(ctx, color, x + vx * s, y + vy * s + 210 * s * s, 1, t > 0.4 ? 3 : 2);
        ctx.globalAlpha = 1;
      }, SPLASH_DELAY_MS);
    }
  }

  /** Water runs down the pane and dries. It stays inside the glass. */
  #wetGlass(frame, x, y) {
    const left = frame.x + GLASS_INSET;
    const top = frame.y + GLASS_INSET;
    const runs = Array.from({ length: 6 }, (_, i) => ({
      dx: (i - 2.5) * 3.6 + Math.random() * 2,
      dy: Math.random() * 5 - 2,
      length: 8 + Math.random() * 14,
    }));
    this.#add(900, (ctx, t) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, GLASS_SIZE, GLASS_SIZE);
      ctx.clip();
      const dry = 1 - t;
      ctx.globalAlpha = 0.22 * dry;
      for (let i = -5; i <= 5; i += 1) {
        const half = Math.round(Math.sqrt(30 - i * i) * 1.7);
        rect(ctx, P.water, x - half, y + i, half * 2, 1);
      }
      const flow = this.reduceMotion ? 1 : 1 - (1 - t) ** 3;
      for (const { dx, dy, length } of runs) {
        const end = y + dy + length * flow;
        ctx.globalAlpha = 0.45 * dry;
        rect(ctx, P.water, x + dx, y + dy, 1, end - y - dy);
        ctx.globalAlpha = 0.9 * dry;
        rect(ctx, P.waterLight, x + dx, end - 1, 1, 2);
      }
      ctx.restore();
    }, SPLASH_DELAY_MS);
  }

  hit(frame, { x, y }, { points, multiplier, golden = false }) {
    this.#frameFlash(frame, golden ? P.gold : P.waterLight, 220);
    this.#burst(x, y, golden ? [P.gold, P.cream, P.water] : [P.waterLight, P.water, P.cream], golden ? 18 : 12);
    this.floatText(`+${points}`, frame, multiplier > 1 || golden ? P.gold : P.cream);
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
