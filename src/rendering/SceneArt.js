import { PALETTE as P } from '../config/palette.js';
import { HANDS, SHOULDER_HEIGHT } from './CharacterArt.js';
import { disc, rect, spriteFromRows } from './PixelArt.js';

const GREETINGS = { aman: 'HEY!', kenta: 'YO!', kota: 'HI!', kimono: 'KONNICHIWA!', sailor: 'HELLO!' };
const TALK = [
  ['SAW THE CAT?', 'WHERE?', 'UP THERE!', 'SO CUTE!', 'HA HA!'],
  ['WHICH WINDOW?', 'THAT ONE!', 'NO WAY!', 'IT MOVED!', 'AGAIN?'],
  ['NICE NIGHT!', 'YES!', 'WHO IS WET?', 'NOT ME!', 'HA HA!'],
  ['CATS OR DOGS?', 'CATS!', 'DOGS!', 'BOTH!', 'HA HA!'],
];
const TALK_MS = 1100;
const THROW_MS = 1000;
const HOLD_MS = 280;
const FLASHES = [1500, 2900];

/** Whose turn it is when everyone gets an equal share of the scene. */
const speaker = ({ age, durationMs, cast }) => Math.min(cast.length - 1, Math.floor((age / durationMs) * cast.length));
const towards = (from, to) => Math.sign(to.x - from.x) || from.facing;
const hop = (age, height = 3) => Math.abs(Math.sin(age / 140)) * height;
/** Where a hand in a 'reach' pose is on the screen. */
const handAt = (x, floor, facing, pose = 'out') => [
  x + facing * HANDS[pose][0], floor - SHOULDER_HEIGHT + HANDS[pose][1],
];

/**
 * How each activity looks for one person. A function gets the scene, the actor and
 * the actor's place in the cast, and returns the same things as LOOKS in ActorArt.js.
 */
const SCENES = {
  greet: (scene, actor, i) => {
    const isSpeaking = speaker(scene) === i;
    const pose = actor.who === 'kimono' ? { animation: isSpeaking ? 'bow' : 'idle' } : { animation: isSpeaking ? 'angry' : 'front', phase: scene.age / 150 };
    return { ...pose, says: isSpeaking ? GREETINGS[actor.who] : null };
  },
  goodbye: (scene, actor, i) => ({
    animation: 'angry', phase: scene.age / 150, says: i === (scene.age < scene.durationMs / 2 ? 0 : 1) ? 'BYE!' : null,
  }),

  chat: (scene, actor, i) => {
    const turn = Math.floor(scene.age / TALK_MS);
    const talking = turn % scene.cast.length;
    const lines = TALK[Math.floor(scene.seed * TALK.length)];
    if (talking === i) {
      const other = scene.cast[(i + 1) % scene.cast.length];
      return {
        animation: 'reach', phase: scene.age % 500 < 250 ? 0 : 1, facing: towards(actor, other), says: turn < lines.length ? lines[turn] : 'HA HA!',
      };
    }
    return { animation: 'idle', facing: towards(actor, scene.cast[talking]) };
  },

  /** The first one holds the phone, the rest squeeze in and pose. */
  selfie: ({ age, cast }, actor, i) => {
    const middle = cast.reduce((sum, a) => sum + a.x, 0) / cast.length;
    const shiftX = Math.round((middle - actor.x) * 0.2 * Math.min(1, age / 600));
    const flash = FLASHES.some((at) => age >= at && age < at + 130);
    if (i > 0) return { animation: age > 900 ? (i % 2 ? 'angry' : 'cheer') : 'front', phase: 0, shiftX };
    return {
      animation: 'reach',
      phase: 4,
      shiftX,
      facing: towards(actor, { x: middle }),
      says: age > 700 && age < FLASHES[0] ? 'CHEESE!' : null,
      draw: (ctx, x, floor, facing) => drawPhone(ctx, ...handAt(x + shiftX, floor, facing, 'up'), flash),
    };
  },

  snack: ({ age, cast }, actor, i) => {
    // With a face mask on, it stays in the hand for later.
    const isEating = actor.who !== 'sailor' && age % 1400 > 900 + i * 60;
    return {
      animation: isEating ? 'idle' : 'reach',
      phase: 0,
      says: speakerAt(age, 1000, cast.length) === i && age > 1000 ? 'YUM!' : null,
      draw: (ctx, x, floor, facing) => {
        const [hx, hy] = isEating ? [x + facing * 6, floor - 29] : handAt(x, floor, facing);
        drawTaiyaki(ctx, hx, hy - 3, age + i * 300);
      },
    };
  },

  toss: (scene, actor, i) => {
    const { from, to, t } = ballTurn(scene);
    const other = scene.cast[i === from ? to : from];
    const isCatching = (i === from && t < 0.15) || (i === to && t > 0.7);
    return {
      animation: isCatching ? 'reach' : 'idle',
      phase: i === from ? 4 : 0,
      facing: other === actor ? actor.facing : towards(actor, other),
      says: i === to && t > 0.3 && t < 0.9 && Math.floor(scene.age / THROW_MS) % 3 === 0 ? 'MINE!' : null,
    };
  },

  dance: ({ age }, actor, i) => ({
    animation: 'dance',
    phase: age / 110 + i * 2,
    lift: age % 440 < 220 ? 1 : 0,
    draw: (ctx, x, floor) => drawNotes(ctx, x, floor - 40, age + i * 400),
  }),

  sparklers: ({ age, seed }, actor, i) => ({
    animation: 'reach',
    phase: (Math.floor(age / 1200) + i) % 2 ? 4 : 0,
    draw: (ctx, x, floor, facing) => {
      const pose = (Math.floor(age / 1200) + i) % 2 ? 'up' : 'out';
      drawSparkler(ctx, ...handAt(x, floor, facing, pose), facing, age + i * 77 + seed * 100);
    },
    says: i === 0 && age > 800 && age < 2200 ? 'PRETTY!' : null,
  }),

  highFive: ({ age, cast }, actor, i) => {
    const other = cast[1 - i];
    const close = Math.min(1, age / 350, Math.max(0, (1900 - age) / 300));
    const shiftX = Math.round(Math.max(0, Math.abs(other.x - actor.x) - 18) / 2 * close) * towards(actor, other);
    return {
      animation: age < 350 ? 'idle' : 'reach',
      phase: 4,
      shiftX,
      lift: age > 500 && age < 760 ? Math.sin(((age - 500) / 260) * Math.PI) * 5 : 0,
      facing: towards(actor, other),
      says: i === 0 && age > 800 ? 'YEAH!' : null,
    };
  },

  /** Rock, paper, scissors: three shakes, then the result. */
  handGame: (scene, actor, i) => {
    const { age, cast, seed } = scene;
    const facing = towards(actor, cast[1 - i]);
    const [mine, isWinner] = handResult(seed, i);
    if (age < 1800) {
      const beat = Math.min(2, Math.floor(age / 600));
      return {
        animation: 'reach', phase: age % 600 < 300 ? 4 : 0, facing, says: i === 0 ? ['ROCK', 'PAPER', 'SCISSORS'][beat] : null,
      };
    }
    const draw = (ctx, x, floor) => drawHandSign(ctx, x, floor - 49, mine);
    if (age < 2700) return { animation: 'reach', phase: 0, facing, draw };
    return isWinner
      ? { animation: 'cheer', phase: age / 110, lift: hop(age, 4), says: 'I WIN!' }
      : { animation: 'front' };
  },

  /** The first in the cast is the dog's owner. */
  pet: ({ age, cast }, actor, i) => {
    if (i === 0) return { animation: 'idle', says: age > 2600 && age < 4000 ? 'GOOD DOG!' : null };
    return {
      animation: i === 1 ? 'bow' : 'idle',
      phase: 0,
      facing: towards(actor, cast[0]),
      says: i === 1 && age > 500 && age < 2200 ? 'SO CUTE!' : null,
    };
  },

  // --- Habits of one person alone ---

  photo: ({ age }) => ({
    animation: 'reach',
    phase: 4,
    says: age > 2200 ? 'GOT IT!' : null,
    draw: (ctx, x, floor, facing) => {
      drawPhone(ctx, ...handAt(x, floor, facing, 'up'), FLASHES.some((at) => age >= at - 300 && age < at - 170));
    },
  }),
  coffee: ({ age }) => {
    const isDrinking = age % 1900 > 1100;
    return {
      animation: isDrinking ? 'idle' : 'reach',
      phase: 0,
      says: age > 3100 ? 'AHH!' : null,
      draw: (ctx, x, floor, facing) => {
        const [hx, hy] = isDrinking ? [x + facing * 6, floor - 29] : handAt(x, floor, facing);
        drawCup(ctx, hx, hy, age);
      },
    };
  },
  juggle: ({ age }) => {
    const t = (age % 700) / 700;
    return {
      animation: 'walk',
      phase: t < 0.2 || t > 0.85 ? 5 : 1,
      says: age > 4000 ? 'NICE!' : null,
      draw: (ctx, x, floor, facing) => drawBall(ctx, x + facing * 9, floor - 7 - Math.sin(t * Math.PI) * 24),
    };
  },
  fan: ({ age, durationMs }) => ({
    animation: 'reach',
    phase: 0,
    draw: (ctx, x, floor, facing) => {
      const [hx, hy] = handAt(x, floor, facing);
      drawFan(ctx, hx, hy + Math.round(Math.sin(age / 160)), Math.min(1, age / 400, (durationMs - age) / 300));
      drawPetals(ctx, x, floor, age);
    },
  }),
  twirl: ({ age, durationMs }, actor) => {
    const isTurning = age > 300 && age < durationMs - 900;
    const quarter = Math.floor(age / 130) % 4;
    return {
      animation: isTurning ? ['front', 'idle', 'back', 'idle'][quarter] : 'front',
      phase: 0,
      facing: quarter === 3 ? -actor.facing : actor.facing,
      lift: isTurning ? 1 : 0,
      says: age > durationMs - 900 ? 'WHEE!' : null,
      draw: (ctx, x, floor) => drawLeaves(ctx, x, floor, age),
    };
  },
};

const speakerAt = (age, each, count) => Math.floor(age / each) % count;

/** What someone in a scene looks like right now. */
export function sceneLook(actor) {
  const { scene } = actor;
  return SCENES[scene.id](scene, actor, scene.cast.indexOf(actor));
}

/** Things that belong to the whole group and not to one person. */
export function drawSceneProps(ctx, scene, centre, ground) {
  const { id, age, cast } = scene;
  const xs = cast.map((actor) => centre + actor.x);
  if (id === 'toss') {
    const { from, to, t } = ballTurn(scene);
    const start = xs[from] + Math.sign(xs[to] - xs[from]) * 9;
    const end = xs[to] - Math.sign(xs[to] - xs[from]) * 9;
    drawBall(ctx, start + (end - start) * t, ground + cast[from].y - 22 - Math.sin(t * Math.PI) * 20);
  }
  if (id === 'dance') drawRadio(ctx, Math.min(...xs) - 20, ground + cast[0].y, age);
  if (id === 'highFive' && age > 600 && age < 900) {
    drawImpact(ctx, (xs[0] + xs[1]) / 2, ground + cast[0].y - 36, (age - 600) / 300);
  }
  if (id === 'pet') {
    const dogX = xs[0] + cast[0].facing * DOG_REACH;
    for (let i = 0; i < 3; i += 1) {
      const t = ((age + i * 500) % 1500) / 1500;
      if (age < 600) continue;
      ctx.globalAlpha = 1 - t * t;
      drawHeart(ctx, dogX - 5 + i * 5, ground + cast[0].y - 18 - t * 14);
    }
    ctx.globalAlpha = 1;
  }
}

/** The ball goes along the row and back again. */
function ballTurn({ age, cast }) {
  const last = cast.length - 1;
  const turn = Math.floor(age / THROW_MS) % (last * 2);
  const from = turn < last ? turn : last * 2 - turn;
  const to = turn < last ? from + 1 : from - 1;
  return { from, to, t: Math.max(0, (age % THROW_MS) - HOLD_MS) / (THROW_MS - HOLD_MS) };
}

/** Never a draw: one shows the sign that beats the other's. */
function handResult(seed, i) {
  const loser = Math.floor(seed * 3);
  const winnerIndex = Math.floor(seed * 30) % 2;
  return i === winnerIndex ? [(loser + 1) % 3, true] : [loser, false];
}

// --- Props -------------------------------------------------------------------

function drawPhone(ctx, x, y, flash) {
  rect(ctx, P.ink, x - 2, y - 7, 5, 8);
  rect(ctx, '#7fb4d6', x - 1, y - 6, 3, 5);
  if (!flash) return;
  for (const [radius, alpha] of [[22, 0.12], [13, 0.25], [6, 0.9]]) {
    ctx.globalAlpha = alpha;
    disc(ctx, '#ffffff', Math.round(x), Math.round(y) - 5, radius);
  }
  ctx.globalAlpha = 1;
}

function drawCup(ctx, x, y, age) {
  rect(ctx, P.ink, x - 3, y - 6, 7, 9);
  rect(ctx, '#f2ede2', x - 2, y - 5, 5, 7);
  rect(ctx, '#8a5a3a', x - 2, y - 3, 5, 3);
  rect(ctx, '#5b3a25', x - 3, y - 6, 7, 1);
  drawSteam(ctx, x, y - 8, age);
}

function drawSteam(ctx, x, y, age) {
  for (let i = 0; i < 3; i += 1) {
    const t = ((age + i * 400) % 1200) / 1200;
    ctx.globalAlpha = 0.6 * (1 - t);
    rect(ctx, '#ffffff', x + Math.sin(t * 6 + i) * 2, y - t * 9, 1, 2);
  }
  ctx.globalAlpha = 1;
}

/** A warm fish-shaped cake. */
const TAIYAKI = spriteRows(['.oooo..o', 'oyyyyooy', 'oykyyyyy', 'oyyyyooy', '.oooo..o'], { o: '#8f5320', y: '#dc9a4a', k: '#2a1a10' });
function drawTaiyaki(ctx, x, y, age) {
  ctx.drawImage(TAIYAKI(), Math.round(x) - 4, Math.round(y) - 1);
  drawSteam(ctx, x, y - 4, age);
}

function drawBall(ctx, x, y) {
  const cx = Math.round(x);
  const cy = Math.round(y);
  disc(ctx, P.ink, cx, cy, 4);
  disc(ctx, '#f4f0e4', cx, cy, 3);
  rect(ctx, '#d8433c', cx - 3, cy, 7, 1);
  rect(ctx, '#d8433c', cx, cy - 3, 1, 7);
}

function drawRadio(ctx, x, floor, age) {
  const left = Math.round(x) - 9;
  const top = floor - 11;
  rect(ctx, P.ink, left - 1, top - 1, 20, 13);
  rect(ctx, '#b8413a', left, top, 18, 11);
  rect(ctx, '#e0705f', left, top, 18, 1);
  rect(ctx, P.ink, left + 2, top - 4, 14, 1);
  rect(ctx, P.ink, left + 2, top - 4, 1, 4);
  rect(ctx, P.ink, left + 15, top - 4, 1, 4);
  const radius = age % 440 < 220 ? 3 : 2;
  for (const dx of [4, 13]) {
    disc(ctx, '#20211f', left + dx, top + 6, 3);
    disc(ctx, '#8d9396', left + dx, top + 6, radius - 1);
  }
  rect(ctx, P.gold, left + 7, top + 2, 4, 1);
}

function drawNotes(ctx, x, y, age) {
  const t = (age % 1300) / 1300;
  const nx = Math.round(x + Math.sin(age / 200) * 5);
  const ny = Math.round(y - t * 14);
  ctx.globalAlpha = 1 - t * t;
  rect(ctx, P.ink, nx + 2, ny - 1, 3, 9);
  rect(ctx, P.ink, nx - 1, ny + 4, 6, 4);
  rect(ctx, P.gold, nx + 3, ny, 1, 6);
  rect(ctx, P.gold, nx, ny + 5, 4, 2);
  ctx.globalAlpha = 1;
}

function drawSparkler(ctx, x, y, facing, age) {
  const tipX = x + facing * 5;
  const tipY = y - 7;
  for (let i = 0; i < 6; i += 1) rect(ctx, '#8d9396', x + facing * i, y - 1 - i, 1, 1);
  ctx.globalAlpha = 0.18;
  disc(ctx, P.gold, Math.round(tipX), Math.round(tipY), 9);
  ctx.globalAlpha = 1;
  for (let i = 0; i < 9; i += 1) {
    const t = ((age + i * 61) % 320) / 320;
    const angle = i * 2.4 + Math.floor((age + i * 61) / 320);
    rect(ctx, i % 3 ? P.gold : '#ffffff', tipX + Math.cos(angle) * t * 9, tipY + Math.sin(angle) * t * 9 + t * t * 3, 1, 1);
  }
  rect(ctx, '#ffffff', tipX - 1, tipY - 1, 2, 2);
}

/** open runs from 0 (folded) to 1. */
function drawFan(ctx, x, y, open) {
  const ribs = Math.round(Math.max(0, open) * 6);
  for (let i = -ribs; i <= ribs; i += 1) {
    const angle = -Math.PI / 2 + (i / 6) * 1.05;
    for (let r = 2; r < 11; r += 1) {
      const color = r === 10 ? P.gold : r < 5 ? '#5b2a20' : i % 2 ? '#f6e3e0' : '#e58a92';
      rect(ctx, color, x + Math.cos(angle) * r, y + Math.sin(angle) * r, 2, 1);
    }
  }
  rect(ctx, '#5b2a20', x, y - 2, 1, 3);
}

function drawPetals(ctx, x, floor, age) {
  for (let i = 0; i < 7; i += 1) {
    const t = ((age + i * 430) % 2600) / 2600;
    ctx.globalAlpha = Math.min(1, (1 - t) * 3);
    rect(ctx, i % 2 ? '#f7b9c6' : '#fbdde3', x - 20 + ((i * 13) % 40) + Math.sin(t * 7 + i) * 4, floor - 52 + t * 50, 2, 1);
  }
  ctx.globalAlpha = 1;
}

/** Autumn leaves that swirl around someone. */
function drawLeaves(ctx, x, floor, age) {
  for (let i = 0; i < 8; i += 1) {
    const angle = age / 260 + i * 0.8;
    const height = 6 + ((i * 11) % 34);
    rect(ctx, ['#d8432f', '#e88a2c', '#ecc04a'][i % 3], x + Math.cos(angle) * (13 + (i % 3) * 3), floor - height + Math.sin(angle) * 3, 2, 2);
  }
}

function drawImpact(ctx, x, y, t) {
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const radius = 3 + t * 9;
    rect(ctx, i % 2 ? P.gold : '#ffffff', x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 2, 2);
  }
}

const HEART = spriteRows(['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], { r: '#f0556a' });
function drawHeart(ctx, x, y) {
  ctx.drawImage(HEART(), Math.round(x) - 2, Math.round(y) - 2);
}

const SIGNS = [
  ['........', '........', '.ssssss.', 'ssSsSsss', 'ssSsSsss', 'ssssssss', '.ssssss.', '..ssss..'],
  ['.s.s.s..', '.s.s.s.s', '.s.s.s.s', '.sssssss', 's.ssssss', 'ssssssss', '.ssssss.', '..ssss..'],
  ['ss....ss', '.ss..ss.', '..ssss..', '...ss...', '.ssssss.', 'ssSssSss', 'ssssssss', '.ssssss.'],
].map((rows) => spriteRows(rows, { s: '#e6b794', S: '#a8775a' }));

/** Rock, paper or scissors in a round bubble. */
function drawHandSign(ctx, x, y, sign) {
  disc(ctx, P.ink, Math.round(x), Math.round(y), 8);
  disc(ctx, P.cream, Math.round(x), Math.round(y), 7);
  ctx.drawImage(SIGNS[sign](), Math.round(x) - 4, Math.round(y) - 4);
}

/** A toy pistol in the hand, and its jet to someone distance pixels away. */
export function drawWaterPistol(ctx, x, floor, facing, distance, age) {
  const [hx, hy] = handAt(x, floor, facing);
  rect(ctx, P.ink, hx - 3, hy - 3, 8, 4);
  rect(ctx, '#3fae63', hx - 2, hy - 2, 6, 2);
  rect(ctx, '#f08a2e', facing > 0 ? hx + 4 : hx - 3, hy - 2, 1, 2);
  if (age < 150 || age > 1000) return;
  const length = Math.max(0, distance - HANDS.out[0] - 8);
  const reach = Math.min(1, (age - 150) / 200);
  for (let i = 0; i < length * reach; i += 2) {
    const t = i / Math.max(1, length);
    rect(ctx, (i + Math.floor(age / 40)) % 3 ? P.water : P.waterLight, hx + facing * (5 + i), hy - 2 - Math.sin(t * Math.PI) * 3, 2, 2);
  }
}

// --- Dog ---------------------------------------------------------------------

const DOG_REACH = 20;
const DOG_BODY = [
  '..............o.',
  'oo...........ooo',
  'ooo.........oooo',
  'w.o.........okoo',
  '..oooooooooooowk',
  '..ooooooooooowww',
  '..oooooooooorr..',
  '..ooooooooooww..',
  '..oowwwwwwooww..',
];
const DOG = spriteRows(DOG_BODY, { o: '#d08a45', w: '#f6e7cd', k: '#1a1412', r: '#c9352e' });
/** Leg positions for a trot, then standing. */
const DOG_LEGS = [[2, 5, 9, 12], [3, 4, 10, 11], [4, 3, 11, 10], [3, 5, 9, 12]];

/** A small brown dog on a lead, a step ahead of its owner. */
export function drawDog(ctx, { facing, animation, phase, reaction, scene }, x, floor) {
  const isMoving = ['walk', 'run'].includes(animation) && !reaction?.stops;
  const dogX = Math.round(x + facing * DOG_REACH);
  // It jumps when its owner gets wet.
  const jump = reaction?.stops ? Math.round(hop(reaction.age, 5)) : 0;
  const top = floor - 13 - jump;

  const handX = x + facing * 5;
  const collarX = dogX + facing * 4;
  for (let i = 0; i <= 12; i += 1) {
    const t = i / 12;
    rect(ctx, '#7a2a25', handX + (collarX - handX) * t, floor - 15 + (top + 6 - floor + 15) * t + Math.sin(t * Math.PI) * 2, 1, 1);
  }

  ctx.save();
  ctx.translate(dogX, top);
  if (facing < 0) ctx.scale(-1, 1);
  const legs = isMoving ? DOG_LEGS[Math.floor(phase) % 3] : DOG_LEGS[3];
  legs.forEach((leg, i) => rect(ctx, i % 2 ? '#a96a30' : '#f6e7cd', leg - 8, 9, 2, 4));
  ctx.drawImage(DOG(), -8, 0);
  // A happy tail.
  const wag = scene || reaction ? Math.floor((scene ?? reaction).age / 90) % 2 : Math.floor(phase / 2) % 2;
  rect(ctx, '#d08a45', -8 + wag, -1, 2, 2);
  ctx.restore();
}

/** Paints a sprite the first time it is needed. */
function spriteRows(rows, colors) {
  let sprite = null;
  return () => {
    sprite ??= spriteFromRows(rows, colors);
    return sprite;
  };
}
