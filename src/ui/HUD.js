import { DIFFICULTIES } from '../config/difficulty.js';
import { PALETTE as P } from '../config/palette.js';
import { COUNTDOWN, RULES } from '../config/settings.js';
import { TargetStatus } from '../gameplay/Target.js';
import { SAFE_HEIGHT } from '../rendering/layout.js';
import { rect } from '../rendering/PixelArt.js';
import { drawText, textWidth } from '../rendering/PixelFont.js';
import { getHeart } from '../rendering/sprites.js';

const MAX_HALF_WIDTH = 320;
const MARGIN = 10;
const BUTTONS_WIDTH = 50;
const HEART_LOSS_MS = 600;
const NOTICE_MS = 1100;

const levelLabel = ({ number, difficulty }) => `LEVEL ${number} - ${DIFFICULTIES[difficulty].label}`;

/** In-game readouts, drawn into the pixel scene. */
export class HUD {
  constructor() {
    this.reduceMotion = false;
    this.reset();
  }

  reset() {
    this.heartLossAge = Infinity;
    this.notice = null;
  }

  loseHeart() {
    this.heartLossAge = 0;
  }

  /** A short message below the readouts. */
  announce(text) {
    this.notice = { text, age: 0 };
  }

  update(deltaMs) {
    this.heartLossAge += deltaMs;
    if (this.notice) {
      this.notice.age += deltaMs;
      if (this.notice.age > NOTICE_MS) this.notice = null;
    }
  }

  draw(ctx, view, session) {
    const stats = session.score.snapshot();
    const centre = Math.round(view.width / 2);
    const half = Math.min(MAX_HALF_WIDTH, view.width / 2 - MARGIN);
    const top = 8;
    ctx.globalAlpha = 0.45;
    rect(ctx, P.ink, 0, 0, view.width, 34);
    ctx.globalAlpha = 1;

    const left = centre - half;
    const score = String(stats.score).padStart(5, '0');
    drawText(ctx, 'SCORE', left, top, { color: P.muted });
    drawText(ctx, score, left, top + 9, { color: P.cream, scale: 2, shadow: P.ink });
    this.#drawCombo(ctx, left + textWidth(score, 2) + 10, top, stats);
    this.#drawLevel(ctx, centre, top, session.level);
    this.#drawHearts(ctx, centre + half - BUTTONS_WIDTH, top, stats.lives);
    if (this.notice) this.#drawNotice(ctx, centre);
  }

  #drawCombo(ctx, x, y, { combo, multiplier }) {
    if (combo < 2) return;
    drawText(ctx, `${combo} HITS`, x, y, { color: P.muted });
    drawText(ctx, `×${multiplier}`, x, y + 9, {
      color: multiplier > 1 ? P.gold : P.muted, scale: 2, shadow: P.ink,
    });
  }

  /** One pip per cat: gold for hit, red for missed, hollow for still to come. */
  #drawLevel(ctx, centre, y, level) {
    drawText(ctx, levelLabel(level), centre, y, { color: P.cream, align: 'center' });
    const total = level.config.totalTargets;
    const step = total > 16 ? 5 : 7;
    const size = step - 2;
    const left = Math.round(centre - (total * step - 2) / 2);
    for (let i = 0; i < total; i += 1) {
      const outcome = level.outcomes[i];
      const color = outcome === TargetStatus.HIT ? P.gold : outcome === TargetStatus.MISSED ? P.red : '#5c5a50';
      rect(ctx, color, left + i * step, y + 12, size, size + 1);
      if (!outcome) rect(ctx, P.ink, left + i * step + 1, y + 13, size - 2, size - 1);
    }
  }

  #drawHearts(ctx, right, y, lives) {
    for (let i = 0; i < RULES.startingLives; i += 1) {
      const x = right - (RULES.startingLives - i) * 14;
      ctx.drawImage(getHeart(i < lives), x, y + 4);
      if (i !== lives || this.heartLossAge > HEART_LOSS_MS) continue;
      // The heart just lost blinks, splits in two and falls away.
      const t = this.heartLossAge / HEART_LOSS_MS;
      const spread = this.reduceMotion ? 0 : t * 5;
      const drop = this.reduceMotion ? 0 : t * t * 16;
      ctx.globalAlpha = 1 - t;
      const heart = getHeart(true);
      ctx.drawImage(heart, 0, 0, 6, 10, Math.round(x - spread), Math.round(y + 4 + drop), 6, 10);
      ctx.drawImage(heart, 6, 0, 5, 10, Math.round(x + 6 + spread), Math.round(y + 4 + drop), 5, 10);
      ctx.globalAlpha = 1;
    }
  }

  #drawNotice(ctx, centre) {
    const t = this.notice.age / NOTICE_MS;
    const slide = this.reduceMotion ? 0 : Math.max(0, 1 - t * 8) * 8;
    ctx.globalAlpha = t > 0.75 ? (1 - t) / 0.25 : 1;
    drawText(ctx, this.notice.text, centre, 40 + slide, {
      color: P.gold, scale: 2, align: 'center', shadow: P.ink,
    });
    ctx.globalAlpha = 1;
  }

  drawCountdown(ctx, view, session) {
    const centre = view.width / 2;
    const middle = Math.round(view.height / 2);
    const top = middle - Math.round(SAFE_HEIGHT * 0.17);
    ctx.globalAlpha = 0.84;
    rect(ctx, P.ink, 0, top, view.width, 124);
    ctx.globalAlpha = 1;
    rect(ctx, P.amberDeep, 0, top, view.width, 1);
    rect(ctx, P.amberDeep, 0, top + 123, view.width, 1);

    drawText(ctx, levelLabel(session.level), centre, top + 14, {
      color: P.amber, scale: 2, align: 'center',
    });
    drawText(ctx, session.level.config.name, centre, top + 36, {
      color: P.cream, scale: 3, align: 'center', shadow: '#602719',
    });
    const progress = (session.countdownElapsed % COUNTDOWN.stepMs) / COUNTDOWN.stepMs;
    const scale = !this.reduceMotion && progress < 0.12 ? 6 : 5;
    ctx.globalAlpha = progress > 0.8 ? (1 - progress) / 0.2 : 1;
    drawText(ctx, String(Math.max(1, session.countdownNumber)), centre, top + 88 - scale * 3.5 + 1, {
      color: P.gold, scale, align: 'center', shadow: '#5a3420',
    });
    ctx.globalAlpha = 1;
  }
}
