"""Fix syllable recordings whose consonant sounds like its partner (chi → zhi, pin → bin).

Mandarin tells p t k q ch c apart from b d g j zh z by a puff of air (aspiration)
between the consonant and the vowel. In this speaker's recordings it lasts about
100 ms after p/t/k, and q/ch/c carry 150–200 ms of friction, against 20–100 ms for
the partners. Some recordings in audio/s lack it: pin1 and pa1 have almost none,
chi1 (the ch letter card) has 54 ms of weak friction, and te4 (the t card) has
40 ms, like de4. A few go the other way: jiu4 has 190 ms of friction and sounds
like qiu4.

For each clip in FIXES we keep the recording's own vowel and tone and replace only
the consonant. The new consonant is the same speaker's, cut from the donor: the
same syllable in another tone where it is clear, or a syllable that starts with
the same vowel (ceng ← ce, pen ← peng). It is set to the level this speaker uses
for that consonant and tone (LEVEL).

The list comes from measuring the aspiration of every recording against the
speaker's own p/b, t/d, k/g, q/j, ch/zh, c/z distributions. Creaky third tones
were cross-checked with low-frequency voicing energy, and only clips the game
plays are included.

Run: python3 scripts/fix-aspiration.py   (needs ffmpeg, numpy, praat-parselmouth)
Writes public/audio/s-edit/<id>.mp3 for every entry in FIXES.
"""

import subprocess
from pathlib import Path

import numpy as np
import parselmouth
from parselmouth.praat import call

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'public' / 'audio' / 's'
OUT = ROOT / 'public' / 'audio' / 's-edit'
SR = 48000
FFMPEG = 'ffmpeg'
MARGIN = 0.03  # silence kept before the consonant
XF_SILENCE = 0.01  # crossfade inside that silence
XF_VOICE = 0.002  # crossfade just before the first glottal pulse of the vowel
PEAK = 0.95

# target: donor
FIXES = {
    # too little aspiration
    'can1': 'can3', 'cao2': 'cao3', 'ceng1': 'ce4', 'ceng2': 'ce4', 'ceng3': 'ce4', 'ceng4': 'ce4',
    'cui2': 'cui3', 'cun3': 'cun1',
    'chai3': 'chai4', 'che3': 'che1', 'che4': 'che1', 'chi1': 'chi3', 'chi4': 'chi3', 'chong1': 'chong4',
    'chong3': 'chong4', 'chou1': 'chou2', 'chuan2': 'chuan4', 'chun3': 'chun2',
    'ka1': 'ka4', 'ka3': 'ka4', 'kai1': 'kai3', 'kai2': 'kai3', 'kan1': 'kan2', 'kang1': 'kang2',
    'kang4': 'kang2', 'kao1': 'kao3', 'kong1': 'kong4', 'kou2': 'kong4', 'kou4': 'kong4', 'kua4': 'kua2',
    'kuai2': 'kuai1', 'kuang1': 'kuang2', 'kuang4': 'kuang2', 'kuo4': 'kuo3',
    'pa1': 'pa4', 'pa2': 'pa4', 'pai1': 'pai2', 'pang1': 'pang4', 'pang3': 'pang4', 'pao1': 'pao4',
    'pen2': 'peng2', 'peng1': 'peng2', 'peng4': 'peng2', 'piao1': 'piao2', 'pin1': 'pin3', 'ping1': 'ping2',
    'pou2': 'pou3',
    'qia1': 'qia2', 'qiang2': 'qiang1', 'qiang3': 'qiang1', 'qiao2': 'qiao1', 'qiao3': 'qiao1', 'qin1': 'qin2',
    'qiong2': 'qiong1', 'qiong3': 'qiong1', 'qu3': 'qu1', 'quan1': 'quan4', 'quan2': 'quan4', 'quan3': 'quan4',
    'que1': 'que3', 'qun1': 'qun3',
    'ta2': 'ta4', 'te4': 'te2', 'ti4': 'ti3', 'tian2': 'tian3', 'tiao1': 'tiao2', 'tiao4': 'tiao2',
    'tie2': 'tie1', 'tie3': 'tie1', 'tong1': 'tong4', 'tuan3': 'tuan2', 'tun4': 'tun2',
    # too much
    'gao3': 'gao4', 'jiong1': 'jiong4', 'jiu4': 'jiu1', 'zhan4': 'zhan2',
}

# Consonant level in this speaker's clear recordings: RMS from the consonant onset to
# the vowel, in dB re the loudest 20 ms of the vowel. Median by initial, tones 1–4.
LEVEL = {
    'p': (-19.5, -12.5, -8.5, -14.5),
    't': (-15.0, -14.0, -9.5, -14.5),
    'k': (-18.5, -18.0, -11.5, -17.0),
    'q': (-16.0, -11.0, -4.5, -13.0),
    'ch': (-16.0, -12.5, -5.5, -13.5),
    'c': (-15.0, -12.5, -5.5, -10.0),
    'g': (-19.5, -15.0, -14.5, -18.0),
    'j': (-17.0, -15.5, -10.0, -16.5),
    'zh': (-16.5, -15.5, -12.5, -15.5),
}


def initial(sid: str) -> str:
    return next(i for i in sorted(LEVEL, key=len, reverse=True) if sid.startswith(i))


def load(sid: str) -> np.ndarray:
    raw = subprocess.run(
        [FFMPEG, '-loglevel', 'error', '-i', str(SRC / f'{sid}.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def frames(x: np.ndarray, win: int, hop: int) -> np.ndarray:
    """Mean square of x in windows of `win` samples every `hop` samples."""
    c = np.concatenate([[0.0], np.cumsum(x * x)])
    starts = np.arange(0, len(x) - win + 1, hop)
    return (c[starts + win] - c[starts]) / win


def vowel_start(x: np.ndarray) -> float:
    """Just before the first glottal pulse of the vowel."""
    snd = parselmouth.Sound(x, SR)
    pitch = snd.to_pitch_ac(time_step=0.005, pitch_floor=90, pitch_ceiling=600, voicing_threshold=0.45)
    t, f0 = pitch.xs(), pitch.selected_array['frequency']
    inten = snd.to_intensity(minimum_pitch=100, time_step=0.005)
    db = np.interp(t, inten.xs(), inten.values[0])
    loud = (f0 > 0) & (db > db.max() - 25)
    # The vowel is the longest loud voiced stretch (third tones can break into creak later on).
    best, cur = (0, 0), None
    for i, v in enumerate([*loud, False]):
        if v and cur is None:
            cur = i
        elif not v and cur is not None:
            if i - cur > best[1] - best[0]:
                best = (cur, i)
            cur = None
    tv = t[best[0]] - 0.0025
    pulses = call([snd, pitch], 'To PointProcess (cc)')
    ts = np.array([call(pulses, 'Get time from index', i + 1) for i in range(call(pulses, 'Get number of points'))])
    k = int(np.argmin(np.abs(ts - (tv + 0.01))))
    # Walk back to the first pulse of the regular train. Praat also drops stray pulses into loud
    # aspiration, so stop at a gap much longer than the next period.
    while k > 0 and ts[k - 1] > tv - 0.03 and ts[k] - ts[k - 1] < min(1 / 90, 1.6 * (ts[k + 1] - ts[k])):
        k -= 1
    period = ts[k + 1] - ts[k]
    # Praat often misses the first cycle or two of voicing. Walk back while the low band, where the voice's
    # fundamental is, repeats the cycle after it at about the same period and at least half as strong. Aspiration
    # shaped by a vowel's first formant can look periodic in the full band, but not at the voice's period down
    # there; weaker voicing that fades in under the friction stays with the consonant. The band comes from a
    # 2 ms smoothing window, so the vowel can't ring back into the consonant as through a sharp filter.
    h = np.hanning(round(0.002 * SR) + 1)
    low = np.convolve(x, h / h.sum(), mode='same')
    n = round(period * SR)
    p = round(ts[k] * SR)
    level = np.linalg.norm(low[p:p + n])
    for _ in range(3):
        ref = low[p:p + n]
        lags = np.arange(round(p - 1.15 * n), round(p - 0.85 * n) + 1)
        cycles = np.stack([low[c:c + n] for c in lags])
        r = (cycles * ref).sum(axis=1) / (np.linalg.norm(cycles, axis=1) * np.linalg.norm(ref) + 1e-12)
        c = int(lags[np.argmax(r)])
        if r.max() < 0.7 or np.linalg.norm(low[c:c + n]) < 0.5 * level or c / SR < tv - 0.03:
            break
        p = c
    return float(p / SR - period / 2)


def consonant_start(x: np.ndarray, vowel: float) -> float:
    """Where the burst or friction before the vowel starts: 1.5–9 kHz energy 10 dB over the room noise."""
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    spec[(f < 1500) | (f > 9000)] = 0
    hop = int(0.005 * SR)
    e = 10 * np.log10(frames(np.fft.irfft(spec, len(x)), 2 * hop, hop) + 1e-14)
    t = np.arange(len(e)) * hop / SR + 0.005
    before = t < vowel - 0.03
    thr = (np.percentile(e[before], 15) if before.sum() > 5 else e.min()) + 10
    start, gap = vowel, 0
    for i in range(int(np.searchsorted(t, vowel)) - 1, -1, -1):
        if e[i] > thr:
            start, gap = t[i] - 0.005, 0
        else:
            gap += 1
            if gap > 3:
                break
    return float(start)


def loudest(x: np.ndarray) -> float:
    n = int(0.02 * SR)
    return float(np.sqrt(frames(x, n, n).max()))


def background(x: np.ndarray, end: int) -> float:
    """Hiss level in the 60 ms before sample `end`: median of 5 ms frames (so a stray tick doesn't count) of the
    first difference, which tilts it toward the frequencies we hear (some clips also carry low rumble)."""
    n = round(0.005 * SR)
    return float(np.sqrt(np.median(frames(np.diff(x[max(0, end - 12 * n - 1):end]), n, n))))


def join(a: np.ndarray, b: np.ndarray, n: int) -> np.ndarray:
    """Equal-power crossfade of the last n samples of a into the first n of b (noise into noise)."""
    r = np.linspace(0, np.pi / 2, n)
    return np.concatenate([a[:-n], a[-n:] * np.cos(r) + b[:n] * np.sin(r), b[n:]])


def detick(y: np.ndarray, end: int) -> None:
    """Turn down stray ticks (lip smacks) in the silence before sample `end`: 1 ms windows whose first
    difference is over 15 dB above the median. The player starts a clip at its first loud frame, so a
    smack there would be heard as a click before the syllable."""
    w = round(0.001 * SR)
    hop = w // 2
    e = frames(np.diff(y[:end + 1]), w, hop)
    floor = np.median(e)
    cut = np.zeros(end)
    for i in np.flatnonzero(e > 10 ** 1.5 * floor):
        cut[i * hop:i * hop + w] = np.maximum(cut[i * hop:i * hop + w], 1 - np.sqrt(floor / e[i]))
    y[:end] *= 1 - np.convolve(cut, np.ones(hop) / hop, mode='same')


def fix(target: str, donor: str) -> tuple[np.ndarray, float, float]:
    x, d = load(target), load(donor)
    vx, vd = vowel_start(x), vowel_start(d)
    cx, cd = consonant_start(x, vx), consonant_start(d, vd)
    i0, i1, j0, j1 = (round(s * SR) for s in (cx, vx, cd, vd))
    want = loudest(x[i1:]) * 10 ** (LEVEL[initial(target)][int(target[-1]) - 1] / 20)
    # Peaks stay under the recording's own, so the vowel never has to be turned down, with room
    # for MP3 coding, which can add 25% to loud hiss.
    gain = min(want / np.sqrt(np.mean(d[j0:j1] ** 2)), 0.8 * np.abs(x).max() / np.abs(d[j0:j1]).max())
    m = round(MARGIN * SR)
    assert min(i0, j0) > m + round(XF_SILENCE * SR), f'{target}/{donor}: too little silence before the consonant'
    cons = d[j0 - m:j1].copy()
    # The margin is room noise: turn it down to the target's if louder (turning it up would also raise the
    # donor's rumble), then bring in the gain over the 10 ms before the consonant.
    quiet = min(1.0, background(x, i0 - m) / background(d, j0 - m))
    env = np.full(len(cons), gain)
    ramp = round(0.01 * SR)
    env[:m - ramp] = quiet
    env[m - ramp:m] = np.linspace(quiet, gain, ramp)
    cons *= env
    n = round(XF_VOICE * SR)
    y = join(join(x[:i0 - m], cons, round(XF_SILENCE * SR)), x[i1 - n:], n)
    detick(y, i0 - round(XF_SILENCE * SR) - ramp)
    assert np.abs(y).max() <= PEAK, f'{target}: clips'
    return y, vx - cx, vd - cd


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for target, donor in FIXES.items():
        y, before, after = fix(target, donor)
        dest = OUT / f'{target}.mp3'
        subprocess.run(
            [FFMPEG, '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
             '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', str(dest)],
            input=y.astype(np.float32).tobytes(),
            check=True,
        )
        print(f'{dest.relative_to(ROOT)}  consonant {before * 1000:.0f} ms → {after * 1000:.0f} ms (from {donor})')


if __name__ == '__main__':
    main()
