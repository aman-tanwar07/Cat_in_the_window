/**
 * Recorded sounds. The folder is public/assets/audio.
 *
 * files       One is picked at random; the same one never plays twice in a row.
 * gain        Loudness of the whole group, 0 to 1.
 * bus         'shoot', 'feedback' or 'state'. A state sound turns the others down.
 * maxVoices   How many of the group may sound at once; the oldest fades out.
 * fallback    Synthesised sound from sounds.js, used if no file could be loaded.
 */
export const RECORDED_SOUNDS = Object.freeze({
  gameStart: {
    files: ['game-start/game-start-1.mp3'],
    gain: 0.9, bus: 'state', maxVoices: 1, fallback: 'select',
  },
  shoot: {
    files: ['shoot/shoot-1.mp3', 'shoot/shoot-2.mp3', 'shoot/shoot-3.mp3', 'shoot/shoot-4.mp3'],
    gain: 0.5, bus: 'shoot', maxVoices: 2, fallback: 'shoot',
  },
  hit: {
    files: ['hit/hit-1.mp3', 'hit/hit-2.mp3'],
    gain: 0.8, bus: 'feedback', maxVoices: 2, fallback: 'hit',
  },
  miss: {
    files: ['miss/miss-1.mp3', 'miss/miss-2.mp3', 'miss/miss-3.mp3', 'miss/miss-4.mp3'],
    gain: 0.8, bus: 'feedback', maxVoices: 2, fallback: 'incorrect',
  },
  lose: {
    files: ['lose/lose-1.mp3', 'lose/lose-2.mp3', 'lose/lose-3.mp3'],
    gain: 1, bus: 'state', maxVoices: 1, fallback: 'gameOver',
  },
  win: {
    files: ['win/win-1.mp3', 'win/win-2.mp3', 'win/win-3.mp3', 'win/win-4.mp3', 'win/win-5.mp3'],
    gain: 1, bus: 'state', maxVoices: 1, fallback: 'levelComplete',
  },
});

export const MIX = Object.freeze({
  /** Level of shots and feedback while a state sound plays. */
  duckedLevel: 0.25,
  /** Level a shot drops to when a hit or miss sound answers it. */
  answeredShotLevel: 0.35,
  fadeSeconds: 0.05,
});
