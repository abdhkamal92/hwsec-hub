#!/usr/bin/env python3
"""Listen to finished lessons once more, as the app plays them: python scripts/academy/audit.py power arbiter

Each line is cut out of public/academy/<lesson>.mp3 by its timing and recognised again. Reported: lines whose script is
not heard back, numbers heard that the script does not contain, and pauses between lines that are too short.
"""
import json, pathlib, re, subprocess, sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from speech import Listener, heard, number, skeleton  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
SR = 24000


def main():
    ear = Listener()
    for lesson in sys.argv[1:]:
        folder = ROOT / "src/academy/lessons" / lesson
        cues = json.loads((folder / "script.json").read_text())["cues"]
        timing = json.loads((folder / "timing.json").read_text())["cues"]
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / f"public/academy/{lesson}.mp3"), "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], capture_output=True, check=True).stdout
        audio, scores, before = np.frombuffer(raw, "<f4"), [], None
        for c in cues:
            a, b = timing[c["id"]]
            said = ear(audio[int(max(0, a - 0.1) * SR) : int((b + 0.1) * SR)].copy())
            script = c.get("speak", c["say"])
            score = max(heard(script, said), heard(c["say"], said))
            wrong = [n for n in re.findall(r"\d+", said.replace(",", "")) if len(n) < 9 and skeleton(number(int(n))) not in skeleton(script + " " + c["say"]) and n not in c["say"]]
            scores.append(score)
            if before is not None and a - before < 0.6:
                print(f"  {lesson}:{c['id']} starts {a - before:.2f} s after the line before it")
            if score < 0.9 or wrong:
                print(f"  {lesson}:{c['id']} heard {score:.2f}{', numbers ' + ' '.join(wrong) if wrong else ''}\n    {c['say']}\n    {said}", flush=True)
            before = b
        print(f"{lesson}: {len(cues)} lines, mean {np.mean(scores):.3f}, lowest {min(scores):.2f}", flush=True)


if __name__ == "__main__":
    main()
