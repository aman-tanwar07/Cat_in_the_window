import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/config/levels.js';
import {
  FRAME_SIZE, clientToView, computeView, groundLevel, layoutBuilding, windowAt,
} from '../src/rendering/layout.js';

const SCREENS = [[1920, 1080, 1], [1366, 768, 1], [1280, 720, 2], [2560, 1300, 1.25], [844, 390, 3], [390, 844, 3]];

test('every building fits on every screen without scrolling', () => {
  for (const screen of SCREENS) {
    const view = computeView(...screen);
    for (const level of LEVELS) {
      const { x, y, width } = layoutBuilding(level, view);
      assert.ok(x >= 0 && x + width <= view.width, `${screen}: width`);
      assert.ok(y > 34, `${screen}: clears the HUD`);
      assert.ok(groundLevel(view) < view.height, `${screen}: street visible`);
    }
  }
});

test('a click on any window maps to that window at any canvas size', () => {
  for (const screen of SCREENS) {
    const view = computeView(...screen);
    const canvasRect = { left: 13, top: 7, width: view.width * view.cssScale, height: view.height * view.cssScale };
    for (const level of LEVELS) {
      const layout = layoutBuilding(level, view);
      layout.windows.forEach((w, id) => {
        for (const [dx, dy] of [[0.5, 0.5], [FRAME_SIZE / 2, FRAME_SIZE / 2], [FRAME_SIZE - 0.5, FRAME_SIZE - 0.5]]) {
          const point = clientToView(
            13 + (w.x + dx) * view.cssScale, 7 + (w.y + dy) * view.cssScale, canvasRect, view,
          );
          assert.equal(windowAt(layout, point.x, point.y), id);
        }
      });
    }
  }
});

test('walls, sky and street are not windows', () => {
  const view = computeView(1280, 720);
  const layout = layoutBuilding(LEVELS[0], view);
  const first = layout.windows[0];
  assert.equal(windowAt(layout, 1, 1), null);
  assert.equal(windowAt(layout, first.x - 2, first.y + 5), null);
  assert.equal(windowAt(layout, first.x + 5, first.y + FRAME_SIZE + 2), null);
});

test('buses and people never reach a playable window', () => {
  const BUS_HEIGHT = 50;
  const FAR_LANE = 9;
  for (const screen of SCREENS) {
    const view = computeView(...screen);
    for (const level of LEVELS) {
      const lowest = Math.max(...layoutBuilding(level, view).windows.map((w) => w.y + w.height));
      assert.ok(lowest <= groundLevel(view) + FAR_LANE - BUS_HEIGHT, `${screen}: ${lowest}`);
    }
  }
});
