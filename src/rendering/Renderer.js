import { PALETTE as P } from '../config/palette.js';
import { WindowVisual } from '../gameplay/Window.js';
import { paintBuilding } from './BuildingArt.js';
import { paintCity } from './CityArt.js';
import { computeView, groundLevel, layoutBuilding } from './layout.js';
import { createLayer, rect } from './PixelArt.js';
import { getCrosshair } from './sprites.js';
import { drawStreetLife } from './StreetArt.js';
import { drawGlow, drawWindow } from './WindowArt.js';

const LIGHT_FADE_MS = 110;
const MAX_UPSCALE = 6;

/**
 * Draws the scene at low resolution, then enlarges it without smoothing.
 * It reads game data but never changes it.
 */
export class Renderer {
  constructor(canvas, silhouettes) {
    this.canvas = canvas;
    this.silhouettes = silhouettes;
    this.screen = canvas.getContext('2d', { alpha: false });
    this.reduceMotion = false;
    this.time = 0;
    this.lightLevels = new WeakMap();
    this.resize();
  }

  resize() {
    this.view = computeView(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    const { width, height, deviceScale, cssScale } = this.view;
    this.upscale = Math.min(MAX_UPSCALE, Math.ceil(deviceScale));
    this.canvas.width = width * this.upscale;
    this.canvas.height = height * this.upscale;
    this.canvas.style.width = `${width * cssScale}px`;
    this.canvas.style.height = `${height * cssScale}px`;
    this.scene = createLayer(width, height);
    this.city = paintCity(this.view, groundLevel(this.view));
    this.facade = null;
  }

  /** The layout is reused until the building, its position or the screen changes. */
  layoutFor(building, centreX, facade) {
    const key = `${building.rows}x${building.cols}@${Math.round(centreX)}:${facade}`;
    if (this.facade?.key !== key) {
      const layout = layoutBuilding(building, this.view, centreX);
      this.facade = { key, layout, art: paintBuilding(layout, this.view, facade) };
    }
    return this.facade.layout;
  }

  /**
   * frame: { building, facade, centreX, effects, street, blackout, powerCut,
   *          now, fade, crosshair, drawOverlay }
   * blackout hides the windows' contents, so pausing cannot be used to look around.
   */
  render(frame, deltaMs) {
    this.time += deltaMs;
    const { ctx } = this.scene;
    const { width, height } = this.view;

    ctx.drawImage(this.city.canvas, 0, 0);
    this.#drawSkyLife(ctx);

    const layout = this.layoutFor(frame.building, frame.centreX, frame.facade);
    ctx.drawImage(this.facade.art, 0, 0);
    this.#drawWindows(ctx, frame, layout, deltaMs);
    if (frame.street) drawStreetLife(ctx, frame.street, this.view, this.time);
    if (frame.powerCut) {
      ctx.globalAlpha = 0.35;
      rect(ctx, P.ink, 0, 0, width, height);
      ctx.globalAlpha = 1;
    }
    this.#drawErrorEdges(ctx, frame.effects.errorFlash);
    frame.drawOverlay?.(ctx, this.view);

    if (frame.fade > 0) {
      ctx.globalAlpha = frame.fade;
      rect(ctx, P.ink, 0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    this.screen.imageSmoothingEnabled = false;
    this.screen.drawImage(this.scene.canvas, 0, 0, this.canvas.width, this.canvas.height);
    if (frame.crosshair) this.#drawCrosshair(frame.crosshair, frame.effects.recoil);
  }

  #drawWindows(ctx, { building, effects, blackout, now = 0 }, layout, deltaMs) {
    const occupied = [];
    building.windows.forEach((window, i) => {
      const rectangle = layout.windows[i];
      const { curtain, id } = window;
      const target = blackout ? null : window.hasActiveTarget ? window.target : window.departing;
      if (target) this.lightLevels.set(window, 1);
      const level = target ? 1 : this.#lightLevel(window, blackout, deltaMs) * this.#flicker(window, now);
      drawGlow(ctx, rectangle, level);
      drawWindow(ctx, rectangle, { lightLevel: level, curtain, id });
      if (target) occupied.push([rectangle, window, target]);
    });
    effects.draw(ctx);
    // Silhouettes go on last: no effect can ever cover a cat that is still active.
    for (const [rectangle, window, target] of occupied) {
      drawWindow(ctx, rectangle, {
        lightLevel: 1,
        curtain: window.curtain,
        id: window.id,
        golden: this.silhouettes[target.type].golden,
        sparkle: this.reduceMotion ? null : this.time,
        silhouette: target.pose,
        ...this.#walk(window, target, building, now),
      });
    }
  }

  /** A cat on its way next door slides out of one window and into the other. */
  #walk(window, target, building, now) {
    if (!target.move) return {};
    const { fromId, startedAt, endsAt } = target.move;
    const direction = Math.sign(building.getWindow(target.windowId).col - building.getWindow(fromId).col);
    const progress = Math.min(1, (now - startedAt) / (endsAt - startedAt));
    const slide = direction * (window.id === fromId ? progress : progress - 1);
    return { silhouette: 'catWalking', flip: direction > 0, slide };
  }

  /** Two soft dips in brightness. The window still counts as lit. */
  #flicker({ flicker }, now) {
    if (!flicker || this.reduceMotion || now >= flicker.endsAt) return 1;
    const progress = (now - flicker.startedAt) / (flicker.endsAt - flicker.startedAt);
    return 1 - 0.35 * (1 - Math.cos(progress * Math.PI * 4));
  }

  #lightLevel(window, blackout, deltaMs) {
    const goal = window.lit && !blackout ? 1 : 0;
    const level = this.lightLevels.get(window) ?? goal;
    const change = deltaMs / LIGHT_FADE_MS;
    const next = goal > level ? Math.min(goal, level + change) : Math.max(goal, level - change);
    this.lightLevels.set(window, next);
    return next;
  }

  #drawSkyLife(ctx) {
    const time = this.reduceMotion ? 0 : this.time;
    for (const star of this.city.stars) {
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time / 900 + star.phase);
      rect(ctx, P.star, star.x, star.y, 1, 1);
    }
    ctx.globalAlpha = 1;
    const span = this.view.width + 100;
    [[0.1, 58, 0.004], [0.55, 96, 0.0025], [0.8, 34, 0.003]].forEach(([start, y, speed]) => {
      const x = ((start * span + time * speed) % span) - 96;
      ctx.drawImage(this.city.cloud, Math.round(x), y);
    });
  }

  #drawErrorEdges(ctx, strength) {
    if (strength <= 0) return;
    const { width, height } = this.view;
    [6, 4, 2].forEach((size, i) => {
      ctx.globalAlpha = strength * (0.25 + i * 0.15);
      rect(ctx, P.red, 0, 0, width, size);
      rect(ctx, P.red, 0, height - size, width, size);
      rect(ctx, P.red, 0, size, size, height - size * 2);
      rect(ctx, P.red, width - size, size, size, height - size * 2);
    });
    ctx.globalAlpha = 1;
  }

  /** Drawn at full resolution so aiming is as smooth as the mouse. */
  #drawCrosshair({ x, y }, recoil) {
    const sprite = getCrosshair();
    const u = this.upscale;
    const kick = this.reduceMotion ? 0 : recoil;
    const size = sprite.width * u * (1 + kick * 0.35);
    const cy = y * u - kick * 3 * u;
    this.screen.drawImage(
      sprite, Math.round(x * u - size / 2), Math.round(cy - size / 2), Math.round(size), Math.round(size),
    );
  }
}
