#!/usr/bin/env python3
"""
Rebuilds the syllables o1-o4 (ō ó ǒ ò) from the same speaker's recordings.

Chen Wang's o1-o4 in public/audio/s slide from [o] towards [u], so they sound
like "ou". This script takes the steady [o] at the end of her guo1 (guō) and,
with PSOLA (Praat, via parselmouth), gives it the pitch contour, length and
loudness envelope of her a1-a4. The originals in s/ are left untouched; the
results go to public/audio/s-edit/ and src/lib/audio.ts plays them instead.

    pip install praat-parselmouth numpy      # ffmpeg must be on PATH
    python3 scripts/remake-o.py

Dev-only: the game just plays the mp3 files.
"""
import subprocess
from pathlib import Path

import numpy as np
import parselmouth
from parselmouth.praat import call

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'public' / 'audio' / 's'
OUT = ROOT / 'public' / 'audio' / 's-edit'
FFMPEG = 'ffmpeg'
SR = 48000
VOWEL = ('guo1', 0.500, 0.625)  # steady [o] inside guō, in seconds
LENGTH = {1: 0.32, 2: 0.32, 3: 0.52, 4: 0.24}  # voiced length per tone, seconds
PAD = 0.3  # silence before and after, like the recordings in s/
FADE = 0.015
PEAK = 0.89


def load(name: str) -> parselmouth.Sound:
    raw = subprocess.run(
        [FFMPEG, '-loglevel', 'error', '-i', str(SRC / f'{name}.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
        capture_output=True,
        check=True,
    ).stdout
    return parselmouth.Sound(np.frombuffer(raw, dtype=np.float32).astype(np.float64), SR)


def envelope(snd: parselmouth.Sound, times: np.ndarray) -> np.ndarray:
    """Smoothed loudness in dB at the given times."""
    inten = snd.to_intensity(minimum_pitch=100, time_step=0.005)
    ts, db = inten.xs(), inten.values[0]
    return np.interp(times, ts, db)


def shape(name: str):
    """Pitch contour and loudness over the voiced part of a recording, on a 0..1 time axis."""
    snd = load(name)
    pitch = snd.to_pitch_ac(time_step=0.005, pitch_floor=90, pitch_ceiling=600)
    ts, f0 = pitch.xs(), pitch.selected_array['frequency']
    db = envelope(snd, ts)
    keep = np.where((f0 > 0) & (db > db.max() - 18))[0]
    ts, f0, db = ts[keep[0] : keep[-1] + 1], f0[keep[0] : keep[-1] + 1], db[keep[0] : keep[-1] + 1]
    f0 = np.interp(ts, ts[f0 > 0], f0[f0 > 0])
    f0 = np.convolve(np.pad(f0, 2, mode='edge'), np.ones(5) / 5, mode='valid')
    return (ts - ts[0]) / (ts[-1] - ts[0]), f0, db - db.max()


def psola(snd: parselmouth.Sound, stretch: float, u=None, f0=None) -> parselmouth.Sound:
    """Overlap-add resynthesis: stretch the length, and follow pitch contour f0 (on 0..1 time u) if given."""
    dur = snd.duration
    manip = call(snd, 'To Manipulation', 0.005, 150, 500)
    if f0 is not None:
        pitch = call('Create PitchTier', 'o', 0, dur)
        for k in range(0, len(u), 2):
            call(pitch, 'Add point', u[k] * dur, f0[k])
        call([manip, pitch], 'Replace pitch tier')
    tier = call('Create DurationTier', 'o', 0, dur)
    call(tier, 'Add point', 0, stretch)
    call([manip, tier], 'Replace duration tier')
    out = call(manip, 'Get resynthesis (overlap-add)')
    assert abs(out.n_samples / SR - dur * stretch) < 0.01, 'Praat cuts stretches beyond 3x'
    return out


def remake(tone: int, vowel: parselmouth.Sound) -> np.ndarray:
    u, f0, db = shape(f'a{tone}')
    out = psola(vowel, LENGTH[tone] / vowel.duration, u, f0)

    x = out.values[0].copy()
    t = np.arange(len(x)) / SR
    # Replace the source's own loudness with the shape of the matching "a" recording.
    gain_db = np.interp(t / t[-1], u, db) - envelope(out, t)
    x *= 10 ** (gain_db / 20)
    n = int(FADE * SR)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, n))
    x[:n] *= ramp
    x[-n:] *= ramp[::-1]
    # Match the loudness of the original o recording, without going past the
    # peak level the recordings in s/ are normalised to.
    target = envelope(load(f'o{tone}'), np.arange(0, 1.2, 0.005)).max()
    x *= 10 ** ((target - envelope(parselmouth.Sound(x, SR), t).max()) / 20)
    x *= min(1.0, PEAK / np.abs(x).max())
    pad = np.zeros(int(PAD * SR))
    return np.concatenate([pad, x, pad])


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    # Overlap-add picks random periods in unvoiced stretches; seed it so reruns give the same files.
    parselmouth.praat.run('random_initializeWithSeedUnsafelyButPredictably (1)')
    name, start, end = VOWEL
    vowel = load(name).extract_part(start, end, parselmouth.WindowShape.RECTANGULAR, 1, False)
    # Praat stretches at most 3x in one pass, so first double the vowel at its own pitch.
    vowel = psola(vowel, 2)
    for tone in (1, 2, 3, 4):
        x = remake(tone, vowel)
        dest = OUT / f'o{tone}.mp3'
        subprocess.run(
            [FFMPEG, '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
             '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', str(dest)],
            input=x.astype(np.float32).tobytes(),
            check=True,
        )
        print(f'{dest.relative_to(ROOT)}  {len(x) / SR:.2f}s')


if __name__ == '__main__':
    main()
