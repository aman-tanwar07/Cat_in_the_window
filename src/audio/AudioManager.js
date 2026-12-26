import { MIX, RECORDED_SOUNDS } from '../config/audio.js';
import { Random } from '../core/Random.js';
import { SampleLibrary } from './SampleLibrary.js';
import { SOUNDS } from './sounds.js';

const BUSES = ['feedback', 'ui', 'state'];

/**
 * Plays recorded sounds and small synthesised interface sounds.
 *
 * Every group feeds a bus (feedback, ui or state), and all buses feed one
 * master volume with a limiter, so mute and volume always cover everything.
 */
export class AudioManager {
  constructor({ volume, muted }) {
    this.volume = volume;
    this.muted = muted;
    this.context = null;
    this.voices = [];
    this.samples = new SampleLibrary({
      groups: RECORDED_SOUNDS,
      baseUrl: `${import.meta.env.BASE_URL}assets/audio/`,
      random: new Random(),
    });
  }

  /** Must be called from a click, tap or key press; browsers block audio before one. */
  unlock() {
    if (!this.context) {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return;
      this.context = new Context({ latencyHint: 'interactive' });
      this.output = createOutput(this.context);
      this.buses = Object.fromEntries(BUSES.map((name) => {
        const bus = this.context.createGain();
        bus.connect(this.output);
        return [name, bus];
      }));
      this.#applyVolume();
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
  }

  setPreferences({ volume, muted }) {
    this.volume = volume;
    this.muted = muted;
    this.#applyVolume();
  }

  /** delay is in seconds. */
  play(name, { delay = 0 } = {}) {
    if (!this.context || this.context.state !== 'running' || this.muted) return;
    const group = RECORDED_SOUNDS[name];
    const sample = group && this.samples.next(name);
    if (sample) this.#playSample(name, group, sample, delay);
    else {
      const bus = this.buses[group?.bus ?? 'ui'];
      scheduleSound(this.context, bus, SOUNDS[group?.fallback ?? name], this.context.currentTime + delay);
    }
  }

  /** Quickly fades whatever is still sounding, for a new game or the menu. */
  stopAll() {
    for (const voice of [...this.voices]) this.#fadeOut(voice);
    if (this.context) this.#duck(0);
  }

  #playSample(name, group, { buffer, offset }, delay) {
    const { context } = this;
    const start = context.currentTime + delay;
    const duration = buffer.duration - offset;
    const active = this.voices.filter((voice) => voice.name === name);
    if (active.length >= group.maxVoices) this.#fadeOut(active[0]);
    if (group.bus === 'state') this.#duck(delay + duration);

    const gain = context.createGain();
    gain.gain.value = group.gain;
    gain.connect(this.buses[group.bus]);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    const voice = { name, source, gain: gain.gain };
    source.onended = () => {
      this.voices = this.voices.filter((other) => other !== voice);
      gain.disconnect();
    };
    this.voices.push(voice);
    source.start(start, offset);
  }

  #fadeOut(voice) {
    const now = this.context.currentTime;
    voice.gain.setTargetAtTime(0, now, MIX.fadeSeconds / 3);
    voice.source.stop(now + MIX.fadeSeconds);
    this.voices = this.voices.filter((other) => other !== voice);
  }

  /** Turns the other buses down for the given time, or back up if it is zero. */
  #duck(seconds) {
    const now = this.context.currentTime;
    for (const name of ['feedback', 'ui']) {
      const { gain } = this.buses[name];
      gain.cancelScheduledValues(now);
      if (seconds > 0) gain.setTargetAtTime(MIX.duckedLevel, now, MIX.fadeSeconds);
      gain.setTargetAtTime(1, now + seconds, MIX.fadeSeconds * 2);
    }
  }

  #applyVolume() {
    if (!this.context) return;
    // Squaring matches how loudness is perceived, so the slider feels even.
    const gain = this.muted ? 0 : this.volume ** 2;
    this.output.gain.setTargetAtTime(gain, this.context.currentTime, 0.01);
  }
}

/** Master gain into a limiter, so overlapping effects never clip. */
function createOutput(context) {
  const master = context.createGain();
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;
  master.connect(limiter).connect(context.destination);
  return master;
}

/** Nodes are released by the browser once their source has stopped. */
export function scheduleSound(context, destination, parts, when) {
  for (const part of parts) {
    const start = when + part.start;
    const end = start + part.length;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(part.gain, start + 0.004);
    envelope.gain.exponentialRampToValueAtTime(0.0008, end);
    envelope.connect(destination);

    const source = context.createOscillator();
    source.type = part.wave;
    source.frequency.setValueAtTime(part.from, start);
    if (part.to !== part.from) source.frequency.exponentialRampToValueAtTime(part.to, end);
    source.connect(envelope);
    source.start(start);
    source.stop(end + 0.01);
  }
}
