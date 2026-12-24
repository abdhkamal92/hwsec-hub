"""Checks on one recorded line: where its sentences end, and whether a listener would hear the script.

A line passes when speech recognition hears the script back and every sentence ends in a real pause. The pauses are
then widened to a minimum length, so sentences never run into each other.
"""
import re

import numpy as np

SR = 24000
FULL_STOP, COMMA = 0.5, 0.26  # shortest pause after a sentence and after a clause, in seconds
REAL = 0.12  # a gap shorter than this may just be a consonant, so it is never treated as a pause


def silences(x):
    level = np.sqrt(np.convolve(x**2, np.ones(480) / 480, "same"))[::240]
    low = level < 0.035 * np.percentile(level, 95) + 0.0008
    out, start = [], None
    for i, quiet in enumerate(np.append(low, False)):
        if quiet and start is None:
            start = i
        if not quiet and start is not None:
            if start > 5 and i < len(low) - 5 and i - start >= 7:
                out.append((start * 0.01, i * 0.01))
            start = None
    return out


def units(text):
    """[(piece, mark)]: mark is '.' or ',' for what ends the piece, '' for the last one."""
    pieces = re.split(r"(?<=[.؟?!:،,])\s+", text.strip())
    return [(s, "" if i == len(pieces) - 1 else "," if s[-1] in "،," else ".") for i, s in enumerate(pieces)]


def weight(s):
    """Rough speaking time of a piece: letters count, spaces a little."""
    s = re.sub(r"[\u064b-\u0652]", "", s)
    return 1 + sum(1.0 if "\u0600" <= c <= "\u06ff" else 0.95 if c.isalnum() else 0.25 if c == " " else 0 for c in s)


def boundaries(x, text):
    """[(mark, start, end)] for every mark inside the line; start is None where the voice did not pause.

    The expected place of each mark (by share of letters) is matched to the silences, in order, preferring long ones.
    """
    u = units(text)
    n = len(u) - 1
    if n <= 0:
        return []
    gaps = silences(x)
    m, voice = len(gaps), len(x) / SR - sum(b - a for a, b in gaps)
    w = np.array([weight(s) for s, _ in u])
    want = np.cumsum(w)[:-1] / w.sum()
    at, passed = [], 0.0
    for a, b in gaps:
        at.append((a - passed) / voice)
        passed += b - a

    def cost(i, j):
        off, length = abs(at[j] - want[i]) * voice, gaps[j][1] - gaps[j][0]
        return off * 0.9 - min(length, 0.5) * (1.6 if u[i][1] == "." else 0.9) if off < 1.6 else 1e9

    best, step = np.full((n + 1, m + 1), 1e9), {}
    best[0, :] = 0
    for i in range(1, n + 1):
        for j in range(m + 1):
            options = [(best[i - 1, j] + (0.9 if u[i - 1][1] == "." else 0.35), "miss")]
            if j:
                options += [(best[i, j - 1], "skip"), (best[i - 1, j - 1] + cost(i - 1, j - 1), "match")]
            best[i, j], step[i, j] = min(options)
    out, i, j = [None] * n, n, m
    while i:
        s = step[i, j]
        if s == "skip":
            j -= 1
            continue
        hit = s == "match" and gaps[j - 1][1] - gaps[j - 1][0] >= REAL
        out[i - 1] = (u[i - 1][1], *(gaps[j - 1] if hit else (None, None)))
        i, j = i - 1, j - (s == "match")
    return out


def run_on(x, text):
    """Number of sentences that run into the next one."""
    return sum(mark == "." and a is None for mark, a, _ in boundaries(x, text))


def widen(x, text):
    """Stretch every pause to its minimum length by adding silence in the middle of it."""
    parts, last = [], 0
    for mark, a, b in boundaries(x, text):
        if a is None:
            continue
        extra = (FULL_STOP if mark == "." else COMMA) - (b - a)
        if extra > 0:
            mid = int((a + b) / 2 * SR)
            piece = x[last:mid].copy()
            piece[-120:] *= np.linspace(1, 0, 120)
            parts += [piece, np.zeros(int(extra * SR), x.dtype)]
            x[mid : mid + 120] *= np.linspace(0, 1, 120)
            last = mid
    return np.concatenate(parts + [x[last:]])


# --- does it say the script? -------------------------------------------------------------------------------------
ONES = "صفر واحد اتنين تلاتة أربعة خمسة ستة سبعة تمانية تسعة عشرة حداشر اتناشر تلتاشر أربعتاشر خمستاشر ستاشر سبعتاشر تمنتاشر تسعتاشر".split()
TENS = "- - عشرين تلاتين أربعين خمسين ستين سبعين تمانين تسعين".split()
HUNDREDS = "- مية ميتين تلتمية ربعمية خمسمية ستمية سبعمية تمنمية تسعمية".split()


def number(n):
    if n < 20:
        return ONES[n]
    if n < 100:
        return (ONES[n % 10] + " و" if n % 10 else "") + TENS[n // 10]
    if n < 1000:
        return HUNDREDS[n // 100] + (" " + number(n % 100) if n % 100 else "")
    if n < 10**6:
        k = n // 1000
        head = "ألف" if k == 1 else "ألفين" if k == 2 else number(k) + (" تلاف" if k <= 10 else " ألف")
        return head + (" " + number(n % 1000) if n % 1000 else "")
    return number(n // 10**6) + " مليون" + (" " + number(n % 10**6) if n % 10**6 else "")


ARABIC = dict(zip("بتثجحخدذرزسشصضطظغفقكلمنهةگپڤچ", "b t s g h k d z r z s S s d t z g f k k l m n h h g b f S".split()))
LATIN = dict(zip("bcdfgjklmnpqrstvxz", "b k d f g g k l m n b k r s t f ks z".split()))
LETTERS = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", " b s d  f g S  g k l m n  b k r s t  f dbl ks y z".split(" ")))


def skeleton(text):
    """Consonants only, on one alphabet, so 'layout' and 'لي اوت' look alike."""
    text = re.sub(r"[\u064b-\u0652ـ]", "", text)
    text = re.sub(r"(\d+)%", r"\1 في المية", text).replace(",", "")
    text = re.sub(r"\d+", lambda q: " " + number(int(q[0])) + " " if len(q[0]) < 9 else q[0], text)
    text = re.sub(r"\b[A-Z]{2,}\b", lambda q: "".join(LETTERS[c] for c in q[0]), text).lower()
    for a, b in (("tion", "Sn"), ("sh", "S"), ("ch", "S"), ("ph", "f"), ("th", "s"), ("ck", "k"), ("gh", "")):
        text = text.replace(a, b)
    text = re.sub(r"c(?=[eiy])", "s", text)
    text = re.sub(r"\bال ?|\bلل", "l", text)
    s = "".join(c if c == "S" else ARABIC.get(c) or LATIN.get(c, "") for c in text)
    return re.sub(r"(.)\1+", r"\1", s.replace("h", ""))


def heard(script, transcript):
    """0 to 1: how much of the script the recogniser heard."""
    a, b = skeleton(script), skeleton(transcript)
    row = list(range(len(b) + 1))
    for i, p in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, q in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (p != q))
    return 1 - row[-1] / max(len(a), 1)


class Listener:
    """Whisper large-v3-turbo on the CPU."""

    def __init__(self, name="openai/whisper-large-v3-turbo"):
        import torch
        from transformers import WhisperForConditionalGeneration, WhisperProcessor

        self.torch, self.proc = torch, WhisperProcessor.from_pretrained(name)
        self.model = WhisperForConditionalGeneration.from_pretrained(name, dtype=torch.bfloat16)

    def __call__(self, x):
        import librosa

        x = librosa.resample(x, orig_sr=SR, target_sr=16000)
        f = self.proc(x, sampling_rate=16000, return_tensors="pt").input_features.to(self.torch.bfloat16)
        with self.torch.inference_mode():
            out = self.model.generate(f, language="ar", task="transcribe", max_new_tokens=200)
        return self.proc.batch_decode(out, skip_special_tokens=True)[0].strip()
