/**
 * Silhouette types. The rules only read these fields, never a type's name,
 * so a new animal is a new entry here plus a sprite in rendering/sprites.js.
 *
 * sprite            Key into SPRITES.
 * shootable         true: shooting it scores. false: shooting it is a mistake.
 * escapeCostsLife   true: letting it disappear costs a life.
 * points            Base score before the combo multiplier.
 */
export const SILHOUETTES = Object.freeze({
  cat: Object.freeze({
    sprite: 'cat',
    shootable: true,
    escapeCostsLife: true,
    points: 100,
  }),
});
