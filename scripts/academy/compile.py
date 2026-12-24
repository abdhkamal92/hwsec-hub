#!/usr/bin/env python3
"""Turn content/academy/<lesson>.txt into src/academy/lessons/<lesson>/script.json.

One line per item:
    # 5.2                               lesson id
    ## Section name                     chapter mark on the seek bar, starts at the next line
    cue | narration | English caption
    ? cue | question | *right | wrong | wrong | why        a quick check after that cue
    Q question | *right | wrong | *right | wrong | why     a question of the lesson quiz
Terms the voice misreads are respelled for it (SPEAK); captions keep the normal spelling.
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SPEAK = {
    "PUF": "puff", "PUFs": "puffs", "RSA": "آر إس إيه", "AES": "إيه إي إس", "FPGA": "إف بي جي إيه", "FPGAs": "إف بي جي إيه", "SRAM": "إس رام", "DRAM": "دي رام",
    "TRNG": "تي آر إن جي", "CRP": "سي آر بي", "CRPs": "سي آر بيز", "JTAG": "جي تاج", "TPM": "تي بي إم", "TEE": "تي إي إي", "TEEs": "تي إي إيز", "RTL": "آر تي إل", "HMAC": "إتش ماك",
    "SHA": "شا", "CPU": "سي بي يو", "GPU": "جي بي يو", "ROM": "روم", "IoT": "آي أو تي", "DICE": "دايس", "ECC": "إي سي سي", "ECDH": "إي سي دي إتش", "TLS": "تي إل إس", "CBC": "سي بي سي", "ECB": "إي سي بي",
    "CTR": "سي تي آر", "GCM": "جي سي إم", "KDF": "كي دي إف", "LWE": "إل دبليو إي", "NTT": "إن تي تي", "FHE": "إف إتش إي", "MPC": "إم بي سي", "CDI": "سي دي آي", "PCR": "بي سي آر", "CA": "سي إيه",
    "SVA": "إس في إيه", "BMC": "بي إم سي", "EM": "إي إم", "AI": "إيه آي", "UART": "يو آرت", "IP": "آي بي", "DPA": "دي بي إيه", "CPA": "سي بي إيه", "HSM": "إتش إس إم", "NIST": "نيست", "ML": "إم إل", "KEM": "كيم", "IV": "آي في",
}


def compile_(path):
    out, section, n = {"id": "", "cues": [], "checkpoints": [], "quiz": []}, None, 0
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line:
            continue
        if line.startswith("## "):
            section = line[3:]
        elif line.startswith("# "):
            out["id"] = line[2:].split()[0]
        elif line[0] == "?" or line.startswith("Q "):
            f = [x.strip() for x in line[1:].split("|")]
            after = f.pop(0) if line[0] == "?" else None
            q, *opts, why = f
            right = [i for i, o in enumerate(opts) if o.startswith("*")]
            opts = [o.lstrip("*") for o in opts]
            assert right and len(opts) >= 3, line
            if after:
                out["checkpoints"].append({"after": after, "q": q, "options": opts, "answer": right[0], "why": why})
            else:
                n += 1
                out["quiz"].append({"id": f"a{out['id'].replace('.', '')}-{n}", "q": q, "options": opts, "answer": right, "why": why})
        else:
            f = [x.strip() for x in line.split("|")]
            assert len(f) == 3, line
            speak = re.sub(r"\b[A-Za-z]+\b", lambda m: SPEAK.get(m[0], m[0]), f[1])
            cue = {"id": f[0], **({"section": section} if section else {}), "say": f[1], **({"speak": speak} if speak != f[1] else {}), "en": f[2]}
            section = None
            out["cues"].append(cue)
    ids = [c["id"] for c in out["cues"]]
    assert len(set(ids)) == len(ids), [i for i in ids if ids.count(i) > 1]
    assert all(c["after"] in ids for c in out["checkpoints"])
    folder = ROOT / "src/academy/lessons" / path.stem
    folder.mkdir(parents=True, exist_ok=True)
    row = lambda x: "    " + json.dumps(x, ensure_ascii=False)
    body = ",\n".join(f'  "{k}": [\n' + ",\n".join(map(row, out[k])) + "\n  ]" for k in ("cues", "checkpoints", "quiz"))
    (folder / "script.json").write_text('{\n  "id": ' + json.dumps(out["id"]) + ",\n" + body + "\n}\n")
    words = sum(len(c["say"].split()) for c in out["cues"])
    print(f"{path.stem} {out['id']}: {len(ids)} lines, {words} words, {len(out['checkpoints'])} checks, {len(out['quiz'])} quiz")


for name in sys.argv[1:]:
    compile_(ROOT / "content/academy" / f"{name}.txt")
