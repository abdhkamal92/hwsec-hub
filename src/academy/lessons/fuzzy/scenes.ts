import { C, clamp, type Frame, type Scene, W } from '../../engine'
import { bars, bits, card, coin, during, flow, gauss, icon, linear, mark, on, plot, recap, rnd, S, says, title, wave } from '../../kit'

const FP = Array.from({ length: 16 }, (_, i) => coin(i * 3 + 5))
const flipAt = (v: number[], at: number[]) => v.map((b, i) => (at.includes(i) ? 1 - b : b))
const CW = Array.from({ length: 16 }, (_, i) => coin(i * 5 + 71)), HELP = FP.map((b, i) => b ^ CW[i]), ERR = [3, 11], FP2 = flipAt(FP, ERR), CW2 = FP2.map((b, i) => b ^ HELP[i])
const row = (f: Frame, label: string, v: number[], y: number, col: string, k: number, bad: number[] = [], x = 330) => { if (k <= 0) return; f.text(label, x - 20, y + 26, { size: 32, align: 'right', color: col, alpha: clamp(k * 3) }); bits(f, v, x, y, 52, { color: col, k, mark: (i) => (bad.includes(i) ? C.red : undefined) }) }

const hook: Scene = S('hook', 'hook2', 'Almost right is wrong', (f) => {
  const w = on(f, 'hook@0.45'), b = on(f, 'hook2@0.05')
  f.alpha(1 - b, () => { icon(f, 'key', 240, 230, 170, C.gold); bits(f, flipAt(FP, w > 0.5 ? [9] : []), 400, 200, 48, { color: C.gold, mark: (i) => (i === 9 && w > 0.5 ? C.red : undefined) }); f.box(240, 380, 800, 150, { r: 20, fill: C.panel, stroke: w > 0.5 ? C.red : C.green, lw: 4 }); f.text(w > 0.5 ? '%k9 #Qz ~x7 @!v &3p' : 'open the front door', W / 2, 455, { size: 56, mono: w > 0.5, color: w > 0.5 ? C.red : C.green }); says(f, [['hook@0.5', 'one wrong bit, total garbage', C.red]], 610) })
  f.alpha(b, () => { for (let r = 0; r < 4; r++) { const e = [[], [3], [11, 6], [3, 14]][r]; row(f, `reading ${r + 1}`, flipAt(FP, e), 170 + r * 100, C.brand, on(f, `hook2@${0.1 + r * 0.15}`, 0.8, linear), e) } says(f, [['hook2@0.6', 'never exactly the same twice', C.red]], 620) })
})
const intro = title('title', 'Fuzzy extractor', 'from a shaky fingerprint to a steady key', (f, k) => { wave(f, 60, 150, 520, (u) => 40 * (1 - u) * Math.sin(u * 70 + f.t * 4) * (1 + 0.4 * gauss(Math.floor(u * 90))), C.deep, { k, alpha: 0.6 }); f.path([[580, 150], [1220, 150]], C.gold, 6, k, { alpha: 0.6 }) })
const two: Scene = S('two', 'two', 'Two problems, not one', (f) => { card(f, 110, 200, 490, 300, C.red, 'two@0.35', { title: 'noisy', sub: 'a few bits change each time', size: 60 }); card(f, 680, 200, 490, 300, C.gold, 'two@0.65', { title: 'not fully random', sub: 'some values are more likely', size: 54 }) })
const ent: Scene = S('ent1', 'ent3', 'How hard is it to guess?', (f) => {
  const p = [0.34, 0.2, 0.14, 0.1, 0.08, 0.06, 0.05, 0.03], m = on(f, 'ent3@0.15')
  p.forEach((v, i) => { const k = on(f, `ent1@${0.3 + i * 0.05}`), x = 150 + i * 125, top = i === 0; f.box(x, 540 - v * 1000 * k, 88, v * 1000 * k, { r: 10, fill: top && m > 0 ? C.red : C.brand, alpha: m > 0 && !top ? 0.35 : 1 }) })
  f.text('possible values, most likely first', W / 2, 580, { size: 32, color: C.dim })
  const a = on(f, 'ent2@0.2') * (1 - m); f.path([[130, 540 - 1000 * 0.17], [1150, 540 - 1000 * 0.17]], C.blue, 5, a, { dash: [14, 10], alpha: a }); f.text('Shannon: average surprise', 850, 320, { size: 38, color: C.blue, alpha: a })
  if (m > 0) { icon(f, 'thief', 350, 200, 110, C.red, m); f.text('min-entropy: the first guess', 800, 230, { size: 44, weight: 700, color: C.red, alpha: m }); f.text('H∞ = −log₂( p max )', 800, 310, { size: 48, weight: 700, color: C.gold, alpha: on(f, 'ent3@0.6') }) }
  says(f, [['ent2@0.65', 'but the attacker does not play the average'], ['ent3@0.5', 'design with the best guess, not the average', C.red]], 660)
})
const pad: Scene = S('ent3b', 'ent3b', 'Like a thief at a keypad', (f) => {
  icon(f, 'thief', 230, 330, 210, C.red); f.box(440, 140, 330, 440, { r: 26, fill: C.panel, stroke: C.line, lw: 4 })
  const g = [['2', '1', '0', '9'], ['1', '2', '3', '4'], ['0', '0', '0', '0']], n = Math.min(2, Math.floor(f.span('ent3b', 0.3, 1, linear) * 3)), d = Math.floor(clamp((f.span('ent3b', 0.3, 1, linear) * 3) % 1) * 5)
  for (let i = 0; i < 12; i++) { const l = '123456789*0#'[i], x = 505 + (i % 3) * 100, y = 270 + Math.floor(i / 3) * 80, hot = g[n][Math.min(3, d)] === l; f.dot(x, y, 34, hot ? C.gold : C.panel2); f.text(l, x, y + 1, { size: 38, mono: true, color: hot ? '#120c07' : C.text }) }
  f.text(g[n].slice(0, d + 1).join(' '), 605, 192, { size: 52, mono: true, color: C.gold })
  ;['your birthday', '1234', '0000'].forEach((l, i) => card(f, 850, 180 + i * 130, 340, 100, i === n ? C.red : C.line, `ent3b@${0.3 + i * 0.23}`, { title: `${i + 1}.  ${l}`, size: 40 }))
}, C.red)
const h = -(0.586 * Math.log2(0.586) + 0.414 * Math.log2(0.414)), hm = -Math.log2(0.586)
const example: Scene = S('ent4', 'ent5', 'A PUF with 58.6 % ones', (f) => {
  cells58(f); bars(f, 640, 540, 560, 330, 1, [['ent4@0.5', 'Shannon', h, `${Math.round(h * 100)} %`, C.blue], ['ent5@0.2', 'min-entropy', hm, `${Math.round(hm * 100)} %`, C.red]], 38)
  says(f, [['ent5@0.55', 'design with this one', C.red]], 640)
})
function cells58(f: Frame) { const n = 144, ones = Math.round(n * 0.586); const o = Array.from({ length: n }, (_, i) => i).sort((a, b) => rnd(a * 3) - rnd(b * 3)), set = new Set(o.slice(0, ones)); for (let i = 0; i < n; i++) f.box(90 + (i % 12) * 38, 150 + Math.floor(i / 12) * 34, 32, 28, { r: 6, fill: set.has(i) ? C.gold : '#3a2a18', alpha: clamp(on(f, 'ent4@0.05', 1.2, linear) * 150 - i) }); f.text('gold = 1', 318, 590, { size: 32, color: C.gold }) }
const copies: Scene = S('ent6', 'ent7', '64 bits that are one bit', (f) => {
  const v = Math.floor(f.t * 0.8) % 2; bits(f, Array.from({ length: 64 }, (_, i) => (i % 2 ? v : 1 - v)), 96, 160, 68, { cols: 16, color: C.brand, k: on(f, 'ent6@0.1', 1, linear) }); f.path([[96, 450], [1184, 450]], C.gold, 5, on(f, 'ent6@0.4')); f.text('ones: 50 %', 330, 510, { size: 46, color: C.green, alpha: on(f, 'ent6@0.4') }); f.text('real secret: 1 bit', 880, 510, { size: 52, weight: 700, color: C.red, alpha: on(f, 'ent6@0.7') })
  says(f, [['ent7@0.5', 'check how the bits depend on each other']], 620)
}, C.red)
const qr: Scene = S('code1', 'code1', 'Codes that forgive', (f) => {
  const s = on(f, 'code1@0.55'), n = 17, z = 24, x0 = 430, y0 = 130
  for (let i = 0; i < n * n; i++) { const c = i % n, r = Math.floor(i / n), fin = (a: number, b: number) => { const p = Math.max(Math.abs(c - a), Math.abs(r - b)); return p === 3 || p <= 1 ? 1 : p <= 3 ? 0 : -1 }, q = [fin(3, 3), fin(13, 3), fin(3, 13)].find((v) => v >= 0), on1 = q ?? coin(i * 7); if (on1) f.box(x0 + c * z, y0 + r * z, z - 1, z - 1, { r: 3, fill: C.text, alpha: clamp(on(f, 'code1', 1, linear) * 300 - i) }) }
  f.path([[760, 250], [690, 330], [780, 360], [700, 470]], C.bg, 26, s); mark(f, true, 980, 340, 130, 'code1@0.75'); says(f, [['code1@0.6', 'scratched, and still readable', C.green]], 620)
})
const CWS: [number, number][] = [[300, 230], [640, 190], [980, 240], [250, 480], [620, 460], [1000, 490]]
const far: Scene = S('code2', 'code3', 'Allowed words, far apart', (f) => {
  CWS.forEach(([x, y], i) => { const k = on(f, `code2@${0.1 + i * 0.06}`); f.dot(x, y, 100 * k, C.teal, 0.1); f.box(x - 100 * k, y - 100 * k, 200 * k, 200 * k, { r: 100 * k, stroke: C.teal, lw: 2, alpha: 0.5 * k }); f.dot(x, y, 15 * k, C.teal) })
  const e = f.since('code3'); if (e > 0) { const out = during(f, 'code3@0.05', 'code3@0.3'), bk = during(f, 'code3@0.45', 'code3@0.7'), q = out - bk, x = 620 + 78 * q, y = 460 - 52 * q; f.path([[620, 460], [698, 408]], C.red, 4, out); f.glow(x, y, 70, bk >= 1 ? C.green : C.red, 0.9); f.dot(x, y, 14, bk >= 1 ? C.green : C.red); f.pill(bk > 0 ? 'nearest codeword' : 'errors', x + 170, y - 60, bk > 0 ? C.green : C.red, { size: 32, alpha: out }) }
  says(f, [['code2@0.6', 'codewords'], ['code3@0.7', 'few errors: it always comes back', C.green]], 660)
})
const rep: Scene = S('code4', 'code4', 'Simplest code: write it five times', (f) => {
  const e = on(f, 'code4@0.55'); f.text('1', 190, 330, { size: 150, weight: 700, mono: true, color: C.gold }); f.arrow(270, 330, 360, 330, C.dim, on(f, 'code4@0.15'), 7)
  bits(f, flipAt([1, 1, 1, 1, 1], e > 0.5 ? [1, 3] : []), 390, 280, 100, { color: C.gold, k: on(f, 'code4@0.2', 0.8, linear), mark: (i) => (e > 0.5 && (i === 1 || i === 3) ? C.red : undefined) })
  f.arrow(910, 330, 990, 330, C.dim, on(f, 'code4@0.75'), 7); f.text('1', 1090, 330, { size: 150, weight: 700, mono: true, color: C.green, alpha: on(f, 'code4@0.78') }); f.text('majority', 1090, 440, { size: 36, color: C.green, alpha: on(f, 'code4@0.78') })
  says(f, [['code4@0.6', 'two errors, still correct', C.green]], 580)
})
const stack: Scene = S('code5', 'code5', 'In hardware: two codes stacked', (f) => {
  const lv = [[15, 'raw PUF', C.red, 0.05], [2, 'cheap repetition', C.gold, 0.3], [0, 'strong code (BCH)', C.green, 0.65]] as const
  lv.forEach(([n, l, col, a], j) => { const x = 230 + j * 410, k = on(f, `code5@${a}`); f.alpha(k, () => { f.box(x - 160, 170, 320, 300, { r: 20, fill: C.panel, stroke: col, lw: 4 }); for (let i = 0; i < 100; i++) f.dot(x - 130 + (i % 10) * 29, 200 + Math.floor(i / 10) * 27, 8, rnd(i * 13) * 100 < n ? C.red : '#4a3420'); f.text(l, x, 520, { size: 36, color: col }) }); if (j) f.arrow(x - 235, 320, x - 185, 320, C.dim, k, 7) })
  f.text('red = wrong bits', W / 2, 610, { size: 32, color: C.red })
})
const help: Scene = S('help1', 'help3', 'The first time, in the factory', (f) => {
  row(f, 'fingerprint', FP, 150, C.gold, on(f, 'help1@0.2', 1, linear)); const x = on(f, 'help2@0.55'), h3 = on(f, 'help3')
  row(f, 'codeword', CW, 270, C.teal, on(f, 'help2@0.35', 1, linear)); f.text('⊕', 1210, 236, { size: 70, color: C.brand, alpha: x }); f.path([[330, 352], [1160, 352]], C.dim, 4, x); row(f, 'helper data', HELP, 380, C.blue, on(f, 'help2@0.75', 1.2, linear))
  f.alpha(h3, () => { f.arrow(746, 445, 746, 500, C.blue, 1, 6); f.box(500, 520, 490, 100, { r: 18, fill: C.panel, stroke: C.blue, lw: 4 }); f.text('ordinary flash', 700, 572, { size: 40, color: C.blue }); icon(f, 'open', 910, 565, 60, C.blue) })
  if (f.t < f.at('help2')) says(f, [['help1@0.6', 'random numbers, not a codeword']], 580)
})
const why: Scene = S('help4', 'help5', 'Why is that safe?', (f) => {
  if (f.t < f.at('help5')) { ;[['fingerprint', C.gold, 0.2, 'secret'], ['codeword', C.teal, 0.45, 'secret'], ['fingerprint ⊕ codeword', C.blue, 0.65, 'visible']].forEach(([l, c, a, s], i) => { const x = [230, 560, 980][i], w = [280, 280, 440][i]; card(f, x - w / 2, 230, w, 200, c as string, `help4@${a}`, { title: l as string, sub: s as string, size: 38 }); icon(f, i < 2 ? 'lock' : 'eye', x, 500, 80, c as string, on(f, `help4@${a}`)) }); f.text('⊕', 395, 330, { size: 60, color: C.dim, alpha: on(f, 'help4@0.45') }); f.text('=', 730, 330, { size: 60, color: C.dim, alpha: on(f, 'help4@0.65') }); return }
  icon(f, 'thief', 200, 330, 180, C.red); f.arrow(320, 330, 400, 330, C.dim, on(f, 'help5@0.2'), 7); bits(f, HELP, 430, 280, 56, { cols: 8, color: C.blue, k: on(f, 'help5@0.25', 1, linear) }); f.text('helper data', 654, 440, { size: 34, color: C.blue }); f.arrow(910, 330, 980, 330, C.dim, on(f, 'help5@0.55'), 7); f.text('?', 1090, 330, { size: 190, weight: 700, color: C.red, alpha: on(f, 'help5@0.6') }); says(f, [['help5@0.65', 'useless without the silicon', C.green]], 590)
}, C.green)
const rec: Scene = S('rec1', 'rec3', 'A year later', (f) => {
  row(f, 'new reading', FP2, 135, C.gold, on(f, 'rec1@0.3', 1, linear), on(f, 'rec1@0.65') > 0 ? ERR : []); row(f, 'helper data', HELP, 235, C.blue, on(f, 'rec2', 1, linear)); f.path([[330, 305], [1160, 305]], C.dim, 4, on(f, 'rec2@0.2')); f.text('⊕', 1210, 210, { size: 70, color: C.brand, alpha: on(f, 'rec2@0.2') })
  const fix = on(f, 'rec3@0.15'); row(f, fix > 0.5 ? 'fixed word' : 'codeword + errors', fix > 0.5 ? CW : CW2, 325, fix > 0.5 ? C.green : C.teal, on(f, 'rec2@0.4', 1.2, linear), fix > 0.5 ? [] : ERR); f.arrow(746, 395, 746, 440, C.dim, on(f, 'rec3@0.35'), 6); row(f, 'old fingerprint', FP, 465, C.green, on(f, 'rec3@0.45', 1, linear))
  says(f, [['rec1@0.65', 'two bits changed', C.red], ['rec2@0.7', 'the old codeword, with the same two errors', C.teal], ['rec3@0.6', 'exactly the first reading', C.green]], 620)
})
const kdf: Scene = S('rec4', 'rec5', 'Squeeze it into a key', (f) => {
  bits(f, Array.from({ length: 96 }, (_, i) => coin(i * 11)), 70, 200, 30, { cols: 12, color: C.gold, show: false }); f.path([[460, 170], [640, 270], [640, 370], [460, 470]], C.brand, 7, on(f, 'rec4@0.2')); f.text('hash', 545, 322, { size: 48, weight: 700, color: C.brand, alpha: on(f, 'rec4@0.2') })
  const w = during(f, 'rec5@0.7', 'rec5@0.9'); f.arrow(660, 320, 750, 320, C.dim, on(f, 'rec4@0.5'), 7); f.alpha(on(f, 'rec4@0.55') * (1 - w), () => { f.glow(980, 320, 240, C.green, 0.35); icon(f, 'key', 980, 270, 140, C.green); f.text('128-bit key', 980, 380, { size: 52, weight: 700, color: C.green }) })
  says(f, [['rec5@0.2', 'born when needed', C.green], ['rec5@0.7', 'wiped after use', C.dim]], 580)
}, C.green)
const bill: Scene = S('bill1', 'bill2', 'The entropy bill', (f) => {
  const k = on(f, 'bill1b@0.1', 1.2), b2 = on(f, 'bill2')
  f.alpha(1 - b2, () => { f.box(170, 240, 940 * 0.35, 130, { r: 16, fill: C.gold, alpha: on(f, 'bill1@0.2') }); f.text('secret', 335, 305, { size: 44, weight: 700, color: '#120c07', alpha: on(f, 'bill1@0.2') }); f.box(170 + 940 * 0.35, 240, 940 * 0.65 * k, 130, { r: 16, fill: C.blue }); f.text('redundancy', 805, 305, { size: 44, weight: 700, color: '#120c07', alpha: k }); f.arrow(700, 390, 560, 480, C.green, on(f, 'bill1b@0.45'), 6); f.arrow(900, 390, 1010, 480, C.red, on(f, 'bill1b@0.7'), 6); f.text('corrects errors', 480, 530, { size: 40, color: C.green, alpha: on(f, 'bill1b@0.45') }); f.text('hints to the attacker', 1010, 530, { size: 40, color: C.red, alpha: on(f, 'bill1b@0.7') }) })
  f.alpha(b2, () => { bits(f, Array(64).fill(1), 90, 170, 34, { cols: 32, show: false, color: C.gold, fill: (i) => (i < 7 ? C.gold : C.red + '66'), k: on(f, 'bill2@0.1', 1, linear) }); f.text('64 bits read', 640, 290, { size: 36, color: C.dim }); f.text('64', 330, 420, { size: 110, weight: 700 }); f.text('−  57', 610, 420, { size: 110, weight: 700, color: C.red, alpha: on(f, 'bill2@0.65') }); f.text('=  7', 930, 420, { size: 110, weight: 700, color: C.gold, alpha: on(f, 'bill2@0.8') }); f.text('redundancy, public', 610, 520, { size: 34, color: C.red, alpha: on(f, 'bill2@0.65') }) })
}, C.gold)
const blocks: Scene = S('bill3', 'bill3', 'With a perfect PUF', (f) => { for (let i = 0; i < 19; i++) { const x = 100 + (i % 10) * 110, y = 200 + Math.floor(i / 10) * 130, k = on(f, `bill3@${0.3 + i * 0.02}`); f.box(x, y, 96, 100, { r: 14, fill: C.panel, stroke: C.gold, alpha: k }); f.text('7', x + 48, y + 50, { size: 48, weight: 700, color: C.gold, alpha: k }) } f.text('19 blocks × 7 = 133 ≥ 128', W / 2, 550, { size: 60, weight: 700, color: C.green, alpha: on(f, 'bill3@0.75') }) }, C.green)
const zero: Scene = S('bill4', 'bill6', 'With a biased PUF', (f) => {
  const p = plot(f, { x: 170, y: 160, w: 650, h: 390, x0: 50, x1: 60, y0: -14, y1: 8, xl: 'share of ones (%)', xt: [[50, '50'], [55, '55'], [58.6, '58.6']], yt: [[7, '7'], [0, '0']], yl: 'provable secret bits per block' })
  p.fn((v) => 64 * -Math.log2(v / 100) - 57, C.gold, during(f, 'bill4@0.05', 'bill4@0.5')); const at = 64 * -Math.log2(0.55) - 57; f.dot(p.X(55), p.Y(at), 13 * on(f, 'bill4@0.45'), C.red); f.dot(p.X(58.6), p.Y(-14), 13 * on(f, 'bill6@0.6'), C.pink); f.pill('Artix-7', p.X(58.6) - 40, p.Y(-10.5), C.pink, { size: 30, alpha: on(f, 'bill6@0.6') })
  card(f, 870, 180, 350, 150, C.red, 'bill4@0.55', { title: 'nothing left', sub: 'below zero at 55 %', size: 44 }); card(f, 870, 360, 350, 180, C.gold, 'bill5@0.45', { title: 'not broken, not proven', sub: 'you cannot show there is a secret', size: 36 })
}, C.red)
const PAIRS: [number, number][] = [[1, 1], [0, 1], [1, 0], [1, 1], [0, 0], [0, 1], [1, 1], [1, 0]]
const vn: Scene = S('bias1', 'bias4', "Von Neumann's trick", (f) => {
  const k = on(f, 'bias1@0.6', 1.2, linear); let out = 0
  PAIRS.forEach(([a, b], i) => { const x = 110 + i * 137, eq = a === b, d = on(f, `bias2@${(eq ? 0.1 : 0.45) + i * 0.02}`); f.alpha(clamp(k * 9 - i) * (eq ? 1 - 0.75 * d : 1), () => bits(f, [a, b], x, 180, 54, { color: C.gold })); if (eq) mark(f, false, x + 54, 207, 44, d); else { const xx = 390 + out * 130; out++; f.path([[x + 54, 245], [xx + 40, 350]], C.dim, 4, d); f.alpha(d, () => bits(f, [a], xx, 360, 80, { color: C.green })) } })
  card(f, 160, 480, 440, 110, C.green, 'bias3@0.2', { title: 'P(01) = P(10)', size: 46 }); card(f, 680, 480, 440, 110, C.red, 'bias4@0.2', { title: 'over half thrown away', size: 38 })
  says(f, [['bias3@0.55', 'the bias is gone', C.green], ['bias4@0.6', 'so build a bigger PUF']], 645)
}, C.green)
const att: Scene = S('att1', 'att2b', 'Helper data is an attack surface', (f) => {
  const n = Math.max(0, Math.floor(f.since('att2') / 1.6)), i = (n * 5) % 16, ok = coin(n * 3 + 1); f.text('helper data in flash', 640, 160, { size: 34, color: C.blue }); bits(f, f.since('att2') > 0 ? flipAt(HELP, [i]) : HELP, 224, 195, 52, { color: C.blue, mark: (j) => (f.since('att2') > 0 && j === i ? C.red : undefined) })
  icon(f, 'thief', 200, 430, 150, C.red); f.chip(640, 430, 190, { color: C.brand })
  f.alpha(on(f, 'att2@0.4'), () => { f.pill(ok ? 'boots' : 'fails', 900, 430, ok ? C.green : C.red, { size: 46, solid: true }); f.text(`tries: ${n}`, 1120, 430, { size: 40, color: C.dim }) })
  says(f, [['att1@0.55', 'public, but nobody may change it'], ['att2@0.7', 'boot or fail: every try leaks a little', C.red]], 620)
}, C.red)
const guard: Scene = S('att3', 'att3', 'Bind it, check it, limit it', (f) => { flow(f, [['att3@0.05', 'helper data', 210, 260, 280, 120, C.blue], ['att3@0.2', 'hash with key', 600, 260, 300, 120, C.brand], ['att3@0.4', 'match?', 960, 260, 200, 120, C.gold], ['att3@0.55', 'stop', 960, 480, 200, 110, C.red], ['att3@0.75', 'count attempts', 600, 480, 300, 110, C.pink]], [['att3@0.2', 0, 1], ['att3@0.4', 1, 2], ['att3@0.55', 2, 3], ['att3@0.75', 3, 4]], { size: 38 }) }, C.green)
const end = recap('recap1', 'lab', [['recap1@0.1', 'Correct errors with a code', 'helper data carries no secret alone', C.teal], ['recap1@0.4', 'Count with min-entropy', 'then squeeze with a hash', C.gold], ['recap2', 'Remove bias first', 'looking random is not enough', C.red]], 'Your turn', ['fuzzy extractor', 'min-entropy'])

export const scenes: Scene[] = [hook, intro, two, ent, pad, example, copies, qr, far, rep, stack, help, why, rec, kdf, bill, blocks, zero, vn, att, guard, end]
