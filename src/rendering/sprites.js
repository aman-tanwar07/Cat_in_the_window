import { PALETTE as P } from '../config/palette.js';
import { spriteFromRows } from './PixelArt.js';

/**
 * Silhouettes stand on the bottom edge of the glass. Keep them within 28 x 28.
 * To use an image file instead, load it and return it from getSprite().
 */
const SILHOUETTE_ROWS = {
  cat: [
    '.....#.......#..........',
    '.....##.....##..........',
    '.....###...###..........',
    '.....#########..........',
    '....###########.........',
    '....###########.........',
    '....###########.........',
    '....###########......##.',
    '....###########.....###.',
    '.....#########......##..',
    '......#######.......##..',
    '......#######.......##..',
    '.....#########......###.',
    '.....##########......##.',
    '....############.....##.',
    '....############.....##.',
    '...##############...###.',
    '...##############...##..',
    '...###############.###..',
    '..###################...',
    '..##################....',
    '..#################.....',
    '..###..############.....',
    '..####.#############....',
  ],
};

const HEART = [
  '..##...##..',
  '.#rr#.#rr#.',
  '#rhrr#rrrr#',
  '#rhrrrrrrr#',
  '#rrrrrrrrr#',
  '.#rrrrrrd#.',
  '..#rrrrd#..',
  '...#rrd#...',
  '....#d#....',
  '.....#.....',
];

const SOUND_ON = [
  '....#......',
  '...##..#...',
  '..###...#..',
  '#####.#..#.',
  '#####..#.#.',
  '#####..#.#.',
  '#####.#..#.',
  '..###...#..',
  '...##..#...',
  '....#......',
];
const SOUND_OFF = [
  '....#......',
  '...##......',
  '..###......',
  '#####.#...#',
  '#####..#.#.',
  '#####...#..',
  '#####..#.#.',
  '..###.#...#',
  '...##......',
  '....#......',
];
const PAUSE = Array(10).fill('.###...###.');

const cache = new Map();
const cached = (key, build) => {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key);
};

export function getSprite(name, color = P.silhouette) {
  return cached(`${name}:${color}`, () => spriteFromRows(SILHOUETTE_ROWS[name], { '#': color }));
}

export function getHeart(full) {
  return cached(`heart:${full}`, () => spriteFromRows(HEART, full
    ? { '#': P.ink, r: P.red, d: '#a83a45', h: '#ffc4b0' }
    : { '#': P.ink, r: '#2c2d2e', d: '#2c2d2e', h: '#2c2d2e' }));
}

/** 17 x 17 reticle with an open centre so it never covers a silhouette. */
export function getCrosshair() {
  return cached('crosshair', () => {
    const size = 17;
    const grid = Array.from({ length: size }, () => Array(size).fill('.'));
    const mid = 8;
    const put = (x, y, key) => { grid[y][x] = key; };
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const d = Math.hypot(x - mid, y - mid);
        if (d >= 5.5 && d < 6.6) put(x, y, 'c');
        else if (d >= 4.6 && d < 7.5) put(x, y, '#');
      }
    }
    for (let i = 0; i < 5; i += 1) {
      for (const [x, y] of [[mid, i], [mid, size - 1 - i], [i, mid], [size - 1 - i, mid]]) {
        put(x, y, 'c');
        const [sx, sy] = x === mid ? [1, 0] : [0, 1];
        put(x + sx, y + sy, grid[y + sy][x + sx] === 'c' ? 'c' : '#');
        put(x - sx, y - sy, grid[y - sy][x - sx] === 'c' ? 'c' : '#');
      }
    }
    put(mid, mid, 'r');
    return spriteFromRows(grid.map((row) => row.join('')), { '#': P.ink, c: P.cream, r: P.red });
  });
}

export function getIcon(name, color = P.cream) {
  const rows = { soundOn: SOUND_ON, soundOff: SOUND_OFF, pause: PAUSE }[name];
  return cached(`icon:${name}:${color}`, () => spriteFromRows(rows, { '#': color }));
}
