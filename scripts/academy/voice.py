#!/usr/bin/env python3
"""Record the narration of an Academy lesson and write its timing.json.

Voice: VoiceTut-TTS (Egyptian Arabic with English terms), run locally, so there is no API and no cost.
Setup (Python 3.10+, needs ffmpeg):
    pip install git+https://github.com/k2-fsa/OmniVoice.git git+https://github.com/MohammedAly22/VoiceTuT-TTS.git
    pip install audioop-lts        # only on Python 3.13+
Usage:
    python scripts/academy/voice.py power arbiter --speaker Ramy
Every line is cached by its text, voice and seed, so editing one line re-records only that line. Each take is checked
(speech.py): speech recognition must hear the script back, and no sentence may run into the next. A line that fails gets
up to three takes and the best one is kept; the ones still below par are listed at the end. To force another take, use
--take <lesson>:<cue>=<seed>; takes are remembered in takes.json. Seeds from 100 up record each sentence on its own and
join them with a pause: use them for a line whose sentences run together in every ordinary take.

To change a few lines of a published lesson, add --splice <git ref>: lines whose text is the same there are cut out of
that version's mp3, so they keep their checked recording, and only new or changed lines are recorded.
"""
import argparse, hashlib, json, pathlib, subprocess, sys, time

import numpy as np
import soundfile as sf

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from speech import FULL_STOP, Listener, heard, run_on, units, widen  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
SR = 24000
GOOD, TRIES = 0.93, 3  # share of the script that must be heard back; takes per line
LEAD, GAP, SECTION_GAP, TAIL = 0.3, 0.8, 0.6, 1.5  # seconds of silence
SHORTEST, GAP_MAX = 303, 1.4  # a short lesson gets longer pauses, up to GAP_MAX, to last five minutes


def trim(x):
    """Cut leading and trailing silence, keep 30 ms, and fade the cut edges."""
    level = np.sqrt(np.convolve(x**2, np.ones(480) / 480, "same"))
    loud = np.flatnonzero(level > 0.01 * max(level.max(), 1e-6) + 0.001)
    if not len(loud):
        return x
    x = x[max(0, loud[0] - 720) : loud[-1] + 1200].copy()
    fade = np.linspace(0, 1, 240)
    x[:240] *= fade
    x[-240:] *= fade[::-1]
    return x


def level(x, target=0.085):
    """Same loudness for every line: match RMS of the voiced part, limit peaks."""
    voiced = x[np.abs(x) > 0.02]
    x = x * (target / max(np.sqrt(np.mean(voiced**2)), 1e-6)) if len(voiced) else x
    return np.tanh(x * 1.05) / 1.05


def _fast_bf16():
    """bfloat16 is emulated, many times slower than float32, on a processor without the instructions for it."""
    try:
        flags = pathlib.Path("/proc/cpuinfo").read_text()
    except OSError:
        return True
    return "avx512_bf16" in flags or "amx_bf16" in flags


def load_voice():
    """The model, with two shortcuts that do not change the result: the speaker's sample is encoded once, and the guided
    and unguided passes run without padding each other."""
    import torch
    from omnivoice.models.omnivoice import OmniVoiceModelOutput
    from voicetut_tts import VoiceTutTTS

    gpu = torch.cuda.is_available()
    tts = VoiceTutTTS.from_pretrained("mohammedaly22/VoiceTut-TTS", device="cuda" if gpu else "cpu", dtype="float16" if gpu else "bfloat16" if _fast_bf16() else "float32")
    if gpu:
        return tts
    m = tts.model
    m.audio_tokenizer.float()
    encode, samples = m.create_voice_clone_prompt, {}

    def once(**k):
        q = (k["ref_audio"], k["ref_text"])
        if q not in samples:
            samples[q] = encode(**k)
        return samples[q]

    def forward(input_ids, audio_mask, attention_mask, **_):
        b, c, length = input_ids.shape
        embeds, out = m._prepare_embed_inputs(input_ids, audio_mask), None
        for i in range(b):
            n = int(attention_mask[i, 0, 0].sum())
            h = m.llm(inputs_embeds=embeds[i : i + 1, :n], attention_mask=attention_mask[i : i + 1, :, :n, :n], return_dict=True, use_cache=False)[0]
            logits = m.audio_heads(h).view(1, n, c, -1).permute(0, 2, 1, 3)
            if out is None:
                out = torch.zeros(b, c, length, logits.shape[-1], dtype=logits.dtype)
            out[i, :, :n] = logits
        return OmniVoiceModelOutput(loss=None, logits=out)

    m.create_voice_clone_prompt, m.forward = once, forward
    return tts


class Studio:
    def __init__(self, a, takes):
        self.a, self.takes, self.tts, self.ear = a, takes, None, None

    def take(self, lesson, cue, seed):
        """One take of a line: its audio, how much of the script is heard, and how many sentences run on."""
        text = cue.get("speak", cue["say"])
        key = hashlib.sha256(json.dumps([text, self.a.speaker, self.a.steps, seed]).encode()).hexdigest()[:16]
        wav = self.a.cache / f"{lesson}-{cue['id']}-{key}.wav"
        if not wav.exists():
            import torch

            self.tts = self.tts or load_voice()
            sentences = [""]
            for piece, mark in units(text):
                sentences[-1] = f"{sentences[-1]} {piece}".strip()
                if mark == "." and seed >= 100:
                    sentences.append("")
            parts = []
            for sentence in sentences:
                torch.manual_seed(seed)
                x = np.asarray(self.tts.synthesize(sentence, speaker=self.a.speaker, num_step=self.a.steps), dtype="float32").reshape(-1)
                parts += [x] if seed < 100 else [level(trim(x)), np.zeros(int(FULL_STOP * SR), "float32")]
            sf.write(wav, np.concatenate(parts), SR)
        x, note = sf.read(wav, dtype="float32")[0], wav.with_suffix(".txt")
        if not note.exists():
            self.ear = self.ear or Listener()
            note.write_text(self.ear(x))
        said = note.read_text()
        return x, max(heard(cue["say"], said), heard(text, said)), run_on(x, text), said

    def line(self, lesson, cue):
        """The best of up to TRIES takes."""
        first, best = self.takes.get(f"{lesson}:{cue['id']}", 1), None
        for seed in [first] if f"{lesson}:{cue['id']}" in self.takes and self.a.keep else range(first, first + TRIES):
            x, score, ran, said = self.take(lesson, cue, seed)
            rank = min(score, 0.97) - 0.05 * ran
            if best is None or rank > best[0]:
                best = (rank, x, score, ran, said, seed)
            if score >= GOOD and not ran:
                break
        return best[1:]


def published(ref, lesson):
    """{spoken text: audio} of every line of the lesson as it was at a git ref."""
    show = lambda path: subprocess.run(["git", "show", f"{ref}:{path}"], cwd=ROOT, capture_output=True, check=True).stdout  # noqa: E731
    folder = f"src/academy/lessons/{lesson}"
    timing = json.loads(show(f"{folder}/timing.json"))["cues"]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "-", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], input=show(f"public/academy/{lesson}.mp3"), capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, "<f4")
    return {c.get("speak", c["say"]): audio[int(timing[c["id"]][0] * SR) : int(timing[c["id"]][1] * SR)] for c in json.loads(show(f"{folder}/script.json"))["cues"]}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("lessons", nargs="+")
    ap.add_argument("--speaker", default="Ramy")
    ap.add_argument("--steps", type=int, default=24)
    ap.add_argument("--cache", type=pathlib.Path, default=pathlib.Path.home() / ".cache/hwsec-voice")
    ap.add_argument("--take", action="append", default=[], help="lesson:cue=seed")
    ap.add_argument("--keep", action="store_true", help="use the takes in takes.json as they are, without trying others")
    ap.add_argument("--splice", metavar="REF", help="take unchanged lines from the mp3 at this git ref")
    a = ap.parse_args()
    a.cache.mkdir(parents=True, exist_ok=True)
    takes_file = ROOT / "scripts/academy/takes.json"
    takes = json.loads(takes_file.read_text()) if takes_file.exists() else {}
    for t in a.take:
        k, v = t.split("=")
        takes[k] = int(v)
    if a.take:
        takes_file.write_text(json.dumps(takes, indent=1, sort_keys=True) + "\n")

    studio = Studio(a, takes)
    for lesson in a.lessons:
        folder = ROOT / "src/academy/lessons" / lesson
        cues = json.loads((folder / "script.json").read_text())["cues"]
        lines, began, poor = [], time.time(), []
        old = published(a.splice, lesson) if a.splice else {}
        for c in cues:
            if c.get("speak", c["say"]) in old:
                lines.append(old[c.get("speak", c["say"])])
                continue
            x, score, ran, said, seed = studio.line(lesson, c)
            if score < GOOD or ran:
                poor.append(f"  {c['id']} seed {seed}: heard {score:.2f}, {ran} run-on\n    {c['say']}\n    {said}")
            lines.append(level(widen(trim(x), c.get("speak", c["say"]))))
        sections = sum(1 for c in cues[1:] if c.get("section"))
        speech = sum(len(x) for x in lines) / SR + LEAD + TAIL + SECTION_GAP * sections + sum(c.get("pause", 0) for c in cues[:-1])
        gap = min(GAP_MAX, max(GAP, (SHORTEST - speech) / (len(lines) - 1)))
        parts, timing, now = [np.zeros(int(LEAD * SR))], {}, LEAD
        for i, (c, x) in enumerate(zip(cues, lines)):
            if i:
                pause = gap + (SECTION_GAP if c.get("section") else 0) + cues[i - 1].get("pause", 0)
                parts.append(np.zeros(int(pause * SR)))
                now += int(pause * SR) / SR
            timing[c["id"]] = [round(now, 3), round(now + len(x) / SR, 3)]
            parts.append(x)
            now += len(x) / SR
        parts.append(np.zeros(int(TAIL * SR)))
        audio = np.concatenate(parts)
        out = ROOT / "public/academy" / f"{lesson}.mp3"
        out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "64k", str(out)], input=audio.astype("<f4").tobytes(), check=True)
        (folder / "timing.json").write_text(json.dumps({"duration": round(len(audio) / SR, 3), "voice": a.speaker, "cues": timing}) + "\n")
        listed = ROOT / "src/academy/minutes.json"  # the app offers every lesson listed here
        minutes = json.loads(listed.read_text()) if listed.exists() else {}
        minutes[lesson] = round(len(audio) / SR / 60)
        listed.write_text(json.dumps(minutes, indent=1, sort_keys=True) + "\n")
        print(f"{lesson}: {len(audio) / SR / 60:.1f} min, {len(poor)} of {len(cues)} lines below par, took {(time.time() - began) / 60:.0f} min", *poor, sep="\n", flush=True)


if __name__ == "__main__":
    main()
