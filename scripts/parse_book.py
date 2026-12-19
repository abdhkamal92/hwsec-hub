#!/usr/bin/env python3
"""Convert the PDF-extracted text of "Hardware Security: Zero to Hero" into structured JSON.

Usage:  python3 -I scripts/parse_book.py content/book-source.txt src/content/book.json

The extraction from PDF loses layout, so this is heuristic:
  * chapters are found by the "CHAPTER n" markers, sections by matching the table of contents,
  * page headers/footers and photo credits are dropped,
  * runs of short label lines (text that belonged to a figure) are grouped as "figure-labels",
  * teaching boxes (WHAT / WHY / HOW / MENTAL MODEL / ...) become callouts,
  * "Check Your Understanding" questions are matched to their answers,
  * end-of-chapter problems are matched to the worked solutions in Appendix A.
Re-run it whenever the book text changes.
"""
import json
import re
import sys

BOX_KEYS = [
    "WHAT", "WHY", "HOW", "MENTAL MODEL", "HARDWARE LENS", "COMMON MISTAKE",
    "LINK TO YOUR RESEARCH", "TREND 2022–2026", "ATTACK STORY", "DEEP DIVE", "STANDARD BOX",
]
HEADER_RES = [
    re.compile(r"^Chapter \d+\. .+ \d+$"),
    re.compile(r"^\d+ Hardware Security: Zero to Hero$"),
    re.compile(r"^\d{1,3}$"),
    re.compile(r"^Photo: .*Appendix B$"),
    re.compile(r"^[ivx]+$"),
]
FULL = 80  # a line at least this long is a wrapped line inside a paragraph


def norm(x):
    return re.sub(r"[^a-z0-9]", "", x.lower())


def clean(lines):
    return [l.rstrip() for l in lines if not any(r.match(l.strip()) for r in HEADER_RES)]


def toc_titles(lines):
    """Section titles from the table of contents: {(ch, sec): title}."""
    out = {}
    for l in lines[100:310]:
        m = re.match(r"^(\d+)\.(\d+) (.+?)\s*(\. )+\.?\s*\d+$", l)
        if m:
            out[(int(m.group(1)), int(m.group(2)))] = m.group(3).strip()
    return out


def is_label(l):
    s = l.strip()
    return 0 < len(s) < 60 and not re.search(r"[.,;:]$", s) and not s.startswith("•")


def para_blocks(lines):
    """Turn raw lines of one section into blocks."""
    blocks, buf, labels = [], [], []
    i = 0

    def flush():
        nonlocal buf
        if buf:
            text = " ".join(x.strip() for x in buf)
            text = re.sub(r"\s+", " ", text).strip()
            if text:
                if text.startswith("• "):
                    blocks.append({"t": "li", "text": text[2:]})
                else:
                    blocks.append({"t": "p", "text": text})
            buf = []

    def flush_labels():
        nonlocal labels
        if labels:
            if len(labels) >= 3:
                blocks.append({"t": "labels", "items": [x.strip() for x in labels]})
            else:
                buf.extend(labels)
                flush()
            labels = []

    while i < len(lines):
        l = lines[i]
        s = l.strip()
        if not s:
            flush(); flush_labels(); i += 1; continue
        # subsection heading
        m = re.match(r"^(\d+)\.(\d+)\.(\d+) (.+)$", s)
        if m and len(s) < 90:
            flush(); flush_labels()
            blocks.append({"t": "h3", "num": f"{m.group(1)}.{m.group(2)}.{m.group(3)}", "text": m.group(4)})
            i += 1; continue
        # figure caption
        m = re.match(r"^(Figure|Table) (\d+\.\d+) (.*)$", s)
        if m:
            flush(); flush_labels()
            cap = [m.group(3)]
            while not re.search(r"(STANDARD|ILLUSTRATIVE|CHECKED|SOFTWARETESTED|RTLSIMULATED|NOT YET VERIFIED)\s*$|\.$", cap[-1]) and i + 1 < len(lines) and lines[i + 1].strip() and len(cap) < 6:
                i += 1; cap.append(lines[i].strip())
            blocks.append({"t": "figure", "num": f"{m.group(1)} {m.group(2)}", "text": " ".join(cap)})
            i += 1; continue
        # lab
        if s.startswith("LAB |"):
            flush(); flush_labels()
            title = s[5:].strip()
            title = re.sub(r"\s*STUDY NOW.*$", "", title)
            code = []
            i += 1
            while i < len(lines):
                t = lines[i].strip()
                if re.match(r"^\d+\.\d+(\.\d+)? [A-Z]", t) and len(t) < 90 and not t[0:4].count("=") or t.startswith("Reading the result") or t in BOX_KEYS or t == "CHECK YOUR UNDERSTANDING":
                    break
                code.append(lines[i].rstrip())
                i += 1
            blocks.append({"t": "lab", "title": title, "code": "\n".join(code).strip()})
            continue
        # teaching box
        if s in BOX_KEYS or s.startswith("TREND 2022") or s.startswith("ATTACK STORY") or s.startswith("DEEP DIVE"):
            flush(); flush_labels()
            kind = s
            body = []
            i += 1
            while i < len(lines):
                t = lines[i].strip()
                if not t or t in BOX_KEYS or t == "CHECK YOUR UNDERSTANDING" or re.match(r"^(\d+)\.(\d+)\.(\d+) ", t) or re.match(r"^(Figure|Table) \d+\.\d+ ", t) or t.startswith("LAB |"):
                    break
                body.append(t)
                # a short line that ends a sentence closes the box paragraph
                if len(t) < FULL - 10 and re.search(r"[.?!]$", t) and len(body) > 1:
                    i += 1
                    break
                i += 1
            blocks.append({"t": "box", "kind": kind.title() if kind.isupper() else kind, "text": re.sub(r"\s+", " ", " ".join(body))})
            continue
        if s == "CHECK YOUR UNDERSTANDING":
            flush(); flush_labels()
            i += 1
            while i < len(lines) and (re.match(r"^\d+\.\d+ ", lines[i].strip()) or (lines[i].strip() and not re.match(r"^\d+\.\d+", lines[i].strip()) and len(lines[i].strip()) > 0 and blocks and False)):
                i += 1
            blocks.append({"t": "cyu"})
            continue
        if s.startswith("• "):
            flush(); flush_labels()
            buf = [s]
            if len(s) < FULL:
                flush()
            i += 1; continue
        if is_label(s) and not buf:
            labels.append(s); i += 1; continue
        flush_labels()
        buf.append(s)
        if len(s) < FULL and re.search(r"[.?!:]$", s):
            flush()
        i += 1
    flush(); flush_labels()
    return blocks


def split_numbered(text, ids):
    """Split 'a.b text a.c text ...' given the expected ordered ids."""
    out, pos = {}, []
    start = 0
    for k in ids:
        m = re.compile(r"(?:^|\s)" + re.escape(k) + r" ").search(text, start)
        if m:
            pos.append((k, m.start(), m.end()))
            start = m.end()
    for j, (k, s, e) in enumerate(pos):
        end = pos[j + 1][1] if j + 1 < len(pos) else len(text)
        out[k] = text[e:end].strip()
    return out


def main(src, dst):
    txt = open(src, encoding="utf-8").read()
    # \x02 marks a soft line-break hyphen from PDF extraction. Keep a real hyphen
    # after common compound prefixes, otherwise join the word.
    HY = r"(?i)\b(anti|non|pre|post|side|co|self|cross|multi|sub|semi|real|zero|end|well|third|open|high|low|key|run|time|fault|post|quasi)\x02"
    txt = re.sub(HY, r"\1-", txt)
    txt = txt.replace("\x02", "")
    # The PDF's fonts map some ASCII punctuation into the private-use area.
    PUA = {"\uee4e": "(", "\uee4f": ")", "\uee55": "-", "\uee47": ":", "\uee52": "[", "\uee53": "]",
           "\uee50": "{", "\uee51": "}", "\uee6a": "+", "\uee68": "*"}
    for k, v in PUA.items():
        txt = txt.replace(k, v)
    txt = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", txt)
    raw = txt.split("\n")
    toc = toc_titles(raw)
    starts = [i for i, l in enumerate(raw) if re.match(r"^CHAPTER \d+$", l.strip()) and i > 300]
    appA = next(i for i, l in enumerate(raw) if l.strip() == "APPENDIX A")
    appB = next(i for i, l in enumerate(raw) if l.strip() == "APPENDIX B")

    # worked solutions
    sol_lines = clean(raw[appA:appB])
    sol_text = " ".join(x.strip() for x in sol_lines)
    sol_ids = re.findall(r"(?:^|\s)(P\d+\.\d+) ", sol_text)
    solutions = split_numbered(sol_text, list(dict.fromkeys(sol_ids)))

    chapters = []
    for ci, st in enumerate(starts):
        num = ci + 1
        end = starts[ci + 1] if ci + 1 < len(starts) else appA
        ref_i = next((i for i in range(st, end) if raw[i].strip() == f"References for Chapter {num}"), end)
        body = clean(raw[st:ref_i])
        refs = [x.strip() for x in clean(raw[ref_i + 1:end]) if x.strip() and x.strip() not in ("PART II", "Deep Dives")]
        # Title may wrap onto a line starting in lower case; the subtitle (a sentence)
        # may wrap too. Both end at "After this chapter".
        k = next(i for i in range(1, len(body)) if body[i].strip().startswith("After this chapter"))
        head = [x.strip() for x in body[1:k] if x.strip()]
        cut = next((i for i in range(1, len(head)) if head[i][:1].isupper()), len(head))
        title = " ".join(head[:cut]).replace("HardwareSecurity", "Hardware Security")
        subtitle = " ".join(head[cut:])
        # objectives
        objectives = []
        if body[k].strip().startswith("After this chapter"):
            k += 1
            cur = ""
            while k < len(body) and not re.match(rf"^{num}\.1 ", body[k].strip()) and not body[k].startswith("Route."):
                t = body[k].strip()
                if t.startswith("•"):
                    if cur: objectives.append(cur)
                    cur = t[1:].strip()
                else:
                    cur += " " + t
                k += 1
            if cur: objectives.append(cur.strip())
        route = ""
        if k < len(body) and body[k].startswith("Route."):
            r = []
            while k < len(body) and not re.match(rf"^{num}\.1 ", body[k].strip()):
                r.append(body[k].strip()); k += 1
            route = " ".join(r)[6:].strip()
        # sections
        sec_idx = []
        expect = 1
        for j in range(k, len(body)):
            t = body[j].strip()
            want = toc.get((num, expect))
            if want and t.startswith(f"{num}.{expect} ") and norm(t[len(f"{num}.{expect} "):]) == norm(want):
                sec_idx.append((j, expect, want)); expect += 1
        sections = []
        cyu_q, cyu_a, problems = [], {}, []
        for si, (j, n, t) in enumerate(sec_idx):
            jend = sec_idx[si + 1][0] if si + 1 < len(sec_idx) else len(body)
            chunk = body[j + 1:jend]
            if t.startswith("Answers to Check"):
                text = " ".join(x.strip() for x in chunk)
                ids = [q["id"] for q in cyu_q]
                cyu_a = split_numbered(text, ids)
                continue
            if t == "Problems":
                text = " ".join(x.strip() for x in chunk)
                pids = list(dict.fromkeys(re.findall(r"(?:^|\s)(P\d+\.\d+) ", text)))
                pm = split_numbered(text, pids)
                for pid in pids:
                    q = pm.get(pid, "")
                    stars = len(re.match(r"^(★*)", q).group(1))
                    problems.append({"id": pid, "level": stars, "text": q.lstrip("★ ").strip(), "solution": solutions.get(pid, "")})
                continue
            # collect CYU questions from this chunk (may be several boxes per section)
            a = 0
            while a < len(chunk):
                if chunk[a].strip() == "CHECK YOUR UNDERSTANDING":
                    b = a + 1
                    grab = []
                    while b < len(chunk):
                        t2 = chunk[b].strip()
                        if not t2 or t2 in BOX_KEYS or t2.startswith("LAB |") or re.match(r"^(Figure|Table) \d", t2) or re.match(rf"^{num}\.\d+\.\d+ ", t2):
                            break
                        if not grab and not re.match(rf"^{num}\.\d+ ", t2):
                            break
                        grab.append(t2); b += 1
                    text = " ".join(grab)
                    k0 = len(cyu_q) + 1
                    ids = [f"{num}.{k}" for k in range(k0, k0 + 30)]
                    found = split_numbered(text, ids)
                    for k in ids:
                        if k in found:
                            cyu_q.append({"id": k, "text": found[k]})
                        else:
                            break
                    del chunk[a + 1:b]
                a += 1
            sections.append({"num": f"{num}.{n}", "title": t, "blocks": para_blocks(chunk)})
        for q in cyu_q:
            q["answer"] = re.split(r"\s(?:FIVE SENTENCES|[A-Z]{4,} [A-Z]{4,})", cyu_a.get(q["id"], ""))[0].strip()
        chapters.append({
            "num": num, "title": title, "subtitle": subtitle, "objectives": objectives, "route": route,
            "part": 1 if num <= 4 else 2, "sections": sections, "cyu": cyu_q, "problems": problems,
            "references": refs,
        })
    json.dump({"title": "Hardware Security: Zero to Hero", "edition": "2.1", "chapters": chapters},
              open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    for c in chapters:
        nb = sum(len(s["blocks"]) for s in c["sections"])
        print(f"ch{c['num']}: {len(c['sections'])} sections, {nb} blocks, {len(c['cyu'])} CYU ({sum(1 for q in c['cyu'] if q['answer'])} answered), {len(c['problems'])} problems ({sum(1 for p in c['problems'] if p['solution'])} solved), {len(c['references'])} refs")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
