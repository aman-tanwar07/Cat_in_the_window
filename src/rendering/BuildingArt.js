import { PALETTE as P, PLASTER } from '../config/palette.js';
import { seededSource } from '../core/Random.js';
import { CELL_WIDTH, FLOOR_HEIGHT, LOBBY_HEIGHT, WALL_MARGIN, groundLevel } from './layout.js';
import { createLayer, disc, rect } from './PixelArt.js';
import { drawWindowSurround } from './WindowArt.js';
import { paintGarden } from './GardenArt.js';
import { paintShopBoards } from './ShopArt.js';

const ROOF_OVERHANG = 7;
const WING_WIDTH = 210;

/**
 * Paints the residence and what stands around it, on one screen-sized layer.
 * facade lists the plaster of each window column from left to right; a shorter
 * list repeats its last entry.
 */
export function paintBuilding(layout, view, facade) {
  const { canvas, ctx } = createLayer(view.width, view.height);
  const plasterOf = (col) => facade[Math.min(col, facade.length - 1)];
  const ground = groundLevel(view);
  const { x, y, width: w, height: h, cols } = layout;

  const left = plasterOf(0);
  const right = plasterOf(cols - 1);
  paintWing(ctx, { from: x, direction: -1, ground, plaster: left === 'ochre' ? 'pale' : 'ochre', floors: 3 });
  paintWing(ctx, { from: x + w, direction: 1, ground, plaster: right === 'pale' ? 'terracotta' : 'pale', floors: 4 });

  ctx.save();
  // Until restore(), coordinates are relative to the building's top-left corner.
  ctx.translate(x, y);
  paintPlaster(ctx, w, h, cols, plasterOf);
  paintGroundFloor(ctx, w, h);
  paintJoints(ctx, w, h, cols, plasterOf);
  paintRoof(ctx, w);
  ctx.restore();

  for (const window of layout.windows) drawWindowSurround(ctx, window);
  paintGarden(ctx, view, layout, ground);
  paintShopBoards(ctx, { left: x, right: x + w, ground });
  return canvas;
}

function paintPlaster(ctx, w, h, cols, plasterOf) {
  const random = seededSource(77);
  for (let col = 0; col < cols; col += 1) {
    const { base, dark, light } = PLASTER[plasterOf(col)];
    const from = col === 0 ? 0 : WALL_MARGIN + col * CELL_WIDTH;
    const to = col === cols - 1 ? w : WALL_MARGIN + (col + 1) * CELL_WIDTH;
    rect(ctx, base, from, 0, to - from, h);
    // Render is grainy, darker under the eaves and lit from the lamps below.
    for (let y = 0; y < h; y += 1) {
      const height = y / h;
      for (let i = 0; i < (to - from) / 9; i += 1) {
        const color = random() < 0.25 + height * 0.55 ? light : dark;
        rect(ctx, color, from + Math.floor(random() * (to - from - 2)), y, 1 + Math.floor(random() * 2), 1);
      }
    }
  }
  [[34, 0.1], [22, 0.12], [13, 0.18]].forEach(([depth, alpha]) => {
    ctx.globalAlpha = alpha;
    rect(ctx, P.ink, 0, 0, w, depth);
  });
  ctx.globalAlpha = 0.14;
  rect(ctx, P.ink, w - 16, 0, 16, h);
  ctx.globalAlpha = 1;
}

/** Downpipes mark where one coloured section of the residence meets the next. */
function paintJoints(ctx, w, h, cols, plasterOf) {
  const lobbyTop = h - LOBBY_HEIGHT;
  const pipes = [{ x: 3, end: h - 2 }, { x: w - 5, end: h - 2 }];
  for (let col = 1; col < cols; col += 1) {
    if (plasterOf(col) !== plasterOf(col - 1)) {
      pipes.push({ x: WALL_MARGIN + col * CELL_WIDTH - 1, end: lobbyTop });
    }
  }
  for (const { x, end } of pipes) {
    rect(ctx, P.metalDark, x, 4, 2, end - 4);
    rect(ctx, P.metal, x, 4, 1, end - 4);
    for (let y = 30; y < end; y += FLOOR_HEIGHT) rect(ctx, P.charcoal, x - 1, y, 4, 2);
  }
}

function paintRoof(ctx, w) {
  const width = w + ROOF_OVERHANG * 2;
  // Satellite dish, vents and an aerial stand off-centre, clear of the HUD.
  const dish = Math.round(w * 0.82);
  rect(ctx, P.roof, dish, -16, 2, 11);
  disc(ctx, P.roof, dish - 1, -18, 6);
  disc(ctx, P.roofEdge, dish - 2, -19, 4);
  rect(ctx, P.metalDark, dish - 6, -19, 4, 1);
  const vent = Math.round(w * 0.16);
  rect(ctx, P.roof, vent, -13, 10, 9);
  rect(ctx, P.roofEdge, vent - 1, -14, 12, 2);
  rect(ctx, P.roof, vent + 18, -10, 5, 6);

  // A low pitched roof, then the pale metal gutter seen in segments.
  rect(ctx, P.roof, -ROOF_OVERHANG + 5, -6, width - 10, 2);
  rect(ctx, P.roof, -ROOF_OVERHANG, -4, width, 5);
  rect(ctx, P.roofEdge, -ROOF_OVERHANG, -4, width, 1);
  rect(ctx, P.metal, -ROOF_OVERHANG, 1, width, 4);
  rect(ctx, '#b5babd', -ROOF_OVERHANG, 1, width, 1);
  rect(ctx, P.metalDark, -ROOF_OVERHANG, 4, width, 1);
  for (let x = 6; x < w; x += 18) rect(ctx, P.metalDark, x, 2, 1, 2);
  ctx.globalAlpha = 0.45;
  rect(ctx, P.ink, 0, 5, w, 3);
  ctx.globalAlpha = 1;
}

/** White-washed ground floor with the glazed entrance porch. Always unlit. */
function paintGroundFloor(ctx, w, h) {
  const top = h - LOBBY_HEIGHT;
  const { base, light, dark, shade } = PLASTER.pale;
  rect(ctx, base, 0, top, w, LOBBY_HEIGHT);
  rect(ctx, light, 0, top, w, 1);
  const random = seededSource(5);
  for (let i = 0; i < w; i += 1) {
    rect(ctx, random() < 0.5 ? light : dark, random() * (w - 2), top + 1 + random() * (LOBBY_HEIGHT - 2), 2, 1);
  }
  rect(ctx, shade, 0, h - 4, w, 4);

  const mid = Math.round(w / 2);
  const half = Math.min(66, Math.round(w / 2) - 28);
  // Glazed porch: white posts, dark panes, a double door.
  rect(ctx, P.windowFrame, mid - half + 4, top + 13, half * 2 - 8, LOBBY_HEIGHT - 13);
  for (let x = mid - half + 6; x < mid + half - 6; x += 12) {
    const width = Math.min(10, mid + half - 6 - x);
    rect(ctx, P.glassDark, x, top + 15, width, LOBBY_HEIGHT - 16);
    rect(ctx, P.glassSheen, x + 2, top + 18, 1, 9);
  }
  rect(ctx, P.windowFrame, mid - 13, top + 13, 26, LOBBY_HEIGHT - 13);
  for (const x of [mid - 11, mid + 1]) {
    rect(ctx, P.glassDark, x, top + 16, 10, LOBBY_HEIGHT - 17);
    rect(ctx, P.glassSheen, x + 2, top + 19, 2, 8);
  }
  rect(ctx, P.metal, mid - 3, top + 27, 1, 4);
  rect(ctx, P.metal, mid + 2, top + 27, 1, 4);

  // Corrugated canopy.
  for (let i = 0; i < 8; i += 1) {
    rect(ctx, P.charcoal, mid - half + 4 - Math.floor(i / 2), top + 3 + i, half * 2 - 8 + Math.floor(i / 2) * 2, 1);
  }
  for (let x = mid - half + 5; x < mid + half - 4; x += 4) rect(ctx, '#3a3d3f', x, top + 3, 1, 8);
  rect(ctx, P.windowFrame, mid - half, top + 11, half * 2, 2);
  ctx.globalAlpha = 0.35;
  rect(ctx, P.ink, mid - half + 4, top + 13, half * 2 - 8, 2);
  ctx.globalAlpha = 1;
}

/**
 * A neighbouring block set further back. It is smaller, dim and never lit, so
 * its windows do not pass for targets.
 */
function paintWing(ctx, { from, direction, ground, plaster, floors }) {
  const { base, dark, shade } = PLASTER[plaster];
  const height = floors * 32 + 34;
  const top = ground - height;
  const x = direction > 0 ? from : from - WING_WIDTH;
  const random = seededSource(floors);
  rect(ctx, base, x, top, WING_WIDTH, height);
  for (let i = 0; i < WING_WIDTH * 4; i += 1) {
    rect(ctx, dark, x + random() * (WING_WIDTH - 2), top + random() * height, 2, 1);
  }
  rect(ctx, PLASTER.pale.base, x, ground - 34, WING_WIDTH, 34);
  rect(ctx, shade, x, ground - 34, WING_WIDTH, 1);
  for (let floor = 0; floor <= floors; floor += 1) {
    for (let wx = x + 14, i = 0; wx < x + WING_WIDTH - 16; wx += i % 2 ? 34 : 20, i += 1) {
      const wy = top + 11 + floor * 32;
      rect(ctx, P.windowFrameShade, wx, wy, 13, 14);
      rect(ctx, P.glassDark, wx + 1, wy + 1, 11, 12);
      rect(ctx, P.windowFrameShade, wx + 6, wy + 1, 1, 12);
    }
  }
  rect(ctx, P.roof, x - 4, top - 5, WING_WIDTH + 8, 5);
  rect(ctx, P.metalDark, x - 4, top, WING_WIDTH + 8, 2);
  ctx.globalAlpha = 0.58;
  rect(ctx, P.sky1, x - 4, top - 5, WING_WIDTH + 8, height + 5);
  ctx.globalAlpha = 1;
}
