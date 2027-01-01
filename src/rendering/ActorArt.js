import { PALETTE as P } from '../config/palette.js';
import { drawCharacter } from './CharacterArt.js';
import { rect } from './PixelArt.js';
import { drawText, textWidth } from './PixelFont.js';
import { drawDog, drawWaterPistol, sceneLook } from './SceneArt.js';

const HEAD_HEIGHT = 38;
const UMBRELLAS = { aman: ['#2f8f8a', '#4fb8b0'], kenta: ['#b23a35', '#d8605a'], kota: ['#4a5fa8', '#7288cf'], kimono: ['#d8cfae', '#f4ecd2'], sailor: ['#7a8fb0', '#a9bad4'] };

/**
 * How each reaction to water looks. A function gets the time since the splash
 * in ms and returns changes to the normal pose, plus:
 * lift (pixels off the ground), shiftX, says, and draw for anything extra.
 */
const LOOKS = {
  startled: (age) => ({
    animation: 'front',
    lift: age < 420 ? Math.sin((age / 420) * Math.PI) * 9 : 0,
    says: '!',
  }),
  shake: (age) => ({
    animation: 'front',
    facing: Math.floor(age / 70) % 2 ? 1 : -1,
    shiftX: Math.floor(age / 70) % 2 ? 1 : -1,
    says: 'BRRR!',
    draw: (ctx, x, floor) => drawSpray(ctx, x, floor - 24, age),
  }),
  angry: (age) => ({ animation: 'angry', phase: age / 130, lift: age % 260 < 70 ? 1 : 0, says: 'HEY!' }),
  laugh: (age) => ({ animation: 'front', lift: age % 220 < 110 ? 1 : 0, says: 'HA HA!' }),
  slip: (age, duration) => {
    if (age < 160) return { animation: 'run', phase: 0, lift: 5, says: 'OOPS!' };
    if (age > duration - 250) return { animation: 'front', says: 'OOPS!' };
    return {
      animation: 'idle',
      phase: 0,
      isLying: true,
      says: 'OOPS!',
      draw: (ctx, x, floor, facing) => drawStars(ctx, x - facing * 17, floor - 13, age),
    };
  },
  flee: () => ({ animation: 'run', says: 'AAAH!' }),
  // Friends, and people who watch the player.
  point: (age, duration, { reaction }) => ({
    animation: 'reach', phase: age % 300 < 150 ? 0 : 1, facing: reaction.towards, lift: age % 300 < 150 ? 1 : 0, says: 'GOT YOU!',
  }),
  hail: () => ({ says: 'HI!' }),
  cheer: (age) => ({ animation: 'cheer', phase: age / 110, lift: Math.abs(Math.sin(age / 130)) * 4, says: 'YEAH!' }),
  groan: () => ({ animation: 'front', says: 'OH NO!' }),
  /** Pulls out a small water pistol and gets a friend back. */
  payback: (age, duration, { reaction, x: from }) => {
    const facing = Math.sign(reaction.target.x - from) || 1;
    if (age < 500) return { animation: 'angry', phase: age / 130, says: 'OH YEAH?' };
    return {
      animation: 'reach',
      phase: 0,
      facing,
      draw: (ctx, x, floor) => drawWaterPistol(ctx, x, floor, facing, Math.abs(reaction.target.x - from), age - 500),
    };
  },
  soaked: (age, duration, { reaction }) => {
    if (age < 750) return { animation: 'front', lift: age % 220 < 110 ? 1 : 0, says: 'HA HA!' };
    return {
      animation: 'front',
      shiftX: age < 1500 ? -reaction.towards * (Math.floor(age / 80) % 2) : 0,
      says: 'HEY!',
      draw: (ctx, x, floor) => drawDrips(ctx, x, floor - 34, age - 750),
    };
  },
  umbrella: (age, duration, { who }) => ({
    draw: (ctx, x, floor, facing) => drawUmbrella(ctx, x + facing * 5, floor, who, Math.min(1, age / 180, (duration - age) / 180)),
  }),
};

/** A person with shadow, and whatever the water made them do. */
export function drawActor(ctx, actor, x, floor) {
  const { reaction, scene, fade } = actor;
  const look = reaction ? LOOKS[reaction.id](reaction.age, reaction.durationMs, actor) : scene ? sceneLook(actor) : {};
  const { lift = 0, shiftX = 0, says, draw, ...pose } = look;

  const shadow = pose.isLying ? 18 : 8;
  ctx.globalAlpha = 0.35 * (1 - fade);
  rect(ctx, '#000000', x - shadow, floor - 1, shadow * 2, 2);
  rect(ctx, '#000000', x - shadow + 3, floor + 1, shadow * 2 - 6, 1);
  ctx.globalAlpha = 1;

  if (actor.hasDog) drawDog(ctx, actor, x, floor);
  drawCharacter(ctx, { ...actor, ...pose }, x + shiftX, floor - lift);
  draw?.(ctx, x, floor, actor.facing);
  if (reaction?.isWet) drawDrips(ctx, x, floor - (pose.isLying ? 14 : 34), reaction.age);
  if (says && (!reaction || reaction.age < reaction.durationMs - 150)) {
    drawBubble(ctx, says, x, floor - (pose.isLying ? 26 : HEAD_HEIGHT + 2) - Math.round(lift));
  }
}

/** Drops that run off after the splash. */
function drawDrips(ctx, x, top, age) {
  if (age > 750) return;
  for (let i = 0; i < 11; i += 1) {
    const t = age / 1000 - (i % 4) * 0.06;
    if (t < 0) continue;
    const dx = ((i * 7) % 17) - 8;
    const y = top + ((i * 5) % 12) - 8 * t + 130 * t * t;
    if (y > top + 36) continue;
    rect(ctx, i % 3 ? P.water : P.waterLight, x + dx * (1 + t), y, i % 4 ? 1 : 2, 2);
  }
}

/** Water flung to both sides, in waves. */
function drawSpray(ctx, x, y, age) {
  for (let i = 0; i < 14; i += 1) {
    const t = ((age + i * 53) % 420) / 420;
    const side = i % 2 ? 1 : -1;
    const dx = side * (7 + t * 15);
    const dy = ((i * 5) % 20) - 12 - 6 * t + 16 * t * t;
    ctx.globalAlpha = 1 - t * 0.7;
    rect(ctx, i % 3 ? P.water : P.waterLight, x + dx, y + dy, 2, 1);
  }
  ctx.globalAlpha = 1;
}

function drawStars(ctx, x, y, age) {
  for (let i = 0; i < 3; i += 1) {
    const angle = age / 170 + (i / 3) * Math.PI * 2;
    const sx = x + Math.cos(angle) * 8;
    const sy = y + Math.sin(angle) * 2.5;
    rect(ctx, P.gold, sx - 1, sy, 3, 1);
    rect(ctx, P.gold, sx, sy - 1, 1, 3);
  }
}

/** open runs from 0 (folded) to 1. */
function drawUmbrella(ctx, x, floor, who, open) {
  const [dark, light] = UMBRELLAS[who] ?? UMBRELLAS.aman;
  const top = floor - 48;
  rect(ctx, P.ink, x, top, 1, 31);
  const half = 3 + Math.round(open * 10);
  for (let i = 0; i < 8; i += 1) {
    const reach = Math.round(half * Math.sqrt((i + 1) / 8));
    rect(ctx, P.ink, x - reach - 1, top + i, reach * 2 + 3, 1);
    rect(ctx, dark, x - reach, top + i, reach * 2 + 1, 1);
    rect(ctx, light, x - Math.round(reach * 0.6), top + i, Math.round(reach * 0.5), 1);
  }
  rect(ctx, P.ink, x - half - 1, top + 8, half * 2 + 3, 1);
}

function drawBubble(ctx, text, x, bottom) {
  const width = textWidth(text) + 6;
  const left = Math.round(x - width / 2);
  const top = bottom - 13;
  rect(ctx, P.ink, left - 1, top, width + 2, 11);
  rect(ctx, P.ink, left, top - 1, width, 13);
  rect(ctx, P.cream, left, top, width, 11);
  rect(ctx, P.ink, x - 2, top + 11, 5, 1);
  rect(ctx, P.cream, x - 1, top + 11, 3, 1);
  rect(ctx, P.cream, x, top + 12, 1, 1);
  drawText(ctx, text, left + 3, top + 2, { color: P.ink });
}
