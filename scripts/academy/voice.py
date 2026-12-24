#!/usr/bin/env python3
"""Record the narration of an Academy lesson and write its timing.json.

Voice: VoiceTut-TTS (Egyptian Arabic with English terms), run locally, so there is no API and no cost.
Setup (Python 3.10+, needs ffmpeg):
    pip install git+https://github.com/k2-fsa/OmniVoice.git git+https://github.com/MohammedAly22/VoiceTuT-TTS.git
    pip install audioop-lts        # only on Python 3.13+
Usage:
    python scripts/academy/voice.py power arbiter --speaker Ramy
Every line is cached by its text, voice and seed, so editing one line re-records only that line. If a line is
misread, give it another take with --take <lesson>:<cue>=<seed>; takes are remembered in takes.json.
"""
import argparse, hashlib, json, pathlib, subprocess, time

import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parents[2]
SR = 24000
LEAD, GAP, SECTION_GAP, TAIL = 0.3, 0.4, 0.55, 1.2  # seconds of silence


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


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("lessons", nargs="+")
    ap.add_argument("--speaker", default="Ramy")
    ap.add_argument("--steps", type=int, default=24)
    ap.add_argument("--cache", type=pathlib.Path, default=pathlib.Path.home() / ".cache/hwsec-voice")
    ap.add_argument("--take", action="append", default=[], help="lesson:cue=seed")
    a = ap.parse_args()
    a.cache.mkdir(parents=True, exist_ok=True)
    takes_file = ROOT / "scripts/academy/takes.json"
    takes = json.loads(takes_file.read_text()) if takes_file.exists() else {}
    for t in a.take:
        k, v = t.split("=")
        takes[k] = int(v)
    if a.take:
        takes_file.write_text(json.dumps(takes, indent=1, sort_keys=True) + "\n")

    tts = None
    for lesson in a.lessons:
        folder = ROOT / "src/academy/lessons" / lesson
        cues = json.loads((folder / "script.json").read_text())["cues"]
        parts, timing, now = [np.zeros(int(LEAD * SR))], {}, LEAD
        for i, c in enumerate(cues):
            seed = takes.get(f"{lesson}:{c['id']}", 1)
            text = c.get("speak", c["say"])
            key = hashlib.sha256(json.dumps([text, a.speaker, a.steps, seed]).encode()).hexdigest()[:16]
            wav = a.cache / f"{lesson}-{c['id']}-{key}.wav"
            if not wav.exists():
                if tts is None:
                    import torch
                    from voicetut_tts import VoiceTutTTS

                    gpu = torch.cuda.is_available()
                    tts = VoiceTutTTS.from_pretrained("mohammedaly22/VoiceTut-TTS", device="cuda" if gpu else "cpu", dtype="float16" if gpu else "bfloat16")
                    if not gpu:
                        tts.model.audio_tokenizer.float()
                torch.manual_seed(seed)
                t = time.time()
                x = tts.synthesize(text, speaker=a.speaker, num_step=a.steps)
                sf.write(wav, x, SR)
                print(f"{lesson} {i + 1}/{len(cues)} {c['id']}: {len(x) / SR:.1f} s in {time.time() - t:.0f} s", flush=True)
            x = level(trim(sf.read(wav, dtype="float32")[0]))
            if i:
                pause = GAP + (SECTION_GAP if c.get("section") else 0)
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
        print(f"{lesson}: {len(audio) / SR / 60:.1f} min, {out.stat().st_size / 1e6:.1f} MB", flush=True)


if __name__ == "__main__":
    main()
