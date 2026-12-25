import { PALETTE as P } from '../config/palette.js';
import { seededSource } from '../core/Random.js';
import { disc, rect } from './PixelArt.js';

/**
 * Trees, lamps, hedges and the ramp in front of the residence. Everything is
 * placed from the building's edges, so nothing ever stands before a window.
 */
export function paintGarden(ctx, view, { x, width }, ground) {
  const left = x;
  const right = x + width;
  const mid = Math.round(x + width / 2);

  paintTree(ctx, left - 62, ground, { seed: 11, height: 58, limit: left - 9 });
  paintTree(ctx, left - 150, ground, { seed: 4, height: 44, limit: left - 9 });
  paintTree(ctx, right + 66, ground, { seed: 23, height: 66, limit: right + 9 });
  paintTree(ctx, right + 158, ground, { seed: 8, height: 46, limit: right + 9 });

  paintRamp(ctx, left - 6, ground);
  const doorway = Math.min(66, width / 2 - 28);
  paintHedge(ctx, left + 6, mid - 20, ground, 3);
  paintHedge(ctx, mid + 20, mid + doorway + 14, ground, 7);
  for (const bush of [left - 118, left - 96, right + 16, right + 34, right + 104, right + 122]) {
    paintDryBush(ctx, bush, ground);
  }

  for (const lamp of [left - 26, right + 34, left - 190, right + 206]) paintLamp(ctx, lamp, ground);
}

/** Bare winter tree. Branches that would cross the limit are not drawn. */
function paintTree(ctx, x, ground, { seed, height, limit }) {
  const random = seededSource(seed);
  const allowed = (px) => (limit > x ? px < limit : px > limit);

  const grow = (sx, sy, angle, length, thickness, depth) => {
    let px = sx;
    let py = sy;
    let direction = angle;
    for (let i = 0; i < length; i += 1) {
      direction += (random() - 0.5) * 0.22;
      px += Math.cos(direction);
      py -= Math.sin(direction);
      if (!allowed(px + thickness)) return;
      rect(ctx, P.bark, px - thickness / 2, py, thickness, 1.5);
      // Lamplight catches the thicker wood and a few twigs.
      if (thickness >= 2 || random() < 0.16) rect(ctx, P.barkLit, px - thickness / 2, py, 1, 1);
      if (depth > 0 && i > length * 0.35 && random() < 0.07) {
        grow(px, py, direction + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.4),
          length * 0.5, 1, depth - 1);
      }
    }
    if (depth === 0) return;
    const forks = random() < 0.35 ? 3 : 2;
    for (let i = 0; i < forks; i += 1) {
      const turn = (i - (forks - 1) / 2) * (0.62 + random() * 0.25);
      // Pulling each fork back towards vertical gives the upright, vase-like crown.
      const next = direction + turn + (Math.PI / 2 - direction) * 0.18;
      grow(px, py, next, length * (0.62 + random() * 0.16), Math.max(1, thickness - 1.4), depth - 1);
    }
  };
  grow(x, ground, Math.PI / 2, height, 5, 5);
}

/** Slim post with a flat hood and cold white light. */
function paintLamp(ctx, x, ground) {
  const top = ground - 62;
  for (const [radius, alpha] of [[24, 0.05], [16, 0.07], [9, 0.12], [5, 0.2]]) {
    ctx.globalAlpha = alpha;
    disc(ctx, P.lampLight, x, top, radius);
  }
  for (const [half, alpha] of [[34, 0.06], [22, 0.08], [12, 0.1]]) {
    ctx.globalAlpha = alpha;
    rect(ctx, P.lampLight, x - half, ground + 1, half * 2, 8);
  }
  ctx.globalAlpha = 1;
  rect(ctx, P.metalDark, x - 1, top + 4, 2, 60);
  rect(ctx, P.metal, x - 1, top + 4, 1, 60);
  rect(ctx, P.charcoal, x - 6, top - 4, 12, 2);
  rect(ctx, P.lampLight, x - 4, top - 2, 8, 3);
  rect(ctx, '#ffffff', x - 2, top - 2, 4, 5);
}

function paintHedge(ctx, from, to, ground, seed) {
  const random = seededSource(seed);
  rect(ctx, P.hedge, from, ground - 9, to - from, 11);
  for (let i = 0; i < (to - from) * 1.6; i += 1) {
    const depth = random();
    rect(ctx, depth < 0.55 ? P.hedgeLit : '#18240f', from + random() * (to - from - 2), ground - 10 + depth * 11, 2, 1);
  }
}

function paintDryBush(ctx, x, ground) {
  const random = seededSource(Math.abs(Math.round(x)) + 1);
  for (let i = 0; i < 26; i += 1) {
    const lean = random() - 0.5;
    const height = 6 + random() * 8;
    for (let step = 0; step < height; step += 1) {
      rect(ctx, random() < 0.5 ? '#3f2620' : '#5a372b', x + lean * 20 + lean * step * 0.7, ground - step, 1, 1);
    }
  }
}

/** Access ramp with a double handrail, running down to the left of the door. */
function paintRamp(ctx, right, ground) {
  const length = 54;
  for (let i = 0; i < length; i += 1) {
    const rise = Math.round((i / length) * 9);
    const x = right - length + i;
    rect(ctx, '#4a4b4b', x, ground - rise, 1, rise + 1);
    rect(ctx, P.metal, x, ground - rise - 12, 1, 1);
    rect(ctx, P.metalDark, x, ground - rise - 7, 1, 1);
    if (i % 13 === 0) rect(ctx, P.metal, x, ground - rise - 12, 1, 12);
  }
}
