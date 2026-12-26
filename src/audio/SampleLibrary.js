import { ShuffleBag } from './ShuffleBag.js';

const DECODE_RATE = 44100;
/** Quieter than this counts as silence when a file's start is trimmed. */
const SILENCE = 0.004;

/**
 * Loads and decodes the recorded sounds. This needs no user gesture, so the
 * files are ready before the first click. A file that is missing or damaged is
 * left out; the rest of its group still plays.
 */
export class SampleLibrary {
  constructor({ groups, baseUrl, random }) {
    this.random = random;
    this.bags = new Map();
    this.ready = this.#load(groups, baseUrl);
  }

  /** The next sound of a group: { buffer, offset }, or undefined if none loaded. */
  next(group) {
    return this.bags.get(group)?.next();
  }

  async #load(groups, baseUrl) {
    const Offline = window.OfflineAudioContext ?? window.webkitOfflineAudioContext;
    if (!Offline) return;
    const decoder = new Offline(1, 1, DECODE_RATE);
    await Promise.all(Object.entries(groups).map(async ([name, { files }]) => {
      const loaded = await Promise.all(files.map((file) => loadSample(decoder, baseUrl + file)));
      const samples = loaded.filter(Boolean);
      if (samples.length > 0) this.bags.set(name, new ShuffleBag(samples, this.random));
    }));
  }
}

async function loadSample(decoder, url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = await decoder.decodeAudioData(await response.arrayBuffer());
    return { buffer, offset: soundStart(buffer) };
  } catch (error) {
    console.warn(`Sound not available: ${url} (${error.message})`);
    return null;
  }
}

/** MP3 adds a little silence at the front, which would make a shot feel late. */
function soundStart(buffer) {
  const data = buffer.getChannelData(0);
  const first = data.findIndex((value) => Math.abs(value) > SILENCE);
  return Math.max(0, first / buffer.sampleRate - 0.002);
}
