/**
 * Every sound effect as data, synthesised at play time.
 *
 * tone:  wave, from/to frequency in Hz, start and length in seconds, gain 0-1.
 * noise: filtered hiss; from/to move the filter frequency.
 */
const tone = (wave, from, to, start, length, gain) => ({ kind: 'tone', wave, from, to, start, length, gain });
const noise = (from, to, start, length, gain) => ({ kind: 'noise', from, to, start, length, gain });
const melody = (wave, notes, spacing, length, gain) => notes.map((hz, i) => tone(wave, hz, hz, i * spacing, length, gain));

const C4 = 261.6, G4 = 392, C5 = 523.3, D5 = 587.3, E5 = 659.3, G5 = 784, A5 = 880, C6 = 1046.5, E6 = 1318.5, G6 = 1568;

export const SOUNDS = Object.freeze({
  navigate: [tone('square', 520, 520, 0, 0.035, 0.12)],
  select: [tone('square', G5, G5, 0, 0.06, 0.2), tone('square', C6, C6, 0.06, 0.1, 0.2)],
  countdown: [tone('triangle', G4, G4, 0, 0.14, 0.5)],
  go: [tone('triangle', C5, C5, 0, 0.1, 0.45), tone('triangle', G5, G5, 0.08, 0.28, 0.45)],
  shoot: [tone('square', 980, 190, 0, 0.085, 0.2), noise(4200, 900, 0, 0.05, 0.16)],
  hit: [tone('square', E5, E5, 0.02, 0.06, 0.22), tone('square', C6, C6, 0.075, 0.13, 0.24), tone('triangle', E6, E6, 0.075, 0.18, 0.28)],
  incorrect: [tone('sawtooth', 170, 105, 0.02, 0.24, 0.26), tone('square', 122, 78, 0.02, 0.26, 0.16)],
  missed: [tone('triangle', 620, 470, 0, 0.13, 0.42), tone('triangle', 440, 230, 0.13, 0.28, 0.42)],
  combo: melody('square', [C5, E5, G5, C6, E6], 0.05, 0.11, 0.17),
  levelComplete: [...melody('square', [C5, E5, G5, C6], 0.11, 0.17, 0.2), tone('triangle', C4, C4, 0, 0.42, 0.3), tone('triangle', C5, C5, 0.44, 0.5, 0.34)],
  gameOver: [...melody('square', [G4, 370, 349.2, 311.1], 0.2, 0.24, 0.17), tone('triangle', 130.8, 98, 0.8, 0.7, 0.45)],
  victory: [
    ...melody('square', [G4, C5, E5, G5, E5, G5, C6], 0.12, 0.17, 0.18),
    ...melody('triangle', [C4, C4, G4, C5], 0.24, 0.28, 0.28),
    ...melody('square', [A5, D5 * 2, G6], 0.13, 0.2, 0.13).map((n) => ({ ...n, start: n.start + 0.9 })),
    tone('triangle', C5, C5, 1.2, 0.7, 0.32),
  ],
});
