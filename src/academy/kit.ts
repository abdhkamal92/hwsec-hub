import { back, C, clamp, easeIO, easeOut, type Frame, H, lerp, type Scene, W } from './engine'

/** Shared building blocks for lesson scenes. Everything here is a pure function of the frame, like the engine. */

/** A moment in the narration: 'cue' is its start, 'cue@0.4' is 40 % into it. A number is used as the progress itself. */
export type When = string | number
export function on(f: Frame, w: When, dur = 0.6, ease: (k: number) => number = easeOut) {
  if (typeof w === 'number') return w
  const [id, q] = w.split('@'), a = f.at(id)
  return ease(clamp((f.t - a - (f.end(id) - a) * Number(q ?? 0)) / dur))
}
/** Progress from moment a to moment b. */
export function during(f: Frame, a: string, b: string, ease: (k: number) => number = easeIO) {
  const at = (w: string) => { const [id, q] = w.split('@'), s = f.at(id); return s + (f.end(id) - s) * Number(q ?? 0) }
  return ease(clamp((f.t - at(a)) / Math.max(0.01, at(b) - at(a))))
}
export const linear = (k: number) => k

/** Repeatable noise: 0..1, and a standard normal. */
export const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
/** 0 or 1, repeatable. */
export const coin = (i: number): number => (rnd(i) > 0.5 ? 1 : 0)
export const gauss = (i: number) => Math.sqrt(-2 * Math.log(rnd(i * 2 + 0.5) + 1e-9)) * Math.cos(6.2832 * rnd(i * 2 + 1.5))

export const S = (from: string, to: string, head: string, draw: (f: Frame) => void, color?: string): Scene => ({ from, to, draw(f) { if (head) f.head(head, f.k(from), color); draw(f) } })

/** Scene with a caption under the picture that follows the narration. */
export const T = (from: string, to: string, head: string, lines: [When, string, string?][], draw: (f: Frame) => void, color?: string, y = 645, size = 40): Scene => S(from, to, head, (f) => { draw(f); says(f, lines, y, size) }, color)
/** Several pictures in one scene: the latest whose moment has come is shown, and fades in. */
export function stage(f: Frame, parts: [string, () => void][]) {
  for (let i = parts.length - 1; i >= 0; i--) { const k = i ? on(f, parts[i][0], 0.35) : 1; if (k > 0) { f.alpha(k, parts[i][1]); return } }
}
/** Has this moment come? */
export const past = (f: Frame, w: When) => on(f, w, 0.01) > 0
/** The part of a text that has been typed so far. */
export const typed = (s: string, k: number) => s.slice(0, Math.round(s.length * clamp(k)))

// ---- text and cards
interface ParaOpt { size?: number; color?: string; align?: CanvasTextAlign; weight?: number; alpha?: number; mono?: boolean }
function wrap(f: Frame, s: string, w: number, size: number, weight = 600) {
  const lines: string[] = ['']
  f.ctx.font = `${weight} ${size}px 'Space Grotesk Variable', Inter, system-ui, sans-serif`
  for (const word of s.split(' ')) {
    const l = lines[lines.length - 1], next = l ? `${l} ${word}` : word
    if (l && f.ctx.measureText(next).width > w) lines.push(word); else lines[lines.length - 1] = next
  }
  return lines
}
/** Wrapped text, centred on y. */
export function para(f: Frame, s: string, x: number, y: number, w: number, o: ParaOpt = {}) {
  const size = o.size ?? 32, lines = wrap(f, s, w, size, o.weight)
  lines.forEach((l, i) => f.text(l, x, y + (i - (lines.length - 1) / 2) * size * 1.22, { ...o, size }))
}
/** The line under the picture. The latest entry whose moment has come replaces the one before. */
export function says(f: Frame, items: [When, string, string?][], y = 655, size = 38) {
  for (let i = items.length - 1; i >= 0; i--) {
    const k = on(f, items[i][0], 0.45)
    if (k <= 0) continue
    f.text(items[i][1], W / 2, y + 14 * (1 - k), { size, weight: 700, color: items[i][2] ?? C.gold, alpha: k, max: 1180 })
    return
  }
}
export function card(f: Frame, x: number, y: number, w: number, h: number, col: string, when: When, o: { title?: string; sub?: string; size?: number; fill?: string; hot?: boolean; subColor?: string } = {}) {
  const k = on(f, when)
  if (k <= 0) return
  f.alpha(k, () => f.push(0, 24 * (1 - k), 1, () => {
    if (o.hot) f.glow(x + w / 2, y + h / 2, Math.max(w, h) * 0.62, col, 0.22)
    f.box(x, y, w, h, { r: 22, fill: o.fill ?? C.panel, stroke: col, lw: o.hot ? 6 : 3 })
    // Shrink title and subtitle together until both fit the card.
    let size = o.size ?? 36, small = Math.max(28, size * 0.78), a: string[] = [], b: string[] = [], need = 0
    for (let i = 0; i < 8; i++) {
      a = o.title ? wrap(f, o.title, w - 30, size, 700) : []; b = o.sub ? wrap(f, o.sub, w - 30, small) : []
      need = a.length * size * 1.2 + b.length * small * 1.2
      if (need <= h - 14) break
      size *= 0.93; small = Math.max(25, small * 0.93)
    }
    let yy = y + h / 2 - need / 2
    for (const l of a) { f.text(l, x + w / 2, yy + size * 0.6, { size, weight: 700, color: col, max: w - 20 }); yy += size * 1.2 }
    for (const l of b) { f.text(l, x + w / 2, yy + small * 0.6, { size: small, color: o.subColor ?? C.dim, max: w - 20 }); yy += small * 1.2 }
  }))
}
/** Rows that arrive one by one; the newest one is lit. */
export function list(f: Frame, x: number, y: number, w: number, items: [When, string, string?, string?][], o: { h?: number; gap?: number; size?: number; num?: boolean } = {}) {
  const h = o.h ?? 92, gap = o.gap ?? 18, size = o.size ?? 36
  const last = items.reduce((m, it, i) => (on(f, it[0]) > 0 ? i : m), -1)
  items.forEach(([when, a, b, col = C.brand], i) => {
    const k = on(f, when), yy = y + i * (h + gap)
    if (k <= 0) return
    f.alpha(k * (i === last ? 1 : 0.82), () => f.push(-36 * (1 - k), 0, 1, () => {
      f.box(x, yy, w, h, { r: 20, fill: i === last ? C.panel2 : C.panel, stroke: col, lw: i === last ? 5 : 2 })
      const tx = x + (o.num ? 86 : 30)
      if (o.num) f.text(String(i + 1), x + 44, yy + h / 2, { size: size * 1.3, weight: 700, color: col })
      f.text(a, tx, yy + (b ? h * 0.33 : h / 2), { size, weight: 700, align: 'left', color: b ? C.text : col, max: w - (tx - x) - 20 })
      if (b) f.text(b, tx, yy + h * 0.72, { size: Math.max(28, size * 0.78), align: 'left', color: C.dim, max: w - (tx - x) - 20 })
    }))
  })
}
export function mark(f: Frame, ok: boolean, x: number, y: number, s: number, when: When) {
  const k = on(f, when, 0.4)
  if (k <= 0) return
  f.glow(x, y, s * 1.6, ok ? C.green : C.red, 0.5 * k)
  if (ok) f.path([[x - s * 0.5, y], [x - s * 0.12, y + s * 0.4], [x + s * 0.55, y - s * 0.45]], C.green, s * 0.2, k)
  else { f.path([[x - s * 0.45, y - s * 0.45], [x + s * 0.45, y + s * 0.45]], C.red, s * 0.2, k * 2); f.path([[x + s * 0.45, y - s * 0.45], [x - s * 0.45, y + s * 0.45]], C.red, s * 0.2, k * 2 - 1) }
}

// ---- opening and closing scenes
export const title = (cue: string, big: string, sub: string, motif?: (f: Frame, k: number) => void, size = 104): Scene => ({ from: cue, to: cue, draw(f) {
  const k = f.k(cue, 0, 0.9, back)
  f.glow(W / 2, 300, 460, C.deep, 0.4 * clamp(k))
  motif?.(f, f.k(cue, 0.2, 1.6))
  f.push(W / 2, 320, 0.8 + 0.2 * k, () => f.text(big, 0, 0, { size, weight: 700, alpha: clamp(k), max: 1180 }))
  f.text(sub, W / 2, 425, { size: 44, color: C.brand, alpha: f.k(cue, 0.7), max: 1180 })
} })
/** Up to three things to keep, then the call to action on the last cue. `labs` are shown as pills. */
export const recap = (from: string, last: string, items: [When, string, string, string][], cta: string, labs: string[]): Scene => ({ from, to: last, draw(f) {
  if (f.t < f.at(last)) {
    f.head('What to keep', f.k(from))
    const h = 150, y0 = 380 - (items.length * 178 - 28) / 2
    items.forEach(([w, a, b, col], i) => { const k = on(f, w), y = y0 + i * 178; if (k > 0) f.alpha(k, () => f.push(-40 * (1 - k), 0, 1, () => { f.box(130, y, 1020, h, { r: 26, fill: C.panel, stroke: col, lw: 5 }); f.text(String(i + 1), 205, y + 78, { size: 80, weight: 700, color: col }); f.text(a, 290, y + 52, { size: 44, weight: 700, align: 'left', max: 840 }); f.text(b, 290, y + 107, { size: 34, align: 'left', color: C.dim, max: 840 }) })) })
    return
  }
  const k = f.k(last, 0.1, 0.8, back)
  f.glow(W / 2, H / 2, 480, C.deep, 0.4)
  f.push(W / 2, labs.length ? 250 : 330, 0.8 + 0.2 * k, () => f.text(cta, 0, 0, { size: 92, weight: 700, alpha: clamp(k), max: 1180 }))
  labs.forEach((l, i) => f.pill(`Lab: ${l}`, W / 2, 400 + i * 108, i % 2 ? C.gold : C.brand, { size: 40, alpha: f.k(last, 0.6 + i * 0.4) }))
} })

// ---- bits and grids
export function bits(f: Frame, v: ArrayLike<number | string>, x: number, y: number, s: number, o: { color?: string; cols?: number; k?: number; mark?: (i: number) => string | undefined; show?: boolean; fill?: (i: number) => string } = {}) {
  const cols = o.cols ?? v.length, col = o.color ?? C.brand
  for (let i = 0; i < v.length; i++) {
    const q = clamp((o.k ?? 1) * v.length * 1.1 - i); if (!q) continue
    const cx = x + (i % cols) * s, cy = y + Math.floor(i / cols) * s, m = o.mark?.(i), one = v[i] === 1 || v[i] === '1', g = s * 0.05
    f.box(cx + g, cy + g, s - 2 * g, s - 2 * g, { r: s * 0.18, fill: o.fill?.(i) ?? (one ? col + (o.show === false ? '' : '55') : '#2a1d12'), alpha: q })
    if (o.show !== false) f.text(String(v[i]), cx + s / 2, cy + s / 2 + 1, { size: s * 0.6, mono: true, color: one ? col : C.dim, alpha: q })
    if (m) f.box(cx + g, cy + g, s - 2 * g, s - 2 * g, { r: s * 0.18, stroke: m, lw: 4, alpha: q })
  }
}
export function cells(f: Frame, x: number, y: number, cols: number, rows: number, w: number, h: number, look: (c: number, r: number) => { fill?: string; stroke?: string; label?: string; color?: string; alpha?: number; size?: number } | null) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const q = look(c, r); if (!q) continue
    f.alpha(q.alpha ?? 1, () => { f.box(x + c * w + 2, y + r * h + 2, w - 4, h - 4, { r: Math.min(w, h) * 0.14, fill: q.fill, stroke: q.stroke, lw: 3 }); if (q.label) f.text(q.label, x + (c + 0.5) * w, y + (r + 0.5) * h + 1, { size: q.size ?? h * 0.5, mono: true, color: q.color }) })
  }
}

// ---- charts
export function wave(f: Frame, x: number, y: number, w: number, fn: (u: number) => number, col: string, o: { k?: number; lw?: number; n?: number; alpha?: number } = {}) {
  const n = o.n ?? 160
  return f.path(Array.from({ length: n + 1 }, (_, i) => [x + (w * i) / n, y - fn(i / n)] as [number, number]), col, o.lw ?? 5, o.k ?? 1, { alpha: o.alpha })
}
interface PlotOpt { x: number; y: number; w: number; h: number; x0: number; x1: number; y0: number; y1: number; xl?: string; yl?: string; xt?: [number, string][]; yt?: [number, string][]; log?: boolean }
export function plot(f: Frame, o: PlotOpt) {
  const u = (v: number) => (o.log ? Math.log(v / o.x0) / Math.log(o.x1 / o.x0) : (v - o.x0) / (o.x1 - o.x0))
  const X = (v: number) => o.x + u(v) * o.w, Y = (v: number) => o.y + o.h - ((v - o.y0) / (o.y1 - o.y0)) * o.h
  for (const [v, l] of o.yt ?? []) { f.path([[o.x, Y(v)], [o.x + o.w, Y(v)]], C.line, 2); f.text(l, o.x - 14, Y(v), { size: 28, align: 'right', color: C.dim }) }
  f.path([[o.x, o.y], [o.x, o.y + o.h], [o.x + o.w, o.y + o.h]], C.dim, 3)
  for (const [v, l] of o.xt ?? []) f.text(l, X(v), o.y + o.h + 30, { size: 28, color: C.dim })
  if (o.xl) f.text(o.xl, o.x + o.w / 2, o.y + o.h + (o.xt ? 68 : 34), { size: 30, color: C.dim })
  if (o.yl) f.text(o.yl, o.x, o.y - 28, { size: 30, align: 'left', color: C.dim })
  return {
    X, Y,
    line(p: [number, number][], col: string, k = 1, lw = 6) { const pen = f.path(p.map(([a, b]) => [X(a), Y(b)]), col, lw, k); if (k > 0 && k < 1) { f.glow(pen[0], pen[1], 50, col, 0.9); f.dot(pen[0], pen[1], 9, col) } return pen },
    fn(g: (v: number) => number, col: string, k = 1, lw = 6) { const n = 120; return this.line(Array.from({ length: n + 1 }, (_, i) => { const v = o.log ? o.x0 * (o.x1 / o.x0) ** (i / n) : lerp(o.x0, o.x1, i / n); return [v, clamp(g(v), Math.min(o.y0, o.y1), Math.max(o.y0, o.y1))] }), col, k, lw) },
  }
}
/** Vertical bars. `label` stands under the bar, `value` over it. */
export function bars(f: Frame, x: number, base: number, w: number, h: number, max: number, items: [When, string, number, string, string][], size = 32) {
  const sw = w / items.length
  f.path([[x, base], [x + w, base]], C.dim, 3)
  items.forEach(([when, label, v, value, col], i) => {
    const k = on(f, when, 0.9); if (k <= 0) return
    const bh = Math.max(4, (v / max) * h * k), bw = Math.min(150, sw * 0.6), cx = x + (i + 0.5) * sw
    f.box(cx - bw / 2, base - bh, bw, bh, { r: Math.min(12, bh / 2), fill: col }); f.text(value, cx, base - bh - 28, { size: size * 1.15, weight: 700, color: col, alpha: k, max: sw - 8 }); f.text(label, cx, base + 32, { size, color: C.dim, alpha: k, max: sw - 8 })
  })
}
/** Horizontal bars with the label on the left. */
export function hbars(f: Frame, x: number, y: number, labelW: number, w: number, max: number, items: [When, string, number, string, string][], o: { h?: number; gap?: number; size?: number } = {}) {
  const h = o.h ?? 56, gap = o.gap ?? 26, size = o.size ?? 32
  items.forEach(([when, label, v, value, col], i) => {
    const k = on(f, when, 0.9), yy = y + i * (h + gap); if (k <= 0) return
    const bw = Math.max(6, (v / max) * w * k)
    f.text(label, x + labelW - 18, yy + h / 2, { size, align: 'right', alpha: k, max: labelW - 18 }); f.box(x + labelW, yy, bw, h, { r: Math.min(12, bw / 2), fill: col }); f.text(value, x + labelW + bw + 16, yy + h / 2, { size, align: 'left', weight: 700, color: col, alpha: k })
  })
}

// ---- diagrams
export type Icon = 'person' | 'thief' | 'server' | 'phone' | 'cloud' | 'car' | 'lock' | 'open' | 'key' | 'doc' | 'eye' | 'db' | 'bulb' | 'chip' | 'meter' | 'home' | 'laser' | 'shield' | 'clock' | 'factory' | 'mail' | 'robot' | 'finger' | 'card' | 'camera' | 'usb' | 'printer' | 'laptop'
export function icon(f: Frame, name: Icon, x: number, y: number, s: number, col: string = C.brand, alpha = 1) {
  const b = (px: number, py: number, w: number, h: number, r = 8, fill = '#17100b', lw = 6) => f.box(px, py, w, h, { r, fill, stroke: col, lw })
  const l = (...p: [number, number][]) => f.path(p, col, 6), { ctx } = f
  f.alpha(alpha, () => f.push(x, y, s / 100, () => {
    switch (name) {
      case 'person': case 'thief':
        ctx.beginPath(); ctx.arc(0, 48, 40, Math.PI, 0); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); f.dot(0, -18, 24, col)
        if (name === 'thief') { f.box(-26, -28, 52, 17, { r: 8, fill: '#120c07' }); f.dot(-10, -20, 4.5, col); f.dot(10, -20, 4.5, col) } break
      case 'server': for (let i = 0; i < 3; i++) { b(-42, -46 + i * 32, 84, 28, 6); f.dot(-26, -32 + i * 32, 5, (Math.floor(f.t * 3) + i) % 3 ? col : C.green); l([-8, -32 + i * 32], [28, -32 + i * 32]) } break
      case 'phone': b(-27, -48, 54, 96, 12); f.box(-19, -36, 38, 64, { r: 3, fill: col + '44' }); f.dot(0, 38, 4, col); break
      case 'cloud': for (const [cx, cy, r] of [[-24, 8, 24], [4, -10, 32], [30, 10, 22]]) f.dot(cx, cy, r, col); f.box(-46, 6, 98, 28, { r: 14, fill: col }); break
      case 'car': f.box(-50, -6, 100, 30, { r: 10, fill: col }); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-32, -6); ctx.lineTo(-18, -32); ctx.lineTo(18, -32); ctx.lineTo(34, -6); ctx.fill(); for (const q of [-26, 26]) { f.dot(q, 24, 13, '#120c07'); f.dot(q, 24, 8, col) } break
      case 'lock': case 'open': ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(name === 'open' ? 22 : 0, -14, 22, Math.PI, 0); ctx.stroke(); f.path(name === 'open' ? [[0, -14], [0, 4]] : [[-22, -14], [-22, 4]], col, 9); if (name === 'lock') f.path([[22, -14], [22, 4]], col, 9); f.box(-36, 0, 72, 50, { r: 10, fill: col }); f.dot(0, 22, 8, '#120c07'); break
      case 'key': ctx.strokeStyle = col; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(-26, 0, 19, 0, 7); ctx.stroke(); f.path([[-6, 0], [46, 0], [46, 18]], col, 11); f.path([[26, 0], [26, 15]], col, 11); break
      case 'doc': b(-34, -46, 68, 92, 8); for (let i = 0; i < 4; i++) l([-18, -24 + i * 17], [i === 3 ? 4 : 18, -24 + i * 17]); break
      case 'eye': ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.quadraticCurveTo(0, -46, 46, 0); ctx.quadraticCurveTo(0, 46, -46, 0); ctx.stroke(); f.dot(0, 0, 14, col); break
      case 'db': f.box(-36, -40, 72, 80, { r: 18, fill: '#17100b', stroke: col, lw: 6 }); l([-34, -14], [34, -14]); l([-34, 12], [34, 12]); break
      case 'bulb': f.dot(0, -10, 28, col); f.box(-12, 20, 24, 20, { r: 5, fill: col }); break
      case 'chip': f.chip(0, 0, 80, { color: col }); break
      case 'meter': b(-38, -38, 76, 76, 38); l([0, 6], [20 * Math.cos(-1.6 + Math.sin(f.t)), 6 + 28 * Math.sin(-1.6 + Math.sin(f.t))]); break
      case 'home': ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-48, -2); ctx.lineTo(0, -44); ctx.lineTo(48, -2); ctx.fill(); f.box(-34, -4, 68, 46, { r: 4, fill: col }); f.box(-9, 12, 18, 30, { r: 3, fill: '#120c07' }); break
      case 'laser': f.box(-20, -50, 40, 56, { r: 8, fill: col }); f.box(-8, 6, 16, 14, { r: 3, fill: col }); break
      case 'shield': ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(40, -32); ctx.quadraticCurveTo(40, 26, 0, 50); ctx.quadraticCurveTo(-40, 26, -40, -32); ctx.closePath(); ctx.fillStyle = col + '33'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.stroke(); break
      case 'clock': b(-40, -40, 80, 80, 40); l([0, 0], [24 * Math.cos(f.t), 24 * Math.sin(f.t)]); l([0, 0], [14 * Math.cos(f.t / 6), 14 * Math.sin(f.t / 6)]); break
      case 'mail': b(-46, -32, 92, 64, 8); l([-44, -28], [0, 8], [44, -28]); break
      case 'robot': b(-36, -26, 72, 58, 14); f.dot(-15, 0, 8, col); f.dot(15, 0, 8, col); l([-14, 18], [14, 18]); l([0, -28], [0, -42]); f.dot(0, -46, 7, col); break
      case 'finger': ctx.strokeStyle = col; ctx.lineWidth = 6; for (let i = 0; i < 4; i++) { const r = 9 + i * 11; ctx.beginPath(); ctx.ellipse(0, -6, r, r * 1.2, 0, Math.PI * (0.98 - i * 0.03), Math.PI * (2.02 + i * 0.03)); ctx.stroke(); l([-r, -4], [-r + 3, 26 + i * 4]); l([r, -4], [r - 2, 34 - i * 3]) } break
      case 'card': b(-48, -31, 96, 62, 10); f.box(-34, -12, 24, 20, { r: 4, fill: col }); l([2, 14], [34, 14]); break
      case 'camera': b(-46, -26, 92, 58, 10); f.box(-16, -38, 32, 14, { r: 4, fill: col }); f.dot(0, 3, 19, col); f.dot(0, 3, 11, '#17100b'); break
      case 'usb': b(-24, -14, 48, 60, 10); b(-15, -44, 30, 30, 3); f.dot(0, 18, 9, col); break
      case 'printer': b(-46, -14, 92, 42, 8); b(-28, -44, 56, 30, 4); f.box(-28, 12, 56, 34, { r: 4, fill: col }); break
      case 'laptop': b(-40, -36, 80, 54, 6); f.box(-54, 22, 108, 12, { r: 6, fill: col }); break
      case 'factory': ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-48, 42); ctx.lineTo(-48, -8); ctx.lineTo(-18, -28); ctx.lineTo(-18, -8); ctx.lineTo(12, -28); ctx.lineTo(12, -8); ctx.lineTo(24, -8); ctx.lineTo(26, -46); ctx.lineTo(42, -46); ctx.lineTo(46, 42); ctx.fill(); break
    }
  }))
}
/** Icon with its name under it. */
export function actor(f: Frame, name: Icon, label: string, x: number, y: number, s: number, col: string, when: When = 1) {
  const k = on(f, when); icon(f, name, x, y, s * (0.8 + 0.2 * k), col, k); f.text(label, x, y + s * 0.5 + 34, { size: 32, color: col, alpha: k })
}
/** A labelled message that travels from one point to another as k goes 0..1. */
export function packet(f: Frame, x1: number, y1: number, x2: number, y2: number, label: string, col: string, k: number, o: { size?: number; mono?: boolean; stay?: boolean } = {}) {
  if (k <= 0 || (k >= 1 && !o.stay)) return
  const x = lerp(x1, x2, k), y = lerp(y1, y2, k)
  f.glow(x, y, 90, col, 0.5); f.pill(label, x, y, col, { size: o.size ?? 30, mono: o.mono })
}
/** Sequence diagram: lifelines and messages that are drawn when their moment comes. */
export function seq(f: Frame, actors: [Icon, string, number, string][], msgs: [When, number, number, string, string?][], o: { y?: number; dy?: number; size?: number; bottom?: number } = {}) {
  const y0 = o.y ?? 290, dy = o.dy ?? 84, bottom = o.bottom ?? 620
  for (const [ic, l, x, col] of actors) { f.path([[x, 238], [x, bottom]], C.line, 3, 1, { dash: [8, 10] }); icon(f, ic, x, 145, 78, col); f.text(l, x, 212, { size: 32, weight: 700, color: col }) }
  const last = msgs.reduce((m, q, i) => (on(f, q[0]) > 0 ? i : m), -1)
  msgs.forEach(([when, a, b, text, col = C.blue], i) => {
    const k = on(f, when, 1, easeIO); if (k <= 0) return
    const xa = actors[a][2], xb = actors[b][2], y = y0 + i * dy, d = Math.sign(xb - xa)
    f.alpha(i === last ? 1 : 0.7, () => {
      if (a === b) { f.pill(text, xa, y, col, { size: o.size ?? 30, alpha: k }); return }
      f.arrow(xa + d * 8, y + 14, lerp(xa + d * 8, xb - d * 24, k), y + 14, col, 1, 5)
      if (i === last && k < 1) f.glow(lerp(xa, xb, k), y + 14, 60, col, 0.9)
      f.text(text, (xa + xb) / 2, y - 14, { size: o.size ?? 30, color: col, alpha: k, max: Math.abs(xb - xa) - 30 })
    })
  })
}
/** Boxes joined by arrows. Links name node indices. A dot keeps running along finished links. */
export function flow(f: Frame, nodes: [When, string, number, number, number, number, string, string?][], links: [When, number, number][], o: { size?: number; run?: boolean } = {}) {
  for (const [w, i, j] of links) {
    const k = on(f, w); if (k <= 0) continue
    const [, , ax, ay, aw, ah] = nodes[i], [, , bx, by, bw, bh, col] = nodes[j], horizontal = Math.abs(bx - ax) / (aw + bw) >= Math.abs(by - ay) / (ah + bh)
    const d = horizontal ? Math.sign(bx - ax) : Math.sign(by - ay)
    const p: [number, number] = horizontal ? [ax + (d * aw) / 2 + 4 * d, ay] : [ax, ay + (d * ah) / 2 + 4 * d], q: [number, number] = horizontal ? [bx - (d * bw) / 2 - 18 * d, by] : [bx, by - (d * bh) / 2 - 18 * d]
    f.arrow(p[0], p[1], q[0], q[1], C.dim, k, 5)
    if (k >= 1 && o.run !== false) { const u = (f.t * 0.8 + i * 0.3) % 1; f.glow(lerp(p[0], q[0], u), lerp(p[1], q[1], u), 26, col, Math.sin(u * Math.PI)) }
  }
  for (const [w, label, x, y, nw, nh, col, sub] of nodes) card(f, x - nw / 2, y - nh / 2, nw, nh, col, w, { title: label, sub, size: o.size ?? 32, fill: C.panel2 })
}
/** Logic gate with its inputs on the left. */
export function gate(f: Frame, kind: 'AND' | 'XOR' | 'NOT', x: number, y: number, s: number, col: string = C.brand) {
  const { ctx } = f
  f.push(x, y, s / 100, () => {
    ctx.beginPath()
    if (kind === 'AND') { ctx.moveTo(-40, -36); ctx.lineTo(4, -36); ctx.arc(4, 0, 36, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-40, 36); ctx.closePath() }
    else if (kind === 'NOT') { ctx.moveTo(-34, -34); ctx.lineTo(30, 0); ctx.lineTo(-34, 34); ctx.closePath() }
    else { ctx.moveTo(-36, -36); ctx.quadraticCurveTo(20, -38, 44, 0); ctx.quadraticCurveTo(20, 38, -36, 36); ctx.quadraticCurveTo(-14, 0, -36, -36) }
    ctx.fillStyle = C.panel2; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke()
    if (kind === 'NOT') f.dot(38, 0, 8, col)
    if (kind === 'XOR') { ctx.beginPath(); ctx.moveTo(-50, -36); ctx.quadraticCurveTo(-28, 0, -50, 36); ctx.stroke() }
  })
}
/** A number that counts up. */
export function count(f: Frame, to: number, x: number, y: number, when: When, o: { size?: number; color?: string; dur?: number; digits?: number; pre?: string; post?: string } = {}) {
  const k = on(f, when, o.dur ?? 1.2), v = to * k, d = o.digits ?? 0
  f.text(`${o.pre ?? ''}${v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}${o.post ?? ''}`, x, y, { size: o.size ?? 90, weight: 700, color: o.color ?? C.gold, alpha: clamp(k * 4), max: 1180 })
}
/** A browser window. Draw its page inside with x + 20, y + 80 as the corner. */
export function browser(f: Frame, x: number, y: number, w: number, h: number, url: string, col: string, o: { alpha?: number; bad?: number } = {}) {
  f.alpha(o.alpha ?? 1, () => {
    f.box(x, y, w, h, { r: 18, fill: C.panel, stroke: col, lw: 4 }); f.box(x + 14, y + 14, w - 28, 46, { r: 23, fill: '#0b0704', stroke: C.line, lw: 2 })
    for (let i = 0; i < 3; i++) f.dot(x + 36 + i * 20, y + 37, 6, [C.red, C.gold, C.green][i])
    const size = 28, tx = x + 108
    f.text(url, tx, y + 38, { size, mono: true, align: 'left', color: col, max: w - 130 })
    // One letter of the address can be marked as the wrong one.
    if (o.bad !== undefined) { f.ctx.font = `600 ${size}px 'JetBrains Mono', Consolas, ui-monospace, monospace`; const cw = f.ctx.measureText('m').width, q = Math.min(1, (w - 130) / (cw * url.length)); f.box(tx + o.bad * cw * q - 2, y + 19, cw * q + 4, 36, { r: 6, stroke: C.red, lw: 4 }) }
  })
}
/** Rows of a table. The first row is the header. */
export function table(f: Frame, x: number, y: number, widths: number[], rowH: number, rows: [When, string[], string?][], o: { size?: number; mono?: boolean } = {}) {
  const total = widths.reduce((a, b) => a + b, 0), size = o.size ?? 32
  rows.forEach(([when, cols, col], r) => {
    const k = on(f, when); if (k <= 0) return
    f.alpha(k, () => {
      f.box(x, y + r * rowH + 3, total, rowH - 6, { r: 12, fill: r ? C.panel : C.panel2, stroke: col ?? C.line, lw: col ? 4 : 2 })
      let cx = x
      cols.forEach((t, i) => { f.text(t, cx + 20, y + (r + 0.5) * rowH + 1, { size: r ? size : size * 0.92, align: 'left', mono: !!r && o.mono, color: r ? col ?? C.text : C.dim, max: widths[i] - 28 }); cx += widths[i] })
    })
  })
}
/** Speech bubble. `side` is where the speaker stands. */
export function bubble(f: Frame, x: number, y: number, w: number, h: number, text: string, col: string, when: When, side: 'left' | 'right' = 'left', size = 34) {
  const k = on(f, when, 0.5, back); if (k <= 0) return
  const px = side === 'left' ? x : x + w, d = side === 'left' ? -1 : 1
  f.push(px, y + h / 2, 0.7 + 0.3 * k, () => f.alpha(k, () => f.push(-px, -(y + h / 2), 1, () => {
    f.ctx.fillStyle = col; f.ctx.beginPath(); f.ctx.moveTo(px, y + h / 2 - 16); f.ctx.lineTo(px + 26 * d, y + h / 2); f.ctx.lineTo(px, y + h / 2 + 16); f.ctx.fill()
    f.box(x, y, w, h, { r: 26, fill: C.panel2, stroke: col, lw: 4 }); para(f, text, x + w / 2, y + h / 2, w - 40, { size })
  })))
}
/** Neural network. Activity runs from left to right. */
export function net(f: Frame, x: number, y: number, w: number, h: number, layers: number[], col: string, o: { r?: number; k?: number; hot?: (l: number, i: number) => string | undefined } = {}) {
  const r = o.r ?? 15, P = (l: number, i: number): [number, number] => [x + (w * l) / (layers.length - 1), y + (h * (i + 0.5)) / layers[l]], pulse = (f.t * 0.9) % 1.4
  layers.forEach((n, l) => { if (l) for (let i = 0; i < n; i++) for (let j = 0; j < layers[l - 1]; j++) f.path([P(l - 1, j), P(l, i)], col, 2, o.k ?? 1, { alpha: 0.12 + 0.34 * rnd(l * 97 + i * 13 + j) }) })
  layers.forEach((n, l) => { for (let i = 0; i < n; i++) { const [a, b] = P(l, i), c = o.hot?.(l, i) ?? col, q = Math.max(0, 1 - Math.abs(pulse - l / (layers.length - 1)) * 5); if (q || c !== col) f.glow(a, b, r * 3, c, c !== col ? 0.8 : q * 0.7); f.dot(a, b, r, C.panel2); f.dot(a, b, r * 0.72, c, 0.5 + 0.5 * rnd(l * 7 + i + Math.floor(f.t * 2))) } })
}
/** A stop sign. */
export function stopSign(f: Frame, x: number, y: number, r: number, o: { stickers?: number; patch?: number } = {}) {
  const { ctx } = f
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)) } ctx.closePath()
  ctx.fillStyle = '#c62828'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.07; ctx.stroke(); f.text('STOP', x, y, { size: r * 0.62, weight: 700, color: '#ffffff' })
  if (o.stickers) f.alpha(o.stickers, () => { for (const [dx, dy, w, h] of [[-0.55, -0.42, 0.34, 0.16], [0.2, -0.5, 0.26, 0.18], [-0.2, 0.4, 0.5, 0.14]]) f.box(x + dx * r, y + dy * r, w * r, h * r, { r: 3, fill: '#f6eee4' }) })
  if (o.patch) f.alpha(o.patch, () => { f.glow(x + r * 0.45, y + r * 0.45, r * 0.5, C.gold, 0.7); f.box(x + r * 0.33, y + r * 0.33, r * 0.26, r * 0.26, { r: 4, fill: C.gold }) })
}
/** Thin unlabelled columns, heights 0..1: activity over time. */
export const skyline = (f: Frame, x: number, base: number, w: number, h: number, n: number, v: (i: number) => number, col: (i: number) => string) => {
  f.path([[x, base], [x + w, base]], C.dim, 3)
  for (let i = 0; i < n; i++) { const bh = Math.max(4, clamp(v(i)) * h); f.box(x + (i + 0.15) * (w / n), base - bh, (w / n) * 0.7, bh, { r: 4, fill: col(i) }) }
}
type ColourName = 'brand' | 'blue' | 'green' | 'red' | 'pink' | 'gold' | 'teal'
/** A worked example told step by step: a trail of past steps on top, the current step large in the middle. */
export const worked = (steps: [string, Icon, string, string, ColourName][], head = 'Worked example'): Scene => S(steps[0][0], steps[steps.length - 1][0], head, (f) => {
  const n = steps.length, gap = Math.min(130, 1040 / n), x0 = 640 - ((n - 1) * gap) / 2
  let now = 0
  steps.forEach(([cue], i) => { if (past(f, cue)) now = i })
  f.path([[x0, 165], [x0 + (n - 1) * gap, 165]], C.line, 5)
  if (now) f.path([[x0, 165], [x0 + (now - 1 + on(f, steps[now][0], 0.8)) * gap, 165]], C[steps[now][4]], 7)
  steps.forEach(([cue, ic, , , col], i) => {
    const x = x0 + i * gap, k = on(f, cue, 0.7), hot = i === now, r = hot ? 40 + 3 * Math.sin(f.t * 3) : 32
    if (hot) f.glow(x, 165, 90, C[col], 0.5 * k)
    f.dot(x, 165, r, k > 0 ? C[col] : C.line); f.dot(x, 165, r - 5, C.panel)
    if (k > 0) icon(f, ic, x, 165, 40, C[col], hot ? 1 : 0.65)
  })
  const [cue, ic, big, sub, col] = steps[now], k = on(f, cue, 0.7), drift = 8 * Math.sin(f.t * 1.3)
  f.glow(640, 350, 260, C[col], 0.32 * k)
  icon(f, ic, 640, 350 + drift - (1 - k) * 40, 90 + 100 * k, C[col], k)
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + f.t * 0.35, d = 165 + 22 * Math.sin(f.t * 1.7 + i * 2); f.dot(640 + Math.cos(a) * d * 1.5, 350 + Math.sin(a) * d * 0.62, 4, C[col]) }
  f.text(big, 640, 535, { size: 62, weight: 700, color: C[col], alpha: k, max: 1160 })
  if (sub) f.text(sub, 640, 610, { size: 42, color: C.text, alpha: on(f, `${cue}@0.35`), max: 1160 })
}, C.gold)
