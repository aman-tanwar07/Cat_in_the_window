import { SOUNDS } from './sounds.js';

/** Plays synthesised effects through one master volume. */
export class AudioManager {
  constructor({ volume, muted }) {
    this.volume = volume;
    this.muted = muted;
    this.context = null;
  }

  /** Must be called from a click, tap or key press; browsers block audio before one. */
  unlock() {
    if (!this.context) {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return;
      this.context = new Context({ latencyHint: 'interactive' });
      this.output = createOutput(this.context);
      this.#applyVolume();
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
  }

  setPreferences({ volume, muted }) {
    this.volume = volume;
    this.muted = muted;
    this.#applyVolume();
  }

  play(name) {
    if (!this.context || this.context.state !== 'running' || this.muted) return;
    scheduleSound(this.context, this.output, SOUNDS[name], this.context.currentTime);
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

const noiseBuffers = new WeakMap();

function noiseBuffer(context) {
  if (!noiseBuffers.has(context)) {
    const buffer = context.createBuffer(1, context.sampleRate / 4, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(context, buffer);
  }
  return noiseBuffers.get(context);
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

    let source;
    let frequency;
    if (part.kind === 'noise') {
      source = context.createBufferSource();
      source.buffer = noiseBuffer(context);
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      frequency = filter.frequency;
      source.connect(filter).connect(envelope);
    } else {
      source = context.createOscillator();
      source.type = part.wave;
      frequency = source.frequency;
      source.connect(envelope);
    }
    frequency.setValueAtTime(part.from, start);
    if (part.to !== part.from) frequency.exponentialRampToValueAtTime(part.to, end);
    source.start(start);
    source.stop(end + 0.01);
  }
}
