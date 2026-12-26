import { PALETTE as P } from '../config/palette.js';
import { FRAME_SIZE, GLASS_INSET, GLASS_SIZE } from './layout.js';
import { createLayer, rect } from './PixelArt.js';
import { getSprite } from './sprites.js';

/**
 * Homes have slightly different bulbs: amber, cream and yellow-green. The tint
 * belongs to the window, never to its contents, so it gives no hint about cats.
 */
const LIGHT_TINTS = [
  { edge: '#dc8a2c', mid: '#f2a93b', core: '#ffcb58', curtain: '#cf8630', bar: '#7c4f24' },
  { edge: '#d3a65a', mid: '#f0cd80', core: '#ffe9ae', curtain: '#c29a57', bar: '#7d6238' },
  { edge: '#b3a63a', mid: '#d8cb52', core: '#f1e677', curtain: '#a1973a', bar: '#666026' },
];
const TINT_ORDER = [0, 1, 0, 2, 0, 1, 2];

let glass = null;

/** Glass is drawn once per look; lit and dark cross-fade during a switch. */
function glassLayers() {
  glass ??= { dark: paintDarkGlass(), lit: LIGHT_TINTS.map(paintLitGlass) };
  return glass;
}

function paintDarkGlass() {
  const size = GLASS_SIZE;
  const { canvas, ctx } = createLayer(size, size);
  rect(ctx, P.glassDark, 0, 0, size, size);
  // Drawn-back curtains, barely visible in the dark.
  for (const x of [1, 3, size - 4, size - 2]) rect(ctx, '#20272d', x, 1, 1, size - 1);
  for (let i = 0; i < 8; i += 1) rect(ctx, P.glassSheen, 11 - i, 8 + i, 3, 1);
  for (let i = 0; i < 6; i += 1) rect(ctx, P.glassSheen, 26 - i, 15 + i, 2, 1);
  paintCasement(ctx, P.windowFrameShade, P.metalDark);
  return canvas;
}

function paintLitGlass({ edge, mid, core, curtain, bar }) {
  const size = GLASS_SIZE;
  const { canvas, ctx } = createLayer(size, size);
  rect(ctx, edge, 0, 0, size, size);
  rect(ctx, mid, 1, 2, size - 2, size - 2);
  rect(ctx, core, 5, 5, size - 10, size - 7);
  // Checkered edges soften the steps between tones.
  for (let i = 5; i < size - 5; i += 2) {
    rect(ctx, core, i, 4, 1, 1);
    rect(ctx, core, i, size - 2, 1, 1);
  }
  for (const x of [0, 2, size - 3, size - 1]) rect(ctx, curtain, x, 1, 1, size - 1);
  paintCasement(ctx, bar, bar);
  return canvas;
}

/** Two casements that meet in the middle, plus the shadow of the recess. */
function paintCasement(ctx, light, dark) {
  rect(ctx, light, GLASS_SIZE / 2 - 1, 0, 1, GLASS_SIZE);
  rect(ctx, dark, GLASS_SIZE / 2, 0, 1, GLASS_SIZE);
  ctx.globalAlpha = 0.35;
  rect(ctx, P.ink, 0, 0, GLASS_SIZE, 1);
  ctx.globalAlpha = 1;
}

/** Draws the glass and silhouette. lightLevel runs from 0 (dark) to 1 (lit). */
export function drawWindow(ctx, { x, y }, {
  lightLevel, silhouette, golden = false, flip = false, slide = 0, curtain = null, sparkle = null, id = 0,
}) {
  const gx = x + GLASS_INSET;
  const gy = y + GLASS_INSET;
  const { dark, lit } = glassLayers();
  if (lightLevel < 1) ctx.drawImage(dark, gx, gy);
  if (lightLevel > 0) {
    ctx.globalAlpha = lightLevel;
    ctx.drawImage(lit[TINT_ORDER[id % TINT_ORDER.length]], gx, gy);
    ctx.globalAlpha = 1;
  }
  if (silhouette) {
    const sprite = getSprite(silhouette, { golden, flip });
    const sx = gx + Math.round((GLASS_SIZE - sprite.width) / 2 + slide * GLASS_SIZE);
    const sy = gy + GLASS_SIZE - sprite.height;
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy, GLASS_SIZE, GLASS_SIZE);
    ctx.clip();
    ctx.drawImage(sprite, sx, sy);
    if (golden && sparkle !== null) drawSparkles(ctx, sx, sy, sprite, sparkle);
    ctx.restore();
  }
  if (curtain) drawCurtain(ctx, curtain === 'left' ? gx : gx + GLASS_SIZE - CURTAIN_WIDTH, gy, lightLevel);
}

/** Two small glints that take turns on a golden cat. */
function drawSparkles(ctx, x, y, sprite, time) {
  [[0.25, 0.35], [0.62, 0.62]].forEach(([fx, fy], i) => {
    const t = ((time / 700 + i * 0.5) % 1);
    if (t > 0.4) return;
    const size = t > 0.1 && t < 0.3 ? 2 : 1;
    const cx = x + Math.round(sprite.width * fx);
    const cy = y + Math.round(sprite.height * fy);
    rect(ctx, '#fff3bf', cx - size, cy, size * 2 + 1, 1);
    rect(ctx, '#fff3bf', cx, cy - size, 1, size * 2 + 1);
  });
}

const CURTAIN_WIDTH = 9;

/** One half-drawn curtain. It hangs in front of whoever is in the window. */
function drawCurtain(ctx, x, y, lightLevel) {
  const lit = lightLevel > 0.5;
  rect(ctx, lit ? '#a5643a' : '#2a2422', x, y + 1, CURTAIN_WIDTH, GLASS_SIZE - 1);
  for (let i = 1; i < CURTAIN_WIDTH; i += 3) {
    rect(ctx, lit ? '#8a4f2c' : '#221d1c', x + i, y + 1, 1, GLASS_SIZE - 1);
    rect(ctx, lit ? '#bf7b49' : '#322b28', x + i + 1, y + 1, 1, GLASS_SIZE - 1);
  }
}

/** Stepped halo on the wall around a lit window. Same for empty and cat windows. */
export function drawGlow(ctx, { x, y }, lightLevel) {
  if (lightLevel <= 0) return;
  ctx.fillStyle = P.gold;
  for (const [spread, alpha] of [[7, 0.04], [4, 0.06], [2, 0.08]]) {
    ctx.globalAlpha = alpha * lightLevel;
    ctx.fillRect(x - spread, y - spread + 2, FRAME_SIZE + spread * 2, FRAME_SIZE + spread * 2);
  }
  ctx.globalAlpha = 1;
}

/** White frame set into plain plaster, with a metal sill. Drawn once into the facade. */
export function drawWindowSurround(ctx, { x, y }) {
  ctx.globalAlpha = 0.4;
  rect(ctx, P.ink, x - 1, y - 1, FRAME_SIZE + 2, FRAME_SIZE + 1);
  ctx.globalAlpha = 1;
  rect(ctx, P.windowFrame, x, y, FRAME_SIZE, FRAME_SIZE);
  rect(ctx, P.windowFrameShade, x + 2, y + 2, FRAME_SIZE - 4, FRAME_SIZE - 4);
  rect(ctx, P.metal, x - 2, y + FRAME_SIZE, FRAME_SIZE + 4, 1);
  rect(ctx, P.metalDark, x - 2, y + FRAME_SIZE + 1, FRAME_SIZE + 4, 1);
  ctx.globalAlpha = 0.28;
  rect(ctx, P.ink, x - 1, y + FRAME_SIZE + 2, FRAME_SIZE + 2, 2);
  ctx.globalAlpha = 1;
}
