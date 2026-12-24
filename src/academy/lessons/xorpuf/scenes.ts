import { C, clamp, type Frame, lerp, type Scene, W } from '../../engine'
import { actor, bars, bits, card, coin, count, during, gate, gauss, hbars, icon, linear, list, mark, on, para, plot, recap, rnd, S, says, title, wave } from '../../kit'

/** A single arbiter chain drawn as a race of two dots. */
function chain(f: Frame, x: number, y: number, w: number, col: string, bit: string, o: { shake?: number; alpha?: number; seed?: number } = {}) {
  f.alpha(o.alpha ?? 1, () => {
    f.box(x, y - 34, w, 68, { r: 16, fill: C.panel, stroke: col })
    const s = o.seed ?? 0, n = Math.floor(f.t * 0.7 + s * 0.13), u = (f.t * 0.7 + s * 0.13) % 1, lead = 0.05 * (rnd(n + s * 9) - 0.5) * (o.shake ?? 1)
    for (const [dy, c, d] of [[-13, C.blue, lead], [13, C.pink, -lead]] as const) { f.path([[x + 20, y + dy], [x + w - 20, y + dy]], '#6b4e33', 4); const px = x + 20 + (w - 40) * clamp(u + d); f.glow(px, y + dy, 28, c, 0.8); f.dot(px, y + dy, 6, c) }
    f.text(bit, x + w + 34, y, { size: 42, mono: true, color: C.gold })
  })
}
const SIGNS = Array.from({ length: 190 }, (_, i) => [(rnd(i * 3) - 0.5) * 2, (rnd(i * 3 + 1) - 0.5) * 2] as const)
/** Points coloured by one line, or by the product of two. */
function field(f: Frame, x: number, y: number, s: number, two: number, k = 1) {
  f.box(x - s - 14, y - s - 14, 2 * s + 28, 2 * s + 28, { r: 18, fill: C.panel, stroke: C.line })
  SIGNS.forEach(([a, b], i) => { const q = clamp(k * SIGNS.length - i); if (!q) return; const l1 = a * 0.8 + b * 0.6 > 0, l2 = a * 0.55 - b * 0.83 > 0, one = two > 0.5 ? l1 !== l2 : l1; f.dot(x + a * s, y + b * s, 8, one ? C.green : C.pink, 0.95 * q) })
}
const L1 = (x: number, y: number, s: number): [number, number][] => [[x - 0.6 * s * 1.05, y + 0.8 * s * 1.05], [x + 0.6 * s * 1.05, y - 0.8 * s * 1.05]]
const L2 = (x: number, y: number, s: number): [number, number][] => [[x - 0.83 * s * 1.05, y - 0.55 * s * 1.05], [x + 0.83 * s * 1.05, y + 0.55 * s * 1.05]]

const years: [number, string, string][] = [[2002, 'arbiter PUF', '2010 linear model'], [2007, 'XOR arbiter PUF', '2015 reliability attack'], [2019, 'Interpose PUF', '2020 split attack']]
const hook: Scene = S('hook', 'hook', 'Last time: broken with 640 answers', (f) => {
  f.chip(340, 350, 260, { label: 'PUF', color: C.red, heat: 0.5 * on(f, 'hook@0.35') }); mark(f, false, 340, 350, 190, 'hook@0.4')
  f.arrow(520, 350, 720, 350, C.dim, on(f, 'hook@0.55'), 8)
  f.chip(920, 350, 260, { label: '?', color: C.green, alpha: on(f, 'hook@0.6') })
  says(f, [['hook@0.6', 'so make it harder for the attacker?', C.green]], 610)
})
const hook2: Scene = S('hook2', 'hook2', 'Twenty years of design and break', (f) => {
  f.path([[90, 360], [1190, 360]], C.dim, 6, during(f, 'hook2', 'hook2@0.4'))
  years.forEach(([y, name, broke], i) => {
    const x = 240 + i * 400, k = on(f, `hook2@${0.12 + i * 0.26}`), b = on(f, `hook2@${0.26 + i * 0.26}`)
    f.dot(x, 360, 14, C.brand, k); f.text(String(y), x, 405, { size: 34, color: C.dim, alpha: k }); card(f, x - 175, 190, 350, 110, C.green, k, { title: name, size: 38 })
    card(f, x - 175, 460, 350, 110, C.red, b, { title: broke, size: 30 }); mark(f, false, x + 160, 205, 34, b)
  })
})
const intro = title('title', 'Strong PUF, weak security', 'a story that ends in one design rule', (f, k) => { for (let i = 0; i < 9; i++) f.path([[60, 60 + i * 75], [420, 60 + i * 75], [860, 60 + ((i * 4) % 9) * 75], [1220, 60 + ((i * 4) % 9) * 75]], i % 2 ? C.deep : C.brand, 4, k, { alpha: 0.16 }) }, 92)
const kinds: Scene = S('strong', 'weak2', 'Strong and weak are about counting', (f) => {
  const w = on(f, 'weak'), n = on(f, 'weak2')
  f.box(50, 130, 570, 440, { r: 26, fill: C.panel, stroke: C.gold, lw: 4 }); f.text('Strong PUF', 335, 180, { size: 46, weight: 700, color: C.gold })
  const m = Math.floor(clamp(f.since('strong') / 5) * 260); for (let i = 0; i < m; i++) f.dot(90 + rnd(i) * 490, 230 + rnd(i + 900) * 210, 5, i % 3 ? C.deep : C.gold, 0.9)
  f.text('2⁶⁴ possible questions', 335, 500, { size: 40, weight: 700, alpha: on(f, 'strong@0.4') })
  f.alpha(w, () => {
    f.box(660, 130, 570, 440, { r: 26, fill: C.panel, stroke: C.teal, lw: 4 }); f.text('Weak PUF', 945, 180, { size: 46, weight: 700, color: C.teal })
    for (let i = 0; i < 6; i++) f.dot(745 + i * 80, 300, 14, C.teal, on(f, `weak@${0.1 + i * 0.05}`)); f.text('a handful of questions', 945, 370, { size: 34, color: C.dim })
    icon(f, 'key', 945, 440, 90, C.teal, on(f, 'weak@0.55')); f.text('one job: make a key', 945, 510, { size: 38, weight: 700, alpha: on(f, 'weak@0.55') })
  })
  if (n > 0) says(f, [['weak2', 'strong ≠ secure      weak ≠ bad', C.red]], 635, 46)
})
const promise: Scene = S('promise', 'promise2', 'The promise: a book of one-time passwords', (f) => {
  actor(f, 'server', 'server', 200, 300, 150, C.blue); actor(f, 'chip', 'device', 1090, 300, 170, C.gold)
  const n = 6, q = f.since('promise2') / 1.1
  f.box(400, 130, 470, 470, { r: 24, fill: C.panel, stroke: C.line }); f.text('challenge', 530, 170, { size: 30, color: C.dim }); f.text('answer', 760, 170, { size: 30, color: C.dim })
  for (let i = 0; i < n; i++) { const y = 225 + i * 62, k = on(f, `promise@${0.25 + i * 0.07}`), used = clamp(q - i); f.alpha(k * (1 - 0.5 * used), () => { f.text(Array.from({ length: 8 }, (_, j) => (rnd(i * 8 + j) > 0.5 ? 1 : 0)).join(''), 530, y, { size: 34, mono: true, color: C.blue }); f.text(rnd(i + 50) > 0.5 ? '1' : '0', 760, y, { size: 38, mono: true, color: C.gold }) }); f.path([[430, y], [840, y]], C.red, 5, used) }
  const u = q % 1; if (q > 0 && q < n) { f.glow(lerp(870, 1000, u), 300, 60, C.blue, 0.8); f.dot(lerp(870, 1000, u), 300, 10, C.blue) }
  says(f, [['promise@0.6', 'store the pairs once'], ['promise2@0.35', 'use a pair, cross it out']])
})
const cond: Scene = S('cond', 'cond', 'But there is a condition', (f) => {
  icon(f, 'thief', 190, 330, 170, C.red); f.text('has seen', 190, 470, { size: 32, color: C.dim })
  for (let i = 0; i < 20; i++) f.pill(rnd(i * 7) > 0.5 ? '1' : '0', 400 + (i % 5) * 66, 200 + Math.floor(i / 5) * 78, C.blue, { size: 28, mono: true, alpha: on(f, `cond@${0.1 + i * 0.015}`) })
  f.arrow(750, 330, 870, 330, C.dim, on(f, 'cond@0.55'), 7); const k = on(f, 'cond@0.6'); f.glow(1010, 330, 170, C.gold, 0.5 * k); f.text('?', 1010, 330, { size: 200, weight: 700, color: C.gold, alpha: k })
  says(f, [['cond@0.65', 'the next answer must stay unpredictable']], 610)
}, C.gold)
const line: Scene = S('line1', 'line2', 'Why one chain falls: one straight line', (f) => {
  const k = during(f, 'line2@0.05', 'line2@0.85'), x = 640, y = 350, s = 200
  field(f, x, y, s, 0, on(f, 'line1@0.2', 2, linear))
  const steps = Math.floor(k * 12), a0 = 1.9 * (1 - k) * (steps % 2 ? 1 : 0.7), [p, q] = L1(x, y, s), rot = (pt: [number, number], a: number): [number, number] => [x + (pt[0] - x) * Math.cos(a) - (pt[1] - y) * Math.sin(a), y + (pt[0] - x) * Math.sin(a) + (pt[1] - y) * Math.cos(a)]
  f.path([rot(p, a0), rot(q, a0)], C.text, 8, on(f, 'line1@0.55', 1))
  f.text('sign( w · Φ )', 210, 300, { size: 48, weight: 700, color: C.gold, alpha: on(f, 'line1@0.35') }); f.dot(140, 400, 12, C.green); f.text('answer 1', 170, 400, { size: 32, align: 'left', color: C.green }); f.dot(140, 450, 12, C.pink); f.text('answer 0', 170, 450, { size: 32, align: 'left', color: C.pink })
  f.alpha(on(f, 'line2'), () => { f.text('answers seen', 1070, 260, { size: 32, color: C.dim }); f.text(String(Math.round(20 + k * 620)), 1070, 320, { size: 72, weight: 700, color: C.gold }) })
  says(f, [['line2@0.45', 'every answer turns the line a little']])
})
const line3: Scene = S('line3', 'line3', 'The original attack, 2010', (f) => {
  count(f, 18000, 380, 320, 'line3@0.15', { size: 110 }); f.text('answers', 380, 420, { size: 40, color: C.dim }); f.arrow(590, 330, 660, 330, C.dim, on(f, 'line3@0.45'), 7)
  count(f, 99.9, 950, 320, 'line3@0.5', { size: 130, digits: 1, post: ' %', color: C.red }); f.text('of new answers predicted', 950, 420, { size: 36, color: C.dim, alpha: on(f, 'line3@0.5') })
}, C.red)
const xor: Scene = S('xor1', 'xor2', 'The idea: XOR several races', (f) => {
  const g = on(f, 'xor2@0.05'), v = Array.from({ length: 4 }, (_, i) => coin(Math.floor(f.t * 0.7) * 5 + i))
  bits(f, '10110100'.split(''), 60, 325, 26, { color: C.blue, cols: 4, show: false }); f.text('challenge', 112, 420, { size: 30, color: C.blue })
  for (let i = 0; i < 4; i++) { const y = 175 + i * 118, k = on(f, `xor1@${0.35 + i * 0.1}`); f.path([[175, 352], [215, 352], [215, y], [255, y]], C.blue, 4, k); chain(f, 260, y, 420, C.brand, g > 0.5 ? '•' : String(v[i]), { alpha: k, seed: i }); f.path([[735, y], [800, y], [800, lerp(y, 352, 0.75)], [850, lerp(y, 352, 0.75)]], C.dim, 5, g) }
  f.alpha(g, () => { gate(f, 'XOR', 915, 352, 150); f.path([[985, 352], [1070, 352]], C.gold, 6); f.text(String(v.reduce((a, b) => a ^ b, 0)), 1120, 354, { size: 100, weight: 700, mono: true, color: C.gold }) })
  says(f, [['xor2@0.5', 'one bit out, nobody sees who said what', C.green]], 665)
})
const patch: Scene = S('xor3', 'xor3b', 'The straight line is gone', (f) => {
  const two = during(f, 'xor3@0.15', 'xor3@0.3'), x = 640, y = 360, s = 205
  field(f, x, y, s, two); f.path(L1(x, y, s), C.text, 7, on(f, 'xor3@0.35')); f.path(L2(x, y, s), C.text, 7, on(f, 'xor3@0.45'))
  f.text('line 1  ×  line 2', 210, 330, { size: 44, weight: 700, color: C.gold, alpha: on(f, 'xor3@0.4') })
  const t = on(f, 'xor3b@0.55'); if (t > 0) { const a = f.t * 0.9; f.path([[x - Math.cos(a) * 240, y - Math.sin(a) * 240], [x + Math.cos(a) * 240, y + Math.sin(a) * 240]], C.red, 7, 1, { dash: [16, 12], alpha: t }) }
  f.alpha(t, () => para(f, 'no single line can separate these', 1070, 350, 280, { size: 38, color: C.red, weight: 700 }))
})
const lin: Scene = S('xor4', 'xor4', 'A linear model on a 2-chain XOR', (f) => {
  bars(f, 200, 560, 880, 340, 100, [['xor4@0.05', 'coin toss', 50, '50 %', C.dim], ['xor4@0.4', 'linear model', 55, '≈ 55 %', C.pink]], 38)
}, C.pink)
const trap: Scene = S('trap1', 'trap2', 'The trap', (f) => {
  card(f, 140, 170, 440, 190, C.pink, 'trap1@0.05', { title: 'my model failed', size: 46 }); f.arrow(600, 265, 680, 265, C.dim, on(f, 'trap1@0.25'), 8); card(f, 700, 170, 440, 190, C.green, 'trap1@0.3', { title: 'so it is secure', size: 46 })
  mark(f, false, 1130, 180, 90, 'trap1@0.65')
  const keys = ['line', 'curve', 'product of lines', 'neural net']; f.alpha(on(f, 'trap2'), () => f.text('a good attacker tries the next model', W / 2, 450, { size: 38, color: C.dim }))
  keys.forEach((s, i) => { const k = on(f, `trap2@${0.25 + i * 0.15}`); f.pill(s, [190, 440, 740, 1070][i], 550, i === 2 ? C.gold : i === 0 ? C.red : C.brand, { size: 36, alpha: k }) })
}, C.red)
const right: Scene = S('right1', 'right2', 'A model shaped like the circuit', (f) => {
  for (let i = 0; i < 3; i++) { const y = 190 + i * 125, k = on(f, `right1@${0.1 + i * 0.12}`); f.alpha(k, () => { f.text(`w${'₁₂₃'[i]} · Φ`, 170, y, { size: 48, weight: 700, color: C.pink }); f.arrow(270, y, 390, lerp(y, 315, 0.7), C.dim, 1, 5); for (let j = 0; j < 9; j++) f.box(80 + j * 20, y + 34, 14, 8 + 18 * Math.abs(Math.sin(f.t * 1.3 + j * 2 + i)), { r: 3, fill: C.pink, alpha: 0.7 }) }) }
  const m = on(f, 'right1@0.55'); f.alpha(m, () => { f.dot(460, 315, 52, C.panel2); f.box(408, 263, 104, 104, { r: 52, stroke: C.gold, lw: 6 }); f.text('×', 460, 315, { size: 70, color: C.gold }) }); f.text('all learned together', 300, 585, { size: 34, color: C.dim, alpha: on(f, 'right1@0.7') })
  bars(f, 640, 530, 560, 340, 100, [['right2@0.15', 'linear', 55, '55 %', C.dim], ['right2@0.35', '2 chains', 99, '99 %', C.red], ['right2@0.5', '3 chains', 97, '97 %', C.red]], 32)
  f.text('book simulation', 920, 625, { size: 30, color: C.dim, alpha: on(f, 'right2@0.3') })
})
const cost: Scene = S('right3', 'right4', 'The attacker pays in answers', (f) => {
  const it: [string, string, number, string, string][] = [['right3@0.1', '1 chain', 2.8, '640', C.green], ['right3@0.4', '2 chains', 3.6, 'a few thousand', C.gold], ['right3@0.65', '3 chains', 4.3, '20,000', C.gold], ['right4@0.15', '5 or more', 6.4, 'millions', C.red]]
  hbars(f, 70, 170, 230, 590, 6.4, it, { h: 78, gap: 32, size: 38 }); f.text('bar length: number of digits (log scale)', 300, 610, { size: 28, align: 'left', color: C.dim, alpha: on(f, 'right3@0.3') })
  says(f, [['right4@0.6', 'hard is not impossible', C.red]], 665)
})
const rel: Scene = S('rel1', 'rel2', 'Noise: one wrong chain flips everything', (f) => {
  const w = on(f, 'rel2@0.45')
  for (let i = 0; i < 4; i++) { const y = 175 + i * 115, bad = i === 2 && w > 0; chain(f, 120, y, 520, bad ? C.red : C.brand, bad ? '0' : '1', { seed: i, shake: bad ? 0.1 : 1.6 }); if (bad) f.glow(676, y, 80, C.red, 0.7); f.path([[715, y], [780, lerp(y, 347, 0.75)], [830, lerp(y, 347, 0.75)]], C.dim, 5) }
  gate(f, 'XOR', 895, 347, 150, w > 0.5 ? C.red : C.brand); f.path([[965, 347], [1050, 347]], C.gold, 6); f.text(w > 0.5 ? '1' : '0', 1110, 349, { size: 120, weight: 700, mono: true, color: w > 0.5 ? C.red : C.green })
  says(f, [['rel1@0.5', 'more XOR is not free'], ['rel2@0.6', 'one mistake, a wrong output', C.red]], 665)
})
const ERR = 0.015
const errs: Scene = S('rel3', 'rel3b', 'Errors add up with the chains', (f) => {
  const p = plot(f, { x: 160, y: 150, w: 960, h: 400, x0: 0, x1: 12, y0: 0, y1: 18, xl: 'number of XORed chains', xt: [[1, '1'], [3, '3'], [6, '6'], [10, '10']], yt: [[5, '5 %'], [10, '10 %'], [15, '15 %']] })
  const e = (n: number) => 50 * (1 - (1 - 2 * ERR) ** n); p.fn(e, C.red, lerp(0.02, 0.3, during(f, 'rel3@0.1', 'rel3@0.6')) + 0.7 * during(f, 'rel3b@0.2', 'rel3b@0.6'))
  for (const [n, w, l] of [[1, 'rel3@0.3', '1.5 %'], [3, 'rel3@0.65', '≈ 4.4 %'], [10, 'rel3b@0.55', '≈ 13 %']] as const) { const k = on(f, w); f.dot(p.X(n), p.Y(e(n)), 13 * k, C.gold); f.text(l, p.X(n) + 10, p.Y(e(n)) - 42, { size: 42, weight: 700, color: C.gold, alpha: k }) }
})
const fires: Scene = S('rel4', 'rel5', 'Between two fires', (f) => {
  const q = f.t < f.at('rel5') ? Math.sin(f.since('rel4') * 1.1) : 0.2 * Math.sin(f.t)
  f.glow(150, 330, 260, C.red, 0.5 + 0.2 * Math.sin(f.t * 5)); f.glow(1130, 330, 260, C.pink, 0.5 + 0.2 * Math.cos(f.t * 6))
  card(f, 60, 240, 330, 170, C.red, 'rel4@0.15', { title: 'few chains', sub: 'gets modelled', size: 42 }); card(f, 890, 240, 330, 170, C.pink, 'rel4@0.45', { title: 'many chains', sub: 'makes mistakes', size: 42 })
  f.chip(640 + q * 110, 325, 200, { label: 'PUF' }); f.path([[420, 470], [860, 470]], C.dim, 5)
  for (const [w, s, x, c] of [['rel5@0.1', 'area ↑', 330, C.gold], ['rel5@0.25', 'energy ↑', 620, C.gold], ['rel5@0.5', 'extra security ↓', 950, C.red]] as const) f.pill(s, x, 580, c, { size: 38, alpha: on(f, w) })
})
const beck: Scene = S('beck1', 'beck3', '2015: Becker keeps the noise', (f) => {
  const shaky = (i: number) => i === 1
  for (let c = 0; c < 4; c++) { const y = 215 + c * 92, k = on(f, `beck2@${0.02 + c * 0.05}`); if (k <= 0) continue
    f.text(`question ${c + 1}`, 90, y, { size: 34, align: 'left', color: C.blue, alpha: k })
    bits(f, Array.from({ length: 10 }, (_, i): number => (shaky(c) ? (rnd(i * 3 + 7) > 0.5 ? 1 : 0) : c % 2)), 300, y - 28, 58, { color: shaky(c) ? C.gold : C.brand, k: during(f, `beck2@${0.05 + c * 0.05}`, `beck2@${0.4 + c * 0.05}`) })
    f.text(shaky(c) ? 'unstable' : 'stable', 1050, y, { size: 38, weight: 700, color: shaky(c) ? C.gold : C.dim, alpha: on(f, 'beck2@0.5') }) }
  if (f.t < f.at('beck2')) { f.text('noise', W / 2, 330, { size: 130, weight: 700, color: C.gold, alpha: on(f, 'beck1@0.5') }); wave(f, 200, 480, 880, (u) => 38 * gauss(Math.floor(u * 160) + Math.floor(f.t * 8) * 200) * 0.5, C.gold, { alpha: on(f, 'beck1@0.5'), lw: 4 }) }
  f.text('10 repeats of the same challenge', W / 2, 150, { size: 32, color: C.dim, alpha: on(f, 'beck2') })
  says(f, [['beck1@0.6', 'why throw it away?'], ['beck2@0.65', 'unstable = one race was nearly a tie'], ['beck3@0.4', 'so each chain can be learned alone', C.red]])
}, C.gold)
const divide: Scene = S('beck4', 'beck4', 'Divide and conquer again', (f) => {
  for (let i = 0; i < 4; i++) { const y = 175 + i * 115, k = on(f, `beck4@${0.25 + i * 0.15}`); f.push(-0 + 90 * k * (i % 2 ? 1 : -1), 0, 1, () => { chain(f, 360, y, 500, k > 0.5 ? C.red : C.brand, '', { seed: i }); if (k > 0) mark(f, false, 610, y, 60, k) }) }
  says(f, [['beck4@0.5', 'not 4 secrets at once, but 4 times one secret', C.red]], 665)
}, C.red)
const never: Scene = S('beck5', 'beck6', 'Never the same question twice', (f) => {
  actor(f, 'thief', 'attacker', 170, 300, 150, C.red); f.chip(1010, 300, 230, { color: C.green, label: 'PUF' })
  const n = Math.floor(f.since('beck5') / 2), u = (f.since('beck5') / 2) % 1, rep = n % 2 === 1
  f.pill('10110', lerp(320, 720, clamp(u * 1.6)), 300, rep ? C.red : C.blue, { size: 38, mono: true, alpha: u < 0.85 ? 1 : 0 }); f.path([[790, 190], [790, 410]], C.green, 10, on(f, 'beck5@0.2')); if (rep && u > 0.6) mark(f, false, 790, 300, 70, 1)
  card(f, 250, 480, 370, 130, C.green, 'beck6@0.15', { title: 'remember', sub: 'which were asked', size: 38 }); card(f, 660, 480, 370, 130, C.teal, 'beck6@0.5', { title: 'add its own part', sub: 'chip nonce', size: 38 })
  says(f, [['beck5@0.6', 'the protocol must do it, not the circuit', C.green], ['beck6', '']], 660)
}, C.green)
const ipuf: Scene = S('ipuf1', 'ipuf3', '2019: the Interpose PUF', (f) => {
  const sp = on(f, 'ipuf3@0.15', 1), dy = 40 * sp
  card(f, 90, 170 - dy * 0.4, 420, 130, C.blue, 'ipuf1@0.25', { title: 'layer 1: XOR PUF', size: 38 }); card(f, 560, 370 + dy * 0.4, 620, 130, C.purple, 'ipuf1@0.45', { title: 'layer 2: XOR PUF', size: 38 })
  const k = on(f, 'ipuf1@0.6', 1.2) * (1 - sp); bits(f, '01101'.split(''), 580, 300 + dy * 0.4, 52, { color: C.blue, k: on(f, 'ipuf1@0.45') }); bits(f, '10010'.split(''), 900, 300 + dy * 0.4, 52, { color: C.blue, k: on(f, 'ipuf1@0.45') })
  f.path([[510, 235], [870, 235], [870, 300]], C.gold, 7, k); f.alpha(k, () => bits(f, ['?'], 844, 300, 52, { color: C.gold, mark: () => C.gold }))
  f.pill('resists both attacks', 330, 580, C.green, { size: 36, alpha: on(f, 'ipuf2@0.1') }); f.pill('broken within a year', 850, 580, C.red, { size: 36, alpha: on(f, 'ipuf2@0.6') })
  mark(f, false, 95, 175 - dy * 0.4, 70, 'ipuf3@0.4'); mark(f, false, 1170, 385 + dy * 0.4, 70, 'ipuf3@0.6')
  says(f, [['ipuf3@0.6', 'split the layers, break each alone', C.red]], 665)
})
const pattern: Scene = S('pattern', 'pattern2', 'The pattern', (f) => {
  for (let i = 0; i < 6; i++) { const k = on(f, `pattern@${0.15 + i * 0.12}`), atk = i % 2, s = 0.86 + Math.floor(i / 2) * 0.12; f.push(140 + i * 200, 300, s, () => { f.box(-80, -52, 160, 104, { r: 18, fill: C.panel2, stroke: atk ? C.red : C.green, lw: 5, alpha: k }); f.text(atk ? 'attack' : 'design', 0, 0, { size: 34, weight: 700, color: atk ? C.red : C.green, alpha: k }) }) }
  const k = on(f, 'pattern2@0.15'); f.alpha(k, () => { f.box(240, 440, 800, 120, { r: 20, fill: '#1d150e', stroke: C.line }); const u = during(f, 'pattern2@0.4', 'pattern2@0.7'); f.path([[280, 535], [520, 465]], C.gold, 7, u); f.path([[500, 465], [760, 535]], C.gold, 7, u); f.path([[740, 535], [1000, 465]], C.gold, 7, u) })
  says(f, [['pattern2@0.5', 'the lines are still there underneath']], 630)
})
const rule: Scene = S('rule1', 'rule2', 'The design rule', (f) => {
  const g = on(f, 'rule2'); f.alpha(1 - 0.75 * g, () => { f.text('security = "nobody can learn my PUF"', W / 2, 200, { size: 46, weight: 700 }); mark(f, false, 1150, 200, 80, 'rule1@0.45') })
  f.alpha(g, () => f.box(100, 300, 800, 220, { r: 28, fill: '#120f0a', stroke: C.green, lw: 5 }))
  const xs = [220, 490, 760], ls = ['weak PUF', 'key', 'AES, HMAC'], cs = [C.teal, C.gold, C.blue]
  ls.forEach((l, i) => { const k = on(f, `rule2@${0.1 + i * 0.2}`); card(f, xs[i] - 105, 355, 210, 110, cs[i], k, { title: l, size: 36 }); if (i) f.arrow(xs[i - 1] + 110, 410, xs[i] - 125, 410, C.dim, k) })
  f.arrow(910, 410, 1000, 410, C.blue, on(f, 'rule2@0.65'), 7); f.text('proofs only', 1130, 412, { size: 38, color: C.blue, alpha: on(f, 'rule2@0.65') })
  says(f, [['rule2@0.7', 'nothing left to learn from', C.green]], 610)
}, C.green)
const ask: Scene = S('rule3', 'rule3', 'When a paper says "secure"', (f) => {
  icon(f, 'doc', 240, 350, 300, C.dim); f.text('PUF', 240, 545, { size: 50, weight: 700, color: C.brand })
  list(f, 460, 230, 720, [['rule3@0.4', 'Which models did you try?', undefined, C.gold], ['rule3@0.65', 'With how many answers?', undefined, C.blue]], { h: 110, size: 46, gap: 30 })
})
const end = recap('recap1', 'lab', [['recap1@0.1', 'A failed model is not a proof', 'try the model shaped like the circuit', C.red], ['recap1@0.5', 'XOR adds work, and errors', 'both grow with every chain', C.gold], ['recap2', 'Noise can be a leak', 'never answer the same question twice', C.pink]], 'Your turn', ['PUF modelling attack'])

export const scenes: Scene[] = [hook, hook2, intro, kinds, promise, cond, line, line3, xor, patch, lin, trap, right, cost, rel, errs, fires, beck, divide, never, ipuf, pattern, rule, ask, end]
