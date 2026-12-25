/**
 * All geometry, in virtual pixels. Drawing and hit testing share these numbers,
 * so what the player sees is exactly what can be shot.
 */
export const SAFE_WIDTH = 420;
export const SAFE_HEIGHT = 360;

export const CELL_WIDTH = 54;
export const FLOOR_HEIGHT = 50;
export const WALL_MARGIN = 14;
export const CORNICE_HEIGHT = 14;
export const LOBBY_HEIGHT = 38;
export const FRAME_SIZE = 36;
export const GLASS_INSET = 3;
export const GLASS_SIZE = FRAME_SIZE - GLASS_INSET * 2;
const FRAME_OFFSET_Y = 7;
/** Street space kept below the building inside the safe area. */
const PAVEMENT_HEIGHT = 16;

/**
 * Chooses how many screen pixels one virtual pixel covers. The safe area always
 * fits; any space left over shows more city. Scaling snaps to a whole number of
 * device pixels when that costs little size, which gives perfectly even pixels.
 */
export function computeView(cssWidth, cssHeight, pixelRatio = 1) {
  const fit = Math.min((cssWidth * pixelRatio) / SAFE_WIDTH, (cssHeight * pixelRatio) / SAFE_HEIGHT);
  const whole = Math.floor(fit);
  const deviceScale = whole >= 1 && whole / fit >= 0.88 ? whole : fit;
  return {
    width: Math.ceil((cssWidth * pixelRatio) / deviceScale),
    height: Math.ceil((cssHeight * pixelRatio) / deviceScale),
    deviceScale,
    cssScale: deviceScale / pixelRatio,
  };
}

export function groundLevel(view) {
  return Math.round(view.height / 2 + SAFE_HEIGHT / 2 - PAVEMENT_HEIGHT);
}

export function layoutBuilding({ rows, cols }, view, centreX = view.width / 2) {
  const width = cols * CELL_WIDTH + WALL_MARGIN * 2;
  const height = CORNICE_HEIGHT + rows * FLOOR_HEIGHT + LOBBY_HEIGHT;
  const x = Math.round(centreX - width / 2);
  const y = groundLevel(view) - height;
  const windows = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      windows.push({
        x: x + WALL_MARGIN + col * CELL_WIDTH + (CELL_WIDTH - FRAME_SIZE) / 2,
        y: y + CORNICE_HEIGHT + row * FLOOR_HEIGHT + FRAME_OFFSET_Y,
        width: FRAME_SIZE,
        height: FRAME_SIZE,
      });
    }
  }
  return { x, y, width, height, rows, cols, windows };
}

/** Index of the window containing the point, or null. */
export function windowAt(layout, x, y) {
  const index = layout.windows.findIndex(
    (r) => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height,
  );
  return index === -1 ? null : index;
}

/** Converts browser coordinates to virtual pixels for a canvas of any CSS size. */
export function clientToView(clientX, clientY, canvasRect, view) {
  return {
    x: ((clientX - canvasRect.left) / canvasRect.width) * view.width,
    y: ((clientY - canvasRect.top) / canvasRect.height) * view.height,
  };
}
