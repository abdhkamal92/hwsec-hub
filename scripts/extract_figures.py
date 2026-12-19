"""Crop every captioned figure out of the book PDF into public/figures/.

Usage: python3 -I scripts/extract_figures.py book.pdf public/figures
Writes fig-<chapter>-<n>[-k].webp and index.json ({num, caption, page, file, w, h}).
A figure's top edge is the lowest body-text paragraph (or previous caption) above its caption,
and its extent is the union of vector drawings and images in that band.
"""
import json
import re
import sys

import pymupdf

CAP = re.compile(r'^Figure (\d+)\.(\d+)(\s+REAL WORLD)?\s+[A-Z(]')


PUA = {'\uee4e': '(', '\uee4f': ')', '\uee55': '-', '\uee47': ':', '\uee52': '[', '\uee53': ']',
       '\uee50': '{', '\uee51': '}', '\uee6a': '+', '\uee68': '*', '\x02': ''}


def clean(t):
    for k, v in PUA.items():
        t = t.replace(k, v)
    return ' '.join(t.split())


def body_like(b, text_w):
    t = b[4].strip()
    return (b[2] - b[0]) > 0.55 * text_w and len(t) > 90 and t.count('\n') >= 1


def main(src, out):
    d = pymupdf.open(src)
    res = []
    seen = {}
    for pno, page in enumerate(d):
        W = page.rect.width
        blocks = [b for b in page.get_text('blocks') if b[6] == 0]
        if not blocks:
            continue
        text_w = max(b[2] for b in blocks) - min(b[0] for b in blocks)
        caps = sorted([b for b in blocks if CAP.match(b[4].strip() + ' ')], key=lambda b: b[1])
        if not caps:
            continue
        TAG = re.compile(r'(STANDARD|CHECKED|ILLUSTRATIVE|TESTED|SIMULATED|VERIFIED)\s*$')
        tag_lines = [pymupdf.Rect(b[:4]) for b in blocks if TAG.search(b[4].strip())]
        shapes = [pymupdf.Rect(dr['rect']) for dr in page.get_drawings()]
        # the little trust-label chips (STANDARD, CHECKED ...) are drawn boxes: not figure content
        shapes = [r for r in shapes if not (r.height < 14 and r.width < 90 and any(r.intersects(t) for t in tag_lines))]
        shapes += [pymupdf.Rect(i['bbox']) for i in page.get_image_info()]
        prev = page.rect.y0 + 40  # below the running header
        for cb in caps:
            m = CAP.match(cb[4].strip() + ' ')
            num = f'{m.group(1)}.{m.group(2)}'
            rw = bool(m.group(3))
            cy = cb[1]
            top = prev
            for b in blocks:
                if b[3] <= cy - 1 and b[3] > top and body_like(b, text_w) and b is not cb:
                    top = b[3]
            band = [r for r in shapes if r.y0 >= top - 1 and r.y1 <= cy + 2 and r.height > 0.5 and r.width > 0.5]
            if band:
                y0 = min(r.y0 for r in band)
                # a heading or the tail of a paragraph sitting above the first drawing is not
                # part of the figure
                for b in blocks:
                    t = b[4].strip()
                    r = pymupdf.Rect(b[:4])
                    if b is cb or b[1] < top - 1 or b[3] > y0 + 2 or any(r.intersects(x) for x in shapes if x.width < W * 0.9):
                        continue
                    if (b[2] - b[0]) > 0.45 * text_w or re.match(r'^\d+\.\d+', t) or re.search(r'(STANDARD|CHECKED|ILLUSTRATIVE|TESTED|SIMULATED)\s*$', t):
                        top = max(top, b[3])
                band = [r for r in band if r.y0 >= top - 1]
                y0 = min((r.y0 for r in band), default=top)
            else:
                y0 = top
            # text labels in the band sit inside the figure too
            for b in blocks:
                if b[1] >= top - 1 and b[3] <= cy - 1 and b is not cb:
                    y0 = min(y0, b[1])
            clip = pymupdf.Rect(36, max(top, y0) - 4, W - 36, cy - 1)
            if clip.height < 30 or not band:
                # explanatory text inside the figure looked like body text: fall back to the
                # cluster of drawings directly above the caption
                cand = sorted([r for r in shapes if r.y1 <= cy + 3 and r.y0 >= prev - 2 and 0.5 < r.height < 600], key=lambda r: -r.y1)
                if cand:
                    t2 = cand[0].y0
                    for r in cand[1:]:
                        if r.y1 >= t2 - 22:
                            t2 = min(t2, r.y0)
                    clip = pymupdf.Rect(36, t2 - 4, W - 36, cy - 1)
            prev = cb[3]
            if clip.height < 30:
                continue
            pix = page.get_pixmap(clip=clip, dpi=180)
            key = ('rw-' if rw else 'fig-') + num.replace('.', '-')
            k = seen.get(key, 0)
            seen[key] = k + 1
            fn = f'{key}{"-" + str(k) if k else ""}.webp'
            pix.pil_save(f'{out}/{fn}', format='WEBP', quality=82) if hasattr(pix, 'pil_save') else pix.save(f'{out}/{fn}')
            cap = clean(cb[4])
            res.append({'num': num, 'realWorld': rw, 'caption': cap, 'text': clean(page.get_text('text', clip=clip)), 'page': pno + 1, 'file': fn, 'w': pix.width, 'h': pix.height})
    json.dump(res, open(f'{out}/index.json', 'w'), indent=0, ensure_ascii=False)
    print(len(res), 'figures')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
