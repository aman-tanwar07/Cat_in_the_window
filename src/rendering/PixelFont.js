import { createLayer, rect } from './PixelArt.js';

/** Original-size 5 x 7 bitmap font. Each glyph is seven rows of five bits, in hex. */
const GLYPHS = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E',
  E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110F', H: '1111111F111111',
  I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F',
  M: '111B1515111111', N: '11191513111111', O: '0E11111111110E', P: '1E11111E101010',
  Q: '0E11111115120D', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404',
  U: '1111111111110E', V: '11111111110A04', W: '11111115151B11', X: '11110A040A1111',
  Y: '11110A04040404', Z: '1F01020408101F',
  0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E',
  4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808',
  8: '0E11110E11110E', 9: '0E11110F01020C',
  '.': '00000000000C0C', ',': '000000000C0408', '!': '04040404040004', '?': '0E110102040004',
  ':': '000C0C000C0C00', '-': '0000001F000000', '+': '0004041F040400', '/': '00010204081000',
  '%': '18190204081303', "'": '0C040800000000', '×': '0000110A040A11', ' ': '00000000000000',
};

export const GLYPH_HEIGHT = 7;
const ADVANCE = 6;

/** Large text gets a proportionally shorter shadow, which keeps it legible. */
const shadowOffset = (scale) => Math.ceil(scale / 2);

export const textWidth = (text, scale = 1) => Math.max(0, text.length * ADVANCE - 1) * scale;

/** Draws text with its top-left corner at x, y. */
export function drawText(ctx, text, x, y, { color, scale = 1, align = 'left', shadow = null } = {}) {
  const width = textWidth(text, scale);
  const left = Math.round(align === 'center' ? x - width / 2 : align === 'right' ? x - width : x);
  const top = Math.round(y);
  const offset = shadowOffset(scale);
  if (shadow) drawGlyphs(ctx, text, left + offset, top + offset, scale, shadow);
  drawGlyphs(ctx, text, left, top, scale, color);
}

function drawGlyphs(ctx, text, x, y, scale, color) {
  [...text.toUpperCase()].forEach((char, index) => {
    const rows = GLYPHS[char] ?? GLYPHS['?'];
    for (let row = 0; row < GLYPH_HEIGHT; row += 1) {
      const bits = parseInt(rows.slice(row * 2, row * 2 + 2), 16);
      for (let col = 0; col < 5; col += 1) {
        if (bits & (16 >> col)) {
          rect(ctx, color, x + (index * ADVANCE + col) * scale, y + row * scale, scale, scale);
        }
      }
    }
  });
}

/** Renders text to its own canvas, for use inside HTML menus. */
export function renderTextCanvas(text, { color, shadow = null, scale = 1, resolution = 1 }) {
  const pad = shadow ? shadowOffset(scale) : 0;
  const { canvas, ctx } = createLayer(
    (textWidth(text, scale) + pad) * resolution,
    (GLYPH_HEIGHT * scale + pad) * resolution,
  );
  ctx.scale(resolution, resolution);
  drawText(ctx, text, 0, 0, { color, shadow, scale });
  return canvas;
}
