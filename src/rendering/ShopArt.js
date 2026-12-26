import { PALETTE as P } from '../config/palette.js';
import { disc, rect } from './PixelArt.js';
import { drawText } from './PixelFont.js';

const SHOPFRONT_HEIGHT = 34;

/**
 * Four fictional neighbours, two on each side of the residence and well apart.
 * offset is the distance from the residence to the near edge of the shop.
 */
const SHOPS = [
  { side: 'left', offset: 38, width: 62, paint: paintBusway },
  { side: 'left', offset: 122, width: 46, paint: paintLittle },
  { side: 'right', offset: 12, width: 44, paint: paintPm },
  { side: 'right', offset: 84, width: 72, paint: paintMasgau },
];

export function paintShops(ctx, { left, right, ground }) {
  for (const { side, offset, width, paint } of SHOPS) {
    paint(ctx, side === 'left' ? left - offset - width : right + offset, ground, width);
  }
}

/** Cool, dim shop light: never the warm glow of a home window. */
function paintShopfront(ctx, x, ground, width, { frame, glass = '#7d949b' }) {
  const top = ground - SHOPFRONT_HEIGHT;
  rect(ctx, frame, x, top, width, SHOPFRONT_HEIGHT);
  rect(ctx, '#33424a', x + 2, top + 15, width - 4, SHOPFRONT_HEIGHT - 17);
  rect(ctx, glass, x + 3, top + 16, width - 6, 8);
  rect(ctx, '#5b7078', x + 3, top + 24, width - 6, 8);
  // Shelves and goods as small dark shapes.
  for (let i = x + 5; i < x + width - 6; i += 4) {
    rect(ctx, '#465961', i, top + 20 + (i % 3), 2, 4);
    rect(ctx, '#3b4c54', i + 1, top + 27 + (i % 2), 2, 4);
  }
  const door = x + Math.round(width / 2) - 5;
  rect(ctx, frame, door - 1, top + 15, 12, SHOPFRONT_HEIGHT - 15);
  rect(ctx, '#8ba2a8', door, top + 16, 10, SHOPFRONT_HEIGHT - 17);
  rect(ctx, frame, door + 5, top + 16, 1, SHOPFRONT_HEIGHT - 17);
  ctx.globalAlpha = 0.1;
  rect(ctx, '#cfe6ea', x - 2, ground, width + 4, 3);
  ctx.globalAlpha = 1;
}

function glow(ctx, color, x, y, width, height) {
  for (const [spread, alpha] of [[5, 0.06], [2, 0.1]]) {
    ctx.globalAlpha = alpha;
    rect(ctx, color, x - spread, y - spread, width + spread * 2, height + spread * 2);
  }
  ctx.globalAlpha = 1;
}

/** Sign lettering, one pixel bolder than the pixel font. M and W would fill in. */
function boldText(ctx, text, x, y, color) {
  [...text].forEach((char, i) => {
    drawText(ctx, char, x + i * 7, y, { color });
    if (!'MW'.includes(char)) drawText(ctx, char, x + i * 7 + 1, y, { color });
  });
}

/** Sandwich bar: green fascia, white and yellow letters, arrows at both ends. */
function paintBusway(ctx, x, ground, width) {
  const top = ground - SHOPFRONT_HEIGHT;
  paintShopfront(ctx, x, ground, width, { frame: '#1c4a2c' });
  glow(ctx, '#3aa655', x, top, width, 14);
  rect(ctx, '#11753a', x, top, width, 14);
  rect(ctx, '#f2c230', x, top + 13, width, 1);
  const left = x + Math.round((width - 42) / 2);
  boldText(ctx, 'BUS', left, top + 3, '#f4f3e4');
  boldText(ctx, 'WAY', left + 21, top + 3, '#f7cf3a');
  // Arrow out of the B, arrow out of the Y.
  rect(ctx, '#f4f3e4', left - 6, top + 6, 6, 1);
  rect(ctx, '#f4f3e4', left - 5, top + 5, 1, 3);
  rect(ctx, '#f7cf3a', left + 42, top + 6, 6, 1);
  rect(ctx, '#f7cf3a', left + 46, top + 5, 1, 3);
}

/** Discounter pylon: blue square, yellow disc with a red rim, one tilted red I. */
function paintLittle(ctx, x, ground, width) {
  const height = 38;
  const top = ground - 78;
  rect(ctx, P.metalDark, x + 12, top + height, 3, 78 - height);
  rect(ctx, P.metalDark, x + width - 15, top + height, 3, 78 - height);
  glow(ctx, '#4d7dd8', x, top, width, height);
  rect(ctx, '#174a9c', x, top, width, height);
  const cx = x + width / 2;
  const cy = top + height / 2;
  for (const [rx, ry, color] of [[22, 16, '#d8232a'], [20, 14, '#f8dc2e']]) {
    for (let dy = -ry; dy <= ry; dy += 1) {
      const half = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2));
      rect(ctx, color, cx - half, cy + dy, half * 2, 1);
    }
  }
  const left = Math.round(cx - 17);
  const y = Math.round(cy - 3);
  drawText(ctx, 'L', left, y, { color: '#174a9c' });
  // The I leans over, as if someone had just bumped into it.
  for (let i = 0; i < 7; i += 1) rect(ctx, '#d8232a', left + 9 - Math.floor(i / 2), y + i, 2, 1);
  rect(ctx, '#d8232a', left + 10, y - 3, 2, 2);
  drawText(ctx, 'TTLE', left + 12, y, { color: '#174a9c' });
}

/** Regional supermarket: white fascia, broad green letters, a little red tower. */
function paintMasgau(ctx, x, ground, width) {
  const top = ground - SHOPFRONT_HEIGHT;
  paintShopfront(ctx, x, ground, width, { frame: '#5e6a58' });
  glow(ctx, '#dfe8cf', x, top, width, 14);
  rect(ctx, '#dcdfcf', x, top, width, 14);
  rect(ctx, '#4a8f2c', x, top + 13, width, 1);
  // Emblem: gold ring, green hills, red castle tower.
  disc(ctx, '#e2a02c', x + 12, top + 6, 6);
  disc(ctx, '#f2f1e4', x + 12, top + 6, 5);
  rect(ctx, '#4a8f2c', x + 8, top + 8, 9, 2);
  rect(ctx, '#2f6a24', x + 9, top + 10, 7, 1);
  rect(ctx, '#b51f2a', x + 11, top + 4, 3, 5);
  rect(ctx, '#b51f2a', x + 10, top + 2, 1, 2);
  rect(ctx, '#b51f2a', x + 12, top + 2, 1, 2);
  rect(ctx, '#b51f2a', x + 14, top + 2, 1, 2);
  boldText(ctx, 'MASGAU', x + 24, top + 3, '#3f8a26');
}

/** Drugstore: slanted blue letters over a red and yellow ribbon. */
function paintPm(ctx, x, ground, width) {
  const top = ground - SHOPFRONT_HEIGHT;
  paintShopfront(ctx, x, ground, width, { frame: '#8d9298' });
  const height = 24;
  const signTop = top - height + 14;
  const signX = x + 5;
  const signWidth = width - 10;
  glow(ctx, '#e8ecf4', signX, signTop, signWidth, height);
  rect(ctx, '#e6e7e6', signX, signTop, signWidth, height);
  // Letters are drawn in rows so each can lean to the right.
  const letters = ['####.#...#', '#..#.##.##', '#..#.#.#.#', '####.#...#', '#....#...#', '#....#...#', '#....#...#'];
  letters.forEach((row, i) => {
    [...row].forEach((key, j) => {
      if (key !== '#') return;
      rect(ctx, '#1b3f94', signX + 5 + j * 2 + Math.floor((7 - i) / 2), signTop + 2 + i * 2, 2, 2);
    });
  });
  for (let i = 0; i < signWidth - 4; i += 1) {
    const wave = Math.round(Math.sin((i / signWidth) * Math.PI * 2) * 1.5);
    rect(ctx, '#d8232a', signX + 2 + i, signTop + 19 - wave, 1, 2);
    rect(ctx, '#f6bf26', signX + 2 + i, signTop + 19 + wave, 1, 2);
  }
}
