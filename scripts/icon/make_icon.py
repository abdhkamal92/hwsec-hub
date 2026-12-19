"""Generates the app icon SVGs (full, adaptive foreground, adaptive background).
Motif: a silicon die with gold pins and a glowing neural network etched on it."""
import math, pathlib, sys
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)

BG = '''<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#d9b58a"/><stop offset="0.38" stop-color="#8a5a33"/>
  <stop offset="0.72" stop-color="#3a2212"/><stop offset="1" stop-color="#050302"/></linearGradient>
<radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#ffcf8a" stop-opacity="0.55"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>'''
DEFS = '''<linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="96" y1="96" x2="416" y2="416">
  <stop offset="0" stop-color="#fbe3b8"/><stop offset="0.5" stop-color="#d6a15e"/><stop offset="1" stop-color="#8c5a2b"/></linearGradient>
<linearGradient id="die" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#2b1a0e"/><stop offset="1" stop-color="#0a0604"/></linearGradient>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>'''

def chip(cx, cy, s):
    """Chip of half-size s centred at (cx,cy)."""
    g = []
    # traces from pins to the outside, ending in vias
    n = 5; step = 2*s*0.8/(n-1); start = -s*0.8
    for side in range(4):
        for i in range(n):
            o = start + i*step
            L = s*(0.55 if i % 2 else 0.85)
            if side == 0: x1,y1,x2,y2 = cx+o, cy-s, cx+o, cy-s-L
            if side == 1: x1,y1,x2,y2 = cx+s, cy+o, cx+s+L, cy+o
            if side == 2: x1,y1,x2,y2 = cx+o, cy+s, cx+o, cy+s+L
            if side == 3: x1,y1,x2,y2 = cx-s, cy+o, cx-s-L, cy+o
            g.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="url(#gold)" stroke-width="{s*0.07:.1f}" stroke-linecap="round" opacity="0.9"/>')
            g.append(f'<circle cx="{x2:.1f}" cy="{y2:.1f}" r="{s*0.075:.1f}" fill="none" stroke="url(#gold)" stroke-width="{s*0.045:.1f}"/>')
    # package
    g.append(f'<rect x="{cx-s:.1f}" y="{cy-s:.1f}" width="{2*s:.1f}" height="{2*s:.1f}" rx="{s*0.18:.1f}" fill="url(#die)" stroke="url(#gold)" stroke-width="{s*0.06:.1f}"/>')
    g.append(f'<rect x="{cx-s*0.82:.1f}" y="{cy-s*0.82:.1f}" width="{s*1.64:.1f}" height="{s*1.64:.1f}" rx="{s*0.1:.1f}" fill="none" stroke="#d6a15e" stroke-opacity="0.35" stroke-width="{s*0.02:.1f}"/>')
    # neural net etched on the die: 3-4-3 layers
    layers = [3, 4, 3]; xs = [-0.5, 0, 0.5]
    pts = [[(cx+xs[l]*s*1.15, cy+(j-(k-1)/2)*s*0.42) for j in range(k)] for l, k in enumerate(layers)]
    edges = []
    for a, b in zip(pts, pts[1:]):
        for p in a:
            for q in b:
                edges.append(f'<line x1="{p[0]:.1f}" y1="{p[1]:.1f}" x2="{q[0]:.1f}" y2="{q[1]:.1f}" stroke="#f3c27e" stroke-width="{s*0.025:.1f}" stroke-opacity="0.55"/>')
    g.append(f'<circle cx="{cx}" cy="{cy}" r="{s*0.9:.1f}" fill="url(#glow)"/>')
    g += edges
    for l in pts:
        for (x, y) in l:
            g.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{s*0.11:.1f}" fill="#ffcf8a" filter="url(#soft)" opacity="0.8"/>')
            g.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{s*0.075:.1f}" fill="#fff1d6"/>')
    # pin-1 marker
    g.append(f'<circle cx="{cx-s*0.68:.1f}" cy="{cy-s*0.68:.1f}" r="{s*0.05:.1f}" fill="#d6a15e"/>')
    return '\n'.join(g)

def svg(body, defs, bg=None, rx=0):
    back = f'<rect width="512" height="512" rx="{rx}" fill="url(#bg)"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs>{BG}{defs}</defs>{back}{body}</svg>'

# subtle background circuit grid
grid = ''.join(f'<path d="M{x} 0V512" stroke="#fff" stroke-opacity="0.04"/>' for x in range(32, 512, 64)) + \
       ''.join(f'<path d="M0 {y}H512" stroke="#fff" stroke-opacity="0.04"/>' for y in range(32, 512, 64))
(out/'icon.svg').write_text(svg(grid + chip(256, 256, 118), DEFS, bg=True, rx=112))
(out/'icon-square.svg').write_text(svg(grid + chip(256, 256, 118), DEFS, bg=True, rx=0))
# adaptive: safe zone is the centre 66% (radius ~169 of 256); keep chip + traces inside
(out/'fg.svg').write_text(svg(chip(256, 256, 84), DEFS))
(out/'bg.svg').write_text(svg(grid, '', bg=True))
print('ok')
