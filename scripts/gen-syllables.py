#!/usr/bin/env python3
"""
Makes the pinyin syllable recordings the game plays: public/audio/py/<id>.mp3,
all 415 syllables × tones 1–4, read by the MiniMax voice of the narration
(npm run voice), a little slower than normal speech.

A syllable on its own is unusual input for text-to-speech, so every take is
measured before it is kept, and redone (another character, a full stop or comma
after it, or simply a new draw) until it passes:

  tone      the pitch contour (Praat) has the shape of the tone: 1 level and high,
            2 rising, 3 dipping and rising again (the full 214 children are taught,
            turning late and ending not much above where it started: one that turns
            early or ends high is heard as a 2), 4 falling from high;
  puff      p t k and q ch c start with a clear puff of air (aspiration) before the
            vowel, b d g and j zh z don't (otherwise chi sounds like zhi, pa like ba);
  one sound one voiced stretch of a sensible length, nothing before or after it,
            and no dip in loudness that splits it in two (jing read as ji-ing).

The text is a common character with that reading, pinned with the API's
pronunciation dictionary (吃/(chi1)). Syllables without such a character (fo1,
ri1, er1 …) take a character of the same spelling in another tone, or failing
that of the same final, and the dictionary bends it to the wanted sound. If no
take passes, the closest one is repaired: its consonant is replaced by that of a
good take with the same initial (the other tones of the syllable first), or
failing that its puff is lengthened or shortened (Praat duration tier), and the
tone contour is imposed with PSOLA. cei, which the voice tends to split in two, is
put together the same way from zei (redoing zei redoes it).

o1–o4 are rebuilt at the end: the voice often lets 喔 close towards u, which
children hear as "ou". The start of a take of 喔 whose [o] holds still (kept in
scripts/o-source.mp3) is cut out and given the standard tone contours and the
length and loudness of the new a1–a4, so the four tones share one steady o.

    pip install praat-parselmouth numpy pypinyin jieba    # and ffmpeg
    MINIMAX_KEY=… npm run syllables                # make whatever is missing
    MINIMAX_KEY=… npm run syllables -- --redo chi1 zhi1
    npm run syllables -- --check                   # re-measure the files, no API calls

The key can also come from the file named by MINIMAX_KEY_FILE. Writes
public/audio/py/, scripts/syllable-index.json (text, method and measurements of
every file) and the syllable list of src/data/audioManifest.json.
"""
from __future__ import annotations

import argparse
import binascii
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import numpy as np
import parselmouth
from parselmouth.praat import call

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'audio' / 'py'
INDEX = ROOT / 'scripts' / 'syllable-index.json'
MANIFEST = ROOT / 'src' / 'data' / 'audioManifest.json'
FFMPEG = os.environ.get('FFMPEG') or ('/opt/homebrew/bin/ffmpeg' if Path('/opt/homebrew/bin/ffmpeg').exists() else 'ffmpeg')

API = 'https://tokenhub.tencentmaas.com/v1/wand/minimax-tts/sync_tts'
MODEL = 'minimax-speech-2.8-turbo'
VOICE = {'voice_id': 'minimax_55e81114-ce7e-4ca1', 'speed': 0.8, 'vol': 1, 'pitch': 0}
SR = 32000
PEAK_DB = -1.5
# The player trims each clip but keeps quiet hiss (s, x, the puff of p …) by comparing it
# with the silence before it, so the clips start with 0.12 s of silence.
TRIM = ','.join([
    'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03', 'areverse',
    'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08', 'areverse'])
PAD = 'adelay=delays=90:all=1,apad=pad_dur=0.04'
ENCODE = ['-ar', str(SR), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k']
TAKES = 8

BASES = '''
a ai an ang ao e ei en eng er o ou
ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu
pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu
ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu
fa fan fang fe fei fen feng fiao fo fou fu
da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo
ta tai tan tang tao te tei teng ti tian tiao tie ting tong tou tu tuan tui tun tuo
na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nun nuo nv nve
la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lv lve
ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo
ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo
ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo
ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun
qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun
xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun
zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo
cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo
sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo
ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo
za zai zan zang zao ze zei zen zeng zi zong zou zu zuan zui zun zuo
ca cai can cang cao ce cei cen ceng ci cong cou cu cuan cui cun cuo
sa sai san sang sao se sen seng si song sou su suan sui sun suo
ya yai yan yang yao ye yi yin ying yong you yu yuan yue yun
wa wai wan wang wei wen weng wo wu
'''.split()
IDS = [f'{b}{t}' for b in BASES for t in (1, 2, 3, 4)]
REMADE = {'o1', 'o2', 'o3', 'o4'}
BORROW = {'cei': 'zei'}  # the voice tends to split cei in two: zei's vowel under the c of a good take

INITIALS = ('zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's')
# Time from the first loud sound to the voicing of the vowel, in seconds: (least, most).
# The ranges of a pair (zh–ch, b–p …) are kept well apart so that two takes can't meet in the middle.
PUFF = {
    **dict.fromkeys(('b', 'd', 'g'), (0.0, 0.040)),
    **dict.fromkeys(('z', 'zh', 'j'), (0.0, 0.065)),
    **dict.fromkeys(('p', 't', 'k'), (0.060, 0.30)),
    **dict.fromkeys(('c', 'ch', 'q'), (0.095, 0.30)),
}
# What a repair aims for.
PUFF_FIX = {
    **dict.fromkeys(('b', 'd', 'g'), 0.025),
    **dict.fromkeys(('z', 'zh', 'j'), 0.045),
    **dict.fromkeys(('p', 't', 'k'), 0.075),
    **dict.fromkeys(('c', 'ch', 'q'), 0.115),
}
# Tone contours for repairs, semitones re 100 Hz over the voiced part (0..1), and the
# typical voiced length of each tone in this voice at this speed.
TARGET = {
    1: [(0, 22.2), (1, 22.0)],
    2: [(0, 16.0), (0.2, 15.8), (1, 22.2)],
    3: [(0, 16.4), (0.55, 12.0), (1, 18.0)],
    4: [(0, 23.0), (0.2, 23.2), (1, 14.0)],
}
LENGTH = {1: 0.33, 2: 0.34, 3: 0.40, 4: 0.32}
DIP = {1: 12, 2: 12, 3: 15, 4: 12}  # dB; the creaky bottom of a third tone may dip a little
# Characters that read the letters best, where the most frequent one isn't it.
PREFER = {'yi1': '衣', 'wu1': '乌', 'e2': '鹅', 'ye1': '椰', 'er1': '儿', 'ri1': '日'}
# Bases whose only character is rare: always that character, never one with a consonant.
ONLY = {'eng': '鞥'}

print_lock = threading.Lock()


def say(*a) -> None:
    with print_lock:
        print(*a, flush=True)


def initial(base: str) -> str:
    return next((i for i in INITIALS if base.startswith(i)), '')


# ── text ─────────────────────────────────────────────────────────────────────

class Chars:
    """Candidate characters for each syllable (pypinyin readings, jieba frequencies)."""

    def __init__(self) -> None:
        import jieba
        from pypinyin.contrib.tone_convert import to_tone3
        from pypinyin.pinyin_dict import pinyin_dict

        freq: dict[str, int] = {}
        with open(Path(jieba.__file__).parent / 'dict.txt', encoding='utf-8') as f:
            for line in f:
                word, n = line.split()[:2]
                for c in set(word):
                    freq[c] = freq.get(c, 0) + int(n) * (3 if len(word) == 1 else 1)
        # base → [(score, character, its readings, main reading first)]
        self.by_base: dict[str, list[tuple[float, str, list[str]]]] = {}
        for cp, readings in pinyin_dict.items():
            c = chr(cp)
            if not '\u4e00' <= c <= '\u9fff' or freq.get(c, 0) < 20:
                continue
            try:
                common = 2 if c.encode('gb2312')[0] <= 0xD7 else 0  # GB2312 level 1: the 3755 everyday characters
            except UnicodeEncodeError:
                common = -4
            rs = []
            for r in readings.split(','):
                t3 = to_tone3(r)
                rs.append(t3 if t3[-1].isdigit() else t3 + '5')
            score = float(np.log1p(freq[c])) + common - (0.5 if len(rs) > 1 else 0)
            for base in {r[:-1] for r in rs}:
                self.by_base.setdefault(base, []).append((score, c, rs))

    def pick(self, sid: str, n: int = 3) -> list[str]:
        """Best first: the character's main reading is the syllable; it is the syllable in another
        tone (the dictionary only bends the tone, which the tone check can confirm); a secondary
        reading; failing all, a character of the same final."""
        base = sid[:-1]
        if base in ONLY:
            return [ONLY[base]]
        out: list[str] = [PREFER[sid]] if sid in PREFER else []

        def rank(item):
            score, c, rs = item
            cls = 0 if rs[0] == sid else 1 if rs[0][:-1] == base else 2
            return cls, -(score + (1.5 if sid in rs else 0))

        pool = sorted(self.by_base.get(base, []), key=rank)
        if not pool:  # nothing spelt like this (fe, fiao, yai …): same final, another initial
            fin = re.sub(r'^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])', '', base)
            pool = sorted((x for b, v in self.by_base.items() if b != base and b.endswith(fin)
                           and b[: len(b) - len(fin)] in INITIALS for x in v), key=lambda x: -x[0])
        for _, c, _ in pool:
            if len(out) < n and c not in out:
                out.append(c)
        if not out:
            raise RuntimeError(f'no character for {sid}')
        return out


# ── API ──────────────────────────────────────────────────────────────────────

def api_key() -> str:
    key = os.environ.get('MINIMAX_KEY') or ''
    if not key and os.environ.get('MINIMAX_KEY_FILE'):
        key = Path(os.environ['MINIMAX_KEY_FILE']).read_text()
    key = key.strip()
    if not key:
        sys.exit('Set MINIMAX_KEY (or MINIMAX_KEY_FILE) to generate clips.')
    return key


def tts(key: str, text: str, char: str, sid: str) -> bytes:
    body = json.dumps({
        'model': MODEL, 'text': text, 'voice_setting': VOICE,
        'audio_setting': {'sample_rate': SR, 'bitrate': 128000, 'format': 'mp3', 'channel': 1},
        'pronunciation_dict': {'tone': [f'{char}/({sid})']},
        'subtitle_enable': False, 'output_format': 'hex',
    }).encode()
    last = ''
    for attempt in range(6):
        if attempt:
            time.sleep(2 * 2 ** attempt)
        try:
            req = urllib.request.Request(API, data=body, headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'})
            with urllib.request.urlopen(req, timeout=90) as r:
                j = json.loads(r.read())
            audio = (j.get('data') or {}).get('audio')
            if audio:
                return binascii.unhexlify(audio)
            last = str(j.get('base_resp'))
        except Exception as e:  # network errors and rate limits: wait and retry
            last = str(e)
    raise RuntimeError(f'TTS failed for {sid}: {last}')


# ── audio files ──────────────────────────────────────────────────────────────

def ffmpeg(*args: str, capture: bool = False) -> subprocess.CompletedProcess:
    return subprocess.run([FFMPEG, '-hide_banner', '-nostats', *args], capture_output=True, text=capture, check=not capture)


def polish(src: Path, dest: Path) -> None:
    """Trim the silence (keeping a little air), set the peak level, pad, write 32-bit float wav."""
    p = ffmpeg('-i', str(src), '-af', f'{TRIM},volumedetect', '-f', 'null', '-', capture=True)
    m = re.search(r'max_volume: (-?[\d.]+) dB', p.stderr)
    if not m:
        raise RuntimeError(f'no sound in {src.name}')
    gain = max(-10.0, min(20.0, PEAK_DB - float(m.group(1))))
    ffmpeg('-y', '-loglevel', 'error', '-i', str(src), '-af', f'{TRIM},volume={gain:.2f}dB,{PAD}',
           '-ar', str(SR), '-ac', '1', '-c:a', 'pcm_f32le', str(dest))


def encode(wav: Path, dest: Path) -> None:
    ffmpeg('-y', '-loglevel', 'error', '-i', str(wav), '-map_metadata', '-1', *ENCODE, str(dest))


def master(src: Path, sid: str, name: str, work: Path) -> tuple[Path, Path, dict]:
    """Polish and encode a take, and measure the mp3 itself (encoding moves quiet onsets a little)."""
    wav, mp3 = work / f'{sid}-{name}.wav', work / f'{sid}-{name}.mp3'
    polish(src, wav)
    encode(wav, mp3)
    return wav, mp3, measure(load(mp3, 16000), sid)


def load(path: Path, sr: int = SR) -> parselmouth.Sound:
    raw = subprocess.run([FFMPEG, '-loglevel', 'error', '-i', str(path), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return parselmouth.Sound(np.frombuffer(raw, dtype=np.float32).astype(np.float64), sr)


def save(snd: parselmouth.Sound, path: Path) -> None:
    snd.save(str(path), 'WAV')


# ── measuring ────────────────────────────────────────────────────────────────

def runs(mask) -> list[tuple[int, int]]:
    out, start = [], None
    for i, v in enumerate([*mask, False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            out.append((start, i))
            start = None
    return out


def merge(rs: list[tuple[int, int]], gap: int) -> list[tuple[int, int]]:
    out: list[tuple[int, int]] = []
    for a, b in rs:
        if out and a - out[-1][1] <= gap:
            out[-1] = (out[-1][0], b)
        else:
            out.append((a, b))
    return out


def contour(f0: np.ndarray) -> np.ndarray | None:
    """Pitch of the longest voiced run in semitones re 100 Hz, smoothed, without its edges or a creaky end."""
    rs = runs(f0 > 0)
    if not rs:
        return None
    a, b = max(rs, key=lambda r: r[1] - r[0])
    if b - a < 8:
        return None
    st = 12 * np.log2(f0[a:b] / 100)
    st = np.array([np.median(st[max(0, i - 2): i + 3]) for i in range(len(st))])
    st = st[int(len(st) * 0.08): int(len(st) * 0.9)]
    for i in range(max(1, len(st) // 2), len(st)):
        if abs(st[i] - st[i - 1]) > 2.5:
            st = st[:i]
            break
    return st if len(st) >= 8 else None


def tone_ok(t: int, st: np.ndarray | None, hi: float = 19.5) -> tuple[bool, str]:
    """Shape rules tuned on this voice (its first tone sits at 21–23 semitones re 100 Hz)."""
    if st is None:
        return False, 'no pitch'
    n = len(st)
    tail = st[int(n * 0.25):]
    q = max(2, len(tail) // 5)
    s, e = float(np.median(st[: max(2, n // 6)])), float(np.median(tail[-q:]))
    mn_i, mx_i = int(np.argmin(st)), int(np.argmax(st))
    mn, mx, mnp, mxp = float(st[mn_i]), float(st[mx_i]), mn_i / n, mx_i / n
    if t == 1:
        med = float(np.median(tail))
        r = float(tail.max() - tail.min())
        return r <= 2.8 and med - e <= 2.0 and med >= hi, f'range {r:.1f} drop {med - e:.1f} level {med:.1f}'
    if t == 2:
        return (e - mn >= 3.5 and mnp <= 0.55 and e >= hi and s - mn <= 2.2,
                f'rise {e - mn:.1f} low@{mnp:.2f} end {e:.1f} dip {s - mn:.1f}')
    if t == 3:
        return (s - mn >= 2.0 and 0.35 <= mnp <= 0.85 and e - mn >= 3.0 and mn <= 16.0 and e - s <= 1.5,
                f'dip {s - mn:.1f} low@{mnp:.2f} rise {e - mn:.1f} low {mn:.1f}')
    return mx - e >= 4.0 and mxp <= 0.55 and mx >= hi, f'fall {mx - e:.1f} high@{mxp:.2f} high {mx:.1f}'


def dip(db: np.ndarray, voiced: np.ndarray) -> float:
    """The deepest fall in loudness (dB) between two voiced stretches of at least 50 ms:
    two syllables run together (jing → ji-ing) stay voiced through the gap."""
    s = np.convolve(np.pad(db, 2, mode='edge'), np.ones(5) / 5, mode='valid')
    idx = np.flatnonzero(voiced & (s > s.max() - 20))
    if len(idx) < 20:
        return 0.0
    seg, w = s[idx[0]: idx[-1] + 1], voiced[idx[0]: idx[-1] + 1]
    val = np.where(w, seg, -np.inf)
    left, right = np.maximum.accumulate(val), np.maximum.accumulate(val[::-1])[::-1]
    nl, nr = np.cumsum(w), np.cumsum(w[::-1])[::-1]
    left, nl = np.r_[-np.inf, left[:-1]], np.r_[0, nl[:-1]]
    right, nr = np.r_[right[1:], -np.inf], np.r_[nr[1:], 0]
    ok = (nl >= 10) & (nr >= 10)
    return float((np.minimum(left, right) - seg)[ok].max()) if ok.any() else 0.0


def measure(snd: parselmouth.Sound, sid: str) -> dict:
    """Tone, puff and one-sound checks. `problems` is empty when the take is good."""
    base, tone = sid[:-1], int(sid[-1])
    s16 = snd if snd.sampling_frequency == 16000 else snd.resample(16000)
    pitch = s16.to_pitch_ac(time_step=0.005, pitch_floor=100, pitch_ceiling=600)
    f0, ts = pitch.selected_array['frequency'], pitch.xs()
    x = s16.values[0]
    fr = 80  # 5 ms
    n = len(x) // fr
    db = 10 * np.log10(np.mean(x[: n * fr].reshape(n, fr) ** 2, axis=1) + 1e-12)
    pk = float(db.max())
    m: dict = {'problems': [], 'fatal': False}
    voiced = merge(runs(f0 > 0), 12)
    if not voiced:
        m.update(problems=['no voice'], fatal=True)
        return m
    main = max(voiced, key=lambda r: r[1] - r[0])
    tv, te = float(ts[main[0]]), float(ts[main[1] - 1])
    loud = np.flatnonzero(db > pk - 32)
    on = loud[0] * 0.005 + 0.0025
    last = np.flatnonzero(db > pk - 35)[-1] * 0.005 + 0.0025
    m.update(on=round(on, 4), tv=round(tv, 4), puff=round(tv - on, 3), voiced=round(te - tv, 3))
    sane = []
    if any(r is not main and r[1] - r[0] >= 8 for r in voiced):
        sane.append('two sounds')
    vm = np.zeros(n, bool)
    vm[np.clip(np.round(ts[f0 > 0] / 0.005 - 0.5).astype(int), 0, n - 1)] = True
    m['dip'] = round(dip(db, vm), 1)
    if m['dip'] >= DIP[tone]:
        sane.append(f"two sounds (dip {m['dip']:.0f} dB)")
    if not 0.15 <= m['voiced'] <= 2 * LENGTH[tone]:
        sane.append(f"voiced {m['voiced']:.2f}s")
    if m['puff'] > 0.35:
        sane.append(f"late voice {m['puff']:.2f}s")
    if last - te > 0.2:
        sane.append(f'sound after the vowel {last - te:.2f}s')
    if not initial(base) and base[0] not in 'mnlr' and m['puff'] > 0.06:
        sane.append(f"consonant before the vowel {m['puff'] * 1000:.0f}ms")
    ok, why = tone_ok(tone, contour(f0))
    m['tone'] = why
    if not ok:
        m['problems'].append(f'tone {tone}: {why}')
        m['tone_bad'] = True
    ini = initial(base)
    if ini in PUFF and not PUFF[ini][0] <= m['puff'] <= PUFF[ini][1]:
        m['problems'].append(f"puff {m['puff'] * 1000:.0f}ms (want {PUFF[ini][0] * 1000:.0f}–{PUFF[ini][1] * 1000:.0f})")
        m['puff_bad'] = True
    if sane:
        m['problems'] += sane
        m['fatal'] = True
    return m


# ── repairs (Praat overlap-add) ──────────────────────────────────────────────

def voiced_span(snd: parselmouth.Sound) -> tuple[float, float]:
    p = snd.to_pitch_ac(time_step=0.005, pitch_floor=100, pitch_ceiling=600)
    f0, ts = p.selected_array['frequency'], p.xs()
    rs = merge(runs(f0 > 0), 12)
    a, b = max(rs, key=lambda r: r[1] - r[0])
    return float(ts[a]), float(ts[b - 1])


def retime(snd: parselmouth.Sound, t0: float, t1: float, factor: float) -> parselmouth.Sound:
    """Stretch (or squeeze) t0..t1 by `factor`, leaving the rest alone."""
    m = call(snd, 'To Manipulation', 0.005, 100, 600)
    tier = call('Create DurationTier', 'd', snd.xmin, snd.xmax)
    for t, v in ((t0 - 0.002, 1), (t0, factor), (t1, factor), (t1 + 0.002, 1)):
        call(tier, 'Add point', t, v)
    call([tier, m], 'Replace duration tier')
    return call(m, 'Get resynthesis (overlap-add)')


def impose(snd: parselmouth.Sound, points: list[tuple[float, float]], length: float) -> parselmouth.Sound:
    """Give the voiced part the tone contour `points` and a natural length."""
    a, b = voiced_span(snd)
    m = call(snd, 'To Manipulation', 0.005, 100, 600)
    pt = call('Create PitchTier', 'p', snd.xmin, snd.xmax)
    for r, s in points:
        call(pt, 'Add point', a + r * (b - a), 100 * 2 ** (s / 12))
    call([pt, m], 'Replace pitch tier')
    d = float(np.clip(length / (b - a), 0.7, 1.5))
    if abs(d - 1) > 0.05:
        tier = call('Create DurationTier', 'd', snd.xmin, snd.xmax)
        for t, v in ((a - 0.002, 1), (a + 0.02, d), (b, d), (b + 0.002, 1)):
            call(tier, 'Add point', t, v)
        call([tier, m], 'Replace duration tier')
    return call(m, 'Get resynthesis (overlap-add)')


DONE: dict[str, dict] = {}  # the index while generating: finished syllables lend their consonants


def donors(sid: str, n: int = 3) -> list[str]:
    """Finished syllables with the same initial and a puff well inside its range: other tones of
    the syllable first, then the same vowel after the consonant, then the most typical puff."""
    base = sid[:-1]
    ini = initial(base)
    lo, hi = PUFF[ini]
    done = DONE.copy()
    puffs = [e['puff'] / 1000 for d, e in done.items() if initial(d[:-1]) == ini and e.get('method') == 'tts']
    typical = float(np.median(puffs)) if puffs else PUFF_FIX[ini]
    ranked = []
    for d, e in done.items():
        p = e.get('puff', 0) / 1000
        if (d == sid or initial(d[:-1]) != ini or e.get('method') != 'tts' or e.get('problems') or d[:-1] in BORROW
                or not lo + 0.01 <= p <= hi - 0.02 or not (OUT / f'{d}.mp3').exists()):
            continue
        near = 0 if d[:-1] == base else 1 if d[len(ini):len(ini) + 1] == base[len(ini):len(ini) + 1] else 2
        ranked.append((near, abs(p - typical), d))
    return [d for *_, d in sorted(ranked)[:n]]


def loudest(x: np.ndarray) -> float:
    fr = int(0.02 * SR)
    n = len(x) // fr
    return float(np.sqrt((x[: n * fr].reshape(n, fr) ** 2).mean(axis=1).max())) if n else 0.0


def splice(take: dict, donor: str) -> parselmouth.Sound:
    """The take with its consonant (burst and puff) replaced by the donor's, joined where the voice starts."""
    x = parselmouth.Sound(str(take['wav'])).values[0]
    path = OUT / f'{donor}.mp3'
    y = load(path).values[0]
    d = measure(load(path, 16000), donor)
    pre, n = 0.02, int(0.004 * SR)
    head = x[: max(0, int((take['on'] - pre) * SR))]
    cons = y[max(0, int((d['on'] - pre) * SR)): int(d['tv'] * SR) + n // 2]
    vowel = x[int(take['tv'] * SR) - n // 2:]
    cons = cons * (loudest(vowel) / max(loudest(y[int(d['tv'] * SR):]), 1e-6))
    fade = np.sin(np.linspace(0, np.pi / 2, n))
    joint = cons[-n:] * fade[::-1] + vowel[:n] * fade
    return parselmouth.Sound(np.concatenate([head, cons[:-n], joint, vowel[n:]]), SR)


def repair(sid: str, takes: list[dict], work: Path) -> tuple[Path, dict, str]:
    base, tone = sid[:-1], int(sid[-1])
    ini = initial(base)
    usable = [m for m in takes if not m['fatal']]
    if not usable:
        raise RuntimeError(f'{sid}: no usable take ({"; ".join(", ".join(m["problems"]) for m in takes)})')

    def badness(m: dict) -> float:
        lo, hi = PUFF.get(ini, (0, 1))
        miss = max(0.0, lo - m['puff'], m['puff'] - hi)
        return 2 * bool(m.get('tone_bad')) + bool(m.get('puff_bad')) + 10 * miss

    best = min(usable, key=badness)
    if best.get('puff_bad'):
        # A stretched puff turns buzzy, so first borrow the consonant of a good take.
        for donor in donors(sid):
            snd = splice(best, donor)
            steps = [f'splice:{donor}']
            if best.get('tone_bad'):
                snd = impose(snd, TARGET[tone], LENGTH[tone])
                steps.append('tone')
            raw = work / f'{sid}-{donor}.wav'
            save(snd, raw)
            _, mp3, m = master(raw, sid, f'fix-{donor}', work)
            if not m['problems']:
                m.update(text=best['text'], take=best['take'])
                return mp3, m, 'fix:' + '+'.join(steps)
    snd = parselmouth.Sound(str(best['wav']))
    steps = []
    if best.get('puff_bad'):
        # Keep the burst itself, stretch or squeeze the friction/aspiration after it.
        t0, t1 = best['on'] + 0.008, best['tv'] - 0.004
        if t1 - t0 > 0.004:
            snd = retime(snd, t0, t1, float(np.clip((PUFF_FIX[ini] - 0.012) / (t1 - t0), 0.3, 3.0)))
            steps.append('puff')
    if best.get('tone_bad'):
        snd = impose(snd, TARGET[tone], LENGTH[tone])
        steps.append('tone')
    raw = work / f'{sid}-fix.wav'
    save(snd, raw)
    _, mp3, m = master(raw, sid, 'fixed', work)
    m.update(text=best['text'], take=best['take'])
    return mp3, m, 'fix:' + '+'.join(steps)


def borrowed(sid: str, work: Path) -> dict:
    """A syllable the voice can't say on its own (BORROW): the vowel and tone of another
    syllable with the same final, under the consonant of a good take with this initial."""
    src = BORROW[sid[:-1]] + sid[-1]
    take = measure(load(OUT / f'{src}.mp3', 16000), src)
    take['wav'] = work / f'{sid}-from.wav'
    save(load(OUT / f'{src}.mp3'), take['wav'])
    for donor in donors(sid):
        raw = work / f'{sid}-{donor}.wav'
        save(splice(take, donor), raw)
        _, mp3, m = master(raw, sid, f'borrow-{donor}', work)
        if not m['problems']:
            m.update(text=DONE[src]['text'], take=DONE[src]['take'])
            return finish(sid, mp3, m, f'borrow:{src}+{donor}')
    raise RuntimeError(f'{sid}: no consonant fits {src}')


# ── one syllable ─────────────────────────────────────────────────────────────

def make(sid: str, chars: list[str], key: str, work: Path, max_takes: int) -> dict:
    tone = int(sid[-1])
    suffixes = ['。', '，', ''] if tone == 3 else ['', '。', '，']
    plan = sorted(((i, j) for i in range(len(chars)) for j in range(len(suffixes))), key=lambda p: (p[0] + p[1], p[0]))
    plan = (plan * (max_takes // len(plan) + 1))[:max_takes]
    takes = []
    for k, (i, j) in enumerate(plan):
        text = chars[i] + suffixes[j]
        raw = work / f'{sid}-{k}-api.mp3'
        raw.write_bytes(tts(key, text, chars[i], sid))
        try:
            wav, mp3, m = master(raw, sid, str(k), work)
        except Exception as e:  # silent or broken take
            wav = mp3 = None
            m = {'problems': [str(e)], 'fatal': True}
        m.update(text=text, take=k + 1, wav=wav)
        takes.append(m)
        if not m['problems']:
            return finish(sid, mp3, m, 'tts', takes[:-1])
    mp3, m, method = repair(sid, takes, work)
    if m['problems']:
        method += '?'
    return finish(sid, mp3, m, method, takes)


def finish(sid: str, mp3: Path, m: dict, method: str, rejected: list[dict] = ()) -> dict:
    shutil.copyfile(mp3, OUT / f'{sid}.tmp.mp3')
    (OUT / f'{sid}.tmp.mp3').replace(OUT / f'{sid}.mp3')
    return {
        'text': m['text'], 'take': m['take'], 'method': method,
        'puff': round(m.get('puff', 0) * 1000), 'voiced': m.get('voiced'), 'tone': m.get('tone', ''),
        **({'problems': m['problems']} if m['problems'] else {}),
        **({'rejected': [f"{r['text']}: {'; '.join(r['problems'])}" for r in rejected]} if rejected else {}),
    }


# ── o1–o4 ────────────────────────────────────────────────────────────────────

O_TEXT = '喔'  # read as ō with the pronunciation dictionary
O_TAKES = 8
O_PART = (0.1, 0.5)  # of the voiced stretch: after the onset, before the vowel starts to close
O_SOURCE = ROOT / 'scripts' / 'o-source.mp3'  # the take of 喔 the o's are cut from; delete it to pick another


def balance(snd: parselmouth.Sound, t: float) -> float:
    """Energy at 800–2500 Hz over 100–800 Hz around t, in dB. Formants can't be tracked at this
    voice's pitch (about 350 Hz), but this follows the vowel: higher for a, lower for u."""
    sr = int(snd.sampling_frequency)
    n = int(0.04 * sr)
    i = int((t - 0.02) * sr)
    spec = np.abs(np.fft.rfft(snd.values[0][i: i + n] * np.hanning(n), 8192)) ** 2
    f = np.fft.rfftfreq(8192, 1 / sr)
    return float(10 * np.log10(spec[(f >= 800) & (f < 2500)].sum() / spec[(f > 100) & (f < 800)].sum()))


def o_part(snd: parselmouth.Sound) -> tuple[float, float, float, float]:
    """The first half of the vowel, how far its balance moves and where it sits."""
    a, b = voiced_span(snd)
    t0, t1 = a + O_PART[0] * (b - a), a + O_PART[1] * (b - a)
    bal = [balance(snd, t) for t in np.linspace(t0, t1, 5)]
    return t0, t1, max(bal) - min(bal), float(np.mean(bal))


def steady_o(key: str, work: Path) -> tuple[parselmouth.Sound, float, float]:
    """The first half of the vowel of O_SOURCE. Without it, the voice reads 喔 until the balance
    over that half moves no more than 5 dB (喔 often closes towards u, heard as "ou") and sits where
    a recorded o does (−8 to 0 dB; a and ao are brighter, u darker); that take is kept."""
    if not O_SOURCE.exists():
        best: tuple[float, Path | None] = (1e9, None)
        for k in range(O_TAKES):
            raw = work / f'o-{k}-api.mp3'
            raw.write_bytes(tts(key, O_TEXT, O_TEXT, 'o1'))
            _, mp3, m = master(raw, 'o1', f'o-{k}', work)
            if m['fatal']:
                continue
            *_, spread, mean = o_part(load(mp3))
            score = spread + abs(mean + 4) / 2 + (0 if spread <= 5 and -8 <= mean <= 0 else 100)
            say(f'o: {O_TEXT} take {k + 1}: balance {mean:.1f} dB, moves {spread:.1f} dB')
            if score < best[0]:
                best = (score, mp3)
            if score < 100 and spread <= 3:
                break
        if best[1] is None:
            raise RuntimeError(f'no usable take of {O_TEXT}')
        if best[0] >= 100:
            say('o: no take holds a steady [o]; keeping the closest')
        shutil.copyfile(best[1], O_SOURCE)
    snd = load(O_SOURCE)
    t0, t1, spread, mean = o_part(snd)
    say(f'o: [o] from {O_SOURCE.name} at {t0:.3f}-{t1:.3f}s (balance {mean:.1f} dB, moves {spread:.1f} dB)')
    return snd, t0, t1


def psola(snd: parselmouth.Sound, stretch: float, u=None, f0=None) -> parselmouth.Sound:
    dur = snd.duration
    manip = call(snd, 'To Manipulation', 0.005, 150, 600)
    if f0 is not None:
        pitch = call('Create PitchTier', 'o', 0, dur)
        for k in range(0, len(u), 2):
            call(pitch, 'Add point', u[k] * dur, f0[k])
        call([manip, pitch], 'Replace pitch tier')
    tier = call('Create DurationTier', 'o', 0, dur)
    call(tier, 'Add point', 0, stretch)
    call([manip, tier], 'Replace duration tier')
    return call(manip, 'Get resynthesis (overlap-add)')


def envelope(snd: parselmouth.Sound, times: np.ndarray) -> np.ndarray:
    inten = snd.to_intensity(minimum_pitch=100, time_step=0.005)
    return np.interp(times, inten.xs(), inten.values[0])


def shape(snd: parselmouth.Sound):
    """Pitch contour and loudness (dB re its peak) over the voiced part, on a 0..1 time axis, and its length."""
    pitch = snd.to_pitch_ac(time_step=0.005, pitch_floor=90, pitch_ceiling=600)
    ts, f0 = pitch.xs(), pitch.selected_array['frequency']
    db = envelope(snd, ts)
    keep = np.flatnonzero((f0 > 0) & (db > db.max() - 18))
    ts, f0, db = ts[keep[0]: keep[-1] + 1], f0[keep[0]: keep[-1] + 1], db[keep[0]: keep[-1] + 1]
    f0 = np.interp(ts, ts[f0 > 0], f0[f0 > 0])
    f0 = np.convolve(np.pad(f0, 2, mode='edge'), np.ones(5) / 5, mode='valid')
    return (ts - ts[0]) / (ts[-1] - ts[0]), f0, db - db.max(), float(ts[-1] - ts[0])


def remake_o(key: str, work: Path) -> dict[str, dict]:
    # Overlap-add picks random periods in unvoiced stretches; seed it so reruns give the same files.
    parselmouth.praat.run('random_initializeWithSeedUnsafelyButPredictably (1)')
    snd, t0, t1 = steady_o(key, work)
    vowel = snd.extract_part(t0, t1, parselmouth.WindowShape.RECTANGULAR, 1, False)
    vowel = psola(vowel, 2)  # Praat stretches at most 3x in one pass
    out = {}
    for tone in (1, 2, 3, 4):
        sid = f'o{tone}'
        u, _, db, length = shape(load(OUT / f'a{tone}.mp3'))
        pts = np.array(TARGET[tone])
        f0 = 100 * 2 ** (np.interp(u, pts[:, 0], pts[:, 1]) / 12)
        res = psola(vowel, length / vowel.duration, u, f0)
        x = res.values[0].copy()
        t = np.arange(len(x)) / SR
        now = envelope(res, t)
        x *= 10 ** ((np.interp(t / t[-1], u, db) - (now - now.max())) / 20)  # loudness shape of a{tone}
        ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, int(0.015 * SR)))
        x[: len(ramp)] *= ramp
        x[-len(ramp):] *= ramp[::-1]
        raw = work / f'{sid}-remake.wav'
        save(parselmouth.Sound(np.concatenate([np.zeros(SR // 10), x, np.zeros(SR // 10)]), SR), raw)
        _, mp3, m = master(raw, sid, 'remade', work)
        m.update(text=f'{O_TEXT}@{t0:.3f}-{t1:.3f}', take=0)
        out[sid] = finish(sid, mp3, m, 'remake' + ('?' if m['problems'] else ''))
        say(f'{sid:7} remade  {m["tone"]}{"  !! " + "; ".join(m["problems"]) if m["problems"] else ""}')
    return out


# ── index & manifest ─────────────────────────────────────────────────────────

def read_index() -> dict[str, dict]:
    return json.loads(INDEX.read_text())['syllables'] if INDEX.exists() else {}


def write_index(index: dict[str, dict]) -> None:
    order = {sid: i for i, sid in enumerate(IDS)}
    lines = [f'    {json.dumps(sid)}: {json.dumps(index[sid], ensure_ascii=False)}' for sid in sorted(index, key=order.get)]
    config = json.dumps({'model': MODEL, 'voice': VOICE, 'sampleRate': SR, 'encode': ' '.join(ENCODE)}, ensure_ascii=False)
    INDEX.write_text('{\n  "config": ' + config + ',\n  "syllables": {\n' + ',\n'.join(lines) + '\n  }\n}\n')


def write_manifest() -> None:
    manifest = json.loads(MANIFEST.read_text())
    manifest['syllables'] = sorted(sid for sid in IDS if (OUT / f'{sid}.mp3').exists())
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, separators=(',', ':')) + '\n')


# ── main ─────────────────────────────────────────────────────────────────────

def check(ids: list[str]) -> int:
    bad = 0
    for sid in ids:
        path = OUT / f'{sid}.mp3'
        if not path.exists():
            say(f'{sid:7} missing')
            bad += 1
            continue
        m = measure(load(path, 16000), sid)
        if m['problems']:
            bad += 1
            say(f'{sid:7} {"; ".join(m["problems"])}')
    say(f'{len(ids) - bad}/{len(ids)} pass')
    return 1 if bad else 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('ids', nargs='*', help='only these syllables (e.g. chi1 zhi1)')
    ap.add_argument('--redo', action='store_true', help='make the given syllables again even if they exist')
    ap.add_argument('--check', action='store_true', help='measure the existing files, no API calls')
    ap.add_argument('--limit', type=int, help='make at most this many')
    ap.add_argument('--jobs', type=int, default=int(os.environ.get('SYLLABLE_JOBS', 6)))
    ap.add_argument('--takes', type=int, default=TAKES, help='takes per syllable before repairing the best one')
    args = ap.parse_args()

    unknown = [s for s in args.ids if s not in IDS]
    if unknown:
        sys.exit(f'unknown syllables: {" ".join(unknown)}')
    if args.check:
        return check(args.ids or IDS)

    OUT.mkdir(parents=True, exist_ok=True)
    global DONE
    index = DONE = read_index()
    wanted = args.ids or IDS
    todo = [s for s in wanted if args.redo or s not in index or not (OUT / f'{s}.mp3').exists()]
    remake = [s for s in todo if s in REMADE]
    borrow = [s for s in IDS if s[:-1] in BORROW and (s in todo or BORROW[s[:-1]] + s[-1] in todo)]
    todo = [s for s in todo if s not in REMADE and s[:-1] not in BORROW][: args.limit]
    if not todo and not remake and not borrow:
        say('Nothing to do.')
        write_manifest()
        return 0

    key = api_key()
    chars = Chars()
    work = Path(tempfile.mkdtemp(prefix='syllables-'))
    failed = []
    try:
        say(f'{len(todo)} syllables, {args.jobs} at a time')
        with ThreadPoolExecutor(args.jobs) as ex:
            jobs = {ex.submit(make, sid, chars.pick(sid), key, work, args.takes): sid for sid in todo}
            for done, fut in enumerate(as_completed(jobs), 1):
                sid = jobs[fut]
                try:
                    entry = fut.result()
                except Exception as e:
                    failed.append(sid)
                    say(f'{sid:7} FAILED {e}')
                    continue
                index[sid] = entry
                flag = '  !! ' + '; '.join(entry['problems']) if 'problems' in entry else ''
                say(f'{sid:7} {entry["text"]:3} take {entry["take"]} {entry["method"]:14} puff {entry["puff"]:3}ms  {entry["tone"]}{flag}  [{done}/{len(todo)}]')
                if done % 20 == 0:
                    write_index(index)
                for f in work.glob(f'{sid}-*'):
                    f.unlink()
        for sid in borrow:  # after the syllables they borrow from
            try:
                index[sid] = entry = borrowed(sid, work)
            except Exception as e:
                failed.append(sid)
                say(f'{sid:7} FAILED {e}')
                continue
            say(f'{sid:7} {entry["method"]:24} puff {entry["puff"]:3}ms  {entry["tone"]}')
        if remake and all((OUT / f'a{t}.mp3').exists() for t in (1, 2, 3, 4)):
            index.update(remake_o(key, work))
        elif remake:
            say('o1–o4 wait for a1–a4')
    finally:
        write_index(index)
        write_manifest()
        shutil.rmtree(work, ignore_errors=True)
    methods: dict[str, int] = {}
    for sid in todo + borrow:
        if sid in index:
            methods[index[sid]['method']] = methods.get(index[sid]['method'], 0) + 1
    say('methods: ' + ', '.join(f'{k} {v}' for k, v in sorted(methods.items())))
    if failed:
        say('failed: ' + ' '.join(failed))
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
