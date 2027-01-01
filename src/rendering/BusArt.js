import { BUS_NUMBER } from '../config/street.js';
import { BUS_LENGTH, FRONT_DOOR_X } from '../environment/StreetEvents.js';
import { drawHead } from './CharacterArt.js';
import { createLayer, disc, rect } from './PixelArt.js';
import { drawText, textWidth } from './PixelFont.js';

const BUS_HEIGHT = 50;
const BODY_BOTTOM = 46;
const WHEELS = [34, 122];
const WHEEL_RADIUS = 6;
const DOOR_WIDTH = 16;
const FRONT_DOOR = BUS_LENGTH / 2 + FRONT_DOOR_X - DOOR_WIDTH / 2;
const MIDDLE_DOOR = 77;
const DOOR_TOP = 11;
const SEATS = [124, 111, 98, 64, 51];

const COLORS = {
  body: '#b4bbc0', bodyLight: '#dbe0e2', bodyShade: '#868e94', roof: '#2c3135',
  frame: '#14181b', glass: '#5d757c', glassLight: '#8ca6aa', blue: '#1d5fa9', blueLight: '#3487d2',
  blueDark: '#143f78', led: '#ffb52e', head: '#f4f8e6', tail: '#c22a22', brake: '#ff5341',
};

const bodies = new Map();

/**
 * The parts that never change, drawn once for each direction. Heading left we see
 * the bus's other side, which has no doors.
 */
function getBody(direction) {
  if (!bodies.has(direction)) bodies.set(direction, paintBody(direction));
  return bodies.get(direction);
}

function paintBody(direction) {
  const { canvas, ctx } = createLayer(BUS_LENGTH, BUS_HEIGHT);
  const C = COLORS;
  const L = BUS_LENGTH;
  if (direction < 0) {
    ctx.translate(L, 0);
    ctx.scale(-1, 1);
  }
  rect(ctx, C.roof, 22, 0, 44, 3);
  rect(ctx, C.roof, 84, 1, 26, 2);
  rect(ctx, C.bodyShade, 3, 3, L - 7, 1);
  rect(ctx, C.body, 1, 4, L - 3, BODY_BOTTOM - 4);
  rect(ctx, C.body, 0, 7, L, BODY_BOTTOM - 9);
  rect(ctx, C.bodyLight, 2, 4, L - 6, 1);
  rect(ctx, C.bodyShade, 1, BODY_BOTTOM - 2, L - 3, 2);

  // One dark band of glass with a calm, cool interior light.
  rect(ctx, C.frame, 3, 9, L - 4, 20);
  for (let x = 6; x < L - 24; x += 16) {
    rect(ctx, C.glass, x, 11, 14, 16);
    rect(ctx, C.glassLight, x, 11, 14, 3);
    rect(ctx, '#3a4a50', x + 3, 22, 6, 5);
  }
  for (const x of [26, 58]) {
    rect(ctx, '#1d272b', x, 18, 5, 4);
    rect(ctx, '#1d272b', x - 1, 22, 7, 5);
  }
  // Windscreen, driver and mirror.
  rect(ctx, C.frame, L - 6, 7, 6, 27);
  rect(ctx, C.glassLight, L - 3, 10, 2, 20);

  // Blue flank that breaks up into squares toward the front.
  rect(ctx, C.blue, 1, 31, 84, 13);
  rect(ctx, C.blueLight, 1, 31, 84, 1);
  rect(ctx, C.blueDark, 1, 42, 84, 2);
  for (let i = 0; i < 9; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      if ((i * 5 + j * 3) % 9 < 8 - i) rect(ctx, j === 0 ? C.blueLight : C.blue, 85 + i * 4, 32 + j * 4, 4, 4);
    }
  }
  if (direction < 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  const letteringX = direction > 0 ? 44 : L - 44 - textWidth('TRIER');
  drawText(ctx, 'TRIER', letteringX, 34, { color: '#f0f4f5' });
  return canvas;
}

/** Draws the bus with its centre at x and its wheels on floor. */
export function drawBus(ctx, bus, x, floor, time) {
  const left = Math.round(x - BUS_LENGTH / 2);
  const top = Math.round(floor) - BUS_HEIGHT;
  const { direction } = bus;
  /** Converts a position measured from the tail into a screen position. */
  const along = (from, width = 0) => (direction > 0 ? left + from : left + BUS_LENGTH - from - width);

  ctx.globalAlpha = 0.45;
  rect(ctx, '#000000', left + 3, floor - 3, BUS_LENGTH - 6, 4);
  ctx.globalAlpha = 1;
  drawBeam(ctx, along(BUS_LENGTH), floor, direction);

  ctx.drawImage(getBody(direction), left, top);
  bus.passengers.forEach((who, i) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(left + 6, top + 11, BUS_LENGTH - 30, 16);
    ctx.clip();
    drawHead(ctx, who, left + SEATS[i], top + 15);
    ctx.restore();
  });
  if (direction > 0) {
    drawDoor(ctx, left + MIDDLE_DOOR, top, 0);
    drawDoor(ctx, left + FRONT_DOOR, top, bus.door);
  }
  for (const wheel of WHEELS) drawWheel(ctx, along(wheel), floor - WHEEL_RADIUS - 1, bus.wheelTurn);

  // Lamps.
  rect(ctx, COLORS.head, along(BUS_LENGTH - 3, 3), top + 36, 3, 4);
  rect(ctx, bus.braking ? COLORS.brake : COLORS.tail, along(0, 2), top + 33, 2, 7);
  ctx.globalAlpha = bus.braking ? 0.3 : 0.14;
  rect(ctx, COLORS.brake, along(-4, 6), top + 31, 6, 11);
  ctx.globalAlpha = 1;

  drawDisplay(ctx, along(BUS_LENGTH - 64, 38), top + 1);
  // The indicator blinks while the doors are in use.
  if (bus.door > 0 && time % 800 < 400) rect(ctx, COLORS.led, along(BUS_LENGTH - 3, 2), top + 42, 2, 2);
}

/** Line number and direction on an amber dot-matrix sign. */
function drawDisplay(ctx, x, y) {
  ctx.globalAlpha = 0.16;
  rect(ctx, COLORS.led, x - 3, y - 3, 44, 17);
  ctx.globalAlpha = 1;
  rect(ctx, COLORS.frame, x, y, 38, 11);
  drawText(ctx, BUS_NUMBER, x + 3, y + 2, { color: COLORS.led });
  // Small dots stand in for the destination.
  for (const [dx, width] of [[19, 6], [26, 3], [30, 5]]) {
    rect(ctx, '#a8741d', x + dx, y + 4, width, 1);
    rect(ctx, '#a8741d', x + dx, y + 6, width - 1, 1);
  }
}

/** Two leaves slide apart and reveal the lit entrance. */
function drawDoor(ctx, x, top, open) {
  const y = top + DOOR_TOP;
  const height = BODY_BOTTOM - DOOR_TOP;
  rect(ctx, COLORS.frame, x - 1, y - 1, DOOR_WIDTH + 2, height + 2);
  rect(ctx, '#d9e2d6', x, y, DOOR_WIDTH, height);
  rect(ctx, '#aab8b2', x, y + 8, DOOR_WIDTH, height - 8);
  rect(ctx, '#e8b62e', x + 7, y + 4, 1, height - 8);
  rect(ctx, '#6c7674', x, y + height - 4, DOOR_WIDTH, 4);
  const leaf = Math.round((DOOR_WIDTH / 2) * (1 - open * 0.85));
  for (const leafX of [x, x + DOOR_WIDTH - leaf]) {
    rect(ctx, COLORS.frame, leafX, y, leaf, height);
    if (leaf > 2) {
      rect(ctx, COLORS.glass, leafX + 1, y + 1, leaf - 2, height - 4);
      rect(ctx, COLORS.glassLight, leafX + 1, y + 1, 1, height - 8);
    }
  }
}

function drawWheel(ctx, x, y, turn) {
  rect(ctx, '#0d0f11', x - 8, y - 8, 17, 7);
  disc(ctx, '#0a0b0c', x, y, WHEEL_RADIUS);
  disc(ctx, '#7b8388', x, y, 3);
  const angle = turn / WHEEL_RADIUS;
  for (let i = 0; i < 4; i += 1) {
    const spoke = angle + (i * Math.PI) / 2;
    rect(ctx, '#23282b', x + Math.cos(spoke) * 2.2, y + Math.sin(spoke) * 2.2, 1, 1);
  }
  rect(ctx, '#c4cbce', x, y, 1, 1);
}

/** Headlights brush the road ahead. */
function drawBeam(ctx, x, floor, direction) {
  for (const [length, alpha] of [[52, 0.05], [38, 0.05], [26, 0.06], [14, 0.08]]) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS.head;
    for (let i = 0; i < length; i += 2) {
      const height = 3 + Math.round(i / 10);
      ctx.fillRect(direction > 0 ? x + i : x - i - 2, floor - 2 - Math.floor(height / 2), 2, height);
    }
  }
  ctx.globalAlpha = 1;
}
