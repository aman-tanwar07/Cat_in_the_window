/**
 * Silhouette types. The rules only read these fields, never a type's name,
 * so a new animal is a new entry here plus a sprite in rendering/sprites.js.
 *
 * poses             Sprite names. The first is the original; the others appear
 *                   only where the difficulty enables poses.
 * shootable         true: shooting it scores. false: shooting it is a mistake.
 * required          true: it counts towards finishing the level.
 * escapeCostsLife   true: letting it disappear costs a life.
 * points            Base score before the combo multiplier.
 * golden            Optional golden look.
 */
const decoy = (sprite) => Object.freeze({
  poses: [sprite], shootable: false, required: false, escapeCostsLife: false, points: 0,
});

const CAT_POSES = ['cat', 'catStanding', 'catWalking', 'catTailUp', 'catCurled'];

export const SILHOUETTES = Object.freeze({
  cat: Object.freeze({
    poses: CAT_POSES, shootable: true, required: true, escapeCostsLife: true, points: 100,
  }),
  goldenCat: Object.freeze({
    poses: CAT_POSES, shootable: true, required: false, escapeCostsLife: false, points: 300, golden: true,
  }),
  dog: decoy('dog'),
  fish: decoy('fish'),
  rabbit: decoy('rabbit'),
});
