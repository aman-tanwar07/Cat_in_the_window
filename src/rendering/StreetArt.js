import { PALETTE as P } from '../config/palette.js';
import { BUS_STOP_X } from '../config/street.js';
import { seededSource } from '../core/Random.js';
import { drawBus } from './BusArt.js';
import { drawCharacter } from './CharacterArt.js';
import { groundLevel } from './layout.js';
import { createLayer, disc, rect } from './PixelArt.js';
import { drawText } from './PixelFont.js';

/** Depths below the building line, in scene pixels. */
const ROAD_TOP = 4;
const ROAD_BOTTOM = 19;
const SIDEWALK_TOP = 21;
const SIDEWALK_BOTTOM = 42;
const FAR_LANE = 9;
const NEAR_LANE = 17;
const STOP_POST_X = BUS_STOP_X + 24;

/** Far kerb, a two-lane road, the near sidewalk, and grass on tall screens. */
export function paintStreet(ctx, view, ground) {
  const w = view.width;
  const random = seededSource(88);
  rect(ctx, P.paving, 0, ground, w, ROAD_TOP);
  rect(ctx, P.pavingLine, 0, ground, w, 1);
  rect(ctx, P.kerb, 0, ground + ROAD_TOP - 1, w, 1);

  rect(ctx, P.road, 0, ground + ROAD_TOP, w, ROAD_BOTTOM - ROAD_TOP);
  for (let i = 0; i < w; i += 1) {
    rect(ctx, P.roadGrain, random() * w, ground + ROAD_TOP + 1 + random() * 13, 1 + random() * 3, 1);
  }
  for (let x = (w / 2) % 26; x < w; x += 26) rect(ctx, '#8a8b86', x - 13, ground + 11, 12, 1);

  rect(ctx, P.kerb, 0, ground + ROAD_BOTTOM, w, 1);
  rect(ctx, '#55565a', 0, ground + ROAD_BOTTOM + 1, w, 1);
  rect(ctx, P.paving, 0, ground + SIDEWALK_TOP, w, view.height);
  for (let y = ground + SIDEWALK_TOP + 6, row = 0; y < ground + SIDEWALK_BOTTOM; y += 7, row += 1) {
    ctx.globalAlpha = 0.45;
    rect(ctx, P.pavingLine, 0, y, w, 1);
    for (let x = row % 2 ? 0 : 9; x < w; x += 18) rect(ctx, P.pavingLine, x, y - 6, 1, 6);
    ctx.globalAlpha = 1;
  }
  paintVerge(ctx, w, ground + SIDEWALK_BOTTOM, view.height, random);
}

function paintVerge(ctx, w, top, bottom, random) {
  if (top >= bottom) return;
  rect(ctx, P.kerb, 0, top, w, 1);
  rect(ctx, P.grass, 0, top + 1, w, bottom);
  for (let i = 0; i < ((bottom - top) * w) / 26; i += 1) {
    const depth = random();
    rect(ctx, P.grassLit, random() * w, top + 3 + depth * (bottom - top), 1, 2);
  }
}

/** Vehicles, the bus stop and people, ordered from far to near. */
export function drawStreetLife(ctx, { bus, actors }, view, time) {
  const ground = groundLevel(view);
  const centre = view.width / 2;
  if (bus) drawBus(ctx, bus, centre + bus.x, ground + (bus.direction > 0 ? NEAR_LANE : FAR_LANE), time);
  ctx.drawImage(getBusStop(), Math.round(centre + STOP_POST_X) - 6, ground + SIDEWALK_TOP + 2 - 44);
  for (const actor of [...actors].sort((a, b) => a.y - b.y)) {
    const x = centre + actor.x;
    const floor = ground + actor.y;
    ctx.globalAlpha = 0.35 * (1 - actor.fade);
    rect(ctx, '#000000', x - 8, floor - 1, 16, 2);
    rect(ctx, '#000000', x - 5, floor + 1, 10, 1);
    ctx.globalAlpha = 1;
    drawCharacter(ctx, actor, x, floor);
  }
}

let busStop = null;

/** The round yellow and green H that marks every German bus stop. */
function getBusStop() {
  if (busStop) return busStop;
  const { canvas, ctx } = createLayer(13, 45);
  rect(ctx, P.metalDark, 6, 12, 1, 32);
  rect(ctx, P.metal, 5, 12, 1, 32);
  disc(ctx, '#1d6b34', 6, 6, 6);
  disc(ctx, '#f0c42c', 6, 6, 5);
  drawText(ctx, 'H', 4, 3, { color: '#1d6b34' });
  rect(ctx, P.metalDark, 2, 19, 8, 11);
  rect(ctx, '#d8d9d2', 3, 20, 6, 9);
  for (let y = 22; y < 28; y += 2) rect(ctx, '#7d8487', 4, y, 4, 1);
  busStop = canvas;
  return busStop;
}
