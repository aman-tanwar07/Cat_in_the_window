"""Turns the original recordings into game-ready clips.

Usage: python3 tools/process-audio.py "<folder with originals>" public/assets/audio
Needs ffmpeg and numpy. The originals are only read, never changed.

Each clip is cut to its content (stray clicks and silence at either end go,
pauses inside stay), lightly compressed, evened out in loudness and faded.
"""
import pathlib
import re
import subprocess
import sys

import numpy as np

RATE = 44100
HOP = RATE // 100  # 10 ms
QUIET_DB = -46  # below this counts as silence
STRAY_DB = 17  # an outer fragment this much quieter than the loudest is dropped
TARGET_RMS_DB = -17
PEAK_DB = -1.5
CATEGORIES = [('game start', 'game-start'), ('shoot', 'shoot'), ('hit', 'hit'),
              ('miss', 'miss'), ('lose', 'lose'), ('win', 'win')]


def decode(path):
    cmd = ['ffmpeg', '-v', 'error', '-i', str(path), '-af', 'highpass=f=70',
           '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, 'f4').copy()


def level(samples):
    frames = samples[:len(samples) // HOP * HOP].reshape(-1, HOP)
    return 20 * np.log10(np.sqrt((frames ** 2).mean(1)) + 1e-7)


def content(samples):
    """Start and end of the real content, in samples."""
    db = level(samples)
    parts, start, last = [], None, None
    for i, loud in enumerate(db > QUIET_DB):
        if loud:
            start = i if start is None else start
            last = i
        elif start is not None and i - last > 8:
            parts.append((start, last + 1))
            start = None
    if start is not None:
        parts.append((start, last + 1))
    peak = max(db[a:b].max() for a, b in parts)
    kept = [p for p in parts if db[p[0]:p[1]].max() > peak - STRAY_DB]
    return max(0, kept[0][0] * HOP - HOP // 2), min(len(samples), kept[-1][1] * HOP + 3 * HOP)


def finish(samples):
    db = level(samples)
    active = np.repeat(db > QUIET_DB, HOP)
    body = samples[:len(active)][active]
    gain = 10 ** (TARGET_RMS_DB / 20) / np.sqrt((body ** 2).mean())
    samples = samples * gain
    # Soft knee: only the loudest moments are rounded off, so nothing clips.
    ceiling = 10 ** (PEAK_DB / 20)
    knee = ceiling * 0.6
    over = np.abs(samples) > knee
    samples[over] = np.sign(samples[over]) * (
        knee + (ceiling - knee) * np.tanh((np.abs(samples[over]) - knee) / (ceiling - knee)))
    fade_in, fade_out = int(RATE * 0.003), int(RATE * 0.03)
    samples[:fade_in] *= np.linspace(0, 1, fade_in)
    samples[-fade_out:] *= np.linspace(1, 0, fade_out)
    return samples


def main(source, target):
    counters = {}
    for path in sorted(pathlib.Path(source).glob('*.m4a')):
        name = path.stem.lower()
        folder = next((f for key, f in CATEGORIES if re.search(rf'\b{key}\b', name)), None)
        if not folder:
            print(f'skipped, unknown category: {path.name}')
            continue
        counters[folder] = counters.get(folder, 0) + 1
        raw = decode(path)
        a, b = content(raw)
        clip = finish(raw[a:b])
        out = pathlib.Path(target) / folder / f'{folder}-{counters[folder]}.mp3'
        out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1',
                        '-i', '-', '-b:a', '80k', str(out)], input=clip.astype('f4').tobytes(), check=True)
        print(f'{path.name:24} {len(raw) / RATE:.2f}s, cut {a / RATE:.2f} to {b / RATE:.2f}s'
              f' -> {out.name:18} {len(clip) / RATE:.2f}s peak {20 * np.log10(abs(clip).max()):.1f} dB,'
              f' {out.stat().st_size // 1024} KB')


main(sys.argv[1], sys.argv[2])
