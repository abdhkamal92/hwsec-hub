import { hw8, SBOX } from '../../../lib/hw'
import { back, C, clamp, easeIO, type Frame, H, lerp, type Scene, W } from '../../engine'
import { cpaRun, KEY, N_MAX, tracesNeeded, tvla } from './sim'

const hex = (v: number) => v.toString(16).toUpperCase().padStart(2, '0')
/** Repeatable hash noise in [-1, 1]. */
const nz = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1 }
const KEY16 = [0x2b, 0x7e, 0x15, 0x16, 0x28, 0xae, 0xd2, 0xa6, 0xab, 0xf7, 0x15, 0x88, 0x09, 0xcf, 0x4f, 0x3c]
const wave = (x0: number, x1: number, y: number, f: (u: number) => number, n = 160): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), y - f(i / n)])
const bump = (u: number, c: number, w: number) => Math.exp(-(((u - c) / w) ** 2))

function keyGrid(f: Frame, x: number, y: number, s: number, known: (i: number) => number) {
  KEY16.forEach((b, i) => {
    const cx = x + (i % 4) * s, cy = y + Math.floor(i / 4) * s, k = known(i)
    const shown = k > 0.5 ? hex(b) : hex(Math.floor(((nz(i * 91 + Math.floor(f.t * 12)) + 1) / 2) * 256))
    if (k > 0 && k < 1) f.glow(cx + s / 2, cy + s / 2, s, C.gold, 1 - k)
    f.box(cx + 4, cy + 4, s - 8, s - 8, { r: 12, fill: k > 0.5 ? '#3a2a10' : C.panel, stroke: k > 0.5 ? C.gold : C.line })
    f.text(shown, cx + s / 2, cy + s / 2 + 2, { mono: true, size: s * 0.36, color: k > 0.5 ? C.gold : C.dim })
  })
}

function scope(f: Frame, x: number, y: number, w: number, h: number, k = 1) {
  f.box(x, y, w, h, { r: 18, fill: '#0b1210', stroke: '#2b4a40', alpha: k })
  f.ctx.strokeStyle = '#34d39918'; f.ctx.lineWidth = 2
  for (let i = 1; i < 8; i++) { f.ctx.beginPath(); f.ctx.moveTo(x + (w * i) / 8, y + 8); f.ctx.lineTo(x + (w * i) / 8, y + h - 8); f.ctx.stroke() }
  for (let i = 1; i < 4; i++) { f.ctx.beginPath(); f.ctx.moveTo(x + 8, y + (h * i) / 4); f.ctx.lineTo(x + w - 8, y + (h * i) / 4); f.ctx.stroke() }
}

const hook1: Scene = { from: 'hook1', to: 'hook1', draw(f) {
  const z = f.k('hook1', 0.1, 0.8, back)
  f.push(300, 400, 0.85 + 0.15 * z, () => keyGrid(f, -200, -200, 100, () => 0))
  f.text('AES-128 key', 300, 150, { size: 38, color: C.dim })
  const p = f.span('hook1', 0.3, 0.55)
  f.push(860, 300, 0.7 + 0.3 * p, () => { f.glow(0, 0, 300, C.deep, 0.35 * p); f.text('2', -60, 0, { size: 230, weight: 700, color: C.brand, alpha: p }); f.text('128', 80, -90, { size: 92, weight: 700, color: C.gold, alpha: p }) })
  const n = '340,282,366,920,938,463,463,374,607,431,768,211,456', q = f.span('hook1', 0.55, 0.85)
  const s = n.slice(0, Math.floor(n.length * q))
  f.text(s.slice(0, 28), 860, 480, { size: 34, mono: true, color: C.text }); f.text(s.slice(28), 860, 528, { size: 34, mono: true, color: C.text })
  f.text('possible keys', 860, 590, { size: 34, color: C.dim, alpha: q })
} }

const hook2: Scene = { from: 'hook2', to: 'hook2', draw(f) {
  f.chip(260, 330, 250, { label: 'AES', heat: 0.4 + 0.2 * Math.sin(f.t * 8) })
  scope(f, 500, 150, 700, 260)
  const pts = wave(516, 1184, 330, (u) => { const v = u * 40 + f.t * 5; return 60 * Math.abs(Math.sin(v)) * (0.55 + 0.45 * Math.sin(v * 0.37)) + 10 * nz(Math.floor(u * 160) + Math.floor(f.t * 20)) })
  f.path(pts, C.green, 4, f.k('hook2', 0.2, 1.4))
  f.path([[385, 330], [440, 330], [440, 280], [500, 280]], C.green, 5, f.k('hook2', 0.1, 0.5))
  f.text('supply current', 850, 185, { size: 30, color: C.green })
  KEY16.forEach((b, i) => {
    const k = f.span('hook2', 0.35 + i * 0.035, 0.42 + i * 0.035)
    const x = 150 + i * 65
    f.box(x - 28, 500, 56, 70, { r: 10, fill: k > 0.5 ? '#3a2a10' : C.panel, stroke: k > 0.5 ? C.gold : C.line })
    if (k > 0 && k < 1) f.glow(x, 535, 70, C.gold, 1 - k)
    f.text(k > 0.5 ? hex(b) : '??', x, 537, { size: 30, mono: true, color: k > 0.5 ? C.gold : C.dim })
  })
  f.text('the key, one byte at a time', W / 2, 625, { size: 36, color: C.dim, alpha: f.span('hook2', 0.4, 0.55) })
} }

const title: Scene = { from: 'title', to: 'title', draw(f) {
  const k = f.k('title', 0, 0.9, back)
  f.path(wave(0, W, 520, (u) => 90 * bump(u, 0.5, 0.05) + 26 * Math.sin(u * 60 + f.t * 4) * bump(u, 0.5, 0.35)), C.deep, 5, f.k('title', 0, 1.6))
  f.glow(W / 2, 300, 460, C.deep, 0.4 * k)
  f.push(W / 2, 270, 0.8 + 0.2 * k, () => f.text('Power analysis', 0, 0, { size: 118, weight: 700, alpha: k }))
  f.text('how current gives the key away', W / 2, 375, { size: 44, color: C.brand, alpha: f.k('title', 0.8) })
} }

const history: Scene = { from: 'history', to: 'history', draw(f) {
  f.head('An old idea that never left', f.k('history'))
  const y = 360, items: [number, string, string, string][] = [[1996, 'Timing', 'Kocher', C.blue], [1999, 'DPA', 'Kocher, Jaffe, Jun', C.gold], [2004, 'CPA', 'Brier, Clavier, Olivier', C.green]]
  f.path([[140, y], [1140, y]], C.line, 8, f.k('history', 0.1, 1.6))
  items.forEach(([yr, a, b, col], i) => {
    const x = 240 + i * 400, k = f.k('history', 0.5 + i * 0.7, 0.7, back)
    f.glow(x, y, 90 * k, col, 0.5); f.dot(x, y, 18 * k, col)
    f.text(String(yr), x, y + 75, { size: 54, weight: 700, color: col, alpha: k }); f.text(a, x, y - 90, { size: 50, weight: 700, alpha: k }); f.text(b, x, y + 130, { size: 30, color: C.dim, alpha: k })
  })
  const c = f.span('history', 0.6, 0.75)
  f.box(W / 2 - 80, 560, 160, 104, { r: 14, fill: '#3a2a10', stroke: C.gold, alpha: c }); f.box(W / 2 - 58, 590, 44, 36, { r: 6, fill: C.gold, alpha: c }); f.text('smart card', W / 2 + 200, 612, { size: 32, color: C.dim, alpha: c })
} }

// ---- CMOS: the output toggles; charge flows from the supply only on 0 -> 1
const cmos: Scene = { from: 'cmos1', to: 'cmos2', draw(f) {
  const quiet = f.t >= f.at('cmos2')
  f.head('A CMOS gate draws current when it switches', f.k('cmos1'))
  const per = 2.6, tt = f.since('cmos1') - 0.8, cyc = Math.floor(tt / per), ph = (tt / per) - cyc
  // cmos1: 0,1,0,1...  cmos2: holds
  const rising = !quiet && tt > 0 && cyc % 2 === 0, falling = !quiet && tt > 0 && cyc % 2 === 1
  const v = quiet ? 1 : rising ? easeIO(clamp(ph * 2)) : falling ? 1 - easeIO(clamp(ph * 2)) : 0
  const x = 330
  f.text('VDD', x, 130, { size: 34, color: C.red }); f.path([[x - 70, 160], [x + 70, 160]], C.red, 6)
  const on = '#34d399', off = '#5b4632'
  f.path([[x, 160], [x, 215]], C.dim, 5); f.box(x - 45, 215, 90, 90, { r: 12, fill: C.panel, stroke: v > 0.5 || rising ? on : off, lw: 5 }); f.text('PMOS', x - 110, 260, { size: 30, color: C.dim })
  f.path([[x, 305], [x, 420]], C.dim, 5); f.box(x - 45, 420, 90, 90, { r: 12, fill: C.panel, stroke: v < 0.5 && !rising ? on : off, lw: 5 }); f.text('NMOS', x - 110, 465, { size: 30, color: C.dim })
  f.path([[x, 510], [x, 570]], C.dim, 5); f.path([[x - 50, 570], [x + 50, 570]], C.dim, 6)
  f.path([[x, 362], [560, 362], [560, 420]], C.dim, 5)
  // load capacitor fills with charge
  f.box(505, 420, 110, 130, { r: 12, fill: C.panel, stroke: C.brand, lw: 5 }); f.box(511, 426 + 118 * (1 - v), 98, 118 * v, { r: 8, fill: C.deep }); f.text('load', 560, 590, { size: 30, color: C.dim })
  f.text(v > 0.5 ? '1' : '0', 560, 325, { size: 52, mono: true, color: v > 0.5 ? C.gold : C.dim })
  if ((rising || falling) && ph < 0.55) for (let i = 0; i < 9; i++) {
    const q = ph * 2.2 - i * 0.09; if (q < 0 || q > 1) continue
    const [px, py] = f.along(rising ? [[x, 160], [x, 362], [560, 362], [560, 440]] : [[560, 440], [560, 362], [x, 362], [x, 565]], q)
    f.glow(px, py, 26, C.gold, 0.8); f.dot(px, py, 7, C.gold)
  }
  // supply current plot
  scope(f, 720, 190, 480, 260); f.text('supply current', 960, 225, { size: 30, color: C.green })
  const win = 7.5
  f.path(wave(736, 1184, 425, (u) => {
    const s = tt - win * (1 - u), c = Math.floor(s / per), q = s / per - c
    if (s < 0 || f.at('cmos1') + 0.8 + s >= f.at('cmos2')) return 3
    return 3 + (c % 2 === 0 ? 150 * bump(q, 0.2, 0.09) : 14 * bump(q, 0.2, 0.09))
  }, 260), C.green, 4)
  f.pill('0 → 1 : charge from the supply', 960, 520, C.gold, { alpha: f.k('cmos1', 1.2) * (quiet ? 0.35 : 1) })
  f.pill('no change : almost no current', 960, 595, C.blue, { alpha: f.k('cmos2', 0.2) })
} }

function bits(f: Frame, v: number, x: number, y: number, col: (i: number) => string, s = 74) {
  for (let i = 0; i < 8; i++) { const b = (v >> (7 - i)) & 1, c = col(i); f.box(x + i * (s + 8), y, s, s, { r: 12, fill: b ? '#3a2a10' : C.panel, stroke: c, lw: 4 }); f.text(String(b), x + i * (s + 8) + s / 2, y + s / 2 + 2, { size: 42, mono: true, color: b ? C.gold : C.dim }) }
}
const register: Scene = { from: 'reg1', to: 'reg2', draw(f) {
  const x = 160
  if (f.t < f.at('reg2')) {
    f.head('One register, eight bits', f.k('reg1'))
    const a = f.span('reg1', 0.32, 0.42), b = f.span('reg1', 0.7, 0.8), old = 0b01100101
    const now = b > 0.5 ? (old ^ 0b00010010) ^ 0xff : a > 0.5 ? old ^ 0b00010010 : old, mask = b > 0 ? 0xff : a > 0 ? 0b00010010 : 0
    bits(f, now, x, 200, (i) => ((mask >> (7 - i)) & 1 ? C.red : C.line))
    const pulse = b > 0 ? 8 * b : 2 * a
    for (let i = 0; i < 8; i++) if ((mask >> (7 - i)) & 1) f.glow(x + i * 82 + 37, 237, 70, C.red, 0.7 * (b > 0 ? b : a))
    f.text(b > 0.5 ? '8 bits changed' : a > 0.5 ? '2 bits changed' : 'before the clock edge', x + 324, 340, { size: 40, color: mask ? C.red : C.dim })
    // current bar
    f.box(960, 150, 130, 440, { r: 18, fill: C.panel, stroke: C.line }); f.box(968, 582 - 424 * (pulse / 8.6), 114, 424 * (pulse / 8.6), { r: 12, fill: b > 0 ? C.red : C.green })
    f.text('current', 1025, 630, { size: 34, color: C.dim })
    scope(f, x, 410, 648, 190)
    f.path(wave(x + 16, x + 632, 580, (u) => 6 + 36 * a * bump(u, 0.35, 0.025) + 140 * b * bump(u, 0.75, 0.025), 300), C.green, 4)
  } else {
    f.head('Two ways to predict the current', f.k('reg2'))
    const h = f.k('reg2', 0.2), d = f.span('reg2', 0.38, 0.48), v = 0b10110010, o = 0b10010111
    bits(f, v, x, 160, (i) => ((v >> (7 - i)) & 1 ? C.gold : C.line)); f.text('Hamming weight', 1020, 180, { size: 38, color: C.gold, alpha: h }); f.text('= 4 ones', 1020, 225, { size: 34, color: C.text, alpha: h })
    f.alpha(d, () => {
      bits(f, o, x, 330, (i) => (((v ^ o) >> (7 - i)) & 1 ? C.red : C.line)); bits(f, v, x, 460, (i) => (((v ^ o) >> (7 - i)) & 1 ? C.red : C.line))
      f.text('old', x - 50, 367, { size: 30, color: C.dim }); f.text('new', x - 50, 497, { size: 30, color: C.dim })
      for (let i = 0; i < 8; i++) if (((v ^ o) >> (7 - i)) & 1) f.arrow(x + i * 82 + 37, 408, x + i * 82 + 37, 440, C.red, d, 5)
      f.text('Hamming distance', 1020, 415, { size: 38, color: C.red }); f.text('= 3 changed', 1020, 460, { size: 34 })
    })
    f.pill('leakage model', W / 2, 625, C.brand, { alpha: f.span('reg2', 0.72, 0.82), size: 36 })
  }
} }

const OPS = ['S', 'M', 'S', 'S', 'M', 'S', 'M'], BITS: [number, number, string][] = [[0, 2, '1'], [2, 3, '0'], [3, 5, '1'], [5, 7, '1']]
const spa: Scene = { from: 'spa1', to: 'spa4', draw(f) {
  const ladder = f.t >= f.at('spa4')
  f.head(ladder ? 'Fix: the same steps for every bit' : 'Read the program from one trace', f.k(ladder ? 'spa4' : 'spa1'), ladder ? C.green : C.text)
  scope(f, 70, 130, 1140, 280)
  const n = ladder ? 8 : 7
  const op = (i: number) => (ladder ? (i % 2 ? 'S' : 'M') : OPS[i])
  const k = ladder ? f.k('spa4', 0.1, 1.5) : f.span('spa1', 0.1, 0.9)
  const pts = wave(90, 1190, 390, (u) => {
    const i = Math.min(n - 1, Math.floor(u * n)), q = u * n - i, m = op(i) === 'M'
    const env = clamp(Math.min(q, 1 - q) * 9)
    return 18 + env * (m ? 185 : 105) + env * 14 * Math.sin(u * 420) + 6 * nz(Math.floor(u * 520))
  }, 520)
  f.path(pts, C.green, 3, k)
  const w = 1100 / n
  const lab = ladder ? f.k('spa4', 0.8) : f.span('spa2', 0.35, 0.5)
  for (let i = 0; i < n; i++) f.alpha(lab, () => f.pill(op(i) === 'S' ? 'square' : 'multiply', 90 + w * (i + 0.5), 455, op(i) === 'S' ? C.blue : C.gold, { size: 25 }))
  if (!ladder) BITS.forEach(([a, b, v], i) => {
    const q = f.span('spa3', 0.55 + i * 0.1, 0.63 + i * 0.1), x0 = 90 + w * a + 8, x1 = 90 + w * b - 8
    f.box(x0, 505, x1 - x0, 120, { r: 16, fill: '#3a2a10', stroke: C.gold, alpha: q }); f.text(v, (x0 + x1) / 2, 567, { size: 78, weight: 700, mono: true, color: C.gold, alpha: q })
  })
  else {
    for (let i = 0; i < 4; i++) f.text('?', 90 + w * (2 * i + 1), 567, { size: 78, weight: 700, color: C.dim, alpha: f.k('spa4', 1.4) })
    f.text('Montgomery ladder', W / 2, 660, { size: 36, color: C.green, alpha: f.k('spa4', 1) })
  }
  if (!ladder) f.text('1 = square + multiply     0 = square only', W / 2, 670, { size: 32, color: C.dim, alpha: f.span('spa2', 0.4, 0.55) })
} }

const buried: Scene = { from: 'dpa1', to: 'dpa1', draw(f) {
  f.head('The difference is there, but tiny', f.k('dpa1'))
  scope(f, 70, 140, 1140, 420)
  const n = f.span('dpa1', 0.45, 0.65), base = (u: number) => 130 + 70 * Math.sin(u * 38) * (0.6 + 0.4 * Math.sin(u * 9))
  const tr = (hi: number, seed: number) => wave(90, 1190, 500, (u) => base(u) + hi * 34 * bump(u, 0.55, 0.018) + 34 * n * nz(Math.floor(u * 420) + seed + Math.floor(f.t * 9) * 1000), 420)
  f.path(tr(0, 1), C.blue, 3, f.k('dpa1', 0.1, 1.2)); f.path(tr(1, 700), C.gold, 3, f.k('dpa1', 0.3, 1.2))
  const x = 90 + 1100 * 0.55
  f.alpha(f.k('dpa1', 1.2) * (1 - n * 0.6), () => { f.box(x - 60, 180, 120, 330, { r: 16, stroke: C.red, lw: 5 }) })
  f.pill('byte value A', 330, 625, C.blue, { alpha: f.k('dpa1', 0.5) }); f.pill('byte value B', 640, 625, C.gold, { alpha: f.k('dpa1', 0.7) }); f.pill('+ noise', 950, 625, C.red, { alpha: n })
} }

const divide: Scene = { from: 'dpa2', to: 'dpa3', draw(f) {
  f.head('Divide and conquer', f.k('dpa2'))
  const k = f.span('dpa2', 0.45, 0.7)
  for (let i = 0; i < 16; i++) {
    const gx = lerp(0, 14, k), w = 1080 / 16 - 2, x = 100 + i * (1080 / 16) + (i - 7.5) * gx * 0.35, hot = i === 0 ? f.span('dpa2', 0.75, 0.9) : 0
    if (hot) f.glow(x + w / 2, 235, 110, C.gold, 0.6 * hot)
    f.box(x, 190 - 26 * hot, w, 90, { r: lerp(2, 12, k), fill: hot ? '#3a2a10' : C.panel2, stroke: hot ? C.gold : C.deep }); f.text(k > 0.5 ? '8' : '', x + w / 2, 237 - 26 * hot, { size: 32, mono: true, color: hot ? C.gold : C.dim })
  }
  f.text('128 bits', W / 2, 330, { size: 38, color: C.dim, alpha: 1 - k }); f.text('16 bytes of 8 bits', W / 2, 330, { size: 38, color: C.dim, alpha: k })
  const a = f.span('dpa3', 0.05, 0.2), b = f.span('dpa3', 0.3, 0.42), c = f.span('dpa3', 0.5, 0.65), d = f.span('dpa3', 0.8, 0.92)
  f.text('256', 300, 455, { size: 96, weight: 700, color: C.gold, alpha: a }); f.text('guesses per byte', 300, 525, { size: 32, color: C.dim, alpha: a })
  f.text('× 16', 590, 455, { size: 82, weight: 700, alpha: b }); f.text('bytes', 590, 525, { size: 32, color: C.dim, alpha: b })
  f.text('= 4096', 920, 455, { size: 104, weight: 700, color: C.green, alpha: c }); f.text('guesses in total', 920, 525, { size: 32, color: C.dim, alpha: c })
  f.alpha(d, () => { f.text('instead of 2¹²⁸', W / 2, 630, { size: 48, color: C.red }) })
} }

// ---- the five steps share a left rail
const STEPS = ['Record traces', 'Pick a value', 'Predict', 'Correlate', 'Take the peak']
function rail(f: Frame, n: number) {
  STEPS.forEach((s, i) => {
    const on = i === n, y = 150 + i * 108
    f.box(40, y, 300, 88, { r: 18, fill: on ? '#3a2a10' : C.panel, stroke: on ? C.gold : i < n ? C.green : C.line, lw: on ? 5 : 3 })
    f.text(i < n ? '✓' : String(i + 1), 78, y + 46, { size: 36, weight: 700, color: on ? C.gold : i < n ? C.green : C.dim }); f.text(s, 112, y + 46, { size: 29, align: 'left', color: on ? C.text : C.dim })
  })
}
const step1: Scene = { from: 's1', to: 's1', draw(f) {
  f.head('CPA: correlation power analysis', f.k('s1')); rail(f, 0)
  const s = f.since('s1')
  f.chip(660, 360, 210, { label: 'AES', heat: 0.5 })
  for (let i = 0; i < 2; i++) { const v = s * 0.6 + i / 2, q = v % 1, x = 370 + 150 * q; f.box(x, 336, 72, 48, { r: 10, fill: '#10233a', stroke: C.blue, alpha: Math.sin(q * Math.PI) }); f.text(hex(Math.floor((nz(i * 17 + Math.floor(v) * 31) + 1) * 127)), x + 36, 361, { size: 26, mono: true, color: C.blue, alpha: Math.sin(q * Math.PI) }) }
  f.text('known plaintexts', 510, 540, { size: 30, color: C.blue, alpha: f.k('s1', 0.5) })
  for (let i = 0; i < 7; i++) {
    const k = f.k('s1', 1 + i * 0.45, 0.8), y = 185 + i * 66
    f.path(wave(830, 1210, y + 20, (u) => 34 * Math.abs(Math.sin(u * 24 + i * 0.05)) * (0.6 + 0.4 * nz(i * 7 + Math.floor(u * 6))) + 5 * nz(i * 300 + Math.floor(u * 90)), 90), C.green, 3, k)
  }
  f.text('one trace each', 1020, 660, { size: 30, color: C.green, alpha: f.k('s1', 1.5) })
} }

const PT = 0x53, X = PT ^ KEY, V = SBOX[X]
const step2: Scene = { from: 's2a', to: 's2c', draw(f) {
  f.head('Choose something the key touches', f.k('s2a')); rail(f, 1)
  const a = f.k('s2a', 0.3), b = f.span('s2b', 0.05, 0.25), c = f.span('s2b', 0.35, 0.5), d = f.span('s2b', 0.65, 0.85), y = 300
  f.box(400, y - 60, 130, 120, { r: 18, fill: '#10233a', stroke: C.blue, alpha: a }); f.text(hex(PT), 465, y + 2, { size: 54, mono: true, color: C.blue, alpha: a }); f.text('plaintext', 465, y + 95, { size: 28, color: C.dim, alpha: a })
  f.arrow(530, y, 600, y, C.dim, a)
  f.dot(645, y, 36, C.panel2); f.box(609, y - 36, 72, 72, { r: 36, stroke: C.brand, lw: 4, alpha: a }); f.text('⊕', 645, y + 1, { size: 50, color: C.brand, alpha: a })
  f.box(580, 130, 130, 90, { r: 16, fill: '#3a2a10', stroke: C.gold, alpha: a }); f.text(f.t < f.at('s2b') ? 'k ?' : hex(KEY), 645, 176, { size: 44, mono: true, color: C.gold, alpha: a }); f.arrow(645, 220, 645, 252, C.gold, a)
  f.arrow(685, y, 775, y, C.dim, a); f.text(hex(X), 730, y - 34, { size: 30, mono: true, color: C.text, alpha: b })
  f.box(790, y - 80, 180, 160, { r: 20, fill: C.panel2, stroke: C.brand, lw: 5, alpha: a })
  for (let i = 0; i < 25; i++) f.box(812 + (i % 5) * 28, y - 58 + Math.floor(i / 5) * 24, 23, 19, { r: 4, fill: Math.floor(f.t * 8) % 25 === (i * 7) % 25 ? C.gold : '#4a3420', alpha: a })
  f.text('S-box', 880, y + 110, { size: 34, color: C.brand, alpha: a })
  f.arrow(970, y, 1045, y, C.dim, a)
  if (c > 0) f.glow(1130, y, 130, C.gold, 0.5 * c)
  f.box(1060, y - 60, 140, 120, { r: 18, fill: c > 0 ? '#3a2a10' : C.panel, stroke: c > 0 ? C.gold : C.line, alpha: a }); f.text(c > 0.3 ? hex(V) : 'v', 1130, y + 2, { size: 54, mono: true, color: C.gold, alpha: a })
  const w = f.k('s2c', 0.3), wrong = SBOX[X ^ 2]
  // One wrong guess bit: compare the two real S-box outputs.
  f.alpha(w, () => {
    for (const [v, y0, l, col] of [[V, 470, 'right guess', C.green], [wrong, 575, 'one bit wrong', C.red]] as const) {
      f.text(l, 500, y0 + 34, { size: 32, color: col, alpha: y0 > 500 ? f.span('s2c', 0.4, 0.5) : 1 })
      for (let i = 0; i < 8; i++) { const on = (v >> (7 - i)) & 1, diff = y0 > 500 && ((v ^ V) >> (7 - i)) & 1, k = y0 > 500 ? f.span('s2c', 0.42 + i * 0.02, 0.5 + i * 0.02) : 1; f.box(650 + i * 70, y0, 60, 62, { r: 10, fill: diff ? '#3b1414' : C.panel, stroke: diff ? C.red : C.line, lw: diff ? 5 : 3, alpha: k }); f.text(String(on), 680 + i * 70, y0 + 33, { size: 34, mono: true, color: diff ? C.red : C.dim, alpha: k }) }
    }
  })
  f.alpha(d * (1 - w), () => {
    for (let i = 0; i < 8; i++) { const on = (V >> (7 - i)) & 1; f.box(520 + i * 74, 500, 64, 64, { r: 10, fill: on ? '#3a2a10' : C.panel, stroke: on ? C.gold : C.line }); f.text(String(on), 552 + i * 74, 534, { size: 36, mono: true, color: on ? C.gold : C.dim }) }
    f.text(`Hamming weight = ${hw8(V)}`, 815, 615, { size: 40, color: C.green })
  })
} }

const step3: Scene = { from: 's3', to: 's3', draw(f) {
  f.head('Predict the current for every guess', f.k('s3')); rail(f, 2)
  const { p } = cpaRun(), gs = [0x00, 0x01, 0x02, KEY, 0xfe, 0xff], k = f.k('s3', 0.2)
  f.text('guess', 450, 165, { size: 30, color: C.dim, alpha: k })
  for (let j = 0; j < 7; j++) f.text(`T${j + 1}`, 600 + j * 92, 165, { size: 30, color: C.green, alpha: k })
  gs.forEach((g, i) => {
    const y = 225 + i * 74 + (i > 2 ? 22 : 0), r = f.span('s3', 0.08 + i * 0.07, 0.2 + i * 0.07)
    f.box(395, y - 28, 110, 56, { r: 12, fill: C.panel, stroke: C.brand, alpha: r }); f.text(hex(g), 450, y + 1, { size: 34, mono: true, color: C.brand, alpha: r })
    for (let j = 0; j < 7; j++) {
      const h = hw8(SBOX[p[j] ^ g]), q = clamp(r * 7 - j * 0.8)
      f.box(558 + j * 92, y - 28, 84, 56, { r: 10, fill: `rgba(251,191,36,${0.06 + h * 0.085})`, alpha: q }); f.text(String(h), 600 + j * 92, y + 1, { size: 34, mono: true, color: h > 5 ? '#120c07' : C.text, alpha: q })
    }
  })
  f.text('⋮', 450, 408, { size: 34, color: C.dim, alpha: k })
  f.text('Hamming weight of S-box(plaintext ⊕ guess)', 800, 690, { size: 30, color: C.dim, alpha: f.span('s3', 0.3, 0.45) })
} }

function scatter(f: Frame, x: number, y: number, w: number, h: number, g: number, k: number, col: string) {
  const { p, leak } = cpaRun()
  f.box(x, y, w, h, { r: 18, fill: C.panel, stroke: C.line })
  const X = (v: number) => x + 30 + (v / 8) * (w - 60), Y = (v: number) => y + h - 30 - ((v + 3) / 14) * (h - 60), n = Math.floor(260 * k)
  let sx = 0, sy = 0, sxx = 0, sxy = 0
  for (let i = 0; i < N_MAX; i++) { const a = hw8(SBOX[p[i] ^ g]); sx += a; sy += leak[i]; sxx += a * a; sxy += a * leak[i]; if (i < n) f.dot(X(a + nz(i) * 0.28), Y(clamp(leak[i], -2.8, 10.8)), 5, col, 0.6) }
  const m = (N_MAX * sxy - sx * sy) / (N_MAX * sxx - sx * sx), b = (sy - m * sx) / N_MAX
  f.path([[X(0.3), Y(b + m * 0.3)], [X(7.7), Y(b + m * 7.7)]], C.text, 5, clamp(k * 2 - 1))
}
const step4: Scene = { from: 's4a', to: 's4b', draw(f) {
  f.head('Does the prediction match reality?', f.k('s4a')); rail(f, 3)
  const a = f.span('s4a', 0.2, 1), r = cpaRun().rho[60], b = f.span('s4b', 0.05, 0.25), c = f.span('s4b', 0.45, 0.65)
  f.alpha(f.k('s4a', 0.2), () => {
    scatter(f, 380, 160, 400, 380, 0x91, a, C.red); scatter(f, 810, 160, 400, 380, KEY, a, C.green)
    f.text('predicted →', 580, 565, { size: 28, color: C.dim }); f.text('predicted →', 1010, 565, { size: 28, color: C.dim })
  })
  f.text('wrong guess', 580, 615, { size: 36, color: C.red, alpha: b }); f.text(`ρ = ${r[0x91].toFixed(2)}`, 580, 662, { size: 34, mono: true, alpha: b })
  f.text('right guess', 1010, 615, { size: 36, color: C.green, alpha: c }); f.text(`ρ = ${r[KEY].toFixed(2)}`, 1010, 662, { size: 34, mono: true, alpha: c })
  f.box(810, 160, 400, 380, { r: 18, stroke: C.green, lw: 6, alpha: c })
} }

/** Correlation of all 256 guesses at (fractional) checkpoint c. */
function bars(f: Frame, c: number, x: number, y: number, w: number, h: number, mark: number) {
  const { rho } = cpaRun(), i = Math.min(59, Math.floor(c)), u = Math.min(1, c - i), sc = h / 0.95
  f.path([[x, y], [x + w, y]], C.line, 4)
  for (let g = 0; g < 256; g++) {
    const v = lerp(rho[i][g], rho[i + 1][g], u), me = g === KEY, bw = w / 256
    if (me) continue
    f.ctx.fillStyle = C.deep; f.ctx.fillRect(x + g * bw, y - v * sc, bw - 1, v * sc)
  }
  const v = lerp(rho[i][KEY], rho[i + 1][KEY], u), kx = x + (KEY + 0.5) * (w / 256)
  f.glow(kx, y - v * sc, 90, C.green, 0.7 * mark); f.box(kx - lerp(2, 5, mark), y - v * sc, lerp(4, 10, mark), v * sc, { r: 3, fill: mark > 0.1 ? C.green : C.deep })
  return [kx, y - v * sc] as const
}
const step5: Scene = { from: 's5', to: 's5', draw(f) {
  f.head('The highest peak wins', f.k('s5')); rail(f, 4)
  const m = f.span('s5', 0.4, 0.6), [x, y] = bars(f, 60 * 0.9, 380, 600, 830, 420, m)
  f.pill(`key byte = ${hex(KEY)}`, x + 170, y - 10, C.green, { alpha: m, size: 38, mono: true })
  f.text('256 guesses', 795, 645, { size: 32, color: C.dim, alpha: f.k('s5', 0.2) }); f.text('|ρ|', 420, 170, { size: 36, color: C.dim, alpha: f.k('s5', 0.2) })
} }

const live: Scene = { from: 'live1', to: 'live4', draw(f) {
  const r = cpaRun()
  // trace count follows the story: few, growing, all
  const c = f.t < f.at('live3') ? 4 + 14 * f.span('live2', 0, 1) : f.t < f.at('live4') ? 18 + 36 * f.span('live3', 0, 1, (k) => k) : 54 + 6 * f.span('live4', 0, 0.2)
  const i = Math.min(59, Math.floor(c)), n = Math.round(lerp(r.checkpoints[i], r.checkpoints[i + 1], c - i)), mark = f.span('live3', 0.6, 0.9)
  f.text(`${n} traces`, 90, 78, { size: 64, weight: 700, align: 'left', color: C.gold, mono: false }); f.text('computed live', 1190, 78, { size: 32, align: 'right', color: C.green }); f.dot(960, 78, 9, C.green, 0.5 + 0.5 * Math.sin(f.t * 6))
  const [x, y] = bars(f, c, 90, 610, 1100, 440, mark)
  f.text('0x00', 90, 650, { size: 30, mono: true, color: C.dim, align: 'left' }); f.text('key guess', W / 2, 650, { size: 32, color: C.dim }); f.text('0xFF', 1190, 650, { size: 30, mono: true, color: C.dim, align: 'right' })
  const q = f.span('live4', 0.1, 0.25)
  if (q > 0) {
    f.pill(`0x${hex(KEY)}   ρ = ${r.best.toFixed(2)}`, x + 230, y - 6, C.green, { alpha: q, size: 40, mono: true })
    const ry = 610 - (r.rival * 440) / 0.95
    f.path([[90, ry], [1190, ry]], C.red, 3, f.span('live4', 0.3, 0.5), { dash: [12, 10] }); f.text(`best wrong guess  ρ = ${r.rival.toFixed(2)}`, 1180, ry - 30, { size: 32, align: 'right', color: C.red, alpha: f.span('live4', 0.35, 0.5) })
  }
} }
const live5: Scene = { from: 'live5', to: 'live5', draw(f) {
  f.head('Sixteen small attacks, one key', f.k('live5'))
  keyGrid(f, W / 2 - 260, 130, 130, (i) => (i === 0 ? 1 : f.span('live5', 0.1 + i * 0.04, 0.17 + i * 0.04)))
  f.glow(W / 2, 390, 420, C.gold, 0.35 * f.span('live5', 0.75, 0.9))
} }

const noise: Scene = { from: 'noise1', to: 'noise3', draw(f) {
  if (f.t < f.at('noise2')) {
    f.head('Hide the signal in noise?', f.k('noise1')); scope(f, 120, 150, 1040, 400)
    const n = 14 + 90 * f.span('noise1', 0.15, 0.6)
    f.path(wave(140, 1140, 380, (u) => 90 * bump(u, 0.5, 0.03) + n * nz(Math.floor(u * 300) + Math.floor(f.t * 14) * 400), 300), C.green, 3)
    f.text('Not exactly.', W / 2, 630, { size: 56, weight: 700, color: C.red, alpha: f.span('noise1', 0.65, 0.8) })
    return
  }
  const last = f.t >= f.at('noise3')
  f.head(last ? 'Noise buys time, not safety' : 'The price of a smaller correlation', f.k(last ? 'noise3' : 'noise2'), last ? C.gold : C.text)
  const X = (r: number) => 150 + ((r - 0.08) / 0.55) * 640, Y = (v: number) => 590 - (v / 1100) * 430, k = f.span('noise2', 0.02, 0.3)
  f.path([[150, 150], [150, 590], [800, 590]], C.dim, 4)
  const pts: [number, number][] = Array.from({ length: 80 }, (_, i) => { const r = 0.62 - (i / 79) * 0.46; return [X(r), Y(tracesNeeded(r))] })
  f.path(pts, C.gold, 6, k); f.text('correlation ρ', 480, 640, { size: 32, color: C.dim }); f.text('traces needed', 180, 130, { size: 32, color: C.dim, align: 'left' })
  const mv = f.span('noise2', 0.5, 0.8), r = lerp(0.4, 0.2, mv), py = Y(tracesNeeded(r)), on = f.span('noise2', 0.35, 0.45)
  f.alpha(on, () => { f.glow(X(r), py, 70, C.green, 0.8); f.dot(X(r), py, 13, C.green); f.path([[X(r), py], [X(r), 590]], C.green, 3, 1, { dash: [8, 8] }) })
  f.alpha(on, () => {
    f.box(870, 190, 330, 150, { r: 20, fill: C.panel, stroke: C.line }); f.text(`ρ = ${r.toFixed(2)}`, 1035, 232, { size: 40, mono: true, color: C.green }); f.text(`≈ ${Math.round(tracesNeeded(r) / 10) * 10} traces`, 1035, 292, { size: 40, weight: 700, color: C.gold })
  })
  f.text('n ∝ 1 / ρ²', 1035, 420, { size: 60, weight: 700, alpha: f.span('noise2', 0.05, 0.2) }); f.text('half the ρ, four times the work', 1025, 490, { size: 27, color: C.dim, alpha: mv })
  f.pill('the information is still there', 1010, 645, C.red, { alpha: f.span('noise3', 0.5, 0.7), size: 28 })
} }

const em: Scene = { from: 'em', to: 'em', draw(f) {
  f.head('Listen without touching: EM analysis', f.k('em'))
  f.push(520, 440, 1, () => { f.chip(0, 0, 360, {}); f.box(-85, -85, 84, 84, { r: 8, stroke: C.red, lw: 5 }); f.glow(-43, -43, 120, C.red, 0.35 + 0.2 * Math.sin(f.t * 7)) })
  for (let i = 0; i < 4; i++) { const q = (f.t * 0.7 + i / 4) % 1; f.box(477 - 150 * q, 397 - 150 * q, 300 * q, 300 * q, { r: 150 * q, stroke: C.gold, lw: 4, alpha: (1 - q) * 0.7 }) }
  const px = lerp(900, 477, f.span('em', 0.3, 0.6)), py = lerp(130, 372, f.span('em', 0.3, 0.6))
  f.path([[px + 210, py - 210], [px + 24, py - 24]], '#c9b79f', 16); f.box(px - 34, py - 34, 68, 68, { r: 34, stroke: C.teal, lw: 9 })
  scope(f, 830, 330, 380, 220, f.span('em', 0.5, 0.65)); f.path(wave(846, 1194, 500, (u) => 110 * Math.abs(Math.sin(u * 20 + f.t * 4)) * (0.5 + 0.5 * Math.sin(u * 7 + f.t)), 120), C.teal, 4, f.span('em', 0.6, 0.8))
  f.text('crypto core only', 1020, 600, { size: 36, color: C.teal, alpha: f.span('em', 0.65, 0.8) })
} }

const fpga: Scene = { from: 'fpga', to: 'fpga', draw(f) {
  f.head('A sensor made of ordinary logic', f.k('fpga'))
  f.box(70, 150, 640, 480, { r: 24, fill: C.panel, stroke: C.line })
  for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) f.box(92 + i * 50, 170 + j * 50, 38, 38, { r: 6, fill: '#2a1d12' })
  const act = 0.5 + 0.5 * Math.sin(f.t * 2.2)
  f.glow(260, 420, 200, C.red, 0.5 * act); f.box(140, 320, 240, 200, { r: 16, fill: '#3b1414', stroke: C.red, lw: 5 }); f.text('AES core', 260, 420, { size: 38, color: C.red })
  // ring oscillator: speed drops with activity
  const cx = 555, cy = 330, R = 92
  for (let i = 0; i < 3; i++) { const a = i * 2.094 - 1.57; f.push(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 1, () => { const g = f.ctx; g.fillStyle = '#16302a'; g.strokeStyle = C.teal; g.lineWidth = 5; g.beginPath(); g.moveTo(-24, -26); g.lineTo(26, 0); g.lineTo(-24, 26); g.closePath(); g.fill(); g.stroke() }, a + 1.57) }
  const phase = f.t * 5 + 1.1 * Math.cos(f.t * 2.2); f.glow(cx + Math.cos(phase) * R, cy + Math.sin(phase) * R, 40, C.teal, 1); f.text('ring oscillator', cx, 500, { size: 32, color: C.teal })
  scope(f, 770, 170, 440, 200); f.text('supply voltage', 990, 200, { size: 28, color: C.red }); f.path(wave(786, 1194, 330, (u) => 60 - 60 * (0.5 + 0.5 * Math.sin((f.t - (1 - u) * 6) * 2.2)), 120), C.red, 5)
  scope(f, 770, 410, 440, 200); f.text('oscillator count', 990, 440, { size: 28, color: C.teal }); f.path(wave(786, 1194, 575, (u) => Math.round((60 - 60 * (0.5 + 0.5 * Math.sin((f.t - (1 - u) * 6) * 2.2))) / 12) * 12, 120), C.teal, 5, f.span('fpga', 0.3, 0.5))
  f.text('no oscilloscope needed', W / 2 + 350, 660, { size: 34, color: C.gold, alpha: f.span('fpga', 0.75, 0.88) })
} }

const templ: Scene = { from: 'templ', to: 'templ', draw(f) {
  f.head('Template attack: learn first, then strike', f.k('templ'))
  const a = f.k('templ', 0.2), b = f.span('templ', 0.38, 0.52)
  f.box(60, 140, 560, 400, { r: 24, fill: C.panel, stroke: C.blue, alpha: a }); f.text('1  Profile', 340, 185, { size: 40, color: C.blue, alpha: a }); f.alpha(a, () => f.chip(190, 370, 170, { color: C.blue, label: 'mine' }))
  for (let i = 0; i < 4; i++) f.path(wave(330, 590, 270 + i * 72, (u) => 46 * bump(u, 0.22 + i * 0.17, 0.12), 60), [C.gold, C.green, C.pink, C.teal][i], 5, f.k('templ', 0.8 + i * 0.35, 0.8))
  f.arrow(630, 340, 670, 340, C.dim, b, 7)
  f.box(690, 140, 530, 400, { r: 24, fill: C.panel, stroke: C.red, alpha: b }); f.text('2  Attack', 955, 185, { size: 40, color: C.red, alpha: b }); f.alpha(b, () => f.chip(830, 370, 170, { color: C.red, label: 'target' }))
  f.path(wave(940, 1190, 390, (u) => 80 * bump(u, 0.56, 0.12) + 9 * nz(Math.floor(u * 60) + Math.floor(f.t * 9) * 60), 60), C.pink, 5, b); f.text('match!', 1070, 450, { size: 38, color: C.pink, alpha: f.span('templ', 0.55, 0.65) })
  const c = f.span('templ', 0.68, 0.8)
  f.text('With 20 traces:', 160, 615, { size: 34, color: C.dim, align: 'left', alpha: c }); f.pill('templates 98 %', 660, 615, C.green, { alpha: c, size: 34 }); f.pill('CPA 58 %', 1010, 615, C.gold, { alpha: c, size: 34 }); f.text('success rate, book Lab 2.6 (simulated)', W / 2, 680, { size: 26, color: C.dim, alpha: c })
} }

const tv: Scene = { from: 'tvla1', to: 'tvla3', draw(f) {
  f.head('TVLA: does my chip leak?', f.k('tvla1'))
  const { a, b } = tvla(), X = (i: number) => 130 + (i / 55) * 1020, Y = (v: number) => 380 - v * 23
  f.box(100, 130, 1080, 480, { r: 20, fill: C.panel, stroke: C.line })
  const th = f.span('tvla2', 0.55, 0.68), ask = f.k('tvla1', 0.3) * (1 - f.k('tvla2', 0, 0.4))
  f.alpha(ask, () => { f.chip(430, 370, 230, { heat: 0.35 + 0.25 * Math.sin(f.t * 4) }); f.text('?', 720, 370, { size: 220, weight: 700, color: C.gold }); f.text('test vector leakage assessment', W / 2, 560, { size: 38, color: C.dim }) })
  f.box(102, Y(4.5), 1076, Y(-4.5) - Y(4.5), { r: 0, fill: '#34d3991a', alpha: th }); for (const v of [4.5, -4.5]) f.path([[102, Y(v)], [1178, Y(v)]], C.green, 4, th, { dash: [14, 10] })
  f.text('±4.5', 150, Y(4.5) - 28, { size: 32, color: C.green, alpha: th })
  f.path(b.map((v, i) => [X(i), Y(v)]), C.blue, 4, f.span('tvla2', 0.1, 0.5)); f.path(a.map((v, i) => [X(i), Y(v)]), C.red, 5, f.span('tvla2', 0.2, 0.75))
  const hot = f.span('tvla2', 0.75, 0.88), py = Y(a[24]); f.glow(X(24), py, 90, C.red, hot); f.pill('leak', X(24) + 110, py, C.red, { alpha: hot, size: 34 })
  f.text('fixed input', 330, 575, { size: 32, color: C.gold, alpha: f.k('tvla2', 0.2) }); f.text('vs', 460, 575, { size: 30, color: C.dim, alpha: f.k('tvla2', 0.5) }); f.text('random inputs', 610, 575, { size: 32, color: C.gold, alpha: f.k('tvla2', 0.8) })
  const q = f.span('tvla3', 0.1, 0.3); f.pill('says: there is a leak', 390, 665, C.green, { alpha: q, size: 32 }); f.pill('does not say: here is the key', 880, 665, C.red, { alpha: f.span('tvla3', 0.45, 0.6), size: 32 })
} }

const hiding: Scene = { from: 'def1', to: 'def1', draw(f) {
  f.head('Defence 1: hiding', f.k('def1'), C.blue)
  const a = f.span('def1', 0.25, 0.45), b = f.span('def1', 0.45, 0.65)
  scope(f, 90, 150, 520, 330); f.text('smaller signal', 350, 530, { size: 38, color: C.blue, alpha: a }); f.path(wave(110, 590, 430, (u) => 190 * (1 - 0.72 * a) * bump(u, 0.5, 0.05) + 9 * nz(Math.floor(u * 150)), 150), C.green, 5)
  scope(f, 670, 150, 520, 330); f.text('random timing', 930, 530, { size: 38, color: C.blue, alpha: b })
  for (let i = 0; i < 4; i++) { const j = 0.5 + b * 0.32 * nz(i * 13 + Math.floor(f.t * 1.6)); f.path(wave(690, 1170, 240 + i * 66, (u) => 48 * bump(u, j, 0.04), 110), [C.green, C.teal, C.gold, C.pink][i], 4) }
  f.pill('raises the cost, keeps the leak', W / 2, 630, C.gold, { alpha: f.span('def1', 0.72, 0.85), size: 36 })
} }
const maskingS: Scene = { from: 'def2', to: 'def2b', draw(f) {
  f.head('Defence 2: masking', f.k('def2'), C.green)
  const k = f.span('def2', 0.2, 0.45), step = Math.floor(f.t * 1.4), m = Math.floor(((nz(step * 3.3) + 1) / 2) * 255), x = V
  const byte = (v: number, cx: number, cy: number, col: string, l: string, al: number) => { f.box(cx - 95, cy - 60, 190, 120, { r: 20, fill: C.panel2, stroke: col, lw: 5, alpha: al }); f.text(hex(v), cx, cy + 2, { size: 62, mono: true, color: col, alpha: al }); f.text(l, cx, cy + 92, { size: 32, color: C.dim, alpha: al }) }
  byte(x, 250, 350, C.gold, 'secret', 1)
  f.arrow(350, 330, 520, 250, C.dim, k); f.arrow(350, 370, 520, 460, C.dim, k)
  byte(x ^ m, 640, 230, C.blue, 'share 1', k); byte(m, 640, 470, C.pink, 'share 2 (random)', k)
  const q = f.span('def2', 0.6, 0.75); f.path([[745, 230], [1120, 230]], C.blue, 6, k); f.path([[745, 470], [1120, 470]], C.pink, 6, k)
  const lx = 960; f.box(lx - 55, 175, 110, 110, { r: 55, stroke: C.text, lw: 7, fill: '#0d0906', alpha: q }); f.path([[lx + 40, 270], [lx + 85, 320]], C.text, 12, 1, { alpha: q }); f.text(hex(x ^ m), lx, 232, { size: 42, mono: true, color: C.blue, alpha: q })
  f.text('one wire = random data', lx - 85, 370, { size: 34, color: C.green, alpha: q }); const cost = f.t >= f.at('def2b') ? 1 : 0, g = f.span('def2b', 0.55, 0.68)
  f.text('secret = share 1 ⊕ share 2', W / 2, 650, { size: 38, color: C.dim, alpha: k * (1 - cost) })
  f.pill('more area', 330, 650, C.gold, { alpha: f.span('def2b', 0.05, 0.2), size: 32 }); f.pill('fresh randomness', 640, 650, C.gold, { alpha: f.span('def2b', 0.2, 0.35), size: 32 }); f.pill('glitches leak', 970, 650, C.red, { alpha: g, size: 32 })
  if (g > 0) { f.path([[1075, 230], [1100, 290], [1080, 340], [1105, 400], [1085, 470]], C.red, 7, g); f.glow(1090, 350, 130, C.red, g * (0.5 + 0.3 * Math.sin(f.t * 9))) }
} }
const decap: Scene = { from: 'def3', to: 'def3', draw(f) {
  f.head('Decoupling smooths. It does not erase.', f.k('def3'), C.gold)
  const k = f.span('def3', 0.2, 0.45)
  scope(f, 70, 150, 620, 400)
  f.path(wave(90, 670, 500, (u) => 260 * [0.6, 1, 0.35, 0.8, 0.5].reduce((s, a, i) => s + a * bump(u, 0.12 + i * 0.19, 0.018), 0), 260), C.dim, 3)
  f.path(wave(90, 670, 500, (u) => { let s = 0; [0.6, 1, 0.35, 0.8, 0.5].forEach((a, i) => { const d = u - 0.12 - i * 0.19; if (d > 0) s += a * Math.exp(-d / 0.22) }); return 110 * s * k }, 200), C.gold, 6)
  f.text('current at the pin', 380, 595, { size: 34, color: C.gold, alpha: k })
  const b = f.span('def3', 0.6, 0.85)
  f.text('traces needed', 970, 180, { size: 36, color: C.dim }); f.box(820, 540 - 27, 110, 27, { r: 8, fill: C.blue }); f.text('93', 875, 482, { size: 42, weight: 700, color: C.blue }); f.text('fast PDN', 875, 580, { size: 30, color: C.dim })
  const h = 262 * b; f.box(1020, 540 - h, 110, h, { r: 8, fill: C.gold }); f.text(`≈ ${Math.round((900 * b) / 10) * 10}`, 1075, 508 - h, { size: 42, weight: 700, color: C.gold, alpha: b }); f.text('heavy decap', 1075, 580, { size: 30, color: C.dim })
  f.text('book Lab 9.1 (simulated)', 970, 640, { size: 26, color: C.dim })
} }

const recap: Scene = { from: 'recap1', to: 'recap2', draw(f) {
  const cta = f.t >= f.at('recap2')
  if (!cta) {
    f.head('Three things to keep', f.k('recap1'))
    const items: [string, string, string, number][] = [['Current follows data', 'HW and HD predict it', C.gold, 0.08], ['The key falls byte by byte', '16 × 256, not 2¹²⁸', C.green, 0.33], ['Noise costs time', 'traces ∝ 1/ρ²', C.blue, 0.68]]
    items.forEach(([a, b, col, s], i) => { const k = f.span('recap1', s, s + 0.12), y = 150 + i * 178; f.box(150 - 40 * (1 - k), y, 980, 150, { r: 26, fill: C.panel, stroke: col, lw: 5, alpha: k }); f.text(String(i + 1), 225, y + 78, { size: 80, weight: 700, color: col, alpha: k }); f.text(a, 310, y + 52, { size: 46, weight: 700, align: 'left', alpha: k }); f.text(b, 310, y + 107, { size: 34, align: 'left', color: C.dim, alpha: k }) })
  } else {
    const k = f.k('recap2', 0.1, 0.8, back); f.glow(W / 2, H / 2, 480, C.deep, 0.4)
    f.push(W / 2, 270, 0.8 + 0.2 * k, () => f.text('Your turn', 0, 0, { size: 110, weight: 700, alpha: k })); f.text('Lab: correlation power analysis', W / 2, 385, { size: 46, color: C.brand, alpha: f.k('recap2', 0.6) })
    f.pill('change the noise', 420, 510, C.green, { alpha: f.span('recap2', 0.35, 0.5), size: 36 }); f.pill('change the traces', 860, 510, C.gold, { alpha: f.span('recap2', 0.45, 0.6), size: 36 })
  }
} }

export const scenes: Scene[] = [hook1, hook2, title, history, cmos, register, spa, buried, divide, step1, step2, step3, step4, step5, live, live5, noise, em, fpga, templ, tv, hiding, maskingS, decap, recap]
