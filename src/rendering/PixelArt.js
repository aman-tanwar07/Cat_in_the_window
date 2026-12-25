/** Helpers for building pixel art. Sprites are rows of palette keys. */
export function createLayer(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

export function rect(ctx, color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

/** Turns text rows into a canvas. Characters missing from colors are transparent. */
export function spriteFromRows(rows, colors) {
  const { canvas, ctx } = createLayer(Math.max(...rows.map((r) => r.length)), rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((key, x) => {
      if (colors[key]) rect(ctx, colors[key], x, y, 1, 1);
    });
  });
  return canvas;
}

/** A filled circle with stepped edges instead of anti-aliasing. */
export function disc(ctx, color, cx, cy, radius) {
  for (let dy = -radius; dy <= radius; dy += 1) {
    const half = Math.floor(Math.sqrt(radius * radius - dy * dy) + 0.3);
    rect(ctx, color, cx - half, cy + dy, half * 2 + 1, 1);
  }
}
