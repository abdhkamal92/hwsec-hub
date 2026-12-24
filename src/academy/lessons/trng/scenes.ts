import { C, clamp, type Frame, lerp, type Scene, W } from '../../engine'
import { actor, bits, card, coin, during, flow, gate, gauss, icon, linear, list, mark, on, plot, recap, rnd, S, says, title, wave } from '../../kit'

const sq = (u: number, n: number, off = 0) => (((u * n + off) % 1) + 1) % 1 < 0.5 ? 1 : 0
/** Edges of a clock whose position error grows with the square root of time. Many runs drawn on top of each other. */
function eyes(f: Frame, x: number, y: number, w: number, h: number, edges: number, sigma: number, k: number, col = C.brand) {
  const dx = w / edges
  for (let r = 0; r < 14; r++) { let j = 0; const p: [number, number][] = [[x, y]]; for (let e = 1; e <= edges; e++) { j += gauss(r * 50 + e) * sigma; const X = Math.max(p[p.length - 1][0], x + e * dx + j * dx); const lo = e % 2 ? y : y - h; p.push([X, lo], [X, e % 2 ? y - h : y]) } f.path(p, col, 2.5, k, { alpha: 0.4 }) }
}
const bellAt = (f: Frame, x: number, y: number, s: number, h: number, col: string, alpha = 1) => f.path(Array.from({ length: 61 }, (_, i) => { const u = (i - 30) / 10; return [x + u * s, y - h * Math.exp((-u * u) / 2)] as [number, number] }), col, 6, 1, { alpha })

const hook: Scene = S('hook', 'hook2', 'Everything needs unguessable numbers', (f) => {
  const b = on(f, 'hook2@0.05'); f.alpha(1 - 0.7 * b, () => ['keys', 'nonces', 'masks'].forEach((l, i) => { const k = on(f, `hook@${0.25 + i * 0.13}`); card(f, 130 + i * 360, 150, 300, 110, C.brand, k, { title: l, size: 48 }); f.arrow(640, 400, 280 + i * 360, 285, C.dim, k, 5) }))
  const d = Math.floor(f.t * 3) % 6; f.push(640, 470, 1, () => { f.box(-70, -70, 140, 140, { r: 26, fill: C.panel2, stroke: C.gold, lw: 6 }); [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][d].forEach((q) => f.dot(-40 + (q % 3) * 40, -40 + Math.floor(q / 3) * 40, 12, C.gold)) }, 0.15 * Math.sin(f.t * 6))
  f.alpha(b, () => { icon(f, 'server', 250, 470, 130, C.blue); f.text('same every time', 250, 575, { size: 32, color: C.blue }); f.text('randomness?', 1000, 470, { size: 54, weight: 700, color: C.gold }) })
})
const intro = title('title', 'TRNG', 'making a product out of noise', (f, k) => { wave(f, 60, 570, 1160, (u) => 46 * gauss(Math.floor(u * 220) + Math.floor(f.t * 12) * 300) * 0.5, C.deep, { k, n: 220, lw: 3, alpha: 0.7 }) }, 150)
const kinds: Scene = S('prng', 'prac', 'Two kinds of random', (f) => {
  const p = on(f, 'prac'); card(f, 60, 140, 560, 330, C.blue, 'prng', {}); card(f, 660, 140, 560, 330, C.gold, 'trng', {})
  f.alpha(on(f, 'prng'), () => { f.text('PRNG: a formula', 340, 190, { size: 44, weight: 700, color: C.blue }); f.pill('seed 7', 170, 300, C.blue, { size: 34 }); f.arrow(248, 300, 282, 300, C.dim); const n = Math.floor(f.t * 2); f.text(Array.from({ length: 6 }, (_, i) => Math.floor(rnd((n + i) % 40) * 10)).join(' '), 462, 300, { size: 44, mono: true }); f.text('know the seed, know everything', 340, 410, { size: 32, color: C.red, alpha: on(f, 'prng@0.6') }) })
  f.alpha(on(f, 'trng'), () => { f.text('TRNG: physics', 940, 190, { size: 44, weight: 700, color: C.gold }); wave(f, 700, 300, 480, (u) => 32 * gauss(Math.floor(u * 120) + Math.floor(f.t * 10) * 130) * 0.6, C.gold, { n: 120, lw: 4 }); f.text('no seed, nothing to steal', 940, 410, { size: 32, color: C.green, alpha: on(f, 'trng@0.6') }) })
  f.alpha(p, () => { f.arrow(880, 485, 700, 545, C.gold, 1, 6); f.text('seed', 890, 540, { size: 34, color: C.gold }); f.arrow(420, 485, 570, 545, C.blue, 1, 6); f.text('speed', 420, 540, { size: 34, color: C.blue }); f.text('in practice: both together', W / 2, 620, { size: 46, weight: 700, color: C.green }) })
})
const nonce: Scene = S('nonce', 'nonce', 'One repeated number, one lost key', (f) => {
  for (let i = 0; i < 3; i++) { const k = on(f, `nonce@${0.2 + i * 0.12}`); card(f, 120, 150 + i * 130, 480, 110, C.blue, k, { title: `signature ${i + 1}`, size: 38 }); f.pill('k = 4', 700, 205 + i * 130, C.red, { size: 36, mono: true, alpha: k }) }
  const k = on(f, 'nonce@0.65'); f.arrow(790, 340, 890, 340, C.dim, k, 7); icon(f, 'key', 1030, 310, 170, C.red, k); f.text('secret key', 1030, 420, { size: 40, weight: 700, color: C.red, alpha: k }); says(f, [['nonce@0.7', 'two equations, solved on paper', C.red]], 600)
}, C.red)
const jit: Scene = S('jit1', 'jit3', 'Jitter: edges that are not quite on time', (f) => {
  const k = during(f, 'jit1@0.4', 'jit1@0.95'); f.text('ideal', 60, 200, { size: 34, align: 'left', color: C.dim }); wave(f, 200, 230, 1000, (u) => 60 * sq(u, 6, 0.5), C.dim, { n: 600, k, lw: 4 })
  f.text('real', 60, 380, { size: 34, align: 'left', color: C.brand }); eyes(f, 200, 420, 1000, 90, 12, 0.05, on(f, 'jit2@0.1', 2))
  const g = on(f, 'jit3@0.1'); f.alpha(g, () => { for (let e = 1; e <= 12; e += 2) bellAt(f, 200 + (e * 1000) / 12, 545, 0.05 * Math.sqrt(e) * 83, 46, C.gold) })
  says(f, [['jit2@0.5', 'thermal noise moves every edge a little'], ['jit3@0.2', 'and the errors add up', C.gold]], 640)
})
const walk: Scene = S('walk', 'sqrt', 'A walk with closed eyes', (f) => {
  const n = 240, p = plot(f, { x: 130, y: 150, w: 1050, h: 390, x0: 0, x1: n, y0: -40, y1: 40, xl: 'steps' }), k = during(f, 'walk@0.05', 'walk@0.9', linear), m = Math.max(2, Math.floor(n * k))
  for (let r = 0; r < 16; r++) { let s = 0; const q: [number, number][] = [[0, 0]]; for (let i = 1; i < m; i++) { s += gauss(r * 400 + i) * 0.95; q.push([i, clamp(s, -39, 39)]) } f.path(q.map(([a, b]) => [p.X(a), p.Y(b)]), [C.brand, C.blue, C.pink, C.teal][r % 4], 3, 1, { alpha: 0.6 }) }
  const s = on(f, 'sqrt@0.1', 1.4); if (s > 0) for (const g of [1, -1]) f.path(Array.from({ length: 60 }, (_, i) => [p.X((i / 59) * n), p.Y(g * 2 * Math.sqrt((i / 59) * n))] as [number, number]), C.gold, 7, s)
  f.text('spread ∝ √time', 420, 200, { size: 52, weight: 700, color: C.gold, alpha: s }); says(f, [['walk@0.6', 'after a thousand steps: anywhere'], ['sqrt@0.4', 'twice the jitter needs four times the wait', C.gold]], 645)
})
const samp: Scene = S('samp1', 'samp1', 'A slow clock looks at a fast one', (f) => {
  const v = f.t * 0.35, N = 5; f.text('fast', 60, 220, { size: 34, align: 'left', color: C.brand }); wave(f, 180, 250, 1020, (u) => 60 * sq(u, 23.7, v), C.brand, { n: 900, lw: 4 }); f.text('slow', 60, 400, { size: 34, align: 'left', color: C.blue }); wave(f, 180, 430, 1020, (u) => 60 * sq(u, N, 0.5), C.blue, { n: 600, lw: 5 })
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, x = 180 + 1020 * u, b = sq(u, 23.7, v), k = on(f, `samp1@${0.4 + i * 0.05}`); f.path([[x, 180], [x, 530]], C.gold, 4, k, { dash: [8, 8] }); f.dot(x, 250 - 60 * b, 11, C.gold, k); f.alpha(k, () => bits(f, [b], x - 35, 540, 70, { color: C.gold })) }
})
/** Sampling point against the edge position for a jitter of s periods. */
function phase(f: Frame, s: number, y = 330) {
  f.box(190, y - 110, 900, 90, { r: 10, fill: '#2a1d12' }); for (let i = 0; i < 4; i++) f.box(190 + i * 225, y - 110, 112, 90, { r: 10, fill: C.brand + '99' })
  const cx = 480, sd = Math.max(4, s * 225); bellAt(f, cx, y + 190, sd, 130, C.gold); for (let i = 0; i < 60; i++) { const x = clamp(cx + gauss(i + Math.floor(f.t * 2) * 60) * sd, 195, 1085), one = Math.floor(((x - 190) / 112.5) % 2) === 0; f.dot(x, y + 8 + rnd(i) * 40, 6, one ? C.brand : C.dim, 0.9) }
}
const fast: Scene = S('fast1', 'slow1', 'Too fast is not random', (f) => {
  const s = lerp(0.05, 0.62, during(f, 'slow1@0.05', 'slow1@0.7')); phase(f, s); f.text('1', 246, 262, { size: 44, weight: 700, color: '#120c07' }); f.text('0', 359, 262, { size: 44, color: C.dim }); f.text(`jitter: ${s.toFixed(2)} of a period`, W / 2, 590, { size: 40, mono: true, color: C.gold })
  says(f, [['fast1@0.6', 'always the same place, always the same bit', C.red], ['fast2@0.5', 'know the frequency, predict the bits', C.red], ['slow1@0.6', 'the edge could be anywhere: a fair bit', C.green]], 655)
})
// Worst-case bias of a bit sampled from a 50 % square wave with Gaussian phase of s periods: first Fourier term.
const bias = (s: number) => (2 / Math.PI) * Math.exp(-2 * (Math.PI * s) ** 2)
const drop: Scene = S('slow2', 'slow2', 'Double the jitter, 200 times less bias', (f) => {
  const p = plot(f, { x: 210, y: 160, w: 900, h: 390, x0: 0.1, x1: 0.7, y0: -4.5, y1: 0, xl: 'jitter, in periods', xt: [[0.1, '0.1'], [0.3, '0.3'], [0.6, '0.6']], yt: [[0, '1'], [-1, '0.1'], [-2, '0.01'], [-3, '0.001'], [-4, '0.0001']], yl: 'worst bias' }), l = (s: number) => Math.log10(bias(s))
  p.fn(l, C.gold, during(f, 'slow2@0.05', 'slow2@0.5')); for (const [s, a] of [[0.3, 0.45], [0.6, 0.6]]) { const k = on(f, `slow2@${a}`); f.dot(p.X(s), p.Y(l(s)), 14 * k, s < 0.5 ? C.red : C.green) } const k = on(f, 'slow2@0.75'); f.path([[p.X(0.6), p.Y(l(0.3))], [p.X(0.6), p.Y(l(0.6)) - 20]], C.green, 5, k, { dash: [12, 8] }); f.path([[p.X(0.3), p.Y(l(0.3))], [p.X(0.6), p.Y(l(0.3))]], C.dim, 3, k, { dash: [12, 8] }); f.text(`÷ ${Math.round(bias(0.3) / bias(0.6) / 10) * 10}`, p.X(0.6) + 20, p.Y(-2.2), { size: 60, weight: 700, color: C.green, align: 'left', alpha: k })
})
const rate: Scene = S('rate1', 'rate3', 'Real randomness is expensive', (f) => {
  const x = on(f, 'rate3'); f.alpha(1 - x, () => { card(f, 60, 200, 340, 200, C.brand, 'rate2@0.1', { title: '500 MHz', sub: 'the oscillator', size: 56 }); f.text('÷', 440, 300, { size: 80, color: C.dim, alpha: on(f, 'rate1@0.3') }); card(f, 480, 200, 340, 200, C.gold, 'rate1@0.3', { title: '82,000', sub: 'cycles per bit', size: 56 }); f.text('=', 860, 300, { size: 80, color: C.dim, alpha: on(f, 'rate2@0.4') }); card(f, 900, 200, 330, 200, C.red, 'rate2@0.4', { title: '≈ 6 kbit/s', sub: 'true random bits', size: 52 }); says(f, [['rate1@0.2', 'bias below one in a thousand'], ['rate2@0.6', 'a very slow tap', C.red]], 520) })
  f.alpha(x, () => { for (let i = 0; i < 6; i++) { const y = 160 + i * 74; wave(f, 130, y + 20, 480, (u) => 40 * sq(u, 5 + i * 0.7, f.t * (0.3 + i * 0.05)), [C.brand, C.blue, C.pink, C.teal, C.gold, C.purple][i], { n: 300, lw: 4, alpha: on(f, `rate3@${i * 0.06}`) }); f.path([[620, y], [700, y], [760, lerp(y, 345, 0.8)]], C.dim, 4, on(f, 'rate3@0.45')) } gate(f, 'XOR', 830, 345, 150, C.brand); f.path([[900, 345], [970, 345]], C.gold, 6); const n = Math.floor(f.t * 3); bits(f, Array.from({ length: 4 }, (_, i) => coin(n + i)), 985, 315, 60, { color: C.gold }); says(f, [['rate3@0.5', 'each one adds its own randomness', C.green]], 640) })
})
const flick: Scene = S('flick', 'flick', 'Count only the thermal noise', (f) => {
  const k = during(f, 'flick@0.05', 'flick@0.5', linear); f.text('flicker', 60, 230, { size: 38, align: 'left', color: C.red }); wave(f, 220, 230, 980, (u) => 55 * Math.sin(u * 7 + 1) + 22 * Math.sin(u * 17), C.red, { k, lw: 6 }); f.text('thermal', 60, 440, { size: 38, align: 'left', color: C.green }); wave(f, 220, 440, 980, (u) => 26 * gauss(Math.floor(u * 260) + 500), C.green, { k, n: 260, lw: 3 })
  icon(f, 'thief', 1150, 150, 80, C.red, on(f, 'flick@0.45')); f.text('slow, so it can be tracked', 700, 325, { size: 34, color: C.red, alpha: on(f, 'flick@0.45') }); says(f, [['flick@0.7', 'only this part counts as entropy', C.green]], 580)
}, C.gold)
const STG: [string, string, number, string, string][] = [['arch2', 'noise source', 170, C.gold, 'physical'], ['arch3', 'health tests', 480, C.red, 'watch and stop'], ['arch4', 'conditioner', 790, C.purple, 'squeeze'], ['arch6', 'generator', 1100, C.blue, 'fast']]
const arch: Scene = S('arch1', 'arch6', 'The whole machine', (f) => {
  const now = f.t < f.at('arch3') ? 0 : f.t < f.at('arch4') ? 1 : f.t < f.at('arch6') ? 2 : 3
  STG.forEach(([c, l, x, col, s], i) => { const k = Math.max(0.55 * on(f, 'arch1@0.4'), on(f, c)); f.alpha(k, () => { card(f, x - 130, 140, 260, 130, col, 1, { title: l, sub: s, size: 34, hot: i === now && f.t >= f.at('arch2') }); if (i) f.arrow(x - 180, 205, x - 150, 205, C.dim, 1, 5) }) })
  if (f.t < f.at('arch2')) return
  if (now === 0) wave(f, 140, 440, 1000, (u) => 60 * gauss(Math.floor(u * 200) + Math.floor(f.t * 9) * 210) * 0.6, C.gold, { n: 200 })
  if (now === 1) { const b = f.t >= f.at('arch3b'), stuck = !b && during(f, 'arch3@0.5', 'arch3@0.55') > 0.5; const v = Array.from({ length: 16 }, (_, i) => (stuck && i > 6 ? 1 : b ? [1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1][i] : coin(i * 3 + Math.floor(f.t * 2) * 7))); bits(f, v, 160, 340, 60, { color: stuck ? C.red : C.brand, mark: (i) => (b && f.t < f.at('arch3b') + 0.55 * (f.end('arch3b') - f.at('arch3b')) && i >= 2 && i <= 7 && on(f, 'arch3b@0.25') > 0 ? C.red : undefined) }); if (!b) { f.text(stuck ? 'STOP' : 'ok', W / 2, 500, { size: 80, weight: 700, color: stuck ? C.red : C.green }) } else { f.pill('repeated too long?', 400, 510, C.red, { size: 38, alpha: on(f, 'arch3b@0.25') }); f.pill('too many ones?', 880, 510, C.gold, { size: 38, alpha: on(f, 'arch3b@0.65') }) } }
  if (now === 2) { const w = on(f, 'arch5'); f.path([[330, 330], [640, 390], [640, 470], [330, 530]], C.purple, 6); f.text('hash', 480, 432, { size: 50, weight: 700, color: C.purple }); bits(f, Array.from({ length: 40 }, (_, i) => coin(i * 3)), 70, 340, 24, { cols: 10, show: false, color: C.gold }); bits(f, Array.from({ length: 8 }, (_, i) => coin(i * 7 + 2)), 700, 400, 60, { color: C.green }); if (w > 0) { f.text('10 secret bits in', 200, 580, { size: 38, weight: 700, color: C.gold, alpha: w }); f.text('at most 10 out', 940, 580, { size: 38, weight: 700, color: C.red, alpha: on(f, 'arch5@0.5') }) } }
  if (now === 3) for (let i = 0; i < 40; i++) { const u = (f.t * 0.5 + i / 40) % 1; f.text(String(coin(i * 5)), lerp(1060, 100, u), 400 + 90 * Math.sin(i * 2.1), { size: 38, mono: true, color: C.blue, alpha: Math.sin(u * Math.PI) }) }
})
const test: Scene = S('test1', 'test3', 'All tests pass. Is it random?', (f) => {
  const a = on(f, 'test2@0.15'); f.alpha(a, () => { flow(f, [[1, 'counter 1, 2, 3', 200, 230, 280, 110, C.brand], [1, 'AES', 540, 230, 180, 110, C.blue]], [[1, 0, 1]], { size: 36 }); icon(f, 'key', 540, 350, 80, C.red); f.text('I know this key', 540, 415, { size: 30, color: C.red }); f.arrow(640, 230, 700, 230, C.dim, 1, 5) })
  bits(f, Array.from({ length: 48 }, (_, i) => coin(i * 9 + 4)), 740, 170, 40, { cols: 12, show: false, color: C.gold }); ['frequency', 'runs', 'spectrum'].forEach((l, i) => { const k = on(f, `test1@${0.35 + i * 0.12}`); f.text(l, 830, 380 + i * 56, { size: 36, align: 'left', alpha: k }); mark(f, true, 1090, 380 + i * 56, 34, k) })
  f.text('entropy = 0', 340, 560, { size: 76, weight: 700, color: C.red, alpha: on(f, 'test3@0.4') })
}, C.red)
const doc: Scene = S('test4', 'test5', 'What a test can tell you', (f) => {
  const b = on(f, 'test5@0.05'); card(f, 110, 170, 500, 160, C.red, 'test4@0.1', { title: 'something is wrong', sub: 'a test can say this', size: 44 }); card(f, 670, 170, 500, 160, C.green, 'test4@0.5', { title: 'everything is right', sub: 'a test can never say this', size: 44 }); mark(f, true, 600, 180, 60, 'test4@0.2'); mark(f, false, 1160, 180, 60, 'test4@0.65')
  f.alpha(b, () => { const t = 0.5 + 0.35 * Math.sin(f.t); f.box(360, 440, 560, 60, { r: 30, fill: C.panel2, stroke: C.dim }); f.box(368, 448, 60 + 420 * t, 44, { r: 22, fill: t > 0.6 ? C.red : C.green }); f.text(t > 0.6 ? 'high: ill' : 'normal: maybe healthy', W / 2, 560, { size: 42, color: t > 0.6 ? C.red : C.green }) })
})
const std: Scene = S('std1', 'std2', 'What the standards ask for', (f) => { list(f, 90, 140, 620, [['std1@0.25', 'Where does the noise come from?', undefined, C.gold], ['std1@0.5', 'How much is there?', undefined, C.gold], ['std1@0.7', 'What is the lowest entropy?', undefined, C.red]], { h: 100, size: 34 }); icon(f, 'doc', 960, 270, 200, C.blue, on(f, 'std2')); f.text('NIST SP 800-90B', 960, 430, { size: 42, weight: 700, color: C.blue, alpha: on(f, 'std2@0.1') }); f.text('BSI AIS 20/31', 960, 490, { size: 42, weight: 700, color: C.teal, alpha: on(f, 'std2@0.3') }); says(f, [['std2@0.55', 'no certificate without the physics', C.green]], 610) })
const att: Scene = S('att1', 'att2', 'Killing the noise', (f) => {
  const lock = during(f, 'att2@0.3', 'att2@0.7'); actor(f, 'thief', 'injects a tone', 160, 330, 140, C.red, 'att1@0.3'); wave(f, 60, 560, 200, (u) => 26 * Math.sin((u * 3 - f.t) * 6.28), C.red, { alpha: on(f, 'att2@0.1') })
  for (let i = 0; i < 5; i++) wave(f, 360, 220 + i * 90, 840, (u) => 50 * sq(u, lerp(7 + 0.9 * Math.sin(i * 2), 7, lock), lerp(rnd(i) + f.t * 0.2 * (i % 2 ? 1 : -1), -f.t * 0.3, lock)), lock > 0.9 ? C.red : [C.brand, C.blue, C.pink, C.teal, C.purple][i], { n: 500, lw: 4 })
  says(f, [['att2@0.65', 'locked: all in step, no randomness left', C.red]], 660)
}, C.red)
const cool: Scene = S('att3', 'att3b', 'Or cool the chip', (f) => {
  const k = during(f, 'att3@0.1', 'att3@0.6'); f.chip(230, 330, 240, { color: k > 0.5 ? C.blue : C.red }); f.text(`${Math.round(lerp(25, -60, k))} °C`, 230, 510, { size: 56, weight: 700, color: C.blue }); f.text('thermal noise', 820, 160, { size: 34, color: C.dim }); wave(f, 480, 240, 720, (u) => lerp(40, 5, k) * gauss(Math.floor(u * 160) + Math.floor(f.t * 9) * 170) * 0.7, C.blue, { n: 160, lw: 4 })
  const n = Math.floor(f.t * 4); bits(f, Array.from({ length: 12 }, (_, i) => coin(n + i)), 480, 350, 60, { color: C.gold }); f.text('the output still looks normal', 840, 460, { size: 36, color: C.gold, alpha: on(f, 'att3@0.6') }); f.pill('no crash', 600, 540, C.dim, { size: 36, alpha: on(f, 'att3b@0.25') }); f.pill('no error', 820, 540, C.dim, { size: 36, alpha: on(f, 'att3b@0.35') }); f.pill('guessable keys', 1070, 540, C.red, { size: 36, alpha: on(f, 'att3b@0.6') }); says(f, [['att3b@0.1', 'the most dangerous kind of failure', C.red]], 640)
}, C.blue)
const def: Scene = S('att4', 'layout', 'Test always, and lay it out well', (f) => {
  f.box(90, 140, 500, 420, { r: 30, fill: '#120f0a', stroke: C.green, lw: 5 }); const a = f.t * 1.6; f.path([[340, 350], [340 + 150 * Math.cos(a), 350 + 150 * Math.sin(a)]], C.green, 6); f.box(190, 200, 300, 300, { r: 150, stroke: C.green, lw: 4 }); f.text('health test, always on', 340, 600, { size: 36, color: C.green }); f.dot(340, 350, 12, C.green)
  f.alpha(on(f, 'layout'), () => { f.box(660, 140, 530, 420, { r: 20, fill: C.panel, stroke: C.line }); for (const [x, y] of [[760, 230], [1090, 230], [760, 460], [1090, 460]]) { const k = on(f, 'layout@0.55'); f.box(x - 85, y - 70, 170, 140, { r: 14, stroke: C.gold, lw: 5, alpha: k }); f.box(x - 48, y - 36, 96, 72, { r: 36, stroke: C.brand, lw: 6 }); f.glow(x + 48 * Math.cos(f.t * 5 + x), y + 36 * Math.sin(f.t * 5 + x), 26, C.brand) } f.text('far apart, own supply', 925, 600, { size: 36, color: C.gold, alpha: on(f, 'layout@0.4') }) })
}, C.green)
const end = recap('recap1', 'lab', [['recap1@0.1', 'Randomness comes from physics', 'a formula only stretches it', C.gold], ['recap1@0.55', 'Wait for the jitter', 'until it covers the whole period', C.blue], ['recap2', 'Watch the source all the time', 'and never trust a statistical test alone', C.red]], 'Your turn', ['TRNG jitter'])

export const scenes: Scene[] = [hook, intro, kinds, nonce, jit, walk, samp, fast, drop, rate, flick, arch, test, doc, std, att, cool, def, end]
