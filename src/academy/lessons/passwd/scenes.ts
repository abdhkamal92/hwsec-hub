import { C, lerp, type Scene, W } from '../../engine'
import { bars, card, count, flow, hbars, icon, list, mark, on, past, recap, rnd, stage, T, table, title, typed, worked } from '../../kit'

const hook = T('hook', 'hook2', 'One password', [['hook@0.15', 'the biggest fuel pipeline stopped'], ['hook@0.7', 'it began with one password', C.red], ['hook2@0.1', 'an old account, no second check'], ['hook2@0.6', 'in through the door', C.red]], (f) => {
  const stop = on(f, 'hook@0.25'), y = 330
  f.box(80, y - 45, 1120, 90, { r: 45, fill: C.panel2, stroke: C.dim, lw: 6 })
  for (let i = 0; i < 26; i++) { const u = (i / 26 + (stop ? 0 : f.t * 0.1)) % 1, x = 110 + u * 1060; f.dot(x, y + 18 * Math.sin(i * 2.3), 13, stop ? C.dim : C.gold, stop ? 0.35 : 0.9) }
  for (const x of [260, 640, 1020]) { f.box(x - 14, y - 62, 28, 124, { r: 8, fill: C.panel, stroke: stop ? C.red : C.brand, lw: 5 }) }
  if (stop) { f.glow(640, y, 260, C.red, 0.3 + 0.2 * Math.sin(f.t * 4)); f.pill('STOPPED', 640, y, C.red, { size: 52, solid: true, alpha: stop }) }
  if (past(f, 'hook2')) { icon(f, 'thief', lerp(120, 430, on(f, 'hook2@0.5', 1.2)), 510, 110, C.red); icon(f, 'open', 640, 510, 110, C.gold); f.pill('VPN', 830, 510, C.brand, { size: 40 }) } else f.pill('password', 640, 500, C.gold, { size: 44, mono: true, alpha: on(f, 'hook@0.7') })
}, C.red)
const intro = title('title', 'Passwords', 'stored, broken, protected', (f, k) => f.text(typed('• • • • • • • •', k), W / 2, 180, { size: 80, color: C.gold }))
const who = T('who1', 'who4', 'Three different questions', [['who1@0.2', 'often mixed up'], ['who2@0.5', 'you just say a name'], ['who3@0.5', 'our topic today', C.gold], ['who4@0.6', 'it has its own video', C.purple]], (f) => {
  card(f, 80, 190, 350, 320, C.blue, 'who2@0.1', { title: 'Who are you?', sub: 'identification', size: 46 }); card(f, 465, 190, 350, 320, C.gold, 'who3@0.1', { title: 'Prove it', sub: 'authentication', size: 46, hot: past(f, 'who3') && !past(f, 'who4') }); card(f, 850, 190, 350, 320, C.purple, 'who4@0.1', { title: 'What may you do?', sub: 'authorization', size: 46 })
  if (!past(f, 'who2')) for (let i = 0; i < 3; i++) f.text('?', 330 + i * 310, 340 + 14 * Math.sin(f.t * 3 + i), { size: 170, weight: 700, color: [C.blue, C.gold, C.purple][i] })
})
const fact = T('fact1', 'fact2', 'Where does proof come from?', [['fact1@0.1', 'three sources'], ['fact2@0.9', 'two different ones beat one', C.green]], (f) => {
  ;([['key', 'something you know', C.gold, 'fact1@0.5'], ['phone', 'something you have', C.blue, 'fact2@0.05'], ['finger', 'something you are', C.pink, 'fact2@0.6']] as const).forEach(([ic, l, col, w], i) => { const x = 240 + i * 400, k = on(f, w); if (!k) return; f.glow(x, 320, 170, col, 0.35 * k); if (i) icon(f, ic, x, 320 + 6 * Math.sin(f.t * 2 + i), 190, col, k); else f.text('****', x, 335, { size: 110, weight: 700, color: col, alpha: k }); f.text(l, x, 490, { size: 40, weight: 700, color: col, alpha: k, max: 380 }) })
})
const store = T('store1', 'store4', 'How does the site keep it?', [['store1@0.6', 'as it is?'], ['store2@0.1', 'stolen once, everybody exposed', C.red], ['store3@0.1', 'store a fingerprint of the word', C.gold], ['store4@0.7', 'the site itself does not know your word', C.green]], (f) => stage(f, [
  ['store1', () => { const red = past(f, 'store2'); table(f, 240, 170, [380, 420], 86, [[1, ['user', 'password']], ['store1@0.5', ['sara', 'sunshine1'], red ? C.red : undefined], ['store1@0.6', ['omar', 'football'], red ? C.red : undefined], ['store1@0.7', ['mona', 'cairo2011'], red ? C.red : undefined]], { size: 40, mono: true }); if (red) icon(f, 'thief', lerp(1300, 1140, on(f, 'store2@0.2')), 330, 130, C.red) }],
  ['store3', () => { flow(f, [['store3@0.05', 'sunshine1', 230, 270, 290, 110, C.gold], ['store3@0.3', 'hash', 640, 270, 200, 130, C.brand], ['store3@0.45', '9f3c…a1', 1040, 270, 280, 110, C.green]], [['store3@0.3', 0, 1], ['store3@0.45', 1, 2]], { size: 46 }); const k = on(f, 'store3@0.75'); f.arrow(1000, 420, 280, 420, C.red, k, 7); mark(f, false, 640, 420, 80, 'store3@0.85') }],
  ['store4', () => { flow(f, [[1, 'you type', 220, 270, 260, 110, C.gold], ['store4@0.15', 'hash', 560, 270, 180, 120, C.brand], ['store4@0.3', '9f3c…a1', 900, 270, 260, 100, C.green], ['store4@0.4', 'stored: 9f3c…a1', 900, 470, 370, 100, C.blue]], [['store4@0.15', 0, 1], ['store4@0.3', 1, 2]], { size: 42 }); f.text('=', 900, 372, { size: 70, weight: 700, color: C.green, alpha: on(f, 'store4@0.5') }) }],
]))
const WORDS = ['123456', 'password', 'qwerty', 'football', 'dragon', 'iloveyou', 'sunshine', 'sunshine1']
const guess = T('guess1', 'guess3', 'Guessing forwards', [['guess1@0.3', 'nobody goes backwards', C.dim], ['guess2@0.2', 'word, hash, is it in the list?'], ['guess3@0.5', '10 billion guesses a second (assumed)', C.red]], (f) => {
  const u = Math.max(0, f.since('guess2')) * (past(f, 'guess3') ? 9 : 1.3), i = Math.floor(u), hit = past(f, 'guess3@0.9'), w = hit ? 7 : i % 7
  icon(f, 'thief', 140, 300, 130, C.red); f.pill(WORDS[w], 420, 300, C.gold, { size: 44, mono: true, w: 320 }); f.arrow(595, 300, 680, 300, C.dim, 1, 6); f.text(hit ? '9f3c' : Math.floor(rnd(w + i) * 65535).toString(16).padStart(4, '0'), 760, 300, { size: 54, mono: true, color: hit ? C.green : C.brand }); f.box(950, 190, 230, 220, { r: 20, fill: C.panel, stroke: C.blue, lw: 4 }); ;['41be', '9f3c', 'd070'].forEach((h, j) => f.text(h, 1065, 240 + j * 62, { size: 44, mono: true, color: hit && j === 1 ? C.green : C.dim }))
  if (past(f, 'guess2')) mark(f, hit, 890, 300, 50, 1)
  if (past(f, 'guess3')) { f.chip(560, 500, 120, { color: C.red }); f.text('GPU', 420, 500, { size: 46, weight: 700, color: C.red }) ; count(f, 1e10, 970, 500, 'guess3@0.3', { size: 50, color: C.red, post: ' /s' }) }
}, C.red)
const twenty = T('guess4', 'guess5', 'Twenty seconds', [['guess4@0.1', 'eight lower-case letters'], ['guess4@0.8', 'and it is over', C.red], ['guess5@0.2', 'people do not choose at random'], ['guess5@0.7', 'leaked words go first', C.red]], (f) => stage(f, [
  ['guess4', () => { f.text('26⁸ ≈ 209 billion', W / 2, 220, { size: 70, weight: 700, color: C.gold, alpha: on(f, 'guess4@0.25') }); f.text('÷ 10 billion per second', W / 2, 320, { size: 48, color: C.dim, alpha: on(f, 'guess4@0.5') }); count(f, 21, W / 2, 470, 'guess4@0.6', { size: 150, color: C.red, post: ' s' }) }],
  ['guess5', () => hbars(f, 120, 190, 260, 700, 100, [['guess5@0.2', '123456', 100, 'try first', C.red], ['guess5@0.3', 'password', 74, '', C.red], ['guess5@0.4', 'qwerty', 55, '', C.gold], ['guess5@0.5', 'football', 38, '', C.gold], ['guess5@0.6', 'xk29vq', 3, 'try last', C.green]], { size: 42, h: 58, gap: 20 })],
]), C.red)
const salt = T('salt1', 'salt4', 'Salt', [['salt1@0.5', 'same word, same hash: break one, get both', C.red], ['salt2@0.3', 'a random number for each user', C.gold], ['salt3@0.5', 'ready-made tables are useless', C.green], ['salt4@0.5', 'every account is a separate battle', C.gold]], (f) => {
  const s = past(f, 'salt2@0.3'), h = past(f, 'salt3')
  table(f, 130, 180, [200, 270, 270, 280], 96, [[1, ['user', 'word', s ? 'salt' : '', 'hash']], [1, ['sara', 'football', s ? '7d41' : '', s && !h ? '…' : h ? 'c8e2 91' : '5b1a 07'], h ? C.green : C.red], [1, ['omar', 'football', s ? 'a90c' : '', s && !h ? '…' : h ? '03fd 6a' : '5b1a 07'], h ? C.green : C.red]], { size: 44, mono: true })
  if (!s) f.text('=', 1200, 420, { size: 100, weight: 700, color: C.red, alpha: on(f, 'salt1@0.6') }); if (h) f.text('≠', 1200, 420, { size: 100, weight: 700, color: C.green, alpha: on(f, 'salt3@0.3') })
  if (past(f, 'salt4')) f.pill('not a secret', 735, 520, C.gold, { size: 38, alpha: on(f, 'salt4@0.1') })
}, C.gold)
const slow = T('slow1', 'slow4', 'We want it slow', [['slow1@0.4', 'a strange idea', C.gold], ['slow2@0.2', 'you: once. the thief: billions of times'], ['slow3@0.3', 'made to be slow'], ['slow4@0.4', 'and hungry for memory', C.purple]], (f) => stage(f, [
  ['slow1', () => { for (let i = 0; i < 2; i++) { const y = 260 + i * 170; f.text(['fast hash', 'slow hash'][i], 220, y, { size: 44, weight: 700, color: i ? C.green : C.red }); f.box(380, y - 14, 780, 28, { r: 14, fill: C.panel2 }); const u = (f.t * (i ? 0.12 : 2.2)) % 1; f.glow(380 + 780 * u, y, 70, i ? C.green : C.red, 0.8); f.dot(380 + 780 * u, y, 22, i ? C.green : C.red) } }],
  ['slow2', () => { icon(f, 'person', 330, 280, 170, C.green); f.text('1 ×', 330, 430, { size: 70, weight: 700, color: C.green }); icon(f, 'thief', 950, 280, 170, C.red); count(f, 2e11, 950, 430, 'slow2@0.5', { size: 60, color: C.red, dur: 2, post: ' ×' }) }],
  ['slow3', () => { f.pill('Argon2', 420, 260, C.gold, { size: 80, alpha: on(f, 'slow3@0.4') }); f.pill('bcrypt', 880, 260, C.blue, { size: 80, alpha: on(f, 'slow3@0.7') }); if (past(f, 'slow4')) { f.chip(330, 480, 120, { color: C.red }); f.text('GPU', 330, 580, { size: 34, color: C.red }); for (let i = 0; i < 24; i++) { const k = on(f, `slow4@${0.2 + i * 0.02}`); f.box(500 + (i % 12) * 52, 430 + Math.floor(i / 12) * 60, 46, 52, { r: 8, fill: C.purple, alpha: k * (0.5 + 0.5 * rnd(i + Math.floor(f.t * 3))) }) } } }],
]), C.gold, 650)
const months = T('slow5', 'pepper', 'The very same word', [['slow5@0.7', 'about 8 months instead of 20 seconds', C.green], ['pepper@0.2', 'pepper: one secret key, kept elsewhere', C.gold]], (f) => stage(f, [
  ['slow5', () => bars(f, 240, 530, 800, 320, 100, [['slow5@0.1', 'fast hash', 3, '21 s', C.red], ['slow5@0.5', 'slow hash, 10,000/s', 100, '242 days', C.green]], 40)],
  ['pepper', () => { icon(f, 'db', 330, 330, 190, C.blue); f.text('salts and hashes', 330, 480, { size: 38, color: C.blue }); f.path([[640, 190], [640, 480]], C.line, 5, 1, { dash: [12, 12] }); icon(f, 'server', 950, 310, 170, C.gold); icon(f, 'key', 950, 440, 90, C.gold, on(f, 'pepper@0.4')); f.text('HSM', 950, 520, { size: 42, weight: 700, color: C.gold }) }],
]), C.green)
const long = T('long1', 'long5', 'What should the user do?', [['long1@0.7', 'everybody wrote the same thing', C.red], ['long2@0.1', 'the new answer is length', C.green], ['long4', '']], (f) => stage(f, [
  ['long1', () => { ;['P@ssw0rd1', 'Cairo2025!', 'Ahmed123#'].forEach((p, i) => { const k = on(f, `long1@${0.4 + i * 0.12}`); f.box(390, 190 + i * 115, 500, 92, { r: 18, fill: C.panel, stroke: C.red, lw: 4, alpha: k }); f.text(p, 640, 237 + i * 115, { size: 50, mono: true, color: C.red, alpha: k }) }) }],
  ['long2', () => { ;['river', 'camel', 'violin', 'orbit'].forEach((w, i) => f.pill(w, 235 + i * 270, 270, [C.gold, C.blue, C.pink, C.green][i], { size: 52, alpha: on(f, `long2@${0.3 + i * 0.1}`) })); f.text('beats', W / 2, 375, { size: 36, color: C.dim, alpha: on(f, 'long2@0.7') }); f.text('X7$k!', W / 2, 460, { size: 64, mono: true, color: C.red, alpha: on(f, 'long2@0.7') }) }],
  ['long3', () => list(f, 170, 165, 940, [['long3@0.2', '15 characters or more', 'when the password stands alone', C.green], ['long4@0.05', 'No forced symbols', 'people answer with P@ssw0rd1', C.gold], ['long4@0.4', 'No monthly change', 'only when there is evidence of theft', C.gold], ['long5@0.1', 'Refuse stolen words', 'compare with a list of leaked ones', C.blue]], { h: 104, gap: 14, size: 42 })],
]), undefined, 610)
const stuff = T('stuff1', 'stuff4', 'Credential stuffing', [['stuff1@0.2', 'no cracking at all', C.red], ['stuff2@0.4', 'the same pair, tried everywhere', C.red], ['stuff3@0.3', 'it works, because people reuse'], ['stuff4@0.4', 'one manager, a different password each', C.green]], (f) => {
  const fix = past(f, 'stuff4'), S = ['bank', 'work', 'mail', 'shop']
  icon(f, 'db', 200, 330, 150, C.red); f.text(fix ? 'only this one falls' : 'small site, robbed', 210, 460, { size: 34, color: C.red, max: 350 }); icon(f, 'thief', 480, 330, 130, C.red)
  S.forEach((s, i) => { const y = 195 + i * 100, k = on(f, `stuff2@${0.4 + i * 0.12}`); f.box(880, y - 40, 300, 80, { r: 16, fill: C.panel2, stroke: fix ? C.green : k > 0.5 ? C.red : C.line, lw: 5 }); f.text(s, 960, y, { size: 42, weight: 700 }); f.arrow(570, 330, 860, y, fix ? C.dim : C.red, k, 5); if (k > 0.9) mark(f, !fix ? true : false, 1120, y, 44, 1); if (k && !fix) { const u = (f.t * 0.7 + i * 0.2) % 1; f.glow(lerp(570, 860, u), lerp(330, y, u), 34, C.red, 0.9) } })
}, C.red, 630)
const site = T('online1', 'hw2', 'Count the attempts', [['online1@0.3', 'guessing on the live site must be slow'], ['hw1@0.4', 'a PIN is only 4 or 6 digits. safe?'], ['hw2@0.2', 'the chip counts, and slows down', C.green], ['hw2@0.7', 'guessing cannot move outside the chip', C.gold]], (f) => stage(f, [
  ['online1', () => { icon(f, 'thief', 220, 330, 140, C.red); icon(f, 'server', 1060, 330, 170, C.green); const n = Math.min(5, Math.floor(f.since('online1') * 1.6)); for (let i = 0; i < 5; i++) f.dot(440 + i * 100, 330, 30, i < n ? C.red : C.panel2); if (n >= 5) f.pill('wait 15 min', 640, 460, C.gold, { size: 44, solid: true }) }],
  ['hw1', () => { icon(f, 'phone', 280, 340, 270, C.brand); const n = Math.floor(f.since('hw1') * 0.8) % 7; f.text('•'.repeat(Math.min(n, 6)), 280, 320, { size: 50, color: C.gold }); f.chip(700, 330, 190, { color: C.green }); f.text('counter', 700, 470, { size: 38, color: C.green }); if (past(f, 'hw2')) bars(f, 850, 500, 340, 260, 60, [['hw2@0.1', '5', 6, '1 min', C.gold], ['hw2@0.25', '7', 18, '5 min', C.gold], ['hw2@0.4', '9', 60, '1 h', C.red]], 30) }],
]), C.green)
const end = recap('recap1', 'lab', [['recap1@0.05', 'Slow hash, new salt', 'never the word itself', C.gold], ['recap2@0.05', 'Long, and different everywhere', 'let a manager remember', C.blue], ['recap2@0.6', 'A password alone is not enough', 'the next video adds a second proof', C.green]], 'Slow the thief down', ['Password cracking'])
const example = worked([
  ['ex1', 'db', 'a million hashes', 'no salt, fast hash', 'red'],
  ['ex2', 'thief', 'one guess, a million targets', '', 'red'],
  ['ex3', 'person', 'same word, same fall', '', 'gold'],
  ['ex4', 'shield', 'slow( old hash, salt )', 'today, for everybody', 'green'],
  ['ex5', 'key', 'next login: a clean hash', '', 'blue'],
  ['ex6', 'lock', 'protected in one day', 'nobody noticed', 'green'],
])
export const scenes: Scene[] = [hook, intro, who, fact, store, guess, twenty, salt, slow, months, long, stuff, site, example, end]
