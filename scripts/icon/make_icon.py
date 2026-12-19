"""Generates the app icon SVGs: full (rounded + square), adaptive foreground, adaptive background.
Motif: a bold silicon die with short gold pins and a three-node neural graph on it.
Kept deliberately simple so it stays crisp at 48 px.
Usage: python3 -I scripts/icon/make_icon.py OUT_DIR"""
import pathlib, sys
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)

BG = '''<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#d9b58a"/><stop offset="0.42" stop-color="#7a4b22"/>
  <stop offset="0.75" stop-color="#2a170b"/><stop offset="1" stop-color="#050302"/></linearGradient>'''
DEFS = '''<linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="120" y1="120" x2="392" y2="392">
  <stop offset="0" stop-color="#fbe3b8"/><stop offset="0.55" stop-color="#e0a965"/><stop offset="1" stop-color="#a86a30"/></linearGradient>
<radialGradient id="core"><stop offset="0" stop-color="#ffd59a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></radialGradient>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>'''

def chip(cx, cy, s):
    """Die of half-size s centred at (cx, cy)."""
    g = []
    sw = s * 0.15
    for o in (-0.5, 0, 0.5):
        d = o * s * 1.2
        for x1, y1, x2, y2 in ((cx + d, cy - s, cx + d, cy - s * 1.42), (cx + d, cy + s, cx + d, cy + s * 1.42),
                               (cx - s, cy + d, cx - s * 1.42, cy + d), (cx + s, cy + d, cx + s * 1.42, cy + d)):
            g.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="url(#gold)" stroke-width="{sw:.1f}" stroke-linecap="round"/>')
    g.append(f'<rect x="{cx - s:.1f}" y="{cy - s:.1f}" width="{2 * s:.1f}" height="{2 * s:.1f}" rx="{s * 0.26:.1f}" fill="#120b06" stroke="url(#gold)" stroke-width="{sw:.1f}"/>')
    g.append(f'<circle cx="{cx}" cy="{cy}" r="{s * 0.8:.1f}" fill="url(#core)"/>')
    pts = [(cx, cy - s * 0.46), (cx - s * 0.46, cy + s * 0.36), (cx + s * 0.46, cy + s * 0.36)]
    for i in range(3):
        (x1, y1), (x2, y2) = pts[i], pts[(i + 1) % 3]
        g.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="#f5cf95" stroke-width="{s * 0.07:.1f}" stroke-linecap="round"/>')
        g.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{cx}" y2="{cy + s * 0.08:.1f}" stroke="#f5cf95" stroke-opacity=".55" stroke-width="{s * 0.05:.1f}" stroke-linecap="round"/>')
    for x, y in pts:
        g.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{s * 0.2:.1f}" fill="#ffcf8a" filter="url(#soft)" opacity=".85"/>')
        g.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{s * 0.13:.1f}" fill="#fff4e0"/>')
    g.append(f'<circle cx="{cx}" cy="{cy + s * 0.08:.1f}" r="{s * 0.08:.1f}" fill="#ffcf8a"/>')
    return '\n'.join(g)

def svg(body, defs, bg=False, rx=0):
    back = f'<rect width="512" height="512" rx="{rx}" fill="url(#bg)"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs>{BG}{defs}</defs>{back}{body}</svg>'

(out / 'icon.svg').write_text(svg(chip(256, 256, 124), DEFS, bg=True, rx=112))
(out / 'icon-square.svg').write_text(svg(chip(256, 256, 124), DEFS, bg=True))
# adaptive icons: launcher masks to the centre ~66%; pins reach 1.42*s + stroke, keep inside ~165
(out / 'fg.svg').write_text(svg(chip(256, 256, 104), DEFS))
(out / 'bg.svg').write_text(svg('', '', bg=True))
print('ok')
