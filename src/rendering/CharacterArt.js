import { createLayer, rect } from './PixelArt.js';

export const FRAME_WIDTH = 30;
export const FRAME_HEIGHT = 40;
const CENTRE = 15;
/** The row on which shoes stand. */
const FLOOR = 38;
const CYCLE = 8;
/**
 * Where the hand is in the 'reach' frames, from the middle of the body and the
 * shoulder line, so props can be put into it.
 */
export const HANDS = { out: [10, 5], up: [8, -7] };
/** Height of the shoulder line above the ground. */
export const SHOULDER_HEIGHT = 25;

const HEADS = {
  aman: {
    side: ['..hhhhh..', '.hhHhHhh.', 'hhHhhhhHh', 'hhhhhhsss', 'hhhhsssss', 'hhhssssEs', 'hhsssssss', '.bbsssssS', '.bbbbbbb.', '..bbbbbb.', '...bbbb..'],
    front: ['..hhhhh..', '.hHhhHhh.', 'hhhHhhhHh', 'hhsssshhh', 'hsssssssh', 'ssEsssEss', '.sssSsss.', '.bsbbbsb.', '.bbbSbbb.', '.bbbbbbb.', '..bbbbb..'],
    back: ['..hhhhh..', '.hHhhHhh.', 'hhhHhhhHh', 'hHhhhHhhh', 'hhhHhhhhh', 'shhhhHhhs', 'shHhhhhhs', '.hhhhHhh.', '.hhhhhhh.', '..sssss..', '..SSSSS..'],
  },
  kenta: {
    side: ['.h..hh.h..', '.hhhhhhhh.', 'hhhHhhHhhh', '.hhhhhhhhh', 'hhhhhhhhsh', 'hhhhhshsh.', '.hhhsssEs.', 'hhhssssss.', '..hsssssS.', '...sssss..', '...SSSS...'],
    front: ['.h.hh.hh..', '..hhhhhhhh', '.hhHhhHhh.', 'hhhhhhhhhh', '.hhhhhhhhh', '.hhshhshh.', '.hsEhsEsh.', '..ssssss..', '..ssSsss..', '...ssss...', '...SSSS...'],
    back: ['..hh.hh.h.', '.hhhhhhhh.', 'hhhHhhHhhh', '.hhhhhhhhh', 'hhHhhhhHh.', '.hhhhHhhhh', '.hhHhhhhh.', 'hhhhhhhhhh', '.hhhhhHh..', '..hhhhh...', '...h.hh...'],
  },
  kota: {
    side: ['...hrhh...', '.hhHrhHhh.', 'hhHhhHhhhh', 'hhhhhhHhhh', 'hHhhhshhss', 'hhhhssssEs', 'hhhsssssss', 'hhh.sssssS', '.h..ssssS.', '....ssss..', '....SSSS..'],
    front: ['...hhhh...', '.hhHrrHhh.', 'hhHhhhhHhh', 'hhhhsshhhh', 'hhssssssHh', 'hssEssEssh', '.ssssssss.', '..sssSss..', '..ssmmss..', '...ssss...', '...SSSS...'],
    back: ['...hrrh...', '.hhHrhHhh.', 'hhHhhhhHhh', 'hhhhHhhhhh', 'hHhhhhHhhh', 'hhhhHhhhHh', 'shhhhhhhhs', '.hHhhhhHh.', '..hhhHhh..', '..hhhhhh..', '...ssss...'],
  },
  // A dark bob with a white orchid above the ear.
  kimono: {
    side: ['..hhhhh...', '.hhHHhhh..', 'hhhhhhhhh.', 'hhhwwhhhh.', 'hhwwwwhss.', 'hhhwywssEs', 'hhhhwsssss', 'hhhhhspsss', 'hhhhhsssr.', '.hhh.sss..', '.....SS...'],
    front: ['..hhhhhh..', '.hhHHhhhh.', 'hhhhhhhww.', 'hhhshhwwww', 'hhssshhwyw', 'hhsEssEwwh', 'hhssssssHh', 'hhpssssphh', 'hhssrrsshh', 'hh.ssss.hh', '...SSSS...'],
    back: ['..hhhhhh..', '.hhHHhhhh.', '.wwhhhhhhh', 'wwwwhhHhhh', 'wywhhhhhhh', 'hwwhhhhhHh', 'hhhhhHhhhh', 'hHhhhhhhhh', 'hhhhhhhHhh', 'hhhhhhhhhh', '...SSSS...'],
  },
  // A ponytail and a beige face mask. The ponytail itself is drawn by paintPonytail.
  sailor: {
    side: ['...hhhh...', '.hhHHhhh..', 'hhhhhhhhh.', 'hhhhhhhhh.', 'hhhhhhhss.', 'hhhhhhssEs', '.hhSsmmmm.', '..hsmmmmmm', '...ssmmmm.', '...sssmm..', '...SSS....'],
    front: ['...hhhh...', '.hhHHhhhh.', '.hhhhhhhh.', 'hhhshhshhh', 'hhsshssshh', 'hssEssEssh', '.smmmmmms.', '.smmmmmms.', '..mmmmmm..', '...mmmm...', '...SSSS...'],
    back: ['...hhhh...', '.hhHHhhhh.', '.hhhhhhhh.', 'hhhhHhhhhh', 'hhhhhhhHhh', 'hhhhhhhhhh', '.hhhhhhhh.', '.shhhhhhs.', '..ssssss..', '...ssss...', '...SSSS...'],
  },
};

/**
 * Everything that makes a person recognisable. To add someone, add an entry
 * here with a matching entry in HEADS, and the name to PEOPLE in config/street.js.
 *
 * collar   'hood', 'high' (up to the chin) or 'fold'.
 * stripe   Colour of a stripe down the trousers, if any.
 * clasps   Colour of metal clasps on the front, if any.
 * outfit   'kimono' or 'sailor' for clothes with a skirt; hem is the row it reaches down to.
 */
const PEOPLE = {
  aman: {
    head: { h: '#241a17', H: '#49352b', s: '#c58d66', S: '#a26f4e', b: '#1d1615', E: '#120e0e' },
    jacket: '#c98a35', jacketLight: '#e6ac55', jacketDark: '#925d21',
    jeans: '#777e87', jeansLight: '#979ea6', jeansDark: '#555b63',
    shoes: '#17181a', skin: '#c58d66', shirt: '#e9e6dc',
    openJacket: true, quilted: true, collar: 'hood', handsInPockets: false,
  },
  kenta: {
    head: { h: '#1b1a1f', H: '#47454f', s: '#dcae8a', S: '#b98a69', b: '#1b1a1f', E: '#17131a' },
    jacket: '#292b31', jacketLight: '#535863', jacketDark: '#17181c',
    jeans: '#6b7077', jeansLight: '#8a9097', jeansDark: '#4c5157',
    shoes: '#101113', skin: '#dcae8a', shirt: '#292b31',
    openJacket: false, quilted: true, collar: 'high', handsInPockets: true,
  },
  kota: {
    head: { h: '#d9b45c', H: '#f0d48a', r: '#6e5426', s: '#e0b18c', S: '#b98766', m: '#b4705e', E: '#1b1512' },
    jacket: '#4e382b', jacketLight: '#7a5b47', jacketDark: '#33241b',
    jeans: '#45484c', jeansLight: '#d3d6d8', jeansDark: '#303337',
    shoes: '#101113', skin: '#e0b18c', shirt: '#17181b', stripe: '#d3d6d8', clasps: '#dfe3e6',
    openJacket: false, quilted: false, collar: 'fold', handsInPockets: false,
  },
  // Red with flowers, a cream obi, a purple sash, white socks and dark red sandals.
  kimono: {
    head: { h: '#1f181c', H: '#4a3b42', s: '#eab993', S: '#c99672', w: '#fbf7ea', y: '#e3b53f', p: '#e79a86', r: '#c23b40', E: '#1a1214' },
    jacket: '#c4281f', jacketLight: '#e2503a', jacketDark: '#8a1715',
    jeans: '#a81f1a', jeansLight: '#c4281f', jeansDark: '#8a1715', socks: '#f4f1ea',
    shoes: '#6d1720', skin: '#eab993', shirt: '#f4eef4',
    openJacket: false, quilted: false, collar: 'kimono', handsInPockets: false,
    outfit: 'kimono', hem: 34, obi: '#eadfb4', obiShade: '#c9b26a', sash: '#8b2aa8', cord: '#2a2018',
    lining: '#f0c9cb', flowers: ['#f6dfc0', '#f2a77c', '#fbf3e2', '#6b1733', '#e3b53f'],
  },
  // A navy sailor uniform with grey trim and a long pleated skirt.
  sailor: {
    head: { h: '#1c191d', H: '#454049', s: '#e6b794', S: '#c29371', m: '#e6dace', E: '#17131a' },
    jacket: '#22528c', jacketLight: '#3b70ae', jacketDark: '#163a67',
    jeans: '#1b1d26', jeansLight: '#323646', jeansDark: '#12141b',
    shoes: '#3a2620', skin: '#e6b794', shirt: '#22528c', trim: '#c3ccd8', ribbon: '#aab4c2',
    openJacket: false, quilted: false, collar: 'sailor', handsInPockets: false,
    outfit: 'sailor', hem: 32, ponytail: true,
  },
};

const ANIMATIONS = ['idle', 'look', 'wait', 'walk', 'run', 'board', 'front', 'back', 'angry', 'cheer', 'dance', 'reach', 'bow'];
const sheets = new Map();

/**
 * One prepared sprite sheet per person: a row per animation, eight frames wide.
 * People are drawn facing right and mirrored when they walk left.
 */
export function getCharacterSheet(who) {
  if (!sheets.has(who)) sheets.set(who, paintSheet(who));
  return sheets.get(who);
}

function paintSheet(who) {
  const sheet = createLayer(FRAME_WIDTH * CYCLE, FRAME_HEIGHT * ANIMATIONS.length);
  ANIMATIONS.forEach((animation, row) => {
    for (let frame = 0; frame < CYCLE; frame += 1) {
      const cell = createLayer(FRAME_WIDTH, FRAME_HEIGHT);
      paintFrame(cell.ctx, who, animation, frame);
      sheet.ctx.drawImage(outlined(cell.canvas), frame * FRAME_WIDTH, row * FRAME_HEIGHT);
    }
  });
  return sheet.canvas;
}

/** Draws a person standing at x, floor. fade 1 is invisible. isLying puts them on their back. */
export function drawCharacter(ctx, { who, animation, phase, facing, fade = 0, isLying = false }, x, floor) {
  const frame = Math.floor(phase) % CYCLE;
  const row = ANIMATIONS.indexOf(animation);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(floor));
  if (facing < 0) ctx.scale(-1, 1);
  if (isLying) {
    ctx.translate(16, -6);
    ctx.rotate(-Math.PI / 2);
  }
  ctx.translate(0, -FLOOR);
  ctx.globalAlpha = 1 - fade;
  ctx.drawImage(
    getCharacterSheet(who),
    frame * FRAME_WIDTH, row * FRAME_HEIGHT, FRAME_WIDTH, FRAME_HEIGHT,
    -CENTRE, 0, FRAME_WIDTH, FRAME_HEIGHT,
  );
  ctx.restore();
}

/** Just the head, for someone sitting at a bus window. */
export function drawHead(ctx, who, x, y) {
  paintHead(ctx, who, 'side', x, y);
}

function paintFrame(ctx, who, animation, frame) {
  const person = PEOPLE[who];
  const breath = frame >= 4 ? 1 : 0;
  if (animation === 'walk' || animation === 'run') paintSide(ctx, who, person, animation, frame);
  else if (['idle', 'look', 'reach', 'bow'].includes(animation)) {
    paintSide(ctx, who, person, animation, frame);
  } else if (animation === 'wait') {
    // Stands facing the street and now and then looks along it.
    paintUpright(ctx, who, person, 'front', { breath, headView: frame === 5 || frame === 6 ? 'side' : 'front' });
  } else if (animation === 'angry') paintUpright(ctx, who, person, 'front', { raisedArm: 1 + (frame % 2) * 2 });
  else if (animation === 'cheer') paintUpright(ctx, who, person, 'front', { raisedArm: 1 + (frame % 2) * 2, bothArms: true });
  else if (animation === 'dance') {
    // Two beats to the left, two to the right, with the arm on that side up.
    const beat = Math.sin((frame / CYCLE) * Math.PI * 2);
    paintUpright(ctx, who, person, 'front', { step: beat * 0.7, raisedArm: 2, leftArm: frame >= 4 });
  } else if (animation === 'front') paintUpright(ctx, who, person, 'front', { breath });
  else if (animation === 'back') paintUpright(ctx, who, person, 'back', { breath });
  else paintUpright(ctx, who, person, 'back', { step: Math.sin((frame / CYCLE) * Math.PI * 2) });
}

// --- Side view ---------------------------------------------------------------

/**
 * Where a foot is during a step: on the ground it moves back at walking speed,
 * in the air it swings forward.
 */
function footAt(cycle, reach, lift) {
  const t = ((cycle % 1) + 1) % 1;
  if (t < 0.5) return { x: reach * (1 - t * 4), up: 0 };
  const swing = (t - 0.5) * 2;
  return { x: reach * (swing * 2 - 1), up: Math.sin(swing * Math.PI) * lift };
}

function paintSide(ctx, who, person, animation, frame) {
  const moving = animation === 'walk' || animation === 'run';
  const running = animation === 'run';
  const t = frame / CYCLE;
  const reach = running ? 7.5 : 4.8;
  const near = moving ? footAt(t, reach, running ? 7 : 3) : { x: 0.5, up: 0 };
  const far = moving ? footAt(t + 0.5, reach, running ? 7 : 3) : { x: -1.5, up: 0 };
  const passing = Math.abs(Math.cos(t * Math.PI * 2));
  let bob = 0;
  if (moving) bob = Math.round((running ? 2 : 1) * (1 - passing));
  else if (animation === 'bow') bob = -2;
  else if (frame >= 4 && animation !== 'reach') bob = -1;
  const lean = animation === 'bow' ? 5 : running ? 2 : 0;
  // While reaching, the first four frames hold the hand out, the others hold it up.
  const reaching = animation === 'reach' ? (frame < 4 ? 'out' : 'up') : null;

  const hipY = 25 - Math.max(0, bob);
  const top = 13 - bob;
  paintLeg(ctx, person, CENTRE - 1, hipY, far, person.jeansDark, person.jeansDark);
  const swing = moving ? Math.cos(t * Math.PI * 2) * (running ? 1 : 0.62) : 0;
  paintArm(ctx, person, CENTRE + lean, top + 3, swing, { running, far: true, moving });
  paintLeg(ctx, person, CENTRE, hipY, near, person.jeans, person.jeansLight);
  if (person.outfit) paintSideSkirt(ctx, person, hipY, near, far, frame);
  paintSideTorso(ctx, person, CENTRE, top, lean);
  if (person.outfit) paintSideOutfit(ctx, person, CENTRE, top, lean);
  paintArm(ctx, person, CENTRE + lean, top + 3, -swing, { running, far: false, moving, reaching });

  const headLean = animation === 'look' ? 1 : 0;
  if (person.ponytail) paintPonytail(ctx, person, CENTRE - 4 + lean + headLean, top - 11, running ? 5 : moving ? 2 + (frame % 4 < 2 ? 1 : 0) : 1);
  paintHead(ctx, who, 'side', CENTRE - 4 + lean + headLean, top - 11);
  paintCollar(ctx, person, 'side', CENTRE + lean, top);
}

function paintLeg(ctx, person, hipX, hipY, foot, color, light) {
  const footY = FLOOR - 2 - foot.up;
  const footX = hipX + foot.x;
  // The knee always bends forward, more so the higher the foot is.
  const kneeX = (hipX + footX) / 2 + 1 + foot.up * 0.55;
  const kneeY = (hipY + footY) / 2 - foot.up * 0.15;
  limb(ctx, color, hipX, hipY, kneeX, kneeY, 5);
  limb(ctx, color, kneeX, kneeY, footX, footY - 1, 5);
  if (light !== color) limb(ctx, light, hipX + 1, hipY + 1, kneeX + 1, kneeY, 1);
  if (light === person.stripe) limb(ctx, light, kneeX + 1, kneeY, footX + 1, footY - 1, 1);
  rect(ctx, person.shoes, footX - 2, footY, 7, 2);
  if (person.socks) rect(ctx, person.socks, footX - 1, footY - 1, 5, 2);
}

function paintSideTorso(ctx, person, cx, top, lean) {
  for (let i = 0; i < 14; i += 1) {
    const shift = Math.round(lean * (1 - i / 13));
    const inset = i === 0 ? 2 : i === 1 || i === 13 ? 1 : 0;
    const left = cx - 5 + shift + inset;
    const width = 11 - inset * 2;
    rect(ctx, person.jacket, left, top + i, width, 1);
    rect(ctx, person.jacketDark, left, top + i, 2, 1);
    rect(ctx, person.jacketLight, left + width - 2, top + i, 1, 1);
    if (person.quilted && i % 4 === 3) rect(ctx, person.jacketDark, left + 1, top + i, width - 2, 1);
    if (person.openJacket) rect(ctx, person.shirt, left + width - 1, top + i, 1, 1);
  }
  if (person.openJacket) rect(ctx, person.shirt, cx - 1, top + 14, 5, 1);
  if (person.clasps) rect(ctx, person.clasps, cx + 4 + lean, top + 3, 2, 1);
}

function paintArm(ctx, person, x, y, swing, { running, far, moving, reaching = null }) {
  const color = far ? person.jacketDark : person.jacket;
  if (reaching) {
    const [handX, handY] = reaching === 'up' ? HANDS.up : HANDS.out;
    const toX = CENTRE + handX - 1;
    const toY = y - 3 + handY;
    limb(ctx, color, x, y + 1, toX - 1, toY, 4);
    limb(ctx, person.jacketLight, x, y, toX - 1, toY - 1, 1);
    limb(ctx, person.jacketDark, x - 1, y + 3, toX - 2, toY + 2, 1);
    if (person.outfit === 'kimono') paintSleeve(ctx, person, toX - 5, toY + 2, 9);
    rect(ctx, person.skin, toX, toY - 1, 3, 3);
    return;
  }
  const pockets = person.handsInPockets && !running;
  const angle = pockets ? swing * 0.35 : swing;
  const elbowX = x - 1 + Math.sin(angle) * 6 - (pockets ? 2 : 0);
  const elbowY = y + 5;
  const bend = running ? 3.5 : 1.5;
  const handX = pockets ? x + 2 : elbowX + bend + (running ? 0 : Math.sin(angle) * 3);
  const handY = pockets ? y + 9 : running ? elbowY - 1 - swing * 3 : elbowY + 5;
  limb(ctx, color, x - 1, y, elbowX, elbowY, 4);
  limb(ctx, color, elbowX, elbowY, handX, handY, 4);
  if (!far) {
    limb(ctx, person.jacketLight, x, y, elbowX + 1, elbowY, 1);
    // A dark edge separates the sleeve from the jacket behind it.
    limb(ctx, person.jacketDark, x - 3, y + 1, elbowX - 2, elbowY + (moving ? 1 : 3), 1);
  }
  if (person.outfit === 'kimono') paintSleeve(ctx, person, handX - 3, handY - 1, running ? 7 : 10, far);
  if (!pockets) rect(ctx, person.skin, handX - 1, handY + 1, 3, 2);
}

// --- Kimono and sailor uniform -----------------------------------------------

/** Flowers in fixed places, so the pattern does not flicker as people move. */
function paintFlowers(ctx, person, left, top, width, height, offset = 0) {
  for (let i = 0; i < 12; i += 1) {
    const x = (i * 5 + offset) % 13;
    const y = (i * 7 + offset * 3) % 16;
    if (x + 2 > width || y + 2 > height) continue;
    rect(ctx, person.flowers[i % person.flowers.length], left + x, top + y, 2, 2);
  }
}

/** The long hanging sleeve with its pale lining. */
function paintSleeve(ctx, person, x, y, length, far = false) {
  rect(ctx, far ? person.jacketDark : person.jacket, x, y, 5, length);
  rect(ctx, person.jacketDark, x, y, 1, length);
  rect(ctx, person.lining, x + 4, y + 2, 1, length - 2);
  if (far) return;
  rect(ctx, person.flowers[0], x + 1, y + 3, 2, 2);
  rect(ctx, person.flowers[1], x + 2, y + length - 3, 2, 2);
}

/** The skirt covers both legs and widens with the step. */
function paintSideSkirt(ctx, person, hipY, near, far, frame) {
  const isKimono = person.outfit === 'kimono';
  const back = Math.min(near.x, far.x, 0);
  const front = Math.max(near.x, far.x, 0);
  const flare = isKimono ? 0 : 2;
  for (let y = hipY - 1; y <= person.hem; y += 1) {
    const t = (y - hipY + 1) / (person.hem - hipY + 1);
    const left = Math.round(CENTRE - 5 + back * 0.5 * t - flare * t);
    const right = Math.round(CENTRE + 5 + front * 0.5 * t + flare * t);
    rect(ctx, person.jacket, left, y, right - left, 1);
    rect(ctx, person.jacketDark, left, y, 2, 1);
    if (isKimono) rect(ctx, person.jacketLight, right - 1, y, 1, 1);
    else for (let x = left + 3; x < right; x += 3) rect(ctx, person.jacketDark, x, y, 1, 1);
  }
  if (isKimono) {
    paintFlowers(ctx, person, CENTRE - 3, hipY + 1, 8, person.hem - hipY - 1, 2);
    rect(ctx, person.lining, CENTRE + 3 + (frame % 4 < 2 ? 0 : 1), person.hem - 5, 1, 6);
  }
}

function paintSideOutfit(ctx, person, cx, top, lean) {
  const upper = cx + Math.round(lean * 0.7);
  if (person.outfit === 'kimono') {
    const middle = cx + Math.round(lean * 0.4);
    rect(ctx, person.sash, middle - 5, top + 6, 11, 1);
    rect(ctx, person.obi, middle - 5, top + 7, 11, 5);
    rect(ctx, person.obiShade, middle - 5, top + 8, 11, 1);
    rect(ctx, person.cord, middle - 5, top + 10, 11, 1);
    // The bow at the back.
    rect(ctx, person.obi, upper - 10, top + 3, 5, 6);
    rect(ctx, person.obi, upper - 9, top + 9, 4, 4);
    rect(ctx, person.obiShade, upper - 9, top + 5, 4, 1);
    rect(ctx, person.obiShade, upper - 7, top + 9, 1, 4);
    rect(ctx, person.flowers[1], upper + 1, top + 3, 2, 2);
    return;
  }
  // The square collar hangs down the back; trim runs along its edge and down the front.
  rect(ctx, person.jacketLight, upper - 6, top, 6, 5);
  rect(ctx, person.trim, upper - 6, top + 5, 6, 1);
  rect(ctx, person.trim, upper, top + 1, 1, 4);
  rect(ctx, person.trim, cx + 4 + Math.round(lean * 0.3), top + 5, 1, 8);
  rect(ctx, person.ribbon, upper + 4, top + 2, 2, 4);
}

function paintPonytail(ctx, person, headX, headY, swing) {
  const { h, H } = person.head;
  limb(ctx, h, headX, headY + 4, headX - 2 - swing, headY + 8 - swing * 0.4, 3);
  limb(ctx, h, headX - 2 - swing, headY + 8 - swing * 0.4, headX - 2 - swing * 1.3, headY + 14 - swing, 2);
  limb(ctx, H, headX - 1, headY + 5, headX - 2 - swing, headY + 9 - swing * 0.4, 1);
}

/** Skirt, obi, collar and ribbon seen from the front or back. */
function paintUprightOutfit(ctx, person, view, top, step) {
  const isKimono = person.outfit === 'kimono';
  const sway = Math.round(step);
  const start = top + 11;
  for (let y = start; y <= person.hem; y += 1) {
    const t = (y - start) / (person.hem - start);
    const half = 6 + Math.round(t * (isKimono ? 0 : 2));
    const shift = Math.round(sway * t);
    rect(ctx, person.jacket, CENTRE - half + shift, y, half * 2, 1);
    rect(ctx, person.jacketDark, CENTRE + half - 1 + shift, y, 1, 1);
    if (!isKimono) for (const x of [-5, -2, 1, 4]) rect(ctx, person.jacketDark, CENTRE + x + shift, y, 1, 1);
  }
  if (isKimono) {
    paintFlowers(ctx, person, CENTRE - 5, start + 2, 10, person.hem - start - 2, view === 'back' ? 4 : 1);
    if (view === 'front') {
      rect(ctx, person.jacketDark, CENTRE + 2, start + 1, 1, person.hem - start);
      rect(ctx, person.lining, CENTRE + 2, person.hem - 3, 1, 4);
    }
    rect(ctx, person.flowers[0], CENTRE - 5, top + 3, 2, 2);
    rect(ctx, person.flowers[1], CENTRE + 3, top + 2, 2, 2);
    rect(ctx, person.sash, CENTRE - 6, top + 5, 12, 2);
    rect(ctx, person.obi, CENTRE - 6, top + 7, 12, 5);
    rect(ctx, person.obiShade, CENTRE - 4, top + 8, 2, 1);
    rect(ctx, person.obiShade, CENTRE + 2, top + 8, 2, 1);
    if (view === 'front') {
      rect(ctx, person.cord, CENTRE - 6, top + 10, 12, 1);
      rect(ctx, person.cord, CENTRE - 1, top + 9, 2, 4);
    } else {
      rect(ctx, person.obi, CENTRE - 7, top + 2, 14, 6);
      rect(ctx, person.obi, CENTRE - 5, top + 8, 10, 3);
      rect(ctx, person.obiShade, CENTRE - 1, top + 3, 2, 4);
      rect(ctx, person.obiShade, CENTRE - 6, top + 7, 12, 1);
    }
    return;
  }
  if (view === 'back') {
    rect(ctx, person.jacketLight, CENTRE - 5, top, 10, 6);
    rect(ctx, person.trim, CENTRE - 6, top, 1, 7);
    rect(ctx, person.trim, CENTRE + 5, top, 1, 7);
    rect(ctx, person.trim, CENTRE - 6, top + 6, 12, 1);
    return;
  }
  for (let i = 0; i < 5; i += 1) {
    rect(ctx, person.trim, CENTRE - 5 + i, top + i, 1, 2);
    rect(ctx, person.trim, CENTRE + 4 - i, top + i, 1, 2);
  }
  rect(ctx, person.trim, CENTRE, top + 7, 1, 5);
  rect(ctx, person.trim, CENTRE - 5, top + 9, 3, 1);
  rect(ctx, person.ribbon, CENTRE - 2, top + 4, 4, 2);
  rect(ctx, person.ribbon, CENTRE - 2, top + 6, 1, 3);
  rect(ctx, person.ribbon, CENTRE + 1, top + 6, 1, 3);
}

// --- Front and back view -----------------------------------------------------

function paintUpright(ctx, who, person, view, { breath = 0, step = 0, headView = view, raisedArm = 0, bothArms = false, leftArm = false }) {
  const lift = [Math.max(0, step) * 3, Math.max(0, -step) * 3];
  const bob = Math.round(Math.abs(step));
  const top = 13 + breath - bob;
  [CENTRE - 6, CENTRE + 1].forEach((x, i) => {
    const bottom = FLOOR - 2 - Math.round(lift[i]);
    rect(ctx, person.jeans, x, 24, 5, bottom - 24);
    rect(ctx, person.stripe ?? (i === 0 ? person.jeansLight : person.jeansDark), i === 0 ? x : x + 4, 25, 1, bottom - 26);
    rect(ctx, person.shoes, x, bottom, 5, 2);
    if (person.socks) rect(ctx, person.socks, x + 1, bottom - 1, 3, 2);
  });
  rect(ctx, person.jeansDark, CENTRE - 1, 26, 2, 2);

  for (let i = 0; i < 14; i += 1) {
    const inset = i === 0 ? 2 : i === 1 || i === 13 ? 1 : 0;
    rect(ctx, person.jacket, CENTRE - 6 + inset, top + i, 12 - inset * 2, 1);
    if (person.quilted && i % 4 === 3) rect(ctx, person.jacketDark, CENTRE - 5, top + i, 10, 1);
  }
  rect(ctx, person.jacketLight, CENTRE - 5, top + 2, 1, 10);
  rect(ctx, person.jacketDark, CENTRE + 4, top + 2, 1, 10);
  if (view === 'front') {
    if (person.openJacket) {
      rect(ctx, person.shirt, CENTRE - 2, top, 4, 15);
      rect(ctx, '#bdbab0', CENTRE - 2, top + 4, 1, 10);
    } else rect(ctx, person.quilted ? person.jacketLight : person.jacketDark, CENTRE, top, 1, 14);
    if (person.clasps) {
      rect(ctx, person.clasps, CENTRE - 2, top + 3, 3, 1);
      rect(ctx, person.clasps, CENTRE - 2, top + 6, 3, 1);
    }
  }
  if (person.outfit) paintUprightOutfit(ctx, person, view, top, step);
  // Arms hang at the sides and move a little with each step.
  [[CENTRE - 9, step], [CENTRE + 6, -step]].forEach(([x, swing], i) => {
    if (raisedArm && (bothArms || i === (leftArm ? 0 : 1))) {
      if (person.outfit === 'kimono') paintSleeve(ctx, person, x - 1, top + 1, 9);
      rect(ctx, person.jacket, x, top - 4 - raisedArm, 3, 9 + raisedArm);
      rect(ctx, person.jacketLight, x + 2, top - 4 - raisedArm, 1, 8);
      rect(ctx, person.skin, x, top - 7 - raisedArm, 3, 3);
      return;
    }
    const length = 11 + Math.round(swing * 1.5);
    const inward = person.handsInPockets ? (i === 0 ? 1 : -1) : 0;
    rect(ctx, person.jacket, x, top + 2, 3, 6);
    rect(ctx, person.jacket, x + inward, top + 8, 3, length - 7);
    rect(ctx, i === 0 ? person.jacketLight : person.jacketDark, i === 0 ? x : x + 2, top + 2, 1, 6);
    if (person.outfit === 'kimono') paintSleeve(ctx, person, x - 1, top + 6, 13);
    if (!person.handsInPockets) rect(ctx, person.skin, x, top + length + 1, 3, 2);
  });

  if (view === 'back' && person.collar === 'hood') {
    rect(ctx, person.jacketDark, CENTRE - 5, top, 10, 6);
    rect(ctx, person.jacketLight, CENTRE - 4, top, 8, 4);
    rect(ctx, person.jacket, CENTRE - 3, top + 1, 6, 4);
  }
  if (person.ponytail && headView === 'side') paintPonytail(ctx, person, CENTRE - 5, top - 11, 1);
  paintHead(ctx, who, headView, CENTRE - Math.floor(HEADS[who][headView][0].length / 2), top - 11);
  if (person.ponytail && headView === 'back') {
    rect(ctx, person.head.h, CENTRE - 2, top - 6, 4, 11);
    rect(ctx, person.head.H, CENTRE - 1, top - 5, 1, 9);
  }
  paintCollar(ctx, person, view, CENTRE, top);
}

function paintHead(ctx, who, view, x, y) {
  const { head } = PEOPLE[who];
  HEADS[who][view].forEach((row, dy) => {
    [...row].forEach((key, dx) => {
      if (head[key]) rect(ctx, head[key], x + dx, y + dy, 1, 1);
    });
  });
}

function paintCollar(ctx, person, view, x, top) {
  // The sailor collar belongs to the outfit.
  if (person.collar === 'sailor') return;
  if (person.collar === 'kimono') {
    if (view === 'side') {
      rect(ctx, person.shirt, x - 2, top - 1, 5, 1);
      rect(ctx, person.jacketLight, x - 4, top, 7, 1);
      return;
    }
    if (view === 'back') {
      rect(ctx, person.jacketLight, x - 3, top - 1, 6, 1);
      return;
    }
    // White under-collar, crossed in front.
    for (let i = 0; i < 4; i += 1) {
      rect(ctx, person.shirt, x - 3 + i, top - 1 + i, 2, 1);
      rect(ctx, person.shirt, x + 1 - i, top - 1 + i, 2, 1);
    }
    return;
  }
  if (person.collar === 'fold') {
    if (view === 'side') {
      rect(ctx, person.jacketLight, x - 4, top - 1, 7, 1);
      rect(ctx, person.jacketDark, x - 4, top, 7, 1);
      return;
    }
    rect(ctx, person.jacketLight, x - 4, top - 1, 8, 2);
    if (view === 'back') return;
    // Open at the neck, with the dark T-shirt showing.
    rect(ctx, person.shirt, x - 1, top - 1, 2, 3);
    rect(ctx, person.jacketLight, x - 4, top + 1, 3, 1);
    rect(ctx, person.jacketLight, x + 1, top + 1, 3, 1);
    return;
  }
  if (person.collar === 'high') {
    const [left, width] = view === 'side' ? [x - 3, 7] : [x - 4, 8];
    rect(ctx, person.jacket, left, top - 2, width, 3);
    rect(ctx, person.jacketLight, left, top - 2, width, 1);
    if (view === 'front') rect(ctx, person.jacketDark, x, top - 1, 1, 2);
    return;
  }
  if (view === 'side') {
    rect(ctx, person.jacketLight, x - 6, top - 1, 5, 2);
    rect(ctx, person.jacket, x - 6, top + 1, 5, 2);
  } else if (view === 'front') {
    rect(ctx, person.jacketLight, x - 5, top - 1, 3, 3);
    rect(ctx, person.jacketLight, x + 2, top - 1, 3, 3);
  }
}

/** A thick pixel line whose middle runs from one joint to the next. */
function limb(ctx, color, x0, y0, x1, y1, thickness) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= steps; i += 1) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const y = y0 + ((y1 - y0) * i) / steps;
    rect(ctx, color, x - Math.floor(thickness / 2), y, thickness, thickness > 2 ? 2 : 1);
  }
}

/** A dark one-pixel contour keeps people readable in front of any background. */
function outlined(source) {
  const { canvas, ctx } = createLayer(source.width, source.height);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(source, dx, dy);
  ctx.globalCompositeOperation = 'source-in';
  rect(ctx, '#0b0b0d', 0, 0, source.width, source.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(source, 0, 0);
  return canvas;
}
