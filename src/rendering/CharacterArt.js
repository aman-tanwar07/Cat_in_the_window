import { createLayer, rect } from './PixelArt.js';

export const FRAME_WIDTH = 30;
export const FRAME_HEIGHT = 40;
const CENTRE = 15;
/** The row on which shoes stand. */
const FLOOR = 38;
const CYCLE = 8;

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
};

/**
 * Everything that makes a person recognisable. To add someone, add an entry
 * here with a matching entry in HEADS, and the name to PEOPLE in config/street.js.
 *
 * collar   'hood', 'high' (up to the chin) or 'fold'.
 * stripe   Colour of a stripe down the trousers, if any.
 * clasps   Colour of metal clasps on the front, if any.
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
};

const ANIMATIONS = ['idle', 'look', 'wait', 'walk', 'run', 'board', 'front', 'back', 'angry'];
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
  else if (animation === 'idle' || animation === 'look') {
    paintSide(ctx, who, person, animation, frame);
  } else if (animation === 'wait') {
    // Stands facing the street and now and then looks along it.
    paintUpright(ctx, who, person, 'front', { breath, headView: frame === 5 || frame === 6 ? 'side' : 'front' });
  } else if (animation === 'angry') paintUpright(ctx, who, person, 'front', { raisedArm: 1 + (frame % 2) * 2 });
  else if (animation === 'front') paintUpright(ctx, who, person, 'front', { breath });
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
  else if (frame >= 4) bob = -1;
  const lean = running ? 2 : 0;

  const hipY = 25 - Math.max(0, bob);
  const top = 13 - bob;
  paintLeg(ctx, person, CENTRE - 1, hipY, far, person.jeansDark, person.jeansDark);
  const swing = moving ? Math.cos(t * Math.PI * 2) * (running ? 1 : 0.62) : 0;
  paintArm(ctx, person, CENTRE + lean, top + 3, swing, { running, far: true, moving });
  paintLeg(ctx, person, CENTRE, hipY, near, person.jeans, person.jeansLight);
  paintSideTorso(ctx, person, CENTRE, top, lean);
  paintArm(ctx, person, CENTRE + lean, top + 3, -swing, { running, far: false, moving });

  const headLean = animation === 'look' ? 1 : 0;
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

function paintArm(ctx, person, x, y, swing, { running, far, moving }) {
  const color = far ? person.jacketDark : person.jacket;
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
  if (!pockets) rect(ctx, person.skin, handX - 1, handY + 1, 3, 2);
}

// --- Front and back view -----------------------------------------------------

function paintUpright(ctx, who, person, view, { breath = 0, step = 0, headView = view, raisedArm = 0 }) {
  const lift = [Math.max(0, step) * 3, Math.max(0, -step) * 3];
  const bob = Math.round(Math.abs(step));
  const top = 13 + breath - bob;
  [CENTRE - 6, CENTRE + 1].forEach((x, i) => {
    const bottom = FLOOR - 2 - Math.round(lift[i]);
    rect(ctx, person.jeans, x, 24, 5, bottom - 24);
    rect(ctx, person.stripe ?? (i === 0 ? person.jeansLight : person.jeansDark), i === 0 ? x : x + 4, 25, 1, bottom - 26);
    rect(ctx, person.shoes, x, bottom, 5, 2);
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
  // Arms hang at the sides and move a little with each step.
  [[CENTRE - 9, step], [CENTRE + 6, -step]].forEach(([x, swing], i) => {
    if (raisedArm && i === 1) {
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
    if (!person.handsInPockets) rect(ctx, person.skin, x, top + length + 1, 3, 2);
  });

  if (view === 'back' && person.collar === 'hood') {
    rect(ctx, person.jacketDark, CENTRE - 5, top, 10, 6);
    rect(ctx, person.jacketLight, CENTRE - 4, top, 8, 4);
    rect(ctx, person.jacket, CENTRE - 3, top + 1, 6, 4);
  }
  paintHead(ctx, who, headView, CENTRE - Math.floor(HEADS[who][headView][0].length / 2), top - 11);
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
