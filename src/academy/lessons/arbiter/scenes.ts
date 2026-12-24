import { back, C, clamp, easeIO, type Frame, H, lerp, type Scene, W } from '../../engine'
import { demoChips, fingerprints, gaps, SMALL, type Stage } from './sim'

const nz = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1 }
const TOP = C.blue, BOT = C.pink

/** 8 x 8 fingerprint tile from a list of bits. */
function print(f: Frame, bits: number[], x: number, y: number, s: number, cols: number, col: string, k = 1, mark?: (i: number) => number) {
  bits.forEach((b, i) => {
    const q = clamp(k * bits.length * 1.1 - i, 0, 1); if (!q) return
    const cx = x + (i % cols) * s, cy = y + Math.floor(i / cols) * s, m = mark?.(i) ?? 0
    f.box(cx + 1.5, cy + 1.5, s - 3, s - 3, { r: s * 0.18, fill: b ? col : '#2a1d12', alpha: q })
    if (m) f.box(cx + 1.5, cy + 1.5, s - 3, s - 3, { r: s * 0.18, stroke: C.text, lw: 3, alpha: m })
  })
}

/**
 * The race. u runs 0..n in stages. The horizontal lead of a dot is the simulated gap, drawn 9 px per ps.
 * Dots are the two physical edges, so in a crossed stage they really change rails.
 */
function race(f: Frame, chip: Stage[], c: number[], u: number, x: number, y: number, w: number, h: number, o: { bits?: boolean; hot?: number; latch?: boolean; trail?: boolean } = {}) {
  const n = c.length, sw = w / n, yt = y - h / 2, yb = y + h / 2, g = gaps(chip, c)
  c.forEach((b, i) => {
    const x0 = x + i * sw, on = u >= i && u < i + 1, m = 14, a = x0 + m, z = x0 + sw - m
    f.box(x0 + 6, yt - 30, sw - 12, h + 60, { r: 18, fill: C.panel, stroke: i === o.hot ? C.gold : on ? C.brand : C.line, lw: i === o.hot ? 5 : 3 })
    for (const [p, q] of b ? [[yt, yb], [yb, yt]] : [[yt, yt], [yb, yb]]) f.path([[x0, p], [a + sw * 0.12, p], [z - sw * 0.12, q], [x0 + sw, q]], b ? '#8d6338' : '#6b4e33', 6)
    if (o.bits !== false) { f.box(x0 + sw / 2 - 25, yt - 98, 50, 54, { r: 10, fill: b ? '#3a2a10' : C.panel2, stroke: i === o.hot ? C.gold : C.line }); f.text(String(b), x0 + sw / 2, yt - 70, { size: 36, mono: true, color: b ? C.gold : C.dim }) }
  })
  const railOf = (v: number, start: number) => { // 0 top .. 1 bottom for the edge that began on `start`
    let r = start
    for (let i = 0; i < n; i++) { if (v <= i) break; if (c[i]) { const k = easeIO(clamp((v - i - 0.22) / 0.56)); r = v >= i + 1 ? 1 - r : lerp(r, 1 - r, k); if (v < i + 1) break } }
    return r
  }
  const i = Math.min(n - 1, Math.floor(u)), q = clamp(u - i)
  // lag of edge 1 (began on top): +D when it is on top, -D when on the bottom
  const r0 = Math.round(railOf(i, 0)), r1 = Math.round(railOf(i + 1, 0)), lag = lerp((r0 ? -1 : 1) * g[i], (r1 ? -1 : 1) * g[i + 1], q)
  for (const [start, col, l] of [[0, TOP, lag / 2], [1, BOT, -lag / 2]] as const) {
    const px = (v: number) => clamp(x + v * sw - l * 9, x - 20, x + w), v0 = Math.max(0, u - 1.1)
    if (u <= 0) { f.dot(x - 14, start ? yb : yt, 13, col); f.glow(x - 14, start ? yb : yt, 46, col, 0.6); continue }
    if (o.trail !== false) for (let j = 0; j < 14; j++) { const v = lerp(v0, u, j / 13), vv = clamp((px(v) - x) / sw, 0, n); f.dot(px(v), lerp(yt, yb, railOf(vv, start)), 3 + j * 0.4, col, j / 26) }
    const vv = clamp((px(u) - x) / sw, 0, n), py = lerp(yt, yb, railOf(vv, start))
    f.glow(px(u), py, 60, col, 0.9); f.dot(px(u), py, 13, col)
  }
  if (o.latch !== false) {
    const lx = x + w + 12, done = u >= n, one = g[n] < 0
    f.box(lx, yt - 30, 92, h + 60, { r: 18, fill: C.panel2, stroke: done ? C.green : C.brand, lw: 5 })
    if (done) f.glow(lx + 46, y, 110, C.green, 0.6)
    f.text(done ? (one ? '1' : '0') : '?', lx + 46, y, { size: 64, weight: 700, mono: true, color: done ? C.green : C.dim })
  }
  const d = lerp(g[i], g[i + 1], q)
  return u >= n ? g[n] : d
}
/** Centre-zero gap meter. */
function meter(f: Frame, d: number, x: number, y: number, w: number) {
  f.box(x - w / 2, y - 16, w, 32, { r: 16, fill: C.panel, stroke: C.line }); f.path([[x, y - 26], [x, y + 26]], C.text, 4)
  const e = clamp(-d / 5, -1, 1) * (w / 2 - 14)
  f.box(Math.min(x, x + e), y - 10, Math.abs(e), 20, { r: 8, fill: d < 0 ? TOP : BOT })
  f.text('bottom ahead', x - w / 2 - 20, y, { size: 30, align: 'right', color: BOT }); f.text('top ahead', x + w / 2 + 20, y, { size: 30, align: 'left', color: TOP })
}

const hook1: Scene = { from: 'hook1', to: 'hook1', draw(f) {
  const d = f.span('hook1', 0.05, 0.3), no = f.span('hook1', 0.78, 0.9)
  f.chip(W / 2 - 270 * d, 330, 300, { label: 'A' }); f.chip(W / 2 + 270 * d, 330, 300, { label: 'B', alpha: d })
  f.text('same design', W / 2, 90, { size: 40, color: C.dim, alpha: f.span('hook1', 0.3, 0.4) }); f.text('same masks', W / 2, 140, { size: 40, color: C.dim, alpha: f.span('hook1', 0.4, 0.5) })
  f.text(no > 0.5 ? '≠' : '=', W / 2, 330, { size: 130 + 30 * Math.sin(no * Math.PI), weight: 700, color: no > 0.5 ? C.red : C.text, alpha: d }); f.glow(W / 2, 330, 170, C.red, 0.6 * no)
  f.text(no > 0.5 ? 'not identical' : 'identical?', W / 2, 610, { size: 58, weight: 700, color: no > 0.5 ? C.red : C.text, alpha: d })
} }

function fet(f: Frame, x: number, y: number, s: number, j: number, seed: number) {
  f.push(x, y, s, () => {
    f.box(-95, -70, 60, 140, { r: 6, fill: '#1e4a3b' }); f.box(35, -70, 60, 140, { r: 6, fill: '#1e4a3b' }); f.box(-35, -70, 70, 140, { r: 2, fill: '#24382f' })
    const e = (side: number): [number, number][] => Array.from({ length: 15 }, (_, i) => [side * 22 + j * 6 * nz(seed + i * 3 + side * 40), -100 + i * 14.3])
    const l = e(-1), r = e(1), g = f.ctx
    g.fillStyle = C.red; g.beginPath(); l.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); r.reverse().forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); g.fill()
    for (let i = 0; i < 12; i++) f.dot(-30 + 60 * ((nz(seed + i * 9) + 1) / 2), -62 + 124 * ((nz(seed + i * 5 + 2) + 1) / 2), 4, C.gold, 0.9 * j)
  })
}
const hook2: Scene = { from: 'hook2', to: 'hook2', draw(f) {
  f.head('Zoom in on one transistor', f.k('hook2'))
  const z = f.k('hook2', 0.1, 1.2), j = f.span('hook2', 0.15, 0.5)
  fet(f, 370, 340, 0.6 + 1.25 * z, j, 3); fet(f, 910, 340, 0.6 + 1.25 * z, j, 90)
  f.text('chip A', 370, 580, { size: 36, color: C.dim }); f.text('chip B', 910, 580, { size: 36, color: C.dim })
  f.pill('rough gate edges', 420, 655, C.red, { alpha: f.span('hook2', 0.3, 0.45) }); f.pill('random dopant atoms', 850, 655, C.gold, { alpha: f.span('hook2', 0.45, 0.6) })
} }

const title: Scene = { from: 'title', to: 'title', draw(f) {
  const k = f.k('title', 0, 0.9, back), p = f.span('title', 0, 0.5)
  f.glow(W / 2, 300, 460, C.deep, 0.4 * k)
  for (let i = 0; i < 9; i++) { // fingerprint ridges
    const r = 60 + i * 34, pts: [number, number][] = Array.from({ length: 61 }, (_, j) => { const a = Math.PI * (0.95 + 1.1 * (j / 60)); return [W / 2 + Math.cos(a) * r * 1.5, 420 + Math.sin(a) * r * 1.05 + 4 * nz(i * 80 + j)] })
    f.path(pts, i % 2 ? C.deep : C.brand, 6, clamp(p * 1.6 - i * 0.06), { alpha: 0.22 })
  }
  f.push(W / 2, 260, 0.8 + 0.2 * k, () => f.text('Arbiter PUF', 0, 0, { size: 124, weight: 700, alpha: k }))
  f.text('a race inside the chip', W / 2, 365, { size: 46, color: C.brand, alpha: f.k('title', 0.7) })
  f.text('PUF = physically unclonable function', W / 2, 590, { size: 40, color: C.dim, alpha: f.span('title', 0.45, 0.6) })
} }

const layout: Scene = { from: 'layout', to: 'layout', draw(f) {
  f.head('Mismatch: enemy or signal?', f.k('layout'))
  const b = f.span('layout', 0.42, 0.55), gauss = (x0: number, col: string, k: number) => { const p: [number, number][] = Array.from({ length: 81 }, (_, i) => [x0 + i * 5, 500 - 210 * Math.exp(-(((i - 40) / 13) ** 2))]); f.path(p, col, 6, k); f.path([[x0, 500], [x0 + 400, 500]], C.dim, 3) }
  f.box(60, 140, 550, 460, { r: 24, fill: C.panel, stroke: C.line }); f.text('Analog layout', 335, 190, { size: 40 }); gauss(135, C.red, f.k('layout', 0.4, 1.4)); f.text('σ(ΔVth): make it small', 335, 555, { size: 34, color: C.red, alpha: f.k('layout', 1) })
  f.alpha(b, () => { f.box(670, 140, 550, 460, { r: 24, fill: C.panel, stroke: C.gold, lw: 5 }); f.text('PUF', 945, 190, { size: 40, color: C.gold }); gauss(745, C.gold, f.span('layout', 0.5, 0.8)); f.text('σ(ΔVth): read it', 945, 555, { size: 34, color: C.gold }) })
  if (b > 0) for (let i = 0; i < 16; i++) { const x = nz(i * 7) * 130; f.dot(945 + x, 486, 8, C.gold, f.span('layout', 0.7 + i * 0.012, 0.75 + i * 0.012)) }
  f.text('mismatch is the signal', W / 2, 660, { size: 42, weight: 700, color: C.gold, alpha: f.span('layout', 0.72, 0.85) })
} }

const why: Scene = { from: 'why1', to: 'why2', draw(f) {
  f.head('Where does the device keep its secret?', f.k('why1'))
  const read = f.span('why1', 0.68, 0.85), pw = f.span('why2', 0.05, 0.2), off = f.span('why2', 0.65, 0.78)
  f.box(60, 140, 540, 460, { r: 24, fill: C.panel, stroke: read ? C.red : C.line }); f.text('Flash memory', 330, 190, { size: 40 })
  for (let i = 0; i < 24; i++) { const hot = i >= 8 && i < 16; f.box(120 + (i % 8) * 53, 240 + Math.floor(i / 8) * 60, 45, 50, { r: 6, fill: hot ? '#3a2a10' : '#2a1d12', stroke: hot ? C.gold : undefined }); if (hot) f.text('A7F03C9E'[i - 8], 142 + (i % 8) * 53, 326, { size: 30, mono: true, color: C.gold }) }
  const ex = lerp(150, 500, read); f.alpha(read, () => { f.glow(ex, 325, 90, C.red, 0.6); f.box(ex - 45, 280, 90, 90, { r: 45, stroke: C.red, lw: 7 }); f.path([[ex + 33, 358], [ex + 75, 400]], C.red, 12) })
  f.text('stored, so it can be read', 330, 540, { size: 34, color: C.red, alpha: read })
  f.alpha(Math.max(0.15, f.k('why2')), () => {
    f.box(680, 140, 540, 460, { r: 24, fill: C.panel, stroke: C.green }); f.text('PUF', 950, 190, { size: 40, color: C.green })
    f.chip(950, 350, 210, { color: C.green, heat: pw * (1 - off) * 0.8 })
    for (let i = 0; i < 8; i++) { const k = f.span('why2', 0.15 + i * 0.03, 0.22 + i * 0.03) * (1 - off); f.text('5D1B82E6'[i], 740 + i * 60, 500, { size: 42, mono: true, color: C.green, alpha: k }) }
    f.text(off > 0.5 ? 'power off: nothing there' : 'power on: made when needed', 950, 555, { size: 34, color: off > 0.5 ? C.dim : C.green, alpha: pw })
  })
} }

const crp: Scene = { from: 'crp', to: 'crp', draw(f) {
  f.head('Ask a question, get an answer', f.k('crp'))
  const b = f.span('crp', 0.55, 0.68), qs = ['1011', '0110', '1110', '0001'], ra = [1, 0, 1, 1], rb = [0, 0, 1, 0]
  const rows = b > 0 ? [[250, ra, C.brand, 'A'], [500, rb, C.teal, 'B']] as const : [[lerp(360, 250, b), ra, C.brand, 'A']] as const
  rows.forEach(([y, r, col, l], j) => f.alpha(j ? b : 1, () => {
    f.chip(640, y, 180, { label: l, color: col })
    const s = Math.max(0, f.since('crp') - 0.5), n = Math.floor(s / 1.1) % 4, q = (s / 1.1) % 1
    f.pill(qs[n], lerp(170, 480, clamp(q * 2.2)), y, C.blue, { mono: true, size: 40, alpha: q < 0.5 ? 1 : 1 - clamp((q - 0.5) * 8) })
    if (q > 0.5) f.pill(String(r[n]), lerp(800, 1050, clamp((q - 0.5) * 3)), y, C.gold, { mono: true, size: 46, solid: true })
  }))
  f.text('challenge', 240, 140, { size: 36, color: C.blue }); f.text('response', 1040, 140, { size: 36, color: C.gold })
  f.text('same questions, different answers', W / 2, 660, { size: 40, weight: 700, alpha: f.span('crp', 0.75, 0.88) })
} }

const race0: Scene = { from: 'race1', to: 'race3', draw(f) {
  f.head('The arbiter PUF', f.k('race1'))
  const y1 = 290, y2 = 470, a = f.k('race1', 0.2, 1), k = f.span('race1', 0.4, 0.9), latch = f.t >= f.at('race3') ? 1 : 0.3
  f.path([[210, y1], [1000, y1]], '#6b4e33', 10, a); f.path([[210, y2], [1000, y2]], '#6b4e33', 10, a)
  const e = f.t < f.at('race2') ? k : f.t < f.at('race3') ? 0 : 0
  if (f.t < f.at('race2')) { for (const [y, col, l] of [[y1, TOP, 0.03], [y2, BOT, 0]] as const) { const x = lerp(210, 1000, clamp(e + l * e)); f.glow(x, y, 80, col, 0.9); f.dot(x, y, 15, col) } }
  // rising edge splits
  if (f.t >= f.at('race2') && f.t < f.at('race3')) {
    const s = f.span('race2', 0.05, 0.4, (q) => q), t2 = f.span('race2', 0.4, 0.95)
    const inx = lerp(60, 170, clamp(s)); f.path([[inx - 40, 400], [inx, 400], [inx, 350], [inx + 40, 350]], C.gold, 8, 1, { alpha: 1 - t2 * 0.8 })
    if (t2 > 0) for (const [y, col] of [[y1, TOP], [y2, BOT]] as const) { const x = lerp(210, 960, t2); f.path([[x - 60, y + 20], [x, y + 20], [x, y - 20], [x + 40, y - 20]], col, 7); f.glow(x, y, 70, col, 0.8) }
  }
  f.path([[170, 380], [210, y1]], '#6b4e33', 10, a); f.path([[170, 380], [210, y2]], '#6b4e33', 10, a)
  f.text('top path', 600, y1 - 48, { size: 36, color: TOP, alpha: a }); f.text('bottom path', 600, y2 + 50, { size: 36, color: BOT, alpha: a })
  f.alpha(f.t >= f.at('race3') ? 1 : latch, () => {
    f.box(1010, 230, 190, 300, { r: 24, fill: C.panel2, stroke: C.brand, lw: 6 }); f.text('arbiter', 1105, 270, { size: 36, color: C.brand })
    const one = f.span('race3', 0.35, 0.5), zero = f.span('race3', 0.7, 0.85), v = zero > 0.5 ? '0' : one > 0.5 ? '1' : '?'
    f.text(v, 1105, 390, { size: 130, weight: 700, mono: true, color: v === '?' ? C.dim : C.green })
    if (one > 0) { const top = zero <= 0, q = top ? one : zero; for (const [y, col, l] of [[y1, TOP, top ? 1 : 0.88], [y2, BOT, top ? 0.88 : 1]] as const) { const x = lerp(210, 995, q * l); f.glow(x, y, 70, col, 0.9); f.dot(x, y, 14, col) } }
  })
  f.text(f.span('race3', 0.7, 0.85) > 0.5 ? 'bottom first: 0' : 'top first: 1', W / 2, 620, { size: 44, weight: 700, color: C.green, alpha: f.span('race3', 0.4, 0.5) })
} }

const stage: Scene = { from: 'stage', to: 'stage2', draw(f) {
  f.head('One stage, one challenge bit', f.k('stage'))
  const chip = demoChips().a, a = f.span('stage', 0.25, 0.4), b = f.span('stage', 0.65, 0.78)
  const loop = (s: number) => ((Math.max(0, f.t - f.at('stage')) * 0.55 + s) % 1.25)
  f.alpha(Math.max(0.12, a), () => { race(f, chip, [0], Math.min(1, loop(0)) * 0.999, 100, 380, 460, 170, { latch: false }); f.text('0 = straight', 330, 590, { size: 46, weight: 700, color: C.dim }) })
  f.alpha(Math.max(0.12, b), () => { race(f, chip, [1], Math.min(1, loop(0.4)) * 0.999, 720, 380, 460, 170, { latch: false }); f.text('1 = crossed', 950, 590, { size: 46, weight: 700, color: C.gold }) })
  f.text('the bit picks the wires, not the speed', W / 2, 665, { size: 38, color: C.brand, alpha: f.span('stage2', 0.3, 0.5) })
} }

const RX = 110, RW = 900
const run: Scene = { from: 'run1', to: 'run2', draw(f) {
  const { a, c } = demoChips()
  f.head('Watch the gap', f.k('run1'))
  const u = f.t < f.at('run2') ? SMALL * f.span('run1', 0.15, 1, (k) => k) * 0.62 : SMALL * lerp(0.62, 1, f.span('run2', 0, 0.55, (k) => k))
  const d = race(f, a, c, u, RX, 320, RW, 150)
  meter(f, d, W / 2, 520, 420)
  f.text(`gap ${Math.abs(d).toFixed(1)} ps`, W / 2, 585, { size: 42, mono: true, color: d < 0 ? TOP : BOT })
  f.text('Winning by 1 ps is still winning.', W / 2, 660, { size: 40, weight: 700, color: C.gold, alpha: f.span('run2', 0.62, 0.75) })
} }

const flip: Scene = { from: 'flip', to: 'flip', draw(f) {
  const { a, c, c2, bit } = demoChips(), sw = f.span('flip', 0.12, 0.2), cc = sw > 0.5 ? c2 : c
  f.head('Flip one bit', f.k('flip'), C.gold)
  const u = sw > 0.5 ? SMALL * f.span('flip', 0.25, 0.75, (k) => k) : SMALL
  f.glow(RX + (bit + 0.5) * (RW / SMALL), 180, 120, C.gold, Math.sin(sw * Math.PI) + 0.25)
  const d = race(f, a, cc, u, RX, 320, RW, 150, { hot: bit })
  meter(f, d, W / 2, 520, 420)
  f.text('1 → 0: a different winner', W / 2, 620, { size: 46, weight: 700, color: C.green, alpha: f.span('flip', 0.76, 0.88) })
} }

const space: Scene = { from: 'space', to: 'space2', draw(f) {
  const k = f.span('space', 0, 0.35)
  for (let i = 0; i < 64; i++) f.box(64 + i * 18, 120, 14, 60, { r: 4, fill: (i * 5 + Math.floor(f.t * 6)) % 3 ? C.deep : C.gold, alpha: clamp(k * 64 - i) })
  f.text('64 stages', W / 2, 225, { size: 38, color: C.dim, alpha: k })
  const p = f.span('space', 0.35, 0.5); f.glow(W / 2, 370, 320, C.deep, 0.5 * p); f.text('2', W / 2 - 60, 390, { size: 210, weight: 700, color: C.brand, alpha: p }); f.text('64', W / 2 + 60, 310, { size: 96, weight: 700, color: C.gold, alpha: p })
  f.text('≈ 18,400,000,000,000,000,000 challenges', W / 2, 540, { size: 42, alpha: f.span('space', 0.5, 0.62) })
  f.text('at 1 million per second: about 585,000 years', W / 2, 620, { size: 38, color: C.dim, alpha: f.span('space', 0.68, 0.82) * (1 - f.k('space2', 0, 0.4)) })
  f.text('many questions ≠ a big secret', W / 2, 630, { size: 50, weight: 700, color: C.red, alpha: f.span('space2', 0.25, 0.45) })
} }

const two: Scene = { from: 'two1', to: 'two2', draw(f) {
  const { a, b, c } = demoChips()
  const m = f.span('two2', 0.35, 0.45)
  f.head(m > 0.5 ? 'Two fingerprints' : 'Same challenge, two chips', f.k('two1'))
  if (m < 1) f.alpha(1 - m, () => {
    const u = SMALL * f.span('two1', 0.2, 0.75, (k) => k)
    f.text('A', 60, 250, { size: 60, weight: 700, color: C.brand }); race(f, a, c, u, RX, 260, RW, 110)
    f.text('B', 60, 540, { size: 60, weight: 700, color: C.teal }); race(f, b, c, u, RX, 550, RW, 110, { bits: false })
    f.text('same question', 1150, 135, { size: 28, color: C.dim }); f.pill('≠', 1068, 405, C.red, { size: 40, alpha: f.span('two2', 0.02, 0.1) })
  })
  if (m > 0) f.alpha(m, () => {
    const p = fingerprints(), k = f.span('two2', 0.4, 0.75, (q) => q), q = f.span('two2', 0.8, 0.92)
    print(f, p.a, 90, 150, 31, 16, C.brand, k); print(f, p.b, 694, 150, 31, 16, C.teal, k, (i) => (p.a[i] !== p.b[i] ? q : 0))
    f.text('chip A', 338, 440, { size: 38, color: C.brand }); f.text('chip B', 942, 440, { size: 38, color: C.teal })
    f.text(`${p.hd} of 128 answers differ`, W / 2, 560, { size: 54, weight: 700, alpha: q }); f.text(`${Math.round((p.hd / 128) * 100)} %`, W / 2, 630, { size: 44, color: C.gold, alpha: q })
  })
} }

const METS: [string, string, string, string][] = [['met1', 'Uniformity', '50 % ones', C.blue], ['met2', 'Uniqueness', '50 % between chips', C.green], ['met3', 'Reliability', '100 % same chip', C.gold], ['met4', 'Bit aliasing', '50 % per position', C.pink]]
const mets: Scene = { from: 'met0', to: 'met4', draw(f) {
  f.head('Four numbers for a PUF', f.k('met0'))
  const act = METS.findIndex(([id]) => f.t >= f.at(id) && f.t < f.end(id) + 0.3)
  METS.forEach(([id, name, ideal, col], i) => {
    const x = 60 + (i % 2) * 590, y = 125 + Math.floor(i / 2) * 285, k = f.k('met0', 0.3 + i * 0.25), on = f.k(id), hot = act === i
    if (hot) f.glow(x + 285, y + 130, 330, col, 0.22)
    f.box(x, y, 570, 262, { r: 24, fill: C.panel, stroke: on > 0 ? col : C.line, lw: hot ? 6 : 3, alpha: k })
    f.text(name, x + 30, y + 44, { size: 40, weight: 700, align: 'left', color: on > 0 ? col : C.dim, alpha: k }); f.text('ideal: ' + ideal, x + 30, y + 228, { size: 30, align: 'left', color: C.dim, alpha: on })
    if (on <= 0) return
    const p = fingerprints(), s = 28, bx = x + 30, by = y + 82
    f.alpha(on, () => {
      if (i === 0) { const v = p.b.slice(0, 48), q = f.span(id, 0.2, 0.8); const sorted = v.slice().sort((a, b) => b - a); print(f, q > 0.5 ? sorted : v, bx, by, s, 16, col) }
      if (i === 1) { print(f, p.a.slice(0, 16), bx, by, s, 16, C.brand); print(f, p.b.slice(0, 16), bx, by + 36, s, 16, C.teal); for (let j = 0; j < 16; j++) if (p.a[j] !== p.b[j]) f.text('×', bx + j * s + s / 2, by + 90, { size: 34, color: col, alpha: f.span(id, 0.3 + j * 0.025, 0.4 + j * 0.025) }) }
      if (i === 2) for (let r = 0; r < 3; r++) { const v = p.a.slice(20, 36); if (r === 2) v[9] ^= 1; print(f, v, bx, by + r * 34, s, 16, col, f.span(id, r * 0.2, 0.3 + r * 0.2)); if (r === 2) f.box(bx + 9 * s - 2, by + 2 * 34 - 3, s + 4, s + 4, { r: 6, stroke: C.red, lw: 4, alpha: f.span(id, 0.75, 0.85) }) }
      if (i === 3) for (let r = 0; r < 4; r++) { const v = p.b.slice(r * 16, r * 16 + 16); v[5] = 1; print(f, v, bx, by + r * 28, s, 16, col, f.span(id, 0, 0.3)); if (r === 3) f.box(bx + 5 * s - 3, by - 5, s + 6, 4 * 28 + 10, { r: 8, stroke: C.red, lw: 5, alpha: f.span(id, 0.35, 0.5) }) }
    })
  })
} }

const oneboard: Scene = { from: 'oneboard', to: 'oneboard', draw(f) {
  f.head('One board says nothing about uniqueness', f.k('oneboard'), C.red)
  const m = f.span('oneboard', 0.6, 0.8)
  if (m < 1) f.alpha(1 - m, () => { f.chip(W / 2, 350, 280, { color: C.red }); f.text('n = 1', W / 2, 570, { size: 60, weight: 700, color: C.red }) })
  if (m > 0) f.alpha(m, () => { for (let i = 0; i < 24; i++) f.chip(155 + (i % 8) * 139, 205 + Math.floor(i / 8) * 140, 84, { color: C.green, alpha: clamp(f.span('oneboard', 0.6, 1) * 34 - i) }); f.text('measure a population, report an interval', W / 2, 640, { size: 42, weight: 700, color: C.green }) })
} }

const noise1: Scene = { from: 'noise1', to: 'noise2', draw(f) {
  f.head('When the race is too close', f.k('noise1'))
  const s = f.since('noise1'), y1 = 260, y2 = 400, n = f.span('noise1', 0.55, 0.65)
  f.path([[110, y1], [980, y1]], '#6b4e33', 10); f.path([[110, y2], [980, y2]], '#6b4e33', 10)
  const rnd = Math.floor(s / 1.15), q = clamp((s % 1.15) / 0.85), j = n > 0 ? 16 * nz(rnd * 5 + 2) : 3
  for (const [y, col, o] of [[y1, TOP, j], [y2, BOT, -j]] as const) { const x = lerp(110, 960, q) + o * q; f.glow(x, y, 80, col, 0.9); f.dot(x, y, 15, col) }
  f.box(1000, 210, 130, 240, { r: 20, fill: C.panel2, stroke: C.brand, lw: 5 }); f.text(q < 1 ? '?' : j > 0 ? '1' : '0', 1065, 332, { size: 90, weight: 700, mono: true, color: q < 1 ? C.dim : C.green })
  f.text('same chip, same challenge', W / 2, 500, { size: 38, color: C.dim })
  for (let i = 0; i < 9; i++) { const past = rnd - 8 + i; if (past < 0 || past >= rnd) continue; const v = (f.at('noise1') + past * 1.15 - f.at('noise1')) / (f.end('noise1') - f.at('noise1')) > 0.55 ? nz(past * 5 + 2) > 0 : true; f.box(W / 2 - 270 + i * 62, 555, 52, 60, { r: 10, fill: v ? '#10352a' : '#3b1414', stroke: v ? C.green : C.red }); f.text(v ? '1' : '0', W / 2 - 244 + i * 62, 587, { size: 36, mono: true, color: v ? C.green : C.red }) }
  f.text('noise picks the winner', W / 2, 670, { size: 38, color: C.gold, alpha: n * (1 - f.k('noise2', 0, 0.4)) })
  f.pill('majority vote', 420, 665, C.green, { alpha: f.span('noise2', 0.3, 0.42), size: 34 }); f.pill('drop near ties', 850, 665, C.blue, { alpha: f.span('noise2', 0.6, 0.72), size: 34 })
} }

const math: Scene = { from: 'math1', to: 'math2', draw(f) {
  f.head('The race as one equation', f.k('math1'))
  const a = f.span('math1', 0.35, 0.6)
  f.glow(W / 2, 240, 420, C.deep, 0.35 * a)
  f.text('Δᵢ', 330, 240, { size: 100, weight: 700, color: C.gold, alpha: a }); f.text('=', 450, 240, { size: 80, alpha: a }); f.text('±', 555, 240, { size: 100, weight: 700, color: f.t >= f.at('math2') ? C.red : C.text, alpha: a }); f.text('Δᵢ₋₁', 700, 240, { size: 100, weight: 700, color: C.gold, alpha: a }); f.text('+', 850, 240, { size: 80, alpha: a }); f.text('dᵢ', 950, 240, { size: 100, weight: 700, color: C.teal, alpha: a })
  f.text('old gap', 700, 325, { size: 32, color: C.dim, alpha: a }); f.text('new gap', 330, 325, { size: 32, color: C.dim, alpha: a }); f.text('this stage', 955, 325, { size: 32, color: C.dim, alpha: a })
  const card = (x: number, k: number, name: string, cross: boolean, eq: string, col: string) => f.alpha(k, () => {
    f.box(x, 390, 530, 260, { r: 24, fill: C.panel, stroke: col, lw: 4 }); f.text(name, x + 265, 430, { size: 36, color: col, weight: 700 })
    for (const [p, q, c2] of cross ? [[485, 565, TOP], [565, 485, BOT]] as const : [[485, 485, TOP], [565, 565, BOT]] as const) f.path([[x + 40, p], [x + 90, p], [x + 180, q], [x + 230, q]], c2, 8)
    f.text(eq, x + 380, 525, { size: 46, weight: 700, color: C.text }); f.text(cross ? 'sign flips' : 'sign stays', x + 265, 618, { size: 32, color: C.dim })
  })
  card(80, f.span('math2', 0.02, 0.15), 'bit = 0', false, '+Δ + d₀', C.dim); card(670, f.span('math2', 0.45, 0.6), 'bit = 1', true, '−Δ + d₁', C.gold)
} }

const math34: Scene = { from: 'math3', to: 'math4', draw(f) {
  const shock = f.t >= f.at('math4')
  f.head(shock ? 'Many questions, a small secret' : 'Unroll it: a dot product', f.k(shock ? 'math4' : 'math3'), shock ? C.red : C.text)
  const k = f.span('math3', 0.1, 0.3), w = f.span('math3', 0.45, 0.6), p = f.span('math3', 0.65, 0.8), y = 250
  f.text('Δ', 250, y, { size: 120, weight: 700, color: C.gold, alpha: k }); f.text('=', 400, y, { size: 90, alpha: k }); f.text('w', 560, y, { size: 130, weight: 700, color: C.pink, alpha: k }); f.text('·', 665, y, { size: 130, alpha: k }); f.text('Φ(challenge)', 970, y, { size: 76, weight: 700, color: C.blue, alpha: k })
  f.text('secret weights', 560, 350, { size: 34, color: C.pink, alpha: w }); f.text('anyone can compute these', 950, 350, { size: 34, color: C.blue, alpha: p })
  for (let i = 0; i < 65; i++) { const h = 62 * Math.abs(nz(i * 3 + 1)) + 6, s = nz(i * 3 + 1) > 0 ? -1 : 0; f.box(90 + i * 17, 470 + s * h, 12, h, { r: 3, fill: C.pink, alpha: clamp(w * 65 - i) * 0.9 }) }
  const c = f.span('math4', 0.15, 0.35), d = f.span('math4', 0.55, 0.75)
  f.text('65 secret numbers', 380, 610, { size: 56, weight: 700, color: C.pink, alpha: c }); f.text('for 2⁶⁴ questions', 940, 610, { size: 56, weight: 700, color: C.blue, alpha: d })
} }

/** Mean test accuracy (%) of logistic regression over six simulated 64-stage, noise-free chips, 4000 unseen challenges each. */
const CURVE: [number, number][] = [[20, 65.1], [40, 70.1], [80, 76.7], [160, 85.3], [320, 92.1], [640, 96.1], [1280, 97.8], [2560, 98.6], [5120, 99]]
const ml: Scene = { from: 'ml1', to: 'ml1', draw(f) {
  f.head('The modelling attack', f.k('ml1'), C.red)
  f.chip(190, 330, 220, { label: 'PUF' }); f.text('never opened', 190, 510, { size: 32, color: C.dim, alpha: f.span('ml1', 0.78, 0.88) })
  const s = f.since('ml1')
  f.box(440, 150, 330, 400, { r: 20, fill: C.panel, stroke: C.line }); f.text('challenge   r', 605, 185, { size: 30, color: C.dim })
  for (let i = 0; i < 7; i++) { const k = f.k('ml1', 0.4 + i * 0.35, 0.5), bits = Array.from({ length: 8 }, (_, j) => (nz(i * 9 + j) > 0 ? '1' : '0')).join(''); f.text(bits + '…', lerp(300, 460, k), 235 + i * 45, { size: 32, mono: true, align: 'left', color: C.blue, alpha: k }); f.text(nz(i * 5) > 0 ? '1' : '0', 735, 235 + i * 45, { size: 34, mono: true, color: C.gold, alpha: k }) }
  f.arrow(785, 350, 830, 350, C.dim, f.span('ml1', 0.35, 0.45), 7)
  const m = f.span('ml1', 0.4, 0.52), ln = f.span('ml1', 0.5, 0.75)
  f.box(860, 150, 360, 400, { r: 20, fill: C.panel, stroke: C.red, alpha: m }); f.alpha(m, () => {
    const ang = lerp(1.5, 0.55, ln), cx = 1040, cy = 350, L = 165
    for (let i = 0; i < 46; i++) { const x = nz(i * 3) * 150, y = nz(i * 3 + 1) * 165, one = x * Math.sin(0.55) - y * Math.cos(0.55) > 0; f.dot(cx + x, cy + y, 8, one ? C.green : C.pink, 0.9) }
    f.path([[cx - Math.cos(ang) * L, cy - Math.sin(ang) * L], [cx + Math.cos(ang) * L, cy + Math.sin(ang) * L]], C.text, 6)
  })
  f.text('linear classifier', 1040, 595, { size: 36, color: C.red, alpha: m }); f.text('recorded pairs', 605, 595, { size: 36, color: C.dim, alpha: clamp(s) })
} }
const ml2: Scene = { from: 'ml2', to: 'ml3', draw(f) {
  f.head('How many answers does it take?', f.k('ml2'))
  const X = (n: number) => 170 + (Math.log2(n / 20) / 8) * 960, Y = (a: number) => 590 - ((a - 50) / 50) * 430
  for (const a of [50, 75, 100]) { f.path([[170, Y(a)], [1130, Y(a)]], C.line, 2); f.text(`${a} %`, 150, Y(a), { size: 30, align: 'right', color: C.dim }) }
  for (const n of [20, 80, 320, 1280, 5120]) f.text(String(n), X(n), 625, { size: 30, color: C.dim })
  f.text('responses the attacker has seen', 650, 672, { size: 32, color: C.dim })
  const k = f.span('ml2', 0.2, 0.9), pts = CURVE.map(([n, a]) => [X(n), Y(a)] as [number, number]), [px, py] = f.path(pts, C.gold, 7, k)
  f.glow(px, py, 70, C.gold, 0.9); f.dot(px, py, 12, C.gold); CURVE.forEach(([n, a]) => { if (X(n) <= px + 1) f.dot(X(n), Y(a), 9, C.gold) })
  f.text('our simulation, 6 chips', 1130, 535, { size: 30, align: 'right', color: C.gold, alpha: f.k('ml2', 0.6) })
  const r = f.span('ml3', 0.35, 0.5); f.path([[X(640), 590], [X(640), Y(95)]], C.red, 4, r, { dash: [10, 8] }); f.path([[170, Y(95)], [X(640), Y(95)]], C.red, 4, r, { dash: [10, 8] }); f.glow(X(640), Y(95), 80, C.red, r * 0.8)
  f.alpha(f.span('ml3', 0.45, 0.6), () => { f.box(830, 300, 300, 130, { r: 18, fill: '#2b1210', stroke: C.red }); f.text('640 → 95 %', 980, 345, { size: 44, weight: 700, color: C.red }); f.text('Rührmair et al., 2010', 980, 395, { size: 26, color: C.dim }) })
} }

const fpga: Scene = { from: 'fpga1', to: 'fpga3', draw(f) {
  f.head('On an FPGA the router draws the paths', f.k('fpga1'))
  const g = f.k('fpga1', 0.1, 1)
  for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) f.box(70 + i * 60, 140 + j * 84, 40, 54, { r: 6, fill: '#2a1d12', stroke: C.line, lw: 2, alpha: g })
  const k = f.span('fpga1', 0.35, 0.95)
  const [ax, ay] = f.path([[60, 210], [300, 210], [300, 210], [720, 210]], TOP, 8, k), [bx, by] = f.path([[60, 378], [240, 378], [240, 462], [360, 462], [360, 294], [480, 294], [480, 546], [600, 546], [600, 378], [720, 378]], BOT, 8, k * 0.92 + 0.08 * f.span('fpga2', 0, 0.2))
  f.glow(ax, ay, 60, TOP, 0.8); f.glow(bx, by, 60, BOT, 0.8)
  const s = f.span('fpga2', 0.3, 0.6)
  f.alpha(f.span('fpga2', 0.1, 0.25), () => {
    f.box(770, 140, 450, 430, { r: 22, fill: C.panel, stroke: C.line }); f.text('delay difference', 995, 180, { size: 34, color: C.dim })
    f.box(830, 520 - 18, 110, 18, { r: 5, fill: C.green }); f.text('random', 885, 545, { size: 30, color: C.green }); f.text('1×', 885, 470, { size: 40, weight: 700, color: C.green })
    f.box(1040, 520 - 240 * s, 110, 240 * s, { r: 8, fill: C.red }); f.text('routing', 1095, 545, { size: 30, color: C.red }); f.text('12 to 26×', 1095, 245, { size: 38, weight: 700, color: C.red, alpha: s })
  })
  const z = f.span('fpga3', 0.05, 0.25)
  f.alpha(z, () => f.box(40, 580, 1200, 110, { r: 22, fill: '#1c0f0c', stroke: C.red })); f.text('You measured the bitstream', 340, 635, { size: 38, weight: 700, color: C.red, alpha: z })
  for (let i = 0; i < 6; i++) { const q = f.span('fpga3', 0.5 + i * 0.05, 0.6 + i * 0.05); f.chip(670 + i * 95, 632, 48, { alpha: q }); f.text('1', 712 + i * 95, 634, { size: 38, mono: true, color: C.gold, alpha: q }) }
} }

const fpga4: Scene = { from: 'fpga4', to: 'fpga4', draw(f) {
  f.head('Same board, two builds', f.k('fpga4'))
  const k = f.span('fpga4', 0.5, 0.8), bits = fingerprints().a.concat(fingerprints().b).slice(0, 200)
  // 72 of 200 = 36 %
  const order = bits.map((_, i) => i).sort((a, b) => nz(a * 3 + 5) - nz(b * 3 + 5)), changed = new Set(order.slice(0, 72))
  const b2 = bits.map((v, i) => (changed.has(i) ? 1 - v : v))
  print(f, bits, 90, 150, 25, 20, C.brand, f.span('fpga4', 0.05, 0.3)); print(f, b2, 690, 150, 25, 20, C.teal, f.span('fpga4', 0.2, 0.45), (i) => (changed.has(i) ? k : 0))
  f.text('build 1', 340, 440, { size: 38, color: C.brand }); f.text('build 2: new baud constant', 940, 440, { size: 34, color: C.teal, alpha: f.span('fpga4', 0.25, 0.4) })
  f.text(`${Math.round(36 * k)} %`, W / 2, 545, { size: 110, weight: 700, color: C.red, alpha: clamp(k * 4) }); f.text('of responses changed (measured on Basys 3)', W / 2, 640, { size: 34, color: C.dim, alpha: k })
} }

const use: Scene = { from: 'use1', to: 'use4', draw(f) {
  f.head('The response never leaves the chip', f.k('use1'), C.green)
  const b = f.k('use1', 0.3)
  f.box(60, 160, 850, 330, { r: 34, fill: '#120f0a', stroke: C.green, lw: 6, alpha: b }); f.text('inside the chip', 485, 455, { size: 32, color: C.green, alpha: b })
  const xs = [160, 385, 610, 815], names = ['PUF', 'Fuzzy extractor', 'KDF', 'MAC'], cs = [C.gold, C.teal, C.purple, C.blue], ws = [140, 230, 130, 130]
  const o = f.span('use2', 0.75, 0.9)
  if (o >= 1) for (let i = 0; i < 5; i++) { const q = (f.t * 0.2 + i / 5) % 1; f.glow(lerp(230, 870, q), 310, 46, C.gold, 0.9 * Math.sin(q * Math.PI)) }
  names.forEach((n, i) => { const k = i === 0 ? f.k('use1', 0.6) : f.span('use2', 0.02 + i * 0.17, 0.12 + i * 0.17); f.box(xs[i] - ws[i] / 2, 250, ws[i], 120, { r: 18, fill: C.panel2, stroke: cs[i], lw: 4, alpha: k }); f.text(n, xs[i], 312, { size: i === 1 ? 26 : 38, color: cs[i], alpha: k }); if (i) f.arrow(xs[i - 1] + ws[i - 1] / 2 + 3, 310, xs[i] - ws[i] / 2 - 16, 310, C.dim, k) })
  f.arrow(882, 310, 1000, 310, C.blue, o, 7); f.box(1020, 250, 200, 120, { r: 18, fill: '#10233a', stroke: C.blue, alpha: o }); f.text('9F 3C 71', 1120, 312, { size: 34, mono: true, color: C.blue, alpha: o })
  const e = f.span('use3', 0.1, 0.35)
  const ask = f.k('use4', 0.2)
  f.text('How many responses can the attacker see?', W / 2, 690, { size: 38, weight: 700, color: C.gold, alpha: ask })
  f.alpha(e, () => { f.box(210, 535, 860, 120, { r: 24, fill: '#1c0f0c', stroke: C.red }); f.text('attacker', 330, 605, { size: 38, color: C.red }); f.text('raw responses to learn from: 0', 750, 605, { size: 38, weight: 700 }) })
} }

const xor: Scene = { from: 'ml4', to: 'ml4', draw(f) {
  f.head('Harder: XOR several races', f.k('ml4'))
  for (let i = 0; i < 4; i++) {
    const y = 180 + i * 110, k = f.k('ml4', 0.2 + i * 0.25), bit = nz(Math.floor(f.t * 0.9) * 7 + i * 3) > 0 ? 1 : 0
    f.box(110, y - 38, 560, 76, { r: 16, fill: C.panel, stroke: C.brand, alpha: k })
    f.alpha(k, () => { for (const [dy, col, o] of [[-14, TOP, 0], [14, BOT, 0.03]] as const) { const x = lerp(140, 640, (f.t * 0.9 + o * (i % 2 ? 1 : -1) + 1) % 1); f.path([[140, y + dy], [640, y + dy]], '#6b4e33', 4); f.glow(x, y + dy, 32, col, 0.9); f.dot(x, y + dy, 7, col) } })
    f.text(String(bit), 715, y, { size: 44, mono: true, color: C.gold, alpha: k }); f.arrow(745, y, 865, lerp(y, 345, 0.8), C.dim, k)
  }
  const k = f.k('ml4', 1.2, 0.7, back); f.box(885, 280, 130, 130, { r: 65, fill: C.panel2, stroke: C.brand, lw: 6, alpha: clamp(k) }); f.text('⊕', 950, 347, { size: 90, color: C.brand, alpha: clamp(k) })
  f.arrow(1015, 345, 1100, 345, C.dim, clamp(k)); f.text('r', 1150, 345, { size: 70, weight: 700, color: C.gold, alpha: clamp(k) })
  f.pill('no longer linear', 390, 640, C.green, { alpha: f.span('ml4', 0.4, 0.52), size: 34 }); f.pill('still breakable', 850, 640, C.red, { alpha: f.span('ml4', 0.6, 0.72), size: 34 })
} }

const recap: Scene = { from: 'recap1', to: 'recap2', draw(f) {
  if (f.t < f.at('recap2')) {
    f.head('Three things to keep', f.k('recap1'))
    const it: [string, string, string, number][] = [['Mismatch became a fingerprint', 'random, stable, not stored', C.gold, 0.06], ['The race is linear', '64 stages, 65 numbers', C.pink, 0.3], ['Every revealed answer teaches', 'keep the raw response inside', C.red, 0.66]]
    it.forEach(([a, b, col, s], i) => { const k = f.span('recap1', s, s + 0.12), y = 150 + i * 178; f.box(150 - 40 * (1 - k), y, 980, 150, { r: 26, fill: C.panel, stroke: col, lw: 5, alpha: k }); f.text(String(i + 1), 225, y + 78, { size: 80, weight: 700, color: col, alpha: k }); f.text(a, 310, y + 52, { size: 46, weight: 700, align: 'left', alpha: k }); f.text(b, 310, y + 107, { size: 34, align: 'left', color: C.dim, alpha: k }) })
  } else {
    const k = f.k('recap2', 0.1, 0.8, back); f.glow(W / 2, H / 2, 480, C.deep, 0.4)
    f.push(W / 2, 250, 0.8 + 0.2 * k, () => f.text('Your turn', 0, 0, { size: 110, weight: 700, alpha: k }))
    f.pill('Lab: arbiter PUF race', W / 2, 400, C.brand, { alpha: f.span('recap2', 0.1, 0.25), size: 42 }); f.pill('Lab: modelling attack', W / 2, 510, C.red, { alpha: f.span('recap2', 0.55, 0.7), size: 42 })
  }
} }

export const scenes: Scene[] = [hook1, hook2, title, layout, why, crp, race0, stage, run, flip, space, two, mets, oneboard, noise1, math, math34, ml, ml2, xor, fpga, fpga4, use, recap]
