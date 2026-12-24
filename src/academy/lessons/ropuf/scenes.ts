import { C, clamp, type Frame, lerp, type Scene, W } from '../../engine'
import { bars, card, cells, coin, count, during, gate, gauss, hbars, icon, linear, list, mark, on, plot, recap, rnd, S, says, title, wave } from '../../kit'

/** Ring of inverters with a pulse running round it. `hz` is only the drawing speed. */
function ring(f: Frame, x: number, y: number, r: number, col: string, hz: number, o: { alpha?: number; t?: number } = {}) {
  f.alpha(o.alpha ?? 1, () => {
    const n = 5, pt = (a: number): [number, number] => [x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r]
    f.path(Array.from({ length: 61 }, (_, i) => pt((i / 60) * 6.2832)), '#6b4e33', 6)
    const p = ((o.t ?? f.t) * hz * 6.2832) % 6.2832
    for (let i = 0; i < 12; i++) { const q = pt(p - i * 0.07); f.dot(q[0], q[1], 9 - i * 0.6, col, 1 - i / 12) }
    const h = pt(p); f.glow(h[0], h[1], r * 0.45, col, 0.9)
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 - 1.57, q = pt(a); f.push(q[0], q[1], 1, () => gate(f, 'NOT', 0, 0, r * 0.42, col), a + 1.57) }
  })
}
const FA = 412, FB = 410.2 // MHz, drawn example: 0.44 % apart
const hook: Scene = S('hook', 'hook2', 'From the paper to the product', (f) => {
  const b = on(f, 'hook2@0.1')
  f.alpha(1 - b, () => { icon(f, 'doc', 330, 340, 260, C.dim); f.text('research', 330, 520, { size: 40, color: C.dim }); f.arrow(520, 340, 720, 340, C.dim, on(f, 'hook@0.35'), 8); f.chip(930, 340, 260, { color: C.green, alpha: on(f, 'hook@0.4') }); f.text('what ships', 930, 520, { size: 40, color: C.green, alpha: on(f, 'hook@0.4') }) })
  f.alpha(b, () => { icon(f, 'phone', W / 2, 350, 430, C.brand); cells(f, W / 2 - 78, 230, 6, 9, 26, 26, (c, r) => ({ fill: coin(c + r * 7) ? C.gold : '#3a2a18', alpha: clamp(on(f, 'hook2@0.45', 1.2, linear) * 54 - (r * 6 + c)) })); f.text('ordinary memory', 960, 330, { size: 42, color: C.gold, alpha: on(f, 'hook2@0.5') }); f.text('is the fingerprint', 960, 385, { size: 42, color: C.gold, alpha: on(f, 'hook2@0.65') }) })
})
const intro = title('title', 'RO PUF and SRAM PUF', 'and how to measure them honestly', (f, k) => { ring(f, 200, 160, 70, C.deep, 0.3, { alpha: 0.5 * k }); ring(f, 1080, 580, 70, C.deep, 0.27, { alpha: 0.5 * k }) })
const ro: Scene = S('ro1', 'ro2', 'The ring oscillator', (f) => {
  const two = on(f, 'ro2@0.25', 1), x = lerp(W / 2, 330, two)
  ring(f, x, 330, lerp(150, 120, two), C.blue, 0.5); if (two > 0) ring(f, 950, 330, 120, C.pink, 0.44, { alpha: two })
  f.text('odd number of inverters', W / 2, 560, { size: 36, color: C.dim, alpha: on(f, 'ro1@0.3') * (1 - two) }); wave(f, 240, 630, 800, (u) => (Math.sin((u * 9 - f.t * 1.1) * 6.283) > 0 ? 32 : 0), C.blue, { alpha: on(f, 'ro1@0.5') * (1 - two), n: 400 })
  f.text(`${FA} MHz`, 330, 540, { size: 52, weight: 700, color: C.blue, alpha: on(f, 'ro2@0.6') }); f.text(`${FB} MHz`, 950, 540, { size: 52, weight: 700, color: C.pink, alpha: on(f, 'ro2@0.7') })
  says(f, [['ro2@0.6', 'same drawing, different speed']], 640)
})
const counts: Scene = S('ro3', 'ro3b', 'Count both, compare', (f) => {
  const k = during(f, 'ro3@0.2', 'ro3@0.85', linear), t = f.since('ro3') - 0.2 * (f.end('ro3') - f.at('ro3')), done = k >= 1
  ring(f, 220, 240, 78, C.blue, 0.8, { t }); ring(f, 220, 480, 78, C.pink, 0.72, { t })
  for (const [y, n, col] of [[240, Math.round(4120 * k), C.blue], [480, Math.round(4102 * k), C.pink]] as const) { f.arrow(345, y, 420, y, C.dim, 1, 6); f.box(450, y - 60, 300, 120, { r: 16, fill: '#17100b', stroke: col, lw: 4 }); f.text(String(n).padStart(4, '0'), 600, y + 3, { size: 76, mono: true, color: col }) }
  f.path([[770, 240], [840, 240], [840, 330], [890, 330]], C.dim, 5); f.path([[770, 480], [840, 480], [840, 390], [890, 390]], C.dim, 5)
  f.box(900, 280, 150, 160, { r: 20, fill: C.panel2, stroke: C.gold, lw: 5 }); f.text('>', 975, 360, { size: 100, color: C.gold }); f.arrow(1055, 360, 1110, 360, C.dim, 1, 5); f.text(done ? '1' : '?', 1175, 362, { size: 110, weight: 700, mono: true, color: done ? C.green : C.dim })
  says(f, [['ro3b@0.15', 'challenge = which two rings?', C.blue], ['ro3b@0.6', 'answer = who was faster?', C.green]], 640)
})
const adds: Scene = S('ro4', 'ro5b', 'The counter magnifies the difference', (f) => {
  const k = during(f, 'ro4@0.1', 'ro5b@0.5', linear), p = plot(f, { x: 170, y: 150, w: 660, h: 390, x0: 0, x1: 20, y0: 0, y1: 40, xl: 'counting window (µs)', xt: [[5, '5'], [10, '10'], [20, '20']], yt: [[20, '20'], [40, '40']], yl: 'difference in counts' })
  const hz = 2 // MHz of difference: 20 counts in 10 µs
  p.line([[0, 0], [20, 20 * hz]], C.gold, clamp(k * 1.0)); const q = on(f, 'ro5@0.6'); f.path([[p.X(10), p.Y(0)], [p.X(10), p.Y(20)], [p.X(0), p.Y(20)]], C.green, 4, q, { dash: [10, 8] }); f.dot(p.X(10), p.Y(20), 13 * q, C.green)
  card(f, 880, 160, 340, 130, C.blue, 'ro5@0.2', { title: '< 0.5 %', sub: 'frequency difference', size: 48 }); card(f, 880, 310, 340, 130, C.green, 'ro5@0.6', { title: '20 counts', sub: 'in 10 µs', size: 48 }); card(f, 880, 460, 340, 130, C.red, 'ro5b@0.6', { title: 'longer window', sub: 'clearer, but slower', size: 40 })
})
const feel: Scene = S('ro6', 'ro8', 'Rings feel everything around them', (f) => {
  const both = on(f, 'ro8@0.1'), s = f.since('ro7'), dip = (u: number) => (s > 0 ? Math.exp(-(((u - 0.62) / 0.09) ** 2)) : 0)
  if (f.t < f.at('ro7')) { f.text('FPGA', W / 2, 180, { size: 40, color: C.dim }); card(f, 170, 250, 420, 220, C.red, 'ro6@0.1', { title: 'arbiter PUF', sub: 'needs perfectly equal routes', size: 44 }); card(f, 690, 250, 420, 220, C.green, 'ro6@0.3', { title: 'RO PUF', sub: 'copy one ring as a block', size: 44, hot: true }); return }
  const k = during(f, 'ro7', 'ro7@0.8', linear)
  f.text('supply', 60, 170, { size: 32, align: 'left', color: C.gold }); wave(f, 230, 200, 960, (u) => 40 - 60 * dip(u) + 2 * Math.sin(u * 90), C.gold, { k })
  f.text('ring A', 60, 330, { size: 32, align: 'left', color: C.blue }); f.text('ring B', 60, 460, { size: 32, align: 'left', color: C.pink })
  wave(f, 230, 360, 960, (u) => 50 - 55 * dip(u), C.blue, { k, lw: 7 }); wave(f, 230, 490, 960, (u) => 38 - 55 * dip(u), C.pink, { k: both > 0 ? 1 : k * 0.45, lw: 7 })
  f.alpha(both, () => { f.text('A − B', 60, 580, { size: 32, align: 'left', color: C.green }); wave(f, 230, 590, 960, () => 12, C.green, { k: both, lw: 8 }) })
  says(f, [['ro7@0.55', 'voltage drops, every frequency drops', C.red], ['ro8@0.35', 'same moment, so the disturbance cancels', C.green]], 665)
})
const HTS = [0.62, 0.9, 0.38, 0.75, 0.5]
const rank: Scene = S('rank1', 'rank3', 'How many bits, really?', (f) => {
  const r3 = on(f, 'rank3'), abc = on(f, 'rank2') * (1 - r3)
  f.alpha(1 - on(f, 'rank2'), () => { for (let i = 0; i < 128; i++) f.dot(150 + (i % 16) * 32, 200 + Math.floor(i / 16) * 38, 9, i % 3 ? C.brand : C.gold, on(f, 'rank1@0.1')); f.text('128 rings', 390, 535, { size: 40 }); count(f, 8128, 930, 310, 'rank1@0.35', { size: 130 }); f.text('possible comparisons', 930, 410, { size: 38, color: C.dim, alpha: on(f, 'rank1@0.35') }); f.text('= 8128 bits?', 930, 520, { size: 56, weight: 700, color: C.red, alpha: on(f, 'rank1@0.75') }) })
  f.alpha(abc, () => {
    const pos: [string, number, string][] = [['A', 260, C.blue], ['B', 640, C.brand], ['C', 1020, C.pink]]; for (const [l, x, c] of pos) { f.dot(x, 330, 62, C.panel2); f.box(x - 62, 268, 124, 124, { r: 62, stroke: c, lw: 6 }); f.text(l, x, 332, { size: 70, weight: 700, color: c }) }
    f.arrow(330, 330, 555, 330, C.green, on(f, 'rank2@0.15'), 8); f.arrow(710, 330, 935, 330, C.green, on(f, 'rank2@0.4'), 8); f.text('faster', 445, 290, { size: 32, color: C.green, alpha: on(f, 'rank2@0.15') }); f.text('faster', 825, 290, { size: 32, color: C.green, alpha: on(f, 'rank2@0.4') })
    const k = on(f, 'rank2@0.6'); f.path([[260, 410], [260, 500], [1020, 500], [1020, 415]], C.dim, 6, k, { dash: [14, 10] }); f.text('already known: a free comparison', W / 2, 550, { size: 40, weight: 700, color: C.gold, alpha: k })
  })
  f.alpha(r3, () => { const s = during(f, 'rank3@0.05', 'rank3@0.4'); HTS.forEach((h, i) => { const order = HTS.filter((q) => q > h).length, x = lerp(140 + i * 100, 140 + order * 100, s); f.box(x, 540 - h * 320, 72, h * 320, { r: 10, fill: [C.blue, C.pink, C.teal, C.gold, C.purple][i] }) }); f.text('one ranking', 375, 585, { size: 38, color: C.dim }); f.text('log₂( 128! )', 930, 260, { size: 60, weight: 700 }); count(f, 716, 930, 400, 'rank3@0.5', { size: 150, color: C.green, pre: '≈ ' }); f.text('bits at most', 930, 505, { size: 40, color: C.dim, alpha: on(f, 'rank3@0.5') }) })
})
const over: Scene = S('rank3b', 'rank3b', 'More than ten times too optimistic', (f) => { hbars(f, 70, 230, 260, 760, 8128, [['rank3b@0.1', 'claimed', 8128, '', C.red], ['rank3b@0.35', 'real', 716, '716', C.green]], { h: 100, gap: 60, size: 44 }); f.text('8128', 720, 281, { size: 52, weight: 700, color: '#120c07', alpha: on(f, 'rank3b@0.2') }); says(f, [['rank3b@0.55', 'the key is weaker than the paper says', C.red]], 600) }, C.red)
const group: Scene = S('rank4', 'rank5', 'Pick the largest gap, compare neighbours', (f) => {
  const g2 = on(f, 'rank5'), hs = [0.55, 0.62, 0.9, 0.5, 0.7, 0.3, 0.66, 0.58]
  f.alpha(1 - g2, () => { hs.forEach((h, i) => { const sel = (i === 2 || i === 5) && on(f, 'rank4@0.35') > 0; f.box(200 + i * 112, 540 - h * 350, 80, h * 350, { r: 10, fill: sel ? C.gold : C.deep, alpha: sel || on(f, 'rank4@0.35') === 0 ? 1 : 0.4 }); if (sel) f.glow(240 + i * 112, 540 - h * 350, 80, C.gold, 0.6) }); says(f, [['rank4@0.35', '8 rings, 1 bit, and that bit is stable', C.green]], 620) })
  f.alpha(g2, () => { cells(f, 300, 150, 12, 7, 56, 56, (c, r) => { const v = 1 - (c + r) / 18, near = r === 3 && (c === 5 || c === 6), far = (r === 0 && c === 0) || (r === 6 && c === 11); return { fill: `rgba(230,178,115,${0.15 + 0.7 * v})`, stroke: near ? C.green : far ? C.red : undefined } }); f.text('fast', 215, 170, { size: 34, color: C.brand }); f.text('slow', 1060, 520, { size: 34, color: C.dim }); f.pill('neighbours', 640, 285, C.green, { size: 30, alpha: on(f, 'rank5@0.4') }); says(f, [['rank5@0.55', 'the die gradient cancels between neighbours', C.green]], 620) })
})
function sram(f: Frame, x: number, y: number, k: number, one: boolean, lit = 1) {
  const a = one ? k : 0.5 - 0.5 * k, b = one ? 0.5 - 0.5 * k : k
  f.path([[x - 170, y], [x - 170, y - 100], [x + 170, y - 100], [x + 170, y]], '#6b4e33', 7); f.path([[x - 170, y], [x - 170, y + 100], [x + 170, y + 100], [x + 170, y]], '#6b4e33', 7)
  f.push(x, y - 100, 1, () => gate(f, 'NOT', 0, 0, 120, C.blue)); f.push(x, y + 100, 1, () => gate(f, 'NOT', 0, 0, 120, C.pink), Math.PI)
  for (const [px, v, l] of [[x - 170, a, one ? '1' : '0'], [x + 170, b, one ? '0' : '1']] as const) { f.glow(px, y, 90, C.gold, v * lit); f.dot(px, y, 36, C.panel2); f.box(px - 36, y - 36, 72, 72, { r: 36, stroke: C.gold, lw: 4 }); f.text(k > 0.9 ? l : '?', px, y + 2, { size: 46, weight: 700, mono: true, color: l === '1' && k > 0.9 ? C.gold : C.dim }) }
}
const sr: Scene = S('sram1', 'sram2', 'One SRAM cell', (f) => {
  const p = during(f, 'sram2@0.02', 'sram2@0.75'), s = f.since('sram2')
  sram(f, 420, 350, s < 0 ? 0 : p, true, s < 0 ? 0 : 1); f.text('power', 760, 180, { size: 34, align: 'left', color: C.green }); wave(f, 760, 270, 440, (u) => 60 * clamp((u - 0.1) * 5), C.green, { k: s < 0 ? 0.02 : during(f, 'sram2', 'sram2@0.5') })
  f.text('two sides', 760, 340, { size: 34, align: 'left', color: C.gold }); const side = (sg: number) => (u: number) => (u < 0.1 ? 0 : 50 * clamp((u - 0.1) * 4) + sg * 60 * clamp((u - 0.4) * 2.4) ** 2 * (u > 0.4 ? 1 : 0)) + 1.5 * gauss(Math.floor(u * 80) + sg * 99)
  if (s > 0) { wave(f, 760, 500, 440, side(1), C.gold, { k: p }); wave(f, 760, 500, 440, (u) => Math.max(0, side(-1)(u)), C.dim, { k: p }) }
  says(f, [['sram1@0.6', 'two inverters holding each other'], ['sram2@0.5', 'the smallest mismatch decides the winner']], 640)
})
const CELL = Array.from({ length: 160 }, (_, i) => gauss(i + 40))
const grid = (f: Frame, x: number, y: number, s: number, boot: number, k: number, noisy = 0) => cells(f, x, y, 20, 8, s, s, (c, r) => { const i = r * 20 + c, m = CELL[i] + 0.12 * gauss(i * 7 + (i < k * 170 ? boot : boot - 1) * 991), weak = Math.abs(CELL[i]) < 0.13; return { fill: m > 0 ? C.gold : '#3a2a18', alpha: boot ? 1 : clamp(k * 170 - i), stroke: weak && noisy > 0 ? C.red : undefined } })
const sr2: Scene = S('sram3', 'sram4b', 'Power on: the memory shows its fingerprint', (f) => {
  const s = f.since('sram3'), boot = Math.floor(s / 2), u = (s % 2) / 2
  grid(f, 240, 150, 40, boot, clamp(u * 5), on(f, 'sram4')); f.text(`power-up ${boot + 1}`, W / 2, 510, { size: 40, weight: 700, color: C.brand })
  says(f, [['sram3@0.5', 'almost the same picture every time'], ['sram4@0.3', 'red: mismatch near zero, so noise decides', C.red], ['sram4b@0.1', 'temperature and age move more cells', C.red], ['sram4b@0.6', 'next video: correcting them', C.green]], 600)
})
const rules: Scene = S('sram5', 'sram8', 'Four things to know', (f) => list(f, 90, 125, 1100, [['sram5@0.3', 'It is a weak PUF: keys only', undefined, C.teal], ['sram6', 'Hardware reads first, then wipes', 'software that reads early gets a copy', C.red], ['sram7', 'Aging: store the inverse', 'the cell drifts away from the value it holds', C.gold], ['sram8', 'Sold today for key storage', 'inside real security chips', C.green]], { h: 118, size: 40, num: true }))
const fpga: Scene = S('fpgano', 'fpgano2', 'On an FPGA', (f) => {
  const b = on(f, 'fpgano2')
  f.alpha(1 - b, () => { const w = during(f, 'fpgano@0.35', 'fpgano@0.7', linear); cells(f, 240, 170, 20, 8, 40, 40, (c, r) => ({ fill: c / 20 < w ? '#20160e' : CELL[r * 20 + c] > 0 ? C.gold : '#3a2a18' })); f.path([[240 + 800 * w, 160], [240 + 800 * w, 500]], C.red, 8, w > 0 && w < 1 ? 1 : 0); says(f, [['fpgano@0.4', 'start-up writes zeros over it', C.red]], 590) })
  f.alpha(b, () => {
    for (const [x, l] of [[400, 'latch 1'], [880, 'latch 2']] as const) { f.box(x - 110, 250, 220, 200, { r: 22, fill: C.panel2, stroke: C.brand, lw: 5 }); f.text(l, x, 350, { size: 42 }) }
    f.path([[510, 300], [600, 300], [680, 400], [765, 400]], C.blue, 8, on(f, 'fpgano2@0.3')); f.path([[770, 300], [680, 300], [600, 400], [515, 400]], C.pink, 8, on(f, 'fpgano2@0.4')); f.text('butterfly PUF', W / 2, 180, { size: 48, weight: 700, color: C.gold })
    says(f, [['fpgano2@0.65', 'both paths must be symmetric', C.green]], 560)
  })
})
const m0: Scene = S('meas1', 'meas2b', 'You saw zero errors', (f) => {
  cells(f, 80, 160, 32, 16, 16, 16, (c, r) => ({ fill: C.green, alpha: 0.75 * clamp(on(f, 'meas1@0.05', 1.5, linear) * 512 - (r * 32 + c)) })); f.text('1024 bits, 0 errors', 336, 460, { size: 40, weight: 700, color: C.green })
  const k = on(f, 'meas2'); f.alpha(k, () => { f.box(680, 180, 520, 170, { r: 20, fill: C.panel, stroke: C.line }); f.text('reliability = 100 %', 940, 265, { size: 48, weight: 700 }) }); mark(f, false, 1170, 190, 90, 'meas2@0.6')
  card(f, 680, 390, 520, 130, C.gold, 'meas2b@0.15', { title: 'errors are rare', sub: 'how rare? calculate it', size: 44 })
})
const three: Scene = S('meas3', 'meas4', 'The rule of three', (f) => {
  f.glow(W / 2, 240, 330, C.deep, 0.5); f.text('error rate  <  3 / N', W / 2, 230, { size: 100, weight: 700, color: C.gold, alpha: on(f, 'meas3@0.4') }); f.text('0 errors in N independent measurements, 95 % confidence', W / 2, 330, { size: 34, color: C.dim, alpha: on(f, 'meas3@0.55') })
  card(f, 130, 420, 480, 150, C.green, 'meas4@0.05', { title: '3 / 1024 ≈ 0.3 %', sub: 'what you have shown', size: 46 }); card(f, 670, 420, 480, 150, C.red, 'meas4@0.45', { title: '3,000,000 bits', sub: 'needed for one in a million', size: 46 })
})
const indep: Scene = S('meas5', 'meas5', 'Independent measurements', (f) => {
  f.path([[120, 270], [1160, 270]], C.dim, 5); f.text('one minute', 190, 200, { size: 34, color: C.red }); for (let i = 0; i < 40; i++) f.dot(150 + rnd(i) * 70, 270 - rnd(i + 60) * 30, 6, C.red, on(f, 'meas5@0.3'))
  f.path([[120, 470], [1160, 470]], C.dim, 5); f.text('one year', 190, 400, { size: 34, color: C.green }); for (let i = 0; i < 40; i++) f.dot(140 + i * 26, 470 - rnd(i) * 26, 7, C.green, clamp(on(f, 'meas5@0.55', 1.5, linear) * 40 - i))
  says(f, [['meas5@0.6', 'same number of points, not the same evidence']], 600)
})
const chips: Scene = S('chips1', 'chips3', 'Uniqueness lives between chips', (f) => {
  const five = on(f, 'chips3'), one = on(f, 'chips2') * (1 - five)
  if (f.t < f.at('chips2')) { f.chip(300, 330, 200, { label: 'A' }); f.chip(980, 330, 200, { label: 'B', color: C.teal }); f.arrow(430, 330, 830, 330, C.gold, on(f, 'chips1@0.3'), 7); f.arrow(850, 330, 450, 330, C.gold, on(f, 'chips1@0.3'), 7); f.text('compare', 640, 280, { size: 40, color: C.gold }); return }
  f.alpha(one, () => { f.chip(340, 330, 260, { label: 'A' }); f.text('1,000,000 bits', 340, 530, { size: 42, color: C.dim }); f.text('uniqueness = ?', 900, 330, { size: 64, weight: 700, color: C.red, alpha: on(f, 'chips2@0.5') }) })
  f.alpha(five, () => { for (let i = 0; i < 5; i++) f.chip(190 + i * 225, 220, 130, { color: [C.brand, C.teal, C.blue, C.pink, C.purple][i] }); f.path([[240, 480], [1040, 480]], C.dim, 5); const c = 640, h = 230 * on(f, 'chips3@0.3', 1); f.box(c - h, 455, 2 * h, 50, { r: 25, fill: C.gold + '55' }); f.dot(c, 480, 16, C.gold); f.text('50 %', c, 420, { size: 44, weight: 700, color: C.gold }); f.text('−3.5', c - 230, 545, { size: 38, color: C.dim, alpha: on(f, 'chips3@0.4') }); f.text('+3.5', c + 230, 545, { size: 38, color: C.dim, alpha: on(f, 'chips3@0.4') }); says(f, [['chips3@0.65', 'write the ± next to the result']], 635) })
})
const wrong: Scene = S('chips4', 'corner', 'Two common mistakes', (f) => {
  card(f, 60, 140, 560, 420, C.red, 'chips4', {}); f.alpha(on(f, 'chips4'), () => { f.chip(340, 270, 130); f.pill('bitstream 1', 190, 430, C.blue, { size: 30 }); f.pill('bitstream 2', 480, 430, C.pink, { size: 30 }); f.text('routing, not silicon', 340, 510, { size: 38, weight: 700, color: C.red, alpha: on(f, 'chips4@0.6') }) })
  card(f, 660, 140, 560, 420, C.red, 'corner', {}); f.alpha(on(f, 'corner'), () => { f.text('only at 25 °C', 940, 200, { size: 42, weight: 700 }); bars(f, 690, 440, 500, 170, 8, [['corner@0.35', '−20 °C', 4, '', C.blue], ['corner@0.2', '25 °C', 1, '', C.green], ['corner@0.45', '85 °C', 7, '', C.red]], 30); f.text('test the worst corner', 940, 520, { size: 36, weight: 700, color: C.gold, alpha: on(f, 'corner@0.6') }) })
})
const end = recap('recap1', 'lab', [['recap1@0.1', 'RO PUF counts', 'frequency differences become numbers', C.blue], ['recap1@0.35', 'SRAM PUF wakes up as itself', 'both exist to make a key', C.gold], ['recap2', 'No error bar, no result', 'without it, a number is an opinion', C.red]], 'Your turn', ['PUF metrics'])

export const scenes: Scene[] = [hook, intro, ro, counts, adds, feel, rank, over, group, sr, sr2, rules, fpga, m0, three, indep, chips, wrong, end]
