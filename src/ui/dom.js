import { PALETTE as P } from '../config/palette.js';
import { renderTextCanvas } from '../rendering/PixelFont.js';

/** Text canvases are drawn this many times larger so they stay sharp when scaled. */
const TEXT_RESOLUTION = 6;

export function el(tag, { className, attrs = {}, on = {} } = {}, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  for (const [type, listener] of Object.entries(on)) node.addEventListener(type, listener);
  node.append(...children.filter(Boolean));
  return node;
}

/** Sizes a canvas in menu pixels, so CSS scales it with the rest of the interface. */
export function sized(canvas, width, height) {
  canvas.style.width = `calc(var(--m) * ${width})`;
  canvas.style.height = `calc(var(--m) * ${height})`;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

/** Pixel-font text that wraps between words and is still read by screen readers. */
export function pixelText(text, { color = P.cream, scale = 1, shadow = null, tag = 'span', className = '' } = {}) {
  const words = text.split(' ').map((word) => {
    const canvas = renderTextCanvas(word, { color, scale, shadow, resolution: TEXT_RESOLUTION });
    return sized(canvas, canvas.width / TEXT_RESOLUTION, canvas.height / TEXT_RESOLUTION);
  });
  const visual = el('span', { className: 'words' }, ...words);
  visual.style.gap = `calc(var(--m) * ${scale * 4}) calc(var(--m) * ${scale * 5})`;
  return el(tag, { className: `text ${className}` }, visual, el('span', { className: 'sr-only' }, text));
}
