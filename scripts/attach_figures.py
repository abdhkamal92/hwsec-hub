"""Attach the cropped figures (public/figures/index.json) to src/content/book.json.

- every figure block gets img/w/h
- text the PDF extraction pulled out of a figure (labels, short lines) is dropped from the
  paragraphs just before it, because the image now shows it
- figures whose captions sit inside a book lab are attached to that lab block
Usage: python3 -I scripts/attach_figures.py public/figures/index.json src/content/book.json
"""
import json
import re
import sys


def norm(t):
    return re.sub(r'[^a-z0-9]', '', t.lower())


def main(idx_path, book_path):
    figs = json.load(open(idx_path))
    by_key = {(f['num'], f['realWorld']): f for f in figs}
    book = json.load(open(book_path))
    used, dropped = set(), 0
    for ch in book['chapters']:
        for sec in ch['sections']:
            blocks = sec['blocks']
            keep = [True] * len(blocks)
            for i, b in enumerate(blocks):
                if b['t'] == 'figure':
                    num = b['num'].replace('Figure ', '').replace('Table ', '')
                    f = by_key.get((num, b['text'].startswith('REAL WORLD')))
                    if not f:
                        continue
                    used.add((f['num'], f['realWorld']))
                    b['img'], b['w'], b['h'] = f['file'], f['w'], f['h']
                    inside = norm(f['text'])
                    j = i - 1
                    while j >= 0 and i - j <= 8 and blocks[j]['t'] in ('p', 'labels'):
                        txt = ' '.join(blocks[j]['items']) if blocks[j]['t'] == 'labels' else blocks[j]['text']
                        n = norm(txt)
                        prose = blocks[j]['t'] == 'p' and len(re.findall(r'[a-z]\. [A-Z]', txt)) >= 2
                        if n and n in inside and not prose:
                            keep[j] = False
                            dropped += 1
                            j -= 1
                        else:
                            break
                elif b['t'] == 'lab':
                    body = b['code'] if isinstance(b.get('code'), str) else '\n'.join(b.get('code') or [])
                    for m in re.finditer(r'Figure (\d+\.\d+) [A-Z]', body):
                        f = by_key.get((m.group(1), False))
                        if f and (f['num'], False) not in used:
                            b.setdefault('figs', []).append({'num': 'Figure ' + f['num'], 'img': f['file'], 'w': f['w'], 'h': f['h'], 'text': f['caption'].split(' ', 2)[2]})
                            used.add((f['num'], False))
            sec['blocks'] = [b for b, k in zip(blocks, keep) if k]
    json.dump(book, open(book_path, 'w'), ensure_ascii=False, indent=0)
    print(f'attached {len(used)} of {len(figs)} figures, dropped {dropped} leaked text blocks')
    missing = [f['file'] for f in figs if (f['num'], f['realWorld']) not in used]
    if missing:
        print('unattached:', missing)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
