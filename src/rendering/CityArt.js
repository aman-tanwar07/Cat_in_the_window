import { PALETTE as P } from '../config/palette.js';
import { seededSource } from '../core/Random.js';
import { createLayer, disc, rect } from './PixelArt.js';

const SKY_BANDS = [P.skyTop, P.sky1, P.sky2, P.sky3, P.sky4, P.sky5];

/** Sky, distant neighbourhood, lawn and plaza, painted once per screen size. */
export function paintCity(view, ground) {
  const { canvas, ctx } = createLayer(view.width, view.height);
  const random = seededSource(2024);
  paintSky(ctx, view.width, ground);
  const stars = paintStars(ctx, view.width, ground, random);
  paintMoon(ctx, Math.round(view.width * 0.9), Math.max(62, ground - 276));
  paintCloudBanks(ctx, view.width, ground, random);
  paintBlocks(ctx, view.width, ground, random);
  paintPlaza(ctx, view, ground, random);
  return { canvas, stars, cloud: paintCloud() };
}

function paintSky(ctx, w, ground) {
  const band = ground / SKY_BANDS.length;
  SKY_BANDS.forEach((color, i) => {
    const top = Math.round(i * band);
    rect(ctx, color, 0, top, w, Math.ceil(band) + 1);
    if (i === 0) return;
    // Thinning rows of dots blend each band into the one above.
    ctx.fillStyle = color;
    for (let x = 0; x < w; x += 2) {
      ctx.fillRect(x, top - 1, 1, 1);
      ctx.fillRect(x + 1, top - 2, 1, 1);
      if (x % 4 === 0) ctx.fillRect(x, top - 4, 1, 1);
      if (x % 8 === 0) ctx.fillRect(x + 2, top - 7, 1, 1);
    }
  });
}

/** Only a few stars make it through the overcast. */
function paintStars(ctx, w, ground, random) {
  const twinkling = [];
  const count = Math.round((w * ground) / 6000);
  for (let i = 0; i < count; i += 1) {
    const x = Math.floor(random() * w);
    const y = Math.floor(random() ** 1.6 * ground * 0.5);
    if (i % 6 === 0) {
      twinkling.push({ x, y, phase: random() * Math.PI * 2 });
    } else {
      ctx.globalAlpha = 0.15 + random() * 0.35;
      rect(ctx, P.star, x, y, 1, 1);
    }
  }
  ctx.globalAlpha = 1;
  return twinkling;
}

/** A hazy moon behind thin cloud. */
function paintMoon(ctx, x, y) {
  for (const [radius, alpha] of [[44, 0.04], [34, 0.05], [25, 0.07], [18, 0.1]]) {
    ctx.globalAlpha = alpha;
    disc(ctx, P.moon, x, y, radius);
  }
  ctx.globalAlpha = 0.8;
  disc(ctx, P.moonShade, x, y, 12);
  disc(ctx, P.moon, x - 1, y - 1, 10);
  disc(ctx, P.moonShade, x - 4, y - 3, 2);
  disc(ctx, P.moonShade, x + 3, y + 3, 3);
  ctx.globalAlpha = 1;
}

/** Broad streaks of cloud lit from the town below. */
function paintCloudBanks(ctx, w, ground, random) {
  for (let i = 0; i < 26; i += 1) {
    const y = ground * (0.08 + random() * 0.62);
    const length = 70 + random() * 190;
    const x = random() * (w + 100) - 100;
    ctx.globalAlpha = 0.1 + random() * 0.14;
    for (let row = 0; row < 5; row += 1) {
      const inset = Math.abs(row - 2) * (10 + random() * 14);
      rect(ctx, P.sky5, x + inset, y + row * 2, length - inset * 2, 2);
    }
  }
  ctx.globalAlpha = 1;
}

/** Low housing blocks and bushes on the horizon, with a few faint street lights. */
function paintBlocks(ctx, w, ground, random) {
  for (const [color, min, max] of [[P.farBlock, 58, 92], [P.nearBlock, 30, 56]]) {
    for (let x = -10; x < w;) {
      const width = 50 + random() * 70;
      const height = Math.round(min + random() * (max - min));
      rect(ctx, color, x, ground - height, width, height);
      rect(ctx, color, x - 2, ground - height - 2, width + 4, 2);
      for (let ly = ground - height + 8; ly < ground - 10; ly += 9) {
        for (let lx = x + 5; lx < x + width - 5; lx += 7) {
          if (random() < 0.06) rect(ctx, P.distantLight, lx, ly, 2, 2);
        }
      }
      x += width + random() * 22;
    }
  }
}

function paintPlaza(ctx, view, ground, random) {
  const { width: w, height: h } = view;
  const depth = h - ground;
  // A strip of lawn, then the wet paving of the forecourt.
  rect(ctx, P.grass, 0, ground, w, 4);
  for (let i = 0; i < w; i += 1) rect(ctx, P.grassLit, random() * w, ground + random() * 4, 2, 1);
  rect(ctx, P.pavingLine, 0, ground + 4, w, 1);
  rect(ctx, P.paving, 0, ground + 5, w, depth);

  // Joints fan out from the entrance and rows widen towards the viewer.
  const mid = w / 2;
  for (let column = -24; column <= 24; column += 1) {
    for (let y = ground + 5; y < h; y += 1) {
      rect(ctx, '#46474a', mid + column * (34 + (y - ground) * 0.5), y, 1, 1);
    }
  }
  for (let y = ground + 10, gap = 8; y < h; y += gap, gap += 5) rect(ctx, P.pavingLine, 0, y, w, 1);
  for (let i = 0; i < (w * depth) / 90; i += 1) {
    ctx.globalAlpha = 0.25;
    rect(ctx, random() < 0.5 ? '#565b66' : '#222428', random() * w, ground + 6 + random() * depth, 3 + random() * 5, 1);
  }
  ctx.globalAlpha = 1;
}

function paintCloud() {
  const { canvas, ctx } = createLayer(120, 12);
  ctx.globalAlpha = 0.4;
  rect(ctx, P.cloud, 14, 7, 96, 3);
  rect(ctx, P.cloud, 30, 4, 58, 3);
  rect(ctx, P.cloud, 44, 2, 26, 2);
  rect(ctx, P.cloud, 0, 10, 120, 1);
  return canvas;
}
