"""Restore what plain-text extraction of the book PDF lost, using the PDF itself (PyMuPDF):
  1. superscripts / subscripts (2^128, 10^38, K_t ...) -> written as ^{..} / _{..} markers in book.json,
     which the chapter renderer turns into <sup>/<sub>;
  2. indentation of the Python code listings in the book labs (monospace x positions).
Usage: python3 -I scripts/fix_math.py BOOK.pdf src/content/book.json
"""
import json, re, sys
import pymupdf

pdf, book_path = sys.argv[1], sys.argv[2]
doc = pymupdf.open(pdf)
ws = lambda s: re.sub(r'\s+', ' ', s).strip()

scripts = []   # (prefix, text, kind)
code_lines = []  # (normalized text, indent)
for page in doc:
    mono = []
    for b in page.get_text('dict')['blocks']:
        for l in b.get('lines', []):
            spans = [s for s in l['spans'] if s['text']]
            if not spans:
                continue
            if all('Mono' in s['font'] for s in spans if s['text'].strip()) and any(s['text'].strip() for s in spans):
                first = next(s for s in spans if s['text'].strip())
                lead = len(first['text']) - len(first['text'].lstrip(' '))
                cw = first['size'] * 0.602
                mono.append((first['bbox'][0] - lead * cw, cw, ''.join(s['text'] for s in spans)))
                continue
            main = max(spans, key=lambda s: len(s['text'].strip()))
            msize, base = main['size'], main['origin'][1]
            before = ''
            for s in spans:
                t = s['text']
                small = s['size'] < msize * 0.86
                kind = None
                if t.strip() and small:
                    if s['flags'] & 1 or s['origin'][1] < base - 0.12 * msize: kind = '^'
                    elif s['origin'][1] > base + 0.08 * msize: kind = '_'
                if kind:
                    pre = ws(before)[-8:].strip()
                    if len(pre) >= 2 and len(t.strip()) <= 12:
                        scripts.append((pre, t.strip(), kind))
                before += t
    if mono:
        x0 = min(m[0] for m in mono)
        for x, cw, t in mono:
            code_lines.append((ws(t), max(0, round((x - x0) / cw))))

book = json.load(open(book_path))

# ---- 1. scripts ----
seen = set(); pats = []
for pre, t, k in scripts:
    if (pre, t, k) in seen: continue
    seen.add((pre, t, k))
    pats.append((re.compile(re.escape(pre) + r' ?' + re.escape(t) + r'(?![\w^_])'), pre, t, k))
def fix(text):
    if '^{' in text or '_{' in text: return text, 0  # already processed
    n = 0
    for rx, pre, t, k in pats:
        text, c = rx.subn(lambda m: f'{pre}{k}{{{t}}}', text)
        n += c
    return text, n
total = 0
for c in book['chapters']:
    for s in c['sections']:
        for bl in s['blocks']:
            for key in ('text',):
                if isinstance(bl.get(key), str) and bl['t'] in ('p', 'li', 'box', 'figure', 'cyu'):
                    bl[key], n = fix(bl[key]); total += n
            if bl['t'] == 'labels':
                new = []
                for x in bl['items']:
                    x, n = fix(x); total += n; new.append(x)
                bl['items'] = new

# ---- 2. code indentation ----
idx = {}
for i, (t, ind) in enumerate(code_lines):
    idx.setdefault(t, []).append(i)
fixed = 0
for c in book['chapters']:
    for s in c['sections']:
        for bl in s['blocks']:
            if bl['t'] != 'lab' or not bl.get('code') or bl.get('indented'): continue
            out, cursor = [], -1
            for line in bl['code'].split('\n'):
                key = ws(line)
                cand = [i for i in idx.get(key, []) if i > cursor] if key else []
                if cand:
                    cursor = cand[0]
                    out.append(' ' * code_lines[cursor][1] + line.strip()); fixed += 1
                else:
                    out.append(line)
            bl['code'] = '\n'.join(out); bl['indented'] = True

json.dump(book, open(book_path, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'scripts: {len(pats)} patterns, {total} replacements; code lines indented: {fixed}')
