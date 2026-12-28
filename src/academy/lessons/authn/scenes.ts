import { C, clamp, type Frame, lerp, type Scene, W } from '../../engine'
import { browser, bubble, card, cells, during, icon, linear, list, mark, on, packet, past, recap, stage, T, table, title } from '../../kit'

// ---- the cast and the props of the story
const DARK = '#120c07', WOOD = '#6b4e33'
function person(f: Frame, x: number, y: number, s: number, col: string, name = '', alpha = 1) {
  icon(f, 'person', x, y, s, col, alpha)
  if (name) f.text(name, x, y + s * 0.5 + 30, { size: 32, color: col, alpha })
}
const nadia = (f: Frame, x: number, y: number, s: number, name = 'Nadia', alpha = 1) => person(f, x, y, s, C.pink, name, alpha)
function thief(f: Frame, x: number, y: number, s: number, name = '', alpha = 1) {
  icon(f, 'thief', x, y, s, C.red, alpha)
  if (name) f.text(name, x, y + s * 0.5 + 30, { size: 32, color: C.red, alpha })
}
/** The guard wears a cap. A fake guard is a thief with the same cap. */
function guard(f: Frame, x: number, y: number, s: number, name = 'guard', fake = false, alpha = 1) {
  if (fake) icon(f, 'thief', x, y, s, C.red, alpha); else icon(f, 'person', x, y, s, C.green, alpha)
  f.alpha(alpha, () => f.push(x, y - s * 0.38, s / 100, () => { f.box(-27, -13, 54, 18, { r: 8, fill: fake ? C.green : '#0f766e' }); f.box(-34, 1, 68, 7, { r: 3, fill: fake ? C.green : '#0f766e' }) }))
  if (name) f.text(name, x, y + s * 0.5 + 30, { size: 32, color: fake ? C.red : C.green, alpha })
}
/** A door that swings open as k goes 0..1. */
function door(f: Frame, x: number, y: number, k = 0, col: string = C.brand) {
  const w = 150, h = 280, l = x - w / 2, t = y - h / 2
  f.box(l - 14, t - 14, w + 28, h + 14, { r: 10, fill: '#3b2a1a', stroke: col, lw: 5 })
  f.box(l, t, w, h, { r: 4, fill: DARK })
  if (k > 0) f.glow(x, y, 190, C.gold, 0.7 * k)
  const dw = lerp(w, 34, k)
  f.box(l, t, dw, h, { r: 4, fill: WOOD, stroke: '#8a6a48', lw: 3 })
  f.dot(l + dw - Math.min(20, dw * 0.35), y + 10, 8, C.gold)
}
function tree(f: Frame, x: number, y: number, s: number) {
  f.push(x, y, s / 100, () => { f.box(-9, 10, 18, 60, { r: 4, fill: WOOD }); for (const [a, b, r] of [[-26, 0, 30], [26, 0, 30], [0, -30, 36], [0, 4, 32]]) f.dot(a, b, r, '#1f6f4a') })
}
/** The small box: a number goes in, another comes out. */
function machine(f: Frame, x: number, y: number, col: string, k = 1, spin = false) {
  f.alpha(k, () => {
    f.box(x - 80, y - 58, 160, 116, { r: 20, fill: C.panel2, stroke: col, lw: 6 })
    for (const [dx, r, d] of [[-24, 25, 1], [25, 19, -1]]) {
      const a0 = spin ? f.t * 3 * d : 0.3 * d
      for (let i = 0; i < 6; i++) { const a = a0 + (i * Math.PI) / 3; f.dot(x + dx + Math.cos(a) * r, y + Math.sin(a) * r, 6, col) }
      f.dot(x + dx, y, r - 3, col); f.dot(x + dx, y, r * 0.42, C.panel2)
    }
  })
}
/** A rubber stamp, and the framed picture of its mark. */
function stamp(f: Frame, x: number, y: number, s: number, col: string = C.gold, alpha = 1) {
  f.alpha(alpha, () => f.push(x, y, s / 100, () => { f.dot(0, -34, 17, col); f.box(-9, -30, 18, 44, { r: 5, fill: col }); f.box(-38, 10, 76, 22, { r: 7, fill: col }); f.box(-32, 34, 64, 9, { r: 3, fill: C.red }) }))
}
function flower(f: Frame, x: number, y: number, r: number, col: string, alpha = 1) {
  f.alpha(alpha, () => { for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; f.dot(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.36, col) } f.dot(x, y, r * 0.26, DARK) })
}
function picture(f: Frame, x: number, y: number, s: number, col: string = C.blue, alpha = 1) {
  f.alpha(alpha, () => { f.box(x - s / 2, y - s / 2, s, s, { r: s * 0.1, fill: '#17100b', stroke: col, lw: Math.max(3, s * 0.05) }); flower(f, x, y, s * 0.34, C.red) })
}
/** A paper with one line on it. */
function sheet(f: Frame, x: number, y: number, w: number, h: number, line: string, o: { color?: string; size?: number; mono?: boolean; edge?: string; alpha?: number } = {}) {
  f.alpha(o.alpha ?? 1, () => { f.box(x - w / 2, y - h / 2, w, h, { r: 10, fill: '#f6eee4', stroke: o.edge ?? '#b8aba5', lw: 4 }); f.text(line, x, y, { size: o.size ?? 34, weight: 700, color: o.color ?? '#3b2a1a', mono: o.mono, max: w - 20 }) })
}
/** The guard's book: one row per person. */
function book(f: Frame, x: number, y: number, row: (x: number, y: number) => void, alpha = 1) {
  f.alpha(alpha, () => {
    f.box(x - 170, y - 125, 340, 250, { r: 14, fill: '#f6eee4', stroke: WOOD, lw: 8 }); f.path([[x, y - 120], [x, y + 120]], '#b8aba5', 4)
    for (let i = 0; i < 3; i++) for (const d of [-150, 20]) f.path([[x + d, y - 60 + i * 65], [x + d + 130, y - 60 + i * 65]], '#d8cbbd', 3)
    row(x, y - 92)
  })
}
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu']
/** One piece of evidence for each day of the week. */
function week(f: Frame, y: number, codes: string[], col: string, when: string) {
  DAYS.forEach((d, i) => { const k = on(f, `${when}@${0.1 + i * 0.1}`), x = 200 + i * 220; f.alpha(k, () => { f.box(x - 96, y - 75, 192, 150, { r: 18, fill: C.panel, stroke: col, lw: 4 }); f.text(d, x, y - 40, { size: 30, color: C.dim }); f.text(codes[i], x, y + 20, { size: 42, weight: 700, mono: true, color: col }) }) })
}
/** The journey: five holes, each with the repair that closed it. */
const ROAD: [string, string, string][] = [['a claim', 'ask for evidence', C.blue], ['a recording', 'a new question', C.gold], ['a fake guard', 'both sides prove', C.pink], ['a live copy', 'tie it to the place', C.teal], ['a stolen drawer', 'keep a picture', C.green]]
function road(f: Frame, k: (i: number) => number, known: boolean) {
  f.path([[90, 350], [1190, 350]], C.line, 6)
  ROAD.forEach(([hole, fix, col], i) => {
    const x = 160 + i * 240, q = k(i)
    f.dot(x, 350, 46, q > 0 ? col : C.line); f.dot(x, 350, 39, C.panel)
    if (!known) { f.text('?', x, 353, { size: 52, weight: 700, color: C.dim, alpha: q }); return }
    if (q <= 0) return
    f.glow(x, 350, 90, col, 0.35 * q); mark(f, true, x, 350, 40, q)
    f.text(hole, x, 250, { size: 32, weight: 700, color: C.red, alpha: q, max: 226 }); f.text(fix, x, 450, { size: 30, weight: 700, color: col, alpha: q, max: 226 })
  })
}

// ---- 1. a voice at the door
const hook = T('hook', 'hook3', 'Who is at the door?', [['hook@0.55', '"I am Nadia, let me in"', C.pink], ['hook2@0.5', 'anyone in the street can say that', C.red], ['hook3@0.2', 'how do I know that you are you?', C.gold]], (f) => {
  door(f, 1110, 340); guard(f, 890, 380, 150)
  const crowd = past(f, 'hook2@0.5') && !past(f, 'hook3')
  if (crowd) for (let i = 0; i < 4; i++) { const k = on(f, `hook2@${0.5 + i * 0.09}`), x = 120 + i * 165; person(f, x, 410, 100, [C.pink, C.blue, C.purple, C.red][i], '', k); bubble(f, x - 84, 210 + (i % 2) * 72, 176, 58, 'I am Nadia', [C.pink, C.blue, C.purple, C.red][i], k, 'left', 25) }
  else {
    const x = lerp(-80, 330, on(f, 'hook@0.1', 1.6)); icon(f, 'person', x, 380, 170, C.dim); f.text('?', x, 390, { size: 70, weight: 700, color: DARK })
    if (!past(f, 'hook3')) bubble(f, 420, 210, 290, 90, 'I am Nadia', C.pink, 'hook@0.6')
  }
  if (past(f, 'hook3')) { const k = on(f, 'hook3@0.2'); f.glow(610, 380, 160, C.gold, 0.4 * k); f.text('?', 610, 390, { size: 190, weight: 700, color: C.gold, alpha: k }) }
})
const intro = title('title', 'Authentication', 'one story: a guard, Nadia and a thief', (f, k) => { guard(f, 470, 170, 120, '', false, k); nadia(f, 640, 170, 120, '', f.k('title', 0.5)); thief(f, 810, 170, 120, '', f.k('title', 0.9)) }, 104)
const map = T('title2', 'title2', 'Five holes, five repairs', [['title2@0.1', 'no equations, no small print'], ['title2@0.5', 'then the right questions, for any system', C.gold]], (f) => road(f, (i) => on(f, `title2@${0.1 + i * 0.12}`), false), C.gold)

// ---- 2. three words
const words = T('q1', 'q4', 'Three words people mix up', [['q1@0.3', 'they look alike, and mean different things'], ['q2@0.5', 'a claim, not a proof', C.blue], ['q3@0.4', 'evidence, and a check', C.gold], ['q4@0.4', 'which rooms are you allowed to enter?', C.green]], (f) => {
  ;([['q2', 'Identification', '"I am Nadia"', 'mail', C.blue], ['q3', 'Authentication', '"prove it"', 'finger', C.gold], ['q4', 'Authorization', '"may you?"', 'key', C.green]] as const).forEach(([cue, a, b, ic, col], i) => {
    const x = 235 + i * 405, k = on(f, `q1@${0.2 + i * 0.2}`), lit = past(f, cue), now = lit && (i === 2 || !past(f, ['q3', 'q4'][i]))
    f.alpha(k, () => {
      if (now) f.glow(x, 350, 300, col, 0.25)
      f.box(x - 185, 160, 370, 390, { r: 26, fill: C.panel, stroke: lit ? col : C.line, lw: now ? 7 : 4 })
      f.text(a, x, 225, { size: 44, weight: 700, color: lit ? col : C.dim, max: 345 })
      if (lit) { if (ic === 'mail') nadia(f, x, 360, 130, '', on(f, `${cue}@0.1`)); else icon(f, ic, x, 360, 130, col, on(f, `${cue}@0.1`)); f.text(b, x, 490, { size: 40, color: C.text, alpha: on(f, `${cue}@0.4`) }) } else f.text('?', x, 360, { size: 110, color: C.line })
    })
  })
})
const life = T('q5', 'q8', 'You do it every day', [['q5@0.1', 'at a hotel'], ['q6@0.3', 'the card opens your room only', C.green], ['q7@0.1', 'at a cash machine'], ['q8@0.35', 'a wrong proof makes every later decision wrong', C.red]], (f) => stage(f, [
  ['q5', () => {
    ;([['q5@0.35', 'person', 'your name', 'identification', C.blue], ['q5@0.7', 'doc', 'your passport', 'authentication', C.gold], ['q6@0.15', 'card', 'your room card', 'authorization', C.green]] as const).forEach(([w, ic, a, b, col], i) => { const x = 235 + i * 405, k = on(f, w); if (i) f.arrow(x - 250, 330, x - 170, 330, C.dim, k, 6); icon(f, ic, x, 320, 160, col, k); f.text(a, x, 450, { size: 38, weight: 700, alpha: k }); f.text(b, x, 505, { size: 34, color: col, alpha: k }) })
  }],
  ['q7', () => {
    f.box(90, 150, 330, 420, { r: 24, fill: C.panel2, stroke: C.brand, lw: 6 }); f.box(125, 185, 260, 140, { r: 12, fill: DARK, stroke: C.line, lw: 3 }); f.text('CASH', 255, 255, { size: 56, weight: 700, color: C.brand })
    for (let i = 0; i < 9; i++) f.box(165 + (i % 3) * 64, 355 + Math.floor(i / 3) * 62, 52, 50, { r: 8, fill: C.panel, stroke: C.line, lw: 3 })
    list(f, 490, 170, 700, [['q7@0.2', 'account number', 'who you are: identification', C.blue], ['q7@0.45', 'card + PIN', 'the proof: authentication', C.gold], ['q7@0.75', 'withdrawal limit', 'what you may: authorization', C.green]], { h: 112, gap: 22, size: 42 })
  }],
  ['q8', () => {
    const bad = past(f, 'q8@0.3')
    ;['who?', 'proof', 'decision', 'decision'].forEach((l, i) => { const x = 190 + i * 300, hit = bad && i > 0 && past(f, `q8@${0.25 + i * 0.13}`), tilt = hit ? 0.16 * on(f, `q8@${0.25 + i * 0.13}`) : 0; if (i) f.arrow(x - 185, 350, x - 125, 350, hit ? C.red : C.dim, 1, 6); f.push(x, 350, 1, () => { f.box(-105, -75, 210, 150, { r: 20, fill: C.panel, stroke: hit ? C.red : C.green, lw: 6 }); f.text(l, 0, hit ? -20 : 0, { size: 42, weight: 700 }); if (hit) f.text('wrong', 0, 35, { size: 36, color: C.red }) }, tilt) })
  }],
]))

// ---- 3. where proof comes from
const three = T('src1', 'src4', 'Three kinds of evidence', [['src1@0.2', 'only three places it can come from'], ['src2@0.6', 'can be overheard or guessed', C.red], ['src3@0.6', 'can be lost or stolen', C.red], ['src4@0.65', 'if it is copied, you cannot change it', C.red]], (f) => {
  ;([['src2', 'you know', 'a password', C.blue], ['src3', 'you have', 'a card, a key', C.gold], ['src4', 'you are', 'finger, face', C.pink]] as const).forEach(([cue, a, b, col], i) => {
    const x = 235 + i * 405, k = on(f, `src1@${0.3 + i * 0.2}`), lit = past(f, cue)
    f.alpha(k * (lit || !past(f, 'src2') ? 1 : 0.5), () => {
      f.box(x - 180, 160, 360, 390, { r: 26, fill: C.panel, stroke: col, lw: 5 }); f.text('something', x, 210, { size: 32, color: C.dim }); f.text(a, x, 258, { size: 48, weight: 700, color: col })
      if (!i) { f.box(x - 120, 335, 240, 80, { r: 16, fill: DARK, stroke: col, lw: 4 }); for (let j = 0; j < 5; j++) f.dot(x - 80 + j * 40, 375, 11, col) } else icon(f, i === 1 ? 'card' : 'finger', x, 385, i === 1 ? 140 : 116, col)
      f.text(b, x, 505, { size: 36 })
    })
  })
})
const close = T('src5', 'src6', '"Similar enough", never "identical"', [['src5@0.2', 'two readings are never exactly the same'], ['src5@0.65', 'so there is a limit: above it, accept', C.gold], ['src6@0.2', 'and it can be wrong in both directions', C.red]], (f) => {
  const step = Math.floor(f.t * 1.4), v = 0.72 + 0.16 * Math.sin(step * 2.3), y = 430, X = (u: number) => 160 + u * 960
  icon(f, 'finger', 300, 240, 170, C.pink); icon(f, 'finger', 980, 240, 170, C.pink, 0.75); f.text('registered', 300, 350, { size: 32, color: C.dim }); f.text('read just now', 980, 350, { size: 32, color: C.dim }); f.text('≈', 640, 240, { size: 120, color: C.gold })
  f.box(160, y - 16, 960, 32, { r: 16, fill: C.panel2 }); f.box(160, y - 16, 960 * v, 32, { r: 16, fill: v > 0.65 ? C.green : C.red, alpha: past(f, 'src6') ? 0.35 : 1 })
  f.path([[X(0.65), y - 40], [X(0.65), y + 40]], C.gold, 7); f.text('limit', X(0.65), y + 66, { size: 32, color: C.gold })
  if (past(f, 'src6@0.3')) { f.dot(X(0.56), y, 22, C.pink); f.text('the real Nadia, refused', X(0.2), y + 116, { size: 36, weight: 700, color: C.red, alpha: on(f, 'src6@0.3') }); f.dot(X(0.72), y, 22, C.purple, on(f, 'src6@0.65')); f.text('somebody similar, accepted', X(0.82), y + 116, { size: 36, weight: 700, color: C.red, alpha: on(f, 'src6@0.65') }) }
})
const mfa = T('src7', 'src9', 'Two different kinds', [['src7@0.6', 'multi-factor authentication', C.gold], ['src8@0.5', 'two of the same kind: one theft takes both', C.red], ['src9@0.5', 'must know, and must also steal', C.green]], (f) => {
  const good = past(f, 'src9'), same = past(f, 'src8') && !good
  const a = same ? 'secret question' : 'card', cb = same ? C.blue : C.gold
  f.box(150, 190, 340, 290, { r: 26, fill: C.panel, stroke: C.blue, lw: 5 }); for (let j = 0; j < 5; j++) f.dot(240 + j * 40, 310, 13, C.blue); f.text('password', 320, 400, { size: 40, weight: 700 }); f.text('you know', 320, 445, { size: 32, color: C.blue })
  f.text('+', 640, 335, { size: 110, weight: 700, color: C.brand })
  f.box(790, 190, 340, 290, { r: 26, fill: C.panel, stroke: cb, lw: 5 }); if (same) f.text('?', 960, 300, { size: 120, weight: 700, color: C.blue }); else icon(f, 'card', 960, 300, 140, C.gold); f.text(a, 960, 400, { size: 40, weight: 700, max: 320 }); f.text(same ? 'you know' : 'you have', 960, 445, { size: 32, color: cb })
  if (same) { const u = during(f, 'src8@0.6', 'src8@1'); thief(f, lerp(-80, 640, u), 530, 120); mark(f, false, 640, 200, 60, 'src8@0.85') }
  if (good) { mark(f, true, 640, 200, 70, 'src9@0.5'); thief(f, 640, 530, 110, '', 0.5) }
})

// ---- 4. enrollment
const enrol = T('en1', 'en5', 'The first day', [['en1@0.6', 'compare the evidence with what?', C.gold], ['en2@0.4', 'something written down before'], ['en3@0.1', 'enrollment once, verification every time after', C.gold], ['en4@0.2', 'the prover proves, the verifier checks', C.green], ['en5@0.5', "Nadia's name, the thief's mark", C.red]], (f) => {
  const bad = past(f, 'en5@0.45')
  if (past(f, 'en5')) thief(f, 210, 370, 160, '"I am Nadia"'); else nadia(f, 210, 370, 160, past(f, 'en4') ? 'the prover' : 'Nadia')
  guard(f, 1080, 370, 160, past(f, 'en4@0.4') ? 'the verifier' : 'guard')
  if (!past(f, 'en2')) { f.text('?', 640, 340, { size: 200, weight: 700, color: C.gold, alpha: on(f, 'en1@0.5') }); return }
  book(f, 640, 330, (x, y) => { f.text('Nadia', x - 85, y, { size: 34, weight: 700, color: '#3b2a1a', alpha: on(f, 'en2@0.6') }); icon(f, 'finger', x + 85, y + 6, 46, bad ? '#c62828' : '#a21caf', bad ? on(f, 'en5@0.45') : on(f, 'en2@0.75')) }, on(f, 'en2@0.1'))
  if (past(f, 'en3') && !past(f, 'en4')) { f.path([[330, 520], [950, 520]], C.line, 6); f.pill('day 1', 330, 520, C.gold, { size: 32, solid: true, alpha: on(f, 'en3@0.1') }); for (let i = 0; i < 5; i++) mark(f, true, 520 + i * 105, 520, 34, `en3@${0.55 + i * 0.07}`) }
  if (past(f, 'en5')) f.arrow(310, 340, 440, 300, C.red, on(f, 'en5@0.3'), 7)
})
const base = T('en6', 'en7', 'Everything stands on day one', [['en6@0.1', 'every check passes, for the wrong person', C.red], ['en6@0.6', 'the strongest system stands on its first day', C.gold], ['en7@0.4', 'a reset is a new enrollment', C.gold]], (f) => stage(f, [
  ['en6', () => { ;['verification', 'verification', 'verification'].forEach((l, i) => { const k = on(f, `en6@${0.1 + i * 0.08}`); f.box(440 + i * 22, 350 - i * 92, 400 - i * 44, 80, { r: 12, fill: C.panel, stroke: C.green, lw: 5, alpha: k }); f.text(l, 616, 392 - i * 92, { size: 36, color: C.green, alpha: k }); mark(f, true, 884 - i * 22, 390 - i * 92, 32, k) }); f.box(380, 442, 520, 116, { r: 12, fill: '#3a1212', stroke: C.red, lw: 7 }); f.text('enrollment: wrong person', 640, 500, { size: 38, weight: 700, color: C.red }); f.path([[868, 444], [880, 478], [866, 510], [882, 556]], C.red, 5, on(f, 'en6@0.55')); thief(f, 200, 460, 150); icon(f, 'finger', 1080, 460, 130, C.red) }],
  ['en7', () => { browser(f, 290, 150, 700, 400, 'login', C.brand); f.box(420, 260, 440, 70, { r: 12, fill: DARK, stroke: C.line, lw: 3 }); f.text('••••••••', 640, 297, { size: 40, color: C.dim }); const p = 0.5 + 0.5 * Math.sin(f.t * 4); f.glow(640, 420, 230, C.gold, 0.25 + 0.2 * p); f.pill('Forgot my password', 640, 420, C.gold, { size: 40, solid: past(f, 'en7@0.35') }); if (past(f, 'en7@0.5')) f.text('= day one, again', 640, 510, { size: 40, weight: 700, color: C.gold, alpha: on(f, 'en7@0.5') }) }],
]))

// ---- 5. a secret word, and a recording
const word = T('v1a', 'v1c', 'System 1: a secret word', [['v1a@0.4', 'say it, compare it, open'], ['v1b@0.4', 'the thief heard it', C.red], ['v1c@0.2', 'tomorrow, the same word opens the door', C.red], ['v1c@0.65', 'the secret itself travelled', C.gold]], (f) => {
  const again = past(f, 'v1c'), opened = again ? on(f, 'v1c@0.45') : on(f, 'v1a@0.85') * (past(f, 'v1b') ? 0 : 1)
  door(f, 1120, 330, opened); guard(f, 920, 370, 140)
  if (again) { thief(f, 300, 370, 150); bubble(f, 390, 215, 260, 84, 'jasmine', C.red, 'v1c@0.15') } else { nadia(f, 300, 370, 150); bubble(f, 390, 215, 260, 84, 'jasmine', C.pink, 'v1a@0.45') }
  if (!again) {
    tree(f, 620, 480, 130)
    if (past(f, 'v1b')) { thief(f, 700, 500, 100, '', on(f, 'v1b@0.2')); for (let i = 0; i < 3; i++) { const u = (f.t * 0.6 + i / 3) % 1; f.dot(lerp(560, 690, u), lerp(300, 460, u), 9, C.pink, Math.sin(u * Math.PI)) } f.pill('jasmine', 850, 550, C.red, { size: 30, alpha: on(f, 'v1b@0.6') }) }
  }
})
const CODE = 'x7#Qa'
const coded = T('v2a', 'v2d', 'System 2: hide the word', [['v2a@0.3', 'the word, written in code'], ['v2b@0.15', 'the thief cannot read it, and need not', C.red], ['v2c@0.3', 'decoded, correct, open', C.red], ['v2d@0.1', 'an old message, perfectly valid', C.gold]], (f) => {
  const night = past(f, 'v2b@0.6')
  door(f, 1120, 330, on(f, 'v2c@0.7')); guard(f, 920, 370, 140)
  if (!night) { nadia(f, 220, 370, 150); const u = during(f, 'v2a@0.2', 'v2a@0.6'); sheet(f, lerp(330, 720, u), 330, 170, 90, CODE, { mono: true, size: 38 }); if (past(f, 'v2b')) { thief(f, 520, 510, 110); icon(f, 'camera', 630, 480, 90, C.red); const z = f.since('v2b'); if (z > 0.8 && z < 1.2) f.glow(690, 400, 260, '#ffffff', 1 - (z - 0.8) * 2.4) } } else {
    thief(f, 220, 370, 150); const u = during(f, 'v2b@0.65', 'v2b@0.95'); sheet(f, lerp(330, 720, u), 330, 170, 90, CODE, { mono: true, size: 38, edge: C.red })
    if (past(f, 'v2c')) f.pill('jasmine  ✓', 760, 215, C.green, { size: 36, alpha: on(f, 'v2c@0.2') })
  }
  if (past(f, 'v2d')) { const k = on(f, 'v2d@0.1'); f.glow(520, 500, 260, C.red, 0.5 * k); f.pill('replay attack', 520, 510, C.red, { size: 56, solid: true, alpha: k }) }
})
const fixed = T('v2e', 'v2g', 'The real trouble: it never changes', [['v2e@0.35', 'not that it was read', C.dim], ['v2e@0.7', 'the evidence is the same every day', C.red], ['v2f@0.3', 'an old garage remote: record once, open later', C.red], ['v2g@0.4', 'freshness: made now, not yesterday', C.green]], (f) => stage(f, [
  ['v2e', () => week(f, 340, DAYS.map(() => CODE), C.red, 'v2e')],
  ['v2f', () => { icon(f, 'phone', 230, 340, 170, C.brand); f.text('remote', 230, 470, { size: 34, color: C.dim }); door(f, 1050, 330, 0.5 - 0.5 * Math.cos(clamp(f.since('v2f') / 3) * 3.14)); for (let i = 0; i < 3; i++) { const u = (f.t * 0.35 + i / 3) % 1; f.pill('4471', lerp(340, 920, u), 330, C.red, { size: 36, mono: true, alpha: Math.sin(u * Math.PI) }) } thief(f, 620, 510, 110, '', on(f, 'v2f@0.5')); f.pill('4471', 760, 510, C.red, { size: 34, mono: true, alpha: on(f, 'v2f@0.6') }) }],
  ['v2g', () => week(f, 340, ['930', '118', '472', '655', '207'], C.green, 'v2g')],
]), C.gold)

// ---- 6. a new question every time
const boxes = T('cr1', 'cr3', 'System 3: the guard asks', [['cr1@0.5', 'a new question every time', C.gold], ['cr2@0.5', 'a number goes in, another comes out'], ['cr3@0.4', 'without the secret, nobody can predict it', C.pink]], (f) => {
  nadia(f, 180, 360, 150); guard(f, 1100, 360, 150)
  if (!past(f, 'cr2')) { for (let i = 0; i < 3; i++) { const n = ['52', '17', '84'][i], k = on(f, `cr1@${0.45 + i * 0.17}`), y = 230 + i * 120; f.arrow(960, y, 520, y, C.gold, k, 5); f.pill(`${n} ?`, 420, y, C.gold, { size: 44, alpha: k }) } return }
  const k = on(f, 'cr2@0.1'), spin = past(f, 'cr2@0.5')
  machine(f, 420, 350, C.pink, k, spin); machine(f, 860, 350, C.green, on(f, 'cr2@0.35'), spin); f.text('=', 640, 350, { size: 90, color: C.dim, alpha: on(f, 'cr2@0.4') })
  if (spin) { f.arrow(420, 205, 420, 270, C.gold, 1, 6); f.text('in', 420, 175, { size: 36, color: C.gold }); f.arrow(420, 425, 420, 490, C.gold, 1, 6); f.text('out', 420, 535, { size: 36, color: C.gold }) }
  if (past(f, 'cr3')) for (const x of [420, 860]) { const q = on(f, 'cr3@0.05'); f.glow(x, 350, 150, C.gold, 0.5 * q); icon(f, 'key', x, 350, 76, C.gold, q) }
})
const ask = T('cr4', 'cr8', 'Question and answer', [['cr4@0.2', 'the guard says 52'], ['cr4@0.75', 'the box answers 930', C.pink], ['cr5@0.4', 'same number: the right box', C.green], ['cr6@0.6', 'nobody ever said the secret', C.gold], ['cr7@0.55', 'a new question: 17', C.gold], ['cr7@0.8', 'the old answer is worthless', C.green], ['cr8@0.3', 'challenge, then response', C.gold]], (f) => {
  const later = past(f, 'cr7') && !past(f, 'cr8')
  door(f, 1150, 320, later ? 0 : on(f, 'cr5@0.8')); guard(f, 980, 350, 130)
  if (later) {
    thief(f, 200, 350, 140); f.text('tomorrow', 200, 180, { size: 36, color: C.dim }); packet(f, 300, 300, 800, 300, '930', C.red, during(f, 'cr7@0.05', 'cr7@0.35'), { size: 44, stay: true })
    f.arrow(880, 420, 420, 420, C.gold, on(f, 'cr7@0.5'), 6); f.pill('17 ?', 640, 420, C.gold, { size: 48, alpha: on(f, 'cr7@0.5') }); mark(f, false, 800, 300, 90, 'cr7@0.75'); return
  }
  nadia(f, 150, 350, 130); machine(f, 330, 350, C.pink, 1, past(f, 'cr4@0.4') && !past(f, 'cr5')); machine(f, 810, 350, C.green, on(f, 'cr5@0.05'), past(f, 'cr5') && !past(f, 'cr5@0.5'))
  f.arrow(700, 260, 440, 260, C.gold, on(f, 'cr4@0.1'), 6); f.pill('52', 570, 215, C.gold, { size: 44, alpha: on(f, 'cr4@0.1') })
  f.arrow(440, 450, 700, 450, C.pink, on(f, 'cr4@0.75'), 6); f.pill('930', 570, 500, C.pink, { size: 44, alpha: on(f, 'cr4@0.75') })
  if (past(f, 'cr5@0.4')) { f.text('930', 810, 455, { size: 44, weight: 700, color: C.green, alpha: on(f, 'cr5@0.4') }); mark(f, true, 895, 455, 44, 'cr5@0.5') }
  if (past(f, 'cr6') && !past(f, 'cr8')) { thief(f, 570, 355, 100, '', on(f, 'cr6@0.1')); f.pill('secret: never heard', 330, 160, C.gold, { size: 34, alpha: on(f, 'cr6@0.6') }) }
  if (past(f, 'cr8')) { f.text('challenge', 570, 158, { size: 42, weight: 700, color: C.gold, alpha: on(f, 'cr8@0.35') }); f.text('response', 570, 562, { size: 42, weight: 700, color: C.pink, alpha: on(f, 'cr8@0.7') }) }
})
const rules = T('cr9', 'cr12', 'A number used once', [['cr9@0.5', 'nonce', C.gold], ['cr10@0.3', 'the box is a function, such as HMAC'], ['cr10@0.7', 'you can follow the story without opening it', C.green], ['cr11@0.4', 'if it repeats, the old recording works again', C.red], ['cr12@0.4', 'if it is predictable, answers are collected early', C.red]], (f) => stage(f, [
  ['cr9', () => { ;['52', '17', '84', '39', '66'].forEach((n, i) => { const x = 240 + i * 200, k = on(f, `cr9@${0.1 + i * 0.12}`), used = past(f, `cr9@${0.35 + i * 0.12}`) && i < 4; f.box(x - 80, 270, 160, 130, { r: 20, fill: C.panel, stroke: used ? C.line : C.gold, lw: 5, alpha: k }); f.text(n, x, 338, { size: 64, weight: 700, color: used ? C.line : C.gold, alpha: k }); if (used) f.path([[x - 60, 385], [x + 60, 285]], C.red, 7, on(f, `cr9@${0.35 + i * 0.12}`)) }) }],
  ['cr10', () => { f.glow(640, 350, 300, C.gold, 0.25); f.push(640, 350, 2.1, () => machine(f, 0, 0, C.pink, 1, true)); f.pill('HMAC', 640, 520, C.gold, { size: 48, alpha: on(f, 'cr10@0.4') }); f.pill('question', 220, 350, C.gold, { size: 38 }); f.arrow(330, 350, 440, 350, C.gold, 1, 6); f.arrow(830, 350, 930, 350, C.pink, 1, 6); f.pill('answer', 1050, 350, C.pink, { size: 38 }) }],
  ['cr11', () => { card(f, 100, 180, 520, 360, C.gold, 'cr11@0.1', { title: '1. Never repeat', sub: 'same question, same answer', size: 52, hot: !past(f, 'cr12') }); card(f, 660, 180, 520, 360, C.pink, 'cr12@0.05', { title: '2. Never predictable', sub: "ask Nadia today for tomorrow's answer", size: 52, hot: past(f, 'cr12') }) }],
]))

// ---- 7. who checks the guard?
const fake = T('mu1', 'mu3', 'Who checks the guard?', [['mu1@0.5', 'he is sure of her. is she sure of him?', C.gold], ['mu2@0.4', 'a fake guard at a fake door', C.red], ['mu3@0.3', 'a fake bank page, a copied card', C.red]], (f) => stage(f, [
  ['mu1', () => { nadia(f, 250, 350, 180); guard(f, 1030, 350, 180); f.arrow(900, 280, 400, 280, C.green, on(f, 'mu1@0.1'), 8); f.text('sure of Nadia', 640, 240, { size: 38, color: C.green, alpha: on(f, 'mu1@0.1') }); f.path([[390, 410], [890, 410]], C.gold, 6, on(f, 'mu1@0.55'), { dash: [16, 16] }); f.text('sure of the guard?', 640, 460, { size: 38, color: C.gold, alpha: on(f, 'mu1@0.55') }) }],
  ['mu2', () => { door(f, 1090, 330, 0, C.red); guard(f, 870, 370, 150, '"guard"', true); const u = during(f, 'mu2@0.45', 'mu2@0.75'), x = lerp(-60, 420, u); nadia(f, x, 370, 150); const g = during(f, 'mu2@0.75', 'mu2@1'); f.box(lerp(x + 70, 750, g), 400, 90, 66, { r: 12, fill: C.gold }); f.box(lerp(x + 95, 775, g), 386, 40, 20, { r: 8, stroke: C.gold, lw: 6 }) }],
  ['mu3', () => { browser(f, 90, 180, 560, 330, 'cairobamk.com', C.red, { bad: 7 }); f.text('Your bank', 370, 310, { size: 48, weight: 700 }); f.pill('password', 370, 410, C.dim, { size: 34 }); f.box(800, 160, 320, 390, { r: 22, fill: C.panel2, stroke: C.brand, lw: 6, alpha: on(f, 'mu3@0.45') }); f.alpha(on(f, 'mu3@0.45'), () => { f.box(835, 195, 250, 110, { r: 12, fill: DARK, stroke: C.line, lw: 3 }); f.text('CASH', 960, 250, { size: 46, weight: 700, color: C.brand }); f.box(850, 350, 220, 60, { r: 10, fill: DARK }) }); const k = on(f, 'mu3@0.75'); f.box(840, 342, 240, 78, { r: 12, stroke: C.red, lw: 7, alpha: k }); f.text('copies your card', 960, 470, { size: 34, weight: 700, color: C.red, alpha: k }) }],
]))
const both = T('mu4', 'mu7', 'One direction, or both?', [['mu4@0.3', 'old 2G phones: only the phone is checked'], ['mu5@0.3', 'so a fake tower is accepted', C.red], ['mu6@0.1', 'mutual authentication', C.green], ['mu7@0.2', 'always ask: who proves to whom?', C.gold]], (f) => {
  const mast = (x: number, col: string) => { f.path([[x - 60, 480], [x, 200], [x + 60, 480]], col, 8); f.path([[x - 40, 390], [x + 24, 300]], col, 6); f.path([[x + 40, 390], [x - 24, 300]], col, 6); for (let i = 0; i < 3; i++) { const u = (f.t * 0.5 + i / 3) % 1; f.ctx.strokeStyle = col; f.ctx.lineWidth = 5; f.alpha(1 - u, () => { f.ctx.beginPath(); f.ctx.arc(x, 200, 20 + u * 80, 0, 7); f.ctx.stroke() }) } }
  if (!past(f, 'mu6')) {
    const bad = past(f, 'mu5'); if (!bad) icon(f, 'phone', 240, 350, 190, C.brand); mast(1020, bad ? C.red : C.blue); f.text(bad ? 'fake tower' : 'network', 1020, 530, { size: 36, color: bad ? C.red : C.blue })
    if (!bad) { f.arrow(900, 300, 380, 300, C.green, on(f, 'mu4@0.35'), 7); f.text('who are you?', 640, 262, { size: 36, color: C.green, alpha: on(f, 'mu4@0.35') }); f.path([[380, 420], [900, 420]], C.line, 5, on(f, 'mu4@0.7'), { dash: [14, 14] }); f.text('never asks', 640, 462, { size: 36, color: C.red, alpha: on(f, 'mu4@0.7') }) } else for (let i = 0; i < 4; i++) { const k = on(f, `mu5@${0.3 + i * 0.12}`), x = 260 + i * 140, y = 250 + (i % 2) * 190; icon(f, 'phone', x, y, 90, C.brand, k); f.path([[x + 40, y], [960, 300]], C.red, 4, k, { dash: [10, 10] }) }
    return
  }
  nadia(f, 230, 350, 180); guard(f, 1050, 350, 180)
  f.arrow(910, 270, 390, 270, C.green, on(f, 'mu6@0.35'), 8); f.pill('52 ?', 650, 220, C.green, { size: 42, alpha: on(f, 'mu6@0.35') }); f.arrow(370, 420, 890, 420, C.pink, on(f, 'mu6@0.55'), 8); f.pill('81 ?', 630, 475, C.pink, { size: 42, alpha: on(f, 'mu6@0.55') })
  mark(f, true, 230, 200, 60, 'mu6@0.85'); mark(f, true, 1050, 200, 60, 'mu6@0.85')
})

// ---- 8. relay
function board(f: Frame, x: number, y: number, step: number) {
  const s = 34; cells(f, x - 4 * s, y - 4 * s, 8, 8, s, s, (c, r) => ({ fill: (c + r) % 2 ? '#4a3420' : '#d8b98f' }))
  for (const [i, col] of ['#f6eee4', '#120c07'].entries()) for (let j = 0; j < 4; j++) { const moved = j === step % 4 && (step + i) % 2 === 0 ? 1 : 0; f.dot(x - 4 * s + (j * 2 + 0.5 + i) * s, y + (i ? -2.5 + moved : 2.5 - moved) * s, 11, col); }
}
const chess = T('re1', 're4', 'A girl and two champions', [['re1@0.2', 'a new question, a secret never spoken', C.green], ['re1@0.75', 'and the thief still gets in', C.red], ['re2@0.3', 'she cannot play chess, and plays two champions'], ['re3@0.2', 'she only passes the moves on', C.gold], ['re4@0.5', 'they are playing each other', C.red]], (f) => {
  if (!past(f, 're2')) { door(f, 640, 340, on(f, 're1@0.85')); mark(f, true, 390, 270, 60, 're1@0.2'); f.text('new question', 230, 270, { size: 34, color: C.green, alpha: on(f, 're1@0.2') }); mark(f, true, 390, 390, 60, 're1@0.4'); f.text('hidden secret', 230, 390, { size: 34, color: C.green, alpha: on(f, 're1@0.4') }); thief(f, 960, 370, 160, '', on(f, 're1@0.6')); return }
  const step = past(f, 're3') ? Math.floor(f.t / 1.6) : 0
  person(f, 120, 400, 130, C.blue, 'champion 1'); person(f, 1160, 400, 130, C.teal, 'champion 2'); person(f, 640, 230, 120, C.pink, 'the girl')
  board(f, 370, 430, step); board(f, 910, 430, step)
  if (past(f, 're3')) { const u = (f.t / 1.6) % 1, right = step % 2 === 0; icon(f, 'mail', right ? lerp(560, 720, u) : lerp(720, 560, u), 470 - 40 * Math.sin(u * Math.PI), 80, right ? C.blue : C.teal) }
  if (past(f, 're4@0.5')) f.path([[120, 300], [260, 130], [1020, 130], [1160, 300]], C.red, 7, on(f, 're4@0.5', 1.2))
})
const relay = T('re5', 're8', 'The thief plays the same game', [['re5@0.3', 'one at the door, one next to Nadia', C.red], ['re6@0.1', 'the question goes there, the answer comes back', C.gold], ['re7@0.1', 'new question, right answer, no broken cipher', C.green], ['re7@0.7', 'but Nadia is not at the door', C.red], ['re8@0.1', 'relay attack', C.red]], (f) => {
  if (past(f, 're8')) {
    icon(f, 'car', 250, 380, 220, C.brand); icon(f, 'home', 1040, 340, 260, C.blue); icon(f, 'key', 1040, 480, 80, C.gold); thief(f, 460, 390, 120); thief(f, 850, 390, 120)
    f.path([[500, 330], [810, 330]], C.red, 6, 1, { dash: [14, 12] }); const u = (f.t * 0.7) % 1; f.dot(lerp(1000, 300, u), 330, 14, C.gold); f.text('relay attack', 650, 210, { size: 64, weight: 700, color: C.red, alpha: on(f, 're8@0.1') }); return
  }
  door(f, 120, 320, on(f, 're7@0.3')); guard(f, 270, 350, 110); thief(f, 450, 350, 120, '', on(f, 're5@0.3')); thief(f, 840, 350, 120, 'partner', on(f, 're5@0.5'))
  f.box(950, 160, 280, 380, { r: 24, fill: '#2a1d12', stroke: C.line, lw: 4 }); f.text('cafe', 1090, 200, { size: 34, color: C.dim }); nadia(f, 1120, 300, 120, ''); machine(f, 1090, 460, C.pink, 1, past(f, 're6@0.45') && !past(f, 're7'))
  f.path([[510, 330], [780, 330]], C.red, 5, on(f, 're5@0.6'), { dash: [12, 12] })
  const q: [number, number][] = [[300, 270], [450, 250], [840, 250], [1020, 430]], a: [number, number][] = [[1020, 500], [840, 510], [450, 510], [320, 510]]
  if (past(f, 're6')) { const u = during(f, 're6@0.15', 're6@0.5', linear), v = during(f, 're6@0.65', 're6@1', linear); f.path(q, C.gold, 3, u, { alpha: 0.5 }); f.path(a, C.pink, 3, v, { alpha: 0.5 }); const p = f.along(q, u), r = f.along(a, v); if (u < 1) f.pill('84 ?', p[0], p[1], C.gold, { size: 38 }); if (v > 0) f.pill('472', r[0], r[1], C.pink, { size: 38 }) }
  if (past(f, 're7@0.2')) mark(f, true, 270, 220, 50, 're7@0.2')
})
const versus = T('re9', 're11', 'Replay is old. Relay is live.', [['re9@0.3', 'two words, one letter apart'], ['re10@0.2', 'a nonce stops the first', C.green], ['re10@0.55', 'and not the second: the answer really is new', C.red], ['re11@0.15', 'tie the evidence to the place', C.gold]], (f) => stage(f, [
  ['re9', () => {
    ;([['re9@0.3', 'replay', 'an old recording', 'clock', C.gold], ['re9@0.65', 'relay', 'a live transfer', 'phone', C.red]] as const).forEach(([w, a, b, ic, col], i) => { const x = 350 + i * 580, k = on(f, w); f.alpha(k, () => { f.box(x - 260, 150, 520, 400, { r: 28, fill: C.panel, stroke: col, lw: 6 }); icon(f, ic, x, 275, 140, col); f.text(a, x, 410, { size: 72, weight: 700, color: col }); f.text(b, x, 485, { size: 38 }) }) })
    if (past(f, 're10')) { f.pill('nonce', 640, 180, C.blue, { size: 38, solid: true }); mark(f, true, 165, 225, 70, 're10@0.15'); mark(f, false, 1115, 225, 70, 're10@0.5') }
  }],
  ['re11', () => {
    f.alpha(on(f, 're11@0.2'), () => { f.box(80, 160, 540, 390, { r: 26, fill: C.panel, stroke: C.gold, lw: 5 }); f.text('measure the reply time', 350, 210, { size: 38, weight: 700, color: C.gold }); icon(f, 'clock', 350, 330, 140, C.gold); f.text('near', 200, 440, { size: 32, color: C.green }); f.box(270, 425, 60, 30, { r: 8, fill: C.green }); f.text('far', 200, 500, { size: 32, color: C.red }); f.box(270, 485, 300 * on(f, 're11@0.4', 1.4), 30, { r: 8, fill: C.red }) })
    f.alpha(on(f, 're11@0.6'), () => { f.box(660, 160, 540, 390, { r: 26, fill: C.panel, stroke: C.pink, lw: 5 }); f.text('Nadia sees and approves', 930, 210, { size: 38, weight: 700, color: C.pink }); f.box(760, 265, 340, 180, { r: 20, fill: DARK, stroke: C.pink, lw: 5 }); f.text('open: lab door?', 930, 320, { size: 36 }); f.pill('no', 850, 395, C.red, { size: 32 }); f.pill('yes', 1010, 395, C.green, { size: 32 }); f.text('"I am in a cafe. No."', 930, 500, { size: 34, color: C.pink, alpha: on(f, 're11@0.85') }) })
  }],
]))

// ---- 9. where does the secret live?
const drawer = T('ke1', 'ke3', 'Where does the secret live?', [['ke1@0.4', 'look at the storage, not the door'], ['ke2@0.4', '1,000 people, 1,000 copies, one drawer', C.gold], ['ke3@0.2', 'steal the drawer, be anyone', C.red], ['ke3@0.7', 'the flaw of a shared secret', C.red]], (f) => {
  const u = during(f, 'ke3@0.1', 'ke3@0.5'), dx = 230 * u; guard(f, 200, 350, 160)
  f.box(400 + dx, 170, 560, 370, { r: 20, fill: '#3b2a1a', stroke: past(f, 'ke3') ? C.red : WOOD, lw: 8 }); f.box(420 + dx, 190, 520, 330, { r: 12, fill: DARK })
  if (!past(f, 'ke2')) f.text('?', 680, 355, { size: 170, weight: 700, color: C.gold }); else cells(f, 435 + dx, 205, 10, 6, 49, 50, (c, r) => ({ fill: C.green + '44', stroke: C.green, alpha: on(f, `ke2@${0.15 + (r * 10 + c) * 0.01}`, 0.3) }))
  if (past(f, 'ke3')) thief(f, 340 + dx, 420, 170)
})
const seal = T('ke4', 'ke7', 'A stamp, and a picture of it', [['ke4@0.3', 'one stamp, and only Nadia has it', C.gold], ['ke5@0.2', 'the picture checks. it cannot stamp', C.blue], ['ke6@0.1', 'private key, public key, signature', C.gold], ['ke7@0.4', 'in practice, nobody can rebuild it from the picture', C.green]], (f) => {
  const names = past(f, 'ke6'); nadia(f, 160, 380, 150); guard(f, 1120, 380, 150)
  stamp(f, 350, 330, 170, C.gold, on(f, 'ke4@0.25')); picture(f, 930, 340, 140, C.blue, on(f, 'ke4@0.75'))
  if (past(f, 'ke5')) { const k = on(f, 'ke5@0.15'); f.alpha(k, () => { f.box(560, 250, 160, 200, { r: 10, fill: '#f6eee4', stroke: '#b8aba5', lw: 4 }); for (let i = 0; i < 3; i++) f.path([[585, 285 + i * 26], [695, 285 + i * 26]], '#b8aba5', 5); flower(f, 640, 400, 34, C.red) }); f.arrow(450, 350, 540, 350, C.gold, k, 6); f.arrow(845, 350, 740, 350, C.blue, on(f, 'ke5@0.4'), 6); mark(f, true, 640, 215, 44, past(f, 'ke7') ? 0 : on(f, 'ke5@0.4')) }
  if (names) { f.pill('private key', 350, 500, C.gold, { size: 38, alpha: on(f, 'ke6@0.05') }); f.pill('public key', 930, 500, C.blue, { size: 38, alpha: on(f, 'ke6@0.4') }); f.pill('signature', 640, 515, C.red, { size: 38, alpha: on(f, 'ke6@0.7') }) }
  if (past(f, 'ke7')) { f.path([[930, 240], [930, 170], [350, 170], [350, 235]], C.red, 6, on(f, 'ke7@0.3', 1.2), { dash: [14, 12] }); mark(f, false, 640, 170, 60, 'ke7@0.65') }
})
const cert = T('ke8', 'ke10', 'Whose picture is it?', [['ke8@0.5', 'stolen pictures open nothing', C.green], ['ke9@0.4', 'who says this one is hers?', C.gold], ['ke10@0.75', 'certificate', C.gold]], (f) => {
  if (!past(f, 'ke9')) { thief(f, 260, 360, 180); for (let i = 0; i < 8; i++) picture(f, 470 + (i % 4) * 100, 290 + Math.floor(i / 4) * 105, 84, C.blue, on(f, `ke8@${0.1 + i * 0.03}`)); door(f, 1080, 340); mark(f, false, 1080, 340, 110, 'ke8@0.6'); return }
  if (!past(f, 'ke10')) { picture(f, 640, 330, 220, C.blue); f.text('?', 860, 330, { size: 180, weight: 700, color: C.gold, alpha: on(f, 'ke9@0.3') }); nadia(f, 380, 350, 150, 'hers?'); return }
  const k = on(f, 'ke10@0.3'); person(f, 190, 350, 160, C.gold, 'trusted office'); f.arrow(300, 340, 400, 340, C.gold, k, 7)
  f.alpha(k, () => { f.box(430, 160, 560, 380, { r: 16, fill: '#f6eee4', stroke: C.gold, lw: 8 }); f.text('certificate', 710, 205, { size: 40, weight: 700, color: '#8a5a12', alpha: on(f, 'ke10@0.75') }); picture(f, 560, 340, 150, C.blue); f.text('belongs to', 790, 300, { size: 34, color: '#3b2a1a' }); f.text('Nadia', 790, 355, { size: 58, weight: 700, color: '#a21caf' }); f.text('signed: the office', 710, 480, { size: 34, color: '#3b2a1a' }); flower(f, 920, 470, 38, '#c98a10') }); guard(f, 1120, 350, 140)
})

// ---- 10. three things it is not
const notit = T('no1', 'no7', 'Three things it is not', [['no1@0.3', 'often confused with authentication'], ['no2@0.25', 'nobody can listen, and you are talking to the thief', C.red], ['no3@0.1', 'who can hear us?', C.blue], ['no3@0.55', 'who is speaking?', C.gold], ['no4@0.6', 'room 3 became room 9 on the way', C.red], ['no5@0.45', 'seal the message itself: message authentication', C.green], ['no6@0.5', 'the proof is a moment, the session is a ticket', C.gold], ['no7@0.2', 'steal the ticket, skip the proof', C.red], ['no7@0.65', 'short life, and ask again', C.green]], (f) => stage(f, [
  ['no1', () => list(f, 240, 170, 800, [['no1@0.2', 'Encryption', undefined, C.blue], ['no1@0.45', 'An intact message', undefined, C.pink], ['no1@0.7', 'What happens after the login', undefined, C.gold]], { h: 110, gap: 24, size: 46, num: true })],
  ['no2', () => { nadia(f, 180, 350, 160); f.box(300, 290, 680, 120, { r: 60, fill: '#0f2436', stroke: C.blue, lw: 8 }); for (let i = 0; i < 5; i++) { const u = (f.t * 0.25 + i / 5) % 1; f.pill('••••', lerp(360, 920, u), 350, C.blue, { size: 28 }) } icon(f, 'lock', 640, 230, 90, C.blue); thief(f, 1100, 350, 170, past(f, 'no2@0.6') ? 'the other end' : ''); if (past(f, 'no3')) { f.pill('encryption: who can hear?', 350, 555, C.blue, { size: 32, alpha: on(f, 'no3@0.1') }); f.pill('authentication: who speaks?', 920, 555, C.gold, { size: 32, alpha: on(f, 'no3@0.55') }) } }],
  ['no4', () => { nadia(f, 170, 350, 150); guard(f, 1110, 350, 150); const u = during(f, 'no4@0.25', 'no4@0.9', linear), nine = u > 0.5, x = lerp(360, 860, u); thief(f, 640, 500, 120); sheet(f, x, 300, 270, 120, `open room ${nine ? 9 : 3}`, { size: 38, color: nine ? '#c62828' : undefined, edge: nine ? C.red : undefined }); if (past(f, 'no5')) { flower(f, x + 105, 345, 26, C.red, on(f, 'no5@0.4')); f.pill('seal on: "open room 3"', 640, 180, C.green, { size: 34, alpha: on(f, 'no5@0.4') }); mark(f, false, 860, 430, 70, 'no5@0.6') } }],
  ['no6', () => { const s = during(f, 'no7@0.05', 'no7@0.35'); icon(f, 'finger', 200, 330, 150, C.gold); f.text('proof: one moment', 210, 450, { size: 32, color: C.gold }); f.arrow(310, 330, 420, 330, C.dim, on(f, 'no6@0.4'), 6); f.push(lerp(640, 860, s), lerp(330, 380, s), 1, () => f.alpha(on(f, 'no6@0.5'), () => { f.box(-190, -90, 380, 180, { r: 20, fill: '#3b2a1a', stroke: C.gold, lw: 6 }); f.path([[90, -84], [90, 84]], C.gold, 4, 1, { dash: [10, 10] }); f.text('session', -50, -20, { size: 48, weight: 700, color: C.gold }); f.text('Nadia', -50, 35, { size: 34 }); icon(f, 'clock', 140, 0, 70, C.gold) })); if (past(f, 'no7')) thief(f, 1110, 380, 150, '', on(f, 'no7@0.05')) }],
]))

// ---- 11. one real login
const phoneBank = (f: Frame) => { icon(f, 'phone', 180, 350, 300, C.brand); stamp(f, 180, 330, 80); icon(f, 'server', 1080, 330, 230, C.blue); f.text('your phone', 180, 535, { size: 34, color: C.brand }); f.text('the bank', 1080, 490, { size: 34, color: C.blue }); picture(f, 1080, 180, 72, C.blue) }
const bank = T('bk1', 'bk9', "One real login: your bank's app", [['bk1@0.4', 'all the pieces, together'], ['bk2@0.2', 'day one: ID checked, stamp made', C.gold], ['bk2@0.75', 'enrollment: only the picture leaves the phone', C.gold], ['bk3@0.4', 'the bank proves itself first', C.blue], ['bk4@0.3', 'a new challenge', C.gold], ['bk5@0.4', 'the fingerprint never leaves the phone', C.pink], ['bk6@0.2', "stamped: the question and the bank's name", C.green], ['bk7@0.1', 'one touch, many answers', C.green], ['bk8@0.2', 'a short session, and a new proof for big steps', C.gold], ['bk9@0.6', 'the limit is authorization', C.green]], (f) => stage(f, [
  ['bk1', () => {
    if (!past(f, 'bk2')) { icon(f, 'phone', 640, 340, 330, C.brand); f.text('BANK', 640, 300, { size: 46, weight: 700, color: C.gold }); return }
    icon(f, 'phone', 180, 350, 300, C.brand); stamp(f, 180, 330, 80, C.gold, on(f, 'bk2@0.45')); icon(f, 'server', 1080, 330, 230, C.blue); f.text('your phone', 180, 535, { size: 34, color: C.brand }); f.text('the bank', 1080, 490, { size: 34, color: C.blue })
    if (!past(f, 'bk3')) { icon(f, 'card', 640, 240, 130, C.pink, on(f, 'bk2@0.1')); f.text('ID card', 640, 335, { size: 34, color: C.pink, alpha: on(f, 'bk2@0.1') }); mark(f, true, 760, 240, 50, 'bk2@0.2') }
    const u = past(f, 'bk3') ? 1 : during(f, 'bk2@0.6', 'bk2@0.85'); if (u > 0) picture(f, lerp(290, 1080, u), lerp(430, 180, u), 72, C.blue)
    if (past(f, 'bk3')) { f.arrow(930, 270, 340, 270, C.blue, on(f, 'bk3@0.4'), 7); f.pill('certificate', 640, 225, C.blue, { size: 38, alpha: on(f, 'bk3@0.4') }); mark(f, true, 420, 225, 44, 'bk3@0.85') }
    if (past(f, 'bk4')) { f.arrow(930, 370, 340, 370, C.gold, on(f, 'bk4@0.2'), 7); f.pill('challenge: 84', 640, 328, C.gold, { size: 36, alpha: on(f, 'bk4@0.2') }) }
    if (past(f, 'bk5')) icon(f, 'finger', 330, 480, 90, C.pink, on(f, 'bk5@0.1'))
    if (past(f, 'bk6')) { f.arrow(400, 480, 930, 450, C.green, on(f, 'bk6@0.4'), 7); f.pill('84 + cairobank, signed', 660, 530, C.green, { size: 34, alpha: on(f, 'bk6@0.15') }); mark(f, true, 1080, 330, 90, 'bk6@0.85') }
  }],
  ['bk7', () => list(f, 180, 140, 920, [['bk7@0.15', 'phone + finger', 'two different factors', C.gold], ['bk7@0.45', 'a new question', 'no replay', C.blue], ['bk7@0.65', "the bank's name is inside the stamp", 'a fake page gains nothing', C.green]], { h: 128, gap: 22, size: 44 })],
  ['bk8', () => { phoneBank(f); f.pill('session', 640, 230, C.gold, { size: 46, alpha: on(f, 'bk8@0.15') }); f.path([[340, 300], [940, 300]], C.gold, 6, on(f, 'bk8@0.2')); if (past(f, 'bk8@0.55')) { f.pill('transfer 50,000', 640, 370, C.red, { size: 38, alpha: on(f, 'bk8@0.55') }); f.pill('prove it again', 640, 460, C.green, { size: 38, alpha: on(f, 'bk8@0.8') }) } }],
  ['bk9', () => { icon(f, 'meter', 420, 340, 220, C.green); f.text('daily limit', 420, 500, { size: 40, weight: 700, color: C.green }); f.text('authentication', 860, 280, { size: 48, color: C.dim }); f.path([[680, 280], [1040, 280]], C.red, 6, on(f, 'bk9@0.4')); f.text('authorization', 860, 390, { size: 60, weight: 700, color: C.green, alpha: on(f, 'bk9@0.65') }) }],
]))

// ---- 12. inside a chip
const PUFS = ['0110100111', '1100011010', '0011101001']
const chip = T('ch1', 'ch6', 'The same story inside a chip', [['ch1@0.5', 'take Nadia out, put a sensor in'], ['ch2@0.2', 'the server is the guard', C.green], ['ch3@0.3', 'the thief can take it home and open it', C.red], ['ch4@0.5', 'ordinary memory can be read', C.red], ['ch5@0.5', 'PUF: every chip replies differently', C.gold], ['ch6@0.3', 'the same questions as for a fingerprint', C.pink]], (f) => stage(f, [
  ['ch1', () => { const s = on(f, 'ch1@0.65'); guard(f, 1050, 340, 170, '', false, 1 - on(f, 'ch2@0.05')); icon(f, 'server', 1050, 340, 190, C.green, on(f, 'ch2@0.05')); f.text(past(f, 'ch2') ? 'server' : 'guard', 1050, 475, { size: 36, color: C.green }); nadia(f, 230, 340, 170, '', 1 - s); f.chip(230, 340, 190, { color: C.pink, alpha: s }); f.text(s > 0.5 ? 'sensor' : 'Nadia', 230, 475, { size: 36, color: C.pink }); if (past(f, 'ch2')) { f.arrow(920, 290, 360, 290, C.gold, on(f, 'ch2@0.35'), 7); f.pill('new number', 640, 240, C.gold, { size: 36, alpha: on(f, 'ch2@0.35') }); f.arrow(360, 400, 920, 400, C.pink, on(f, 'ch2@0.65'), 7); f.pill('answer', 640, 450, C.pink, { size: 36, alpha: on(f, 'ch2@0.65') }) } }],
  ['ch3', () => { const k = on(f, 'ch4@0.1'); if (!k) { icon(f, 'home', 640, 330, 460, '#3b2a1a'); thief(f, 500, 420, 150); f.chip(730, 420, 160, { color: C.pink }); icon(f, 'eye', 730, 280, 90, C.red, on(f, 'ch3@0.6')); return } f.chip(400, 350, 330, { color: C.pink }); icon(f, 'key', 400, 350, 100, C.gold); f.box(700, 210, 440, 280, { r: 22, fill: C.panel, stroke: C.red, lw: 5, alpha: on(f, 'ch4@0.5') }); f.text('memory', 920, 255, { size: 36, color: C.dim, alpha: on(f, 'ch4@0.5') }); f.text('key = 7F 3A 91', 920, 345, { size: 38, mono: true, color: C.gold, alpha: on(f, 'ch4@0.55') }); icon(f, 'eye', 920, 430, 90, C.red, on(f, 'ch4@0.7')) }],
  ['ch5', () => PUFS.forEach((b, i) => { const x = 230 + i * 410, k = on(f, `ch5@${0.15 + i * 0.15}`); f.chip(x, 280, 190, { color: [C.gold, C.teal, C.pink][i], alpha: k }); for (let j = 0; j < 10; j++) f.box(x - 150 + j * 30, 440, 26, 60, { r: 5, fill: b[j] === '1' ? [C.gold, C.teal, C.pink][i] : C.panel2, alpha: on(f, `ch5@${0.55 + i * 0.1}`) }); f.text('same design', x, 540, { size: 30, color: C.dim, alpha: k }) })],
  ['ch6', () => { icon(f, 'finger', 250, 350, 250, C.pink); list(f, 480, 170, 700, [['ch6@0.35', 'How was it registered?', undefined, C.gold], ['ch6@0.55', 'How often is it wrong?', undefined, C.blue], ['ch6@0.75', 'Can somebody imitate it?', undefined, C.red]], { h: 105, gap: 24, size: 44 }) }],
]))

// ---- 13. test cases
/** One test case: the picture, "pause and think", then the verdict. */
const tcase = (n: number, q: string, a: string, ask: string, verdict: string, why: string, col: string, draw: (f: Frame) => void): Scene => T(q, a, `Case ${n} of 7`, [[`${q}@0.25`, ask], [`${a}@0.35`, why, col]], (f) => {
  f.push(0, 20, 1, () => draw(f))
  if (!past(f, a)) {
    // The narration waits after each question; the bar shows how long.
    f.pill('think first', W / 2, 550, C.gold, { size: 34, alpha: on(f, `${q}@0.8`) })
    const left = 1 - clamp((f.t - f.end(q)) / Math.max(0.1, f.at(a) - f.end(q))), k = on(f, `${q}@0.9`)
    f.box(W / 2 - 160, 594, 320, 10, { r: 5, fill: C.panel2, alpha: k }); f.box(W / 2 - 160, 594, 320 * left, 10, { r: 5, fill: C.gold, alpha: k })
  }
  else f.pill(verdict, W / 2, 560, col, { size: 46, solid: true, alpha: on(f, `${a}@0.08`) })
}, C.gold)
const ready = T('t0', 't0', 'Your turn', [['t0@0.5', 'pause after each question and answer first', C.gold]], (f) => { for (let i = 0; i < 7; i++) { const x = 190 + i * 150, k = on(f, `t0@${0.1 + i * 0.08}`), h = 6 * Math.sin(f.t * 2.4 + i); f.box(x - 58, 280 + h, 116, 140, { r: 20, fill: C.panel, stroke: C.gold, lw: 5, alpha: k }); f.text(String(i + 1), x, 352 + h, { size: 64, weight: 700, color: C.gold, alpha: k }) } })
const mailRow = (f: Frame) => { f.box(240, 170, 800, 300, { r: 22, fill: C.panel, stroke: C.blue, lw: 5 }); icon(f, 'mail', 340, 260, 110, C.blue); f.text('From: your manager', 430, 245, { size: 44, weight: 700, align: 'left' }); f.text('"please send me the file today"', 430, 310, { size: 32, align: 'left', color: C.dim }); thief(f, 930, 400, 110, '', on(f, 't1a@0.4')) }
const c1 = tcase(1, 't1', 't1a', 'the name is right. is that a proof?', 'a claim only: identification', 'anyone can type a name', C.red, mailRow)
const c2 = tcase(2, 't2', 't2a', "Nadia logged in, then opened others' salaries", 'authorization failed', 'we know it is Nadia', C.green, (f) => { nadia(f, 250, 320, 160); mark(f, true, 400, 260, 60, 't2@0.3'); f.arrow(460, 320, 640, 320, C.dim, on(f, 't2@0.5'), 7); table(f, 690, 190, [240, 200], 72, [['t2@0.5', ['name', 'salary']], ['t2@0.55', ['Omar', '•••••'], C.red], ['t2@0.6', ['Mona', '•••••'], C.red], ['t2@0.65', ['Ali', '•••••'], C.red]], { size: 34 }) })
const c3 = tcase(3, 't3', 't3a', 'the card always sends the same number', 'replay', 'ask a new question each time', C.gold, (f) => { icon(f, 'card', 230, 310, 170, C.brand); door(f, 1060, 300, 0); for (let i = 0; i < 3; i++) { const u = (f.t * 0.3 + i / 3) % 1; f.pill('88213', lerp(350, 930, u), 300, C.red, { size: 36, mono: true, alpha: Math.sin(u * Math.PI) }) } thief(f, 640, 440, 100, '', on(f, 't3a@0.15')) })
const c4 = tcase(4, 't4', 't4a', '"I am from the bank, tell me the code"', 'relay', 'and the caller proved nothing', C.red, (f) => { person(f, 210, 330, 150, C.brand, 'you'); thief(f, 640, 330, 150, '"the bank"'); icon(f, 'server', 1070, 320, 160, C.blue); f.text('the real bank', 1070, 440, { size: 32, color: C.blue }); bubble(f, 220, 150, 330, 76, 'tell me the code', C.red, 't4@0.35', 'right', 34); if (past(f, 't4a')) { const u = during(f, 't4a@0.2', 't4a@0.6', linear); packet(f, 300, 360, 900, 360, '604 118', C.gold, u, { size: 40, stay: true }) } })
const c5 = tcase(5, 't5', 't5a', 'after a power cut, the same numbers again', 'the nonce repeats: replay', 'old recordings work again', C.red, (f) => { ;[0, 1].forEach((r) => { const y = 235 + r * 160; f.text(r ? 'after' : 'before', 170, y, { size: 36, color: C.dim }); ['52', '17', '84', '39'].forEach((n, i) => { const k = on(f, r ? `t5@${0.6 + i * 0.06}` : `t5@${0.1 + i * 0.06}`); f.pill(n, 380 + i * 210, y, past(f, 't5a') ? C.red : C.gold, { size: 52, alpha: k }) }) }); f.path([[230, 315], [560, 315], [600, 290], [660, 340], [700, 315], [1100, 315]], C.red, 6, on(f, 't5@0.45')) })
const c6 = tcase(6, 't6', 't6a', 'password + code + finger, and a one-year ticket', 'the ticket is the weak point', 'strength is measured at the weakest point', C.red, (f) => { ;(['lock', 'phone', 'finger'] as const).forEach((ic, i) => icon(f, ic, 170 + i * 150, 310, 120, C.green, on(f, `t6@${0.1 + i * 0.1}`))); f.arrow(570, 310, 680, 310, C.dim, on(f, 't6@0.5'), 7); f.alpha(on(f, 't6@0.5'), () => { f.box(720, 220, 420, 180, { r: 20, fill: '#3b2a1a', stroke: past(f, 't6a') ? C.red : C.gold, lw: 6 }); f.text('session', 930, 280, { size: 50, weight: 700, color: C.gold }); f.text('valid: 365 days', 930, 345, { size: 38 }) }); if (past(f, 't6a')) thief(f, lerp(1360, 1195, during(f, 't6a@0.05', 't6a@0.45')), 330, 100) })
const c7 = tcase(7, 't7', 't7a', '100,000 devices, one key', 'it does not say which device', 'open one, imitate them all', C.red, (f) => { for (let i = 0; i < 24; i++) { const x = 175 + (i % 8) * 133, y = 210 + Math.floor(i / 8) * 110, hit = past(f, `t7a@${0.6 + (i % 8) * 0.02 + Math.floor(i / 8) * 0.05}`) || (i === 10 && past(f, 't7a@0.5')); f.box(x - 48, y - 42, 96, 84, { r: 12, fill: C.panel2, stroke: hit ? C.red : C.line, lw: 4 }); icon(f, 'key', x, y, 56, hit ? C.red : C.gold, on(f, `t7@${0.3 + i * 0.012}`)) } })

// ---- 14. five questions, the words, the whole story
const QS: [string, string, string, string][] = [['m2', 'What is the evidence?', 'know, have, are', C.blue], ['m3', 'Is it new?', 'or can it be recorded', C.gold], ['m4', 'Who proves to whom?', 'one side, or both', C.pink], ['m5', 'What is it tied to?', 'this place, this message', C.teal], ['m6', 'Where is the secret?', 'and how was it registered', C.green]]
const five = T('m1', 'm6', 'Five questions for any system', [['m1@0.3', 'the one thing to take with you', C.gold], ['m2', '']], (f) => {
  if (!past(f, 'm2')) { for (let i = 0; i < 5; i++) f.text('?', 240 + i * 200, 350 + 14 * Math.sin(f.t * 2 + i), { size: 150, weight: 700, color: QS[i][3], alpha: on(f, `m1@${0.15 + i * 0.12}`) }); return }
  list(f, 170, 125, 940, QS.map(([w, a, b, col]) => [`${w}@0.05`, a, b, col] as [string, string, string, string]), { h: 98, gap: 13, size: 42, num: true })
}, C.gold)
const flat = T('ap1', 'ap2', 'Try them: the key to your flat', [['ap1@0.35', 'something you have', C.gold], ['ap1@0.6', 'never new: copied once, works for ever', C.red], ['ap2@0.2', 'the secret is a shape', C.gold], ['ap2@0.6', 'a clear photo may be enough', C.red]], (f) => { const p = past(f, 'ap2@0.45'); f.glow(420, 340, 260, C.gold, 0.25); icon(f, 'key', 420, 340, 340, C.gold); if (past(f, 'ap1@0.6') && !past(f, 'ap2')) { for (let i = 0; i < 3; i++) icon(f, 'key', 820 + i * 155, 340, 115, C.red, on(f, `ap1@${0.62 + i * 0.1}`)) } if (past(f, 'ap2')) { f.box(780, 210, 360, 260, { r: 18, fill: DARK, stroke: p ? C.red : C.line, lw: 6 }); icon(f, 'camera', 1080, 530, 90, C.red, on(f, 'ap2@0.4')); if (p) icon(f, 'key', 960, 340, 190, C.gold, on(f, 'ap2@0.45')) } })
const terms = T('w1', 'w5', 'The words, once more', [['w1', '']], (f) => {
  const R: [string, string, string, string][] = [['w1@0.15', 'identification', 'a claim', C.blue], ['w1@0.45', 'authentication', 'a proof', C.gold], ['w1@0.75', 'authorization', 'a permission', C.green], ['w2@0.05', 'enrollment', 'the first registration', C.gold], ['w2@0.5', 'verification', 'every check after', C.gold], ['w3@0.05', 'challenge', 'a new question', C.blue], ['w3@0.4', 'response', 'its answer', C.pink], ['w3@0.7', 'nonce', 'a number used once', C.blue], ['w4@0.05', 'replay', 'an old recording', C.red], ['w4@0.35', 'relay', 'a live transfer', C.red], ['w4@0.7', 'mutual', 'both sides prove', C.green], ['w5@0.05', 'private key', 'the stamp', C.gold], ['w5@0.55', 'public key', 'its picture', C.blue]]
  R.forEach(([w, a, b, col], i) => { const c = i < 7 ? 0 : 1, r = c ? i - 7 : i, x = 70 + c * 580, y = 125 + r * 76, k = on(f, w), hot = k > 0 && (i === R.length - 1 || !past(f, R[i + 1][0])); f.alpha(k, () => { f.box(x, y, 560, 66, { r: 14, fill: hot ? C.panel2 : C.panel, stroke: hot ? col : C.line, lw: hot ? 5 : 2 }); f.text(a, x + 24, y + 34, { size: 34, weight: 700, align: 'left', color: col }); f.text(b, x + 536, y + 34, { size: 30, align: 'right', max: 270 }) }) })
})
const story = T('r1', 'r5', 'The whole story', [['r1@0.4', 'a name alone is a claim', C.blue], ['r2@0.4', 'fixed evidence can be recorded', C.gold], ['r3@0.3', 'the guard may be fake', C.pink], ['r4@0.3', 'the answer can be passed along', C.teal], ['r5@0.4', 'the drawer can be stolen', C.green]], (f) => road(f, (i) => on(f, `r${i + 1}@0.35`), true), C.gold)
const end = recap('lab', 'lab', [], 'Read, then answer', ['Phishing against every method', 'Car key relay'])

export const scenes: Scene[] = [hook, intro, map, words, life, three, close, mfa, enrol, base, word, coded, fixed, boxes, ask, rules, fake, both, chess, relay, versus, drawer, seal, cert, notit, bank, chip, ready, c1, c2, c3, c4, c5, c6, c7, five, flat, terms, story, end]
