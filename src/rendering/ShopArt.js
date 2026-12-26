import { PALETTE as P } from '../config/palette.js';
import { disc, rect } from './PixelArt.js';
import { drawText } from './PixelFont.js';

/**
 * Four small advertising boards for fictional shops, two on each side of the
 * residence. They stay low and slightly dim, so the windows keep the attention.
 *
 * offset   Distance from the residence to the near edge of the board.
 * bottom   Height of the board's lower edge above the ground.
 */
const BOARDS = [
  { side: 'left', offset: 46, width: 45, height: 11, bottom: 15, paint: paintBusway },
  { side: 'left', offset: 132, width: 31, height: 19, bottom: 18, paint: paintLittle },
  { side: 'right', offset: 44, width: 21, height: 16, bottom: 17, paint: paintPm },
  { side: 'right', offset: 100, width: 51, height: 11, bottom: 15, paint: paintMasgau },
];

export function paintShopBoards(ctx, { left, right, ground }) {
  for (const { side, offset, width, height, bottom, paint } of BOARDS) {
    const x = side === 'left' ? left - offset - width : right + offset;
    const y = ground - bottom - height;
    rect(ctx, P.metalDark, x + 4, y + height, 1, bottom);
    rect(ctx, P.metalDark, x + width - 5, y + height, 1, bottom);
    paint(ctx, x, y, width, height);
    ctx.globalAlpha = 0.18;
    rect(ctx, P.ink, x, y, width, height);
    ctx.globalAlpha = 1;
  }
}

/** Green board, white and yellow letters, an arrow at both ends. */
function paintBusway(ctx, x, y, width, height) {
  rect(ctx, '#11753a', x, y, width, height);
  drawText(ctx, 'BUS', x + 5, y + 2, { color: '#f4f3e4' });
  drawText(ctx, 'WAY', x + 23, y + 2, { color: '#f7cf3a' });
  rect(ctx, '#f4f3e4', x + 1, y + 5, 1, 1);
  rect(ctx, '#f4f3e4', x + 2, y + 4, 1, 3);
  rect(ctx, '#f7cf3a', x + 43, y + 5, 1, 1);
  rect(ctx, '#f7cf3a', x + 42, y + 4, 1, 3);
}

/** Blue board, yellow oval with a red rim, one tilted red I. */
function paintLittle(ctx, x, y, width, height) {
  rect(ctx, '#174a9c', x, y, width, height);
  const cx = x + Math.floor(width / 2);
  const cy = y + Math.floor(height / 2);
  for (const [rx, ry, color] of [[15, 9, '#d8232a'], [14, 8, '#f8dc2e']]) {
    for (let dy = -ry; dy <= ry; dy += 1) {
      const half = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2));
      rect(ctx, color, cx - half, cy + dy, half * 2 + 1, 1);
    }
  }
  // The pixel font is too wide here, so the name is a tiny drawing of its own.
  const letters = [
    ['#174a9c', ['#.......###.###.#...###', '#........#...#..#...#..', '#........#...#..#...##.', '#........#...#..#...#..', '###......#...#..###.###']],
    ['#d8232a', ['......#', '.......', '.....#.', '.....#.', '....#..']],
  ];
  for (const [color, rows] of letters) {
    rows.forEach((row, dy) => [...row].forEach((key, dx) => {
      if (key === '#') rect(ctx, color, cx - 11 + dx, cy - 2 + dy, 1, 1);
    }));
  }
}

/** White board, green letters, a little red castle tower in a gold ring. */
function paintMasgau(ctx, x, y, width, height) {
  rect(ctx, '#dcdfcf', x, y, width, height);
  disc(ctx, '#e2a02c', x + 6, y + 5, 4);
  disc(ctx, '#f2f1e4', x + 6, y + 5, 3);
  rect(ctx, '#b51f2a', x + 5, y + 3, 3, 3);
  rect(ctx, '#4a8f2c', x + 4, y + 6, 5, 2);
  drawText(ctx, 'MASGAU', x + 14, y + 2, { color: '#3f8a26' });
}

/** White board, blue letters over a red and yellow ribbon. */
function paintPm(ctx, x, y, width, height) {
  rect(ctx, '#e6e7e6', x, y, width, height);
  drawText(ctx, 'PM', x + 5, y + 2, { color: '#1b3f94' });
  rect(ctx, '#d8232a', x + 3, y + 11, 9, 1);
  rect(ctx, '#d8232a', x + 11, y + 12, 7, 1);
  rect(ctx, '#f6bf26', x + 3, y + 12, 8, 1);
  rect(ctx, '#f6bf26', x + 12, y + 11, 6, 1);
}
