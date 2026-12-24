import type { Script, Timing } from './types'

/**
 * Motion-graphics engine for Academy lessons. A lesson is a pure function of time: draw(ctx, t) paints the
 * frame at second t and keeps no state, so seeking, speed changes and video export all give the same picture.
 * Scenes are tied to narration cues, not to seconds: re-recording the voice re-times the animation by itself.
 */
export const W = 1280
export const H = 720

export const C = {
  bg: '#0d0906', panel: '#1a130d', panel2: '#241a12', line: '#4a3829', dim: '#a89078', text: '#f6eee4', brand: '#e6b273', deep: '#b97a37',
  blue: '#60a5fa', green: '#34d399', red: '#f87171', purple: '#c084fc', pink: '#f472b6', gold: '#fbbf24', teal: '#2dd4bf',
}
const DISPLAY = "'Space Grotesk Variable', Inter, system-ui, sans-serif"
const MONO = "'JetBrains Mono', Consolas, ui-monospace, monospace"

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const easeOut = (k: number) => 1 - (1 - k) ** 3
export const easeIO = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2)
export const back = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2

const glowCache = new Map<string, HTMLCanvasElement>()
/** Soft light, painted once per colour and then stamped. shadowBlur is too slow on phones. */
function glowSprite(color: string) {
  let c = glowCache.get(color)
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = 128
    const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, color); r.addColorStop(0.35, color + '66'); r.addColorStop(1, color + '00')
    g.fillStyle = r; g.fillRect(0, 0, 128, 128)
    glowCache.set(color, c)
  }
  return c
}

interface TextOpt { size?: number; color?: string; align?: CanvasTextAlign; weight?: number; mono?: boolean; alpha?: number; max?: number }

/** Drawing helpers for one frame. */
export class Frame {
  ctx: CanvasRenderingContext2D
  t: number
  private tm: Timing
  constructor(ctx: CanvasRenderingContext2D, t: number, tm: Timing) { this.ctx = ctx; this.t = t; this.tm = tm }

  // ---- time
  at(id: string) { return this.tm.cues[id][0] }
  end(id: string) { return this.tm.cues[id][1] }
  /** 0..1 eased progress, starting `delay` s into cue `id`, lasting `dur` s. */
  k(id: string, delay = 0, dur = 0.7, ease = easeOut) { return ease(clamp((this.t - this.at(id) - delay) / dur)) }
  /** 0..1 across the whole cue, between fractions a and b of it. */
  span(id: string, a = 0, b = 1, ease: (k: number) => number = easeIO) {
    const s = this.at(id), d = this.end(id) - s
    return ease(clamp((this.t - s - a * d) / ((b - a) * d)))
  }
  /** Seconds since cue `id` began (negative before it). */
  since(id: string) { return this.t - this.at(id) }
  during(a: string, b = a) { return this.t >= this.at(a) && this.t < this.end(b) }

  // ---- drawing
  alpha(a: number, f: () => void) {
    if (a <= 0.004) return
    const { ctx } = this, old = ctx.globalAlpha
    ctx.globalAlpha = old * Math.min(1, a); f(); ctx.globalAlpha = old
  }
  push(x: number, y: number, s: number, f: () => void, rot = 0) {
    const { ctx } = this
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (s !== 1) ctx.scale(s, s); f(); ctx.restore()
  }
  text(s: string, x: number, y: number, o: TextOpt = {}) {
    const { ctx } = this
    this.alpha(o.alpha ?? 1, () => {
      ctx.font = `${o.weight ?? 600} ${o.size ?? 32}px ${o.mono ? MONO : DISPLAY}`
      ctx.textAlign = o.align ?? 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.color ?? C.text
      ctx.fillText(s, x, y, o.max)
    })
  }
  box(x: number, y: number, w: number, h: number, o: { r?: number; fill?: string; stroke?: string; lw?: number; alpha?: number } = {}) {
    const { ctx } = this
    this.alpha(o.alpha ?? 1, () => {
      ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.max(0, o.r ?? 16))
      if (o.fill) { ctx.fillStyle = o.fill; ctx.fill() }
      if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw ?? 3; ctx.stroke() }
    })
  }
  dot(x: number, y: number, r: number, color: string, alpha = 1) {
    const { ctx } = this
    this.alpha(alpha, () => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 7); ctx.fill() })
  }
  glow(x: number, y: number, r: number, color: string, alpha = 0.6) {
    const { ctx } = this
    this.alpha(alpha, () => { const op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite(color), x - r, y - r, 2 * r, 2 * r); ctx.globalCompositeOperation = op })
  }
  /** Polyline drawn up to fraction k of its length. Returns the pen position. */
  path(p: [number, number][], color: string, lw = 4, k = 1, o: { dash?: number[]; alpha?: number } = {}): [number, number] {
    const { ctx } = this
    let len = 0
    for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
    let left = len * clamp(k), pen: [number, number] = p[0]
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1])
    for (let i = 1; i < p.length && left > 0; i++) {
      const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), f = d === 0 ? 1 : Math.min(1, left / d)
      pen = [lerp(p[i - 1][0], p[i][0], f), lerp(p[i - 1][1], p[i][1], f)]
      ctx.lineTo(pen[0], pen[1]); left -= d
    }
    this.alpha(o.alpha ?? 1, () => {
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = ctx.lineCap = 'round'
      if (o.dash) ctx.setLineDash(o.dash)
      ctx.stroke(); ctx.setLineDash([])
    })
    return pen
  }
  /** Point at fraction k along a polyline. */
  along(p: [number, number][], k: number): [number, number] {
    let len = 0
    for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
    let left = len * clamp(k)
    for (let i = 1; i < p.length; i++) {
      const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
      if (left <= d) return [lerp(p[i - 1][0], p[i][0], d ? left / d : 0), lerp(p[i - 1][1], p[i][1], d ? left / d : 0)]
      left -= d
    }
    return p[p.length - 1]
  }
  arrow(x1: number, y1: number, x2: number, y2: number, color: string, k = 1, lw = 4) {
    if (k <= 0.01) return
    const [x, y] = this.path([[x1, y1], [x2, y2]], color, lw, k), a = Math.atan2(y2 - y1, x2 - x1), { ctx } = this, s = lw * 3.4
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s)
    ctx.lineTo(x + Math.cos(a + 2.4) * s, y + Math.sin(a + 2.4) * s); ctx.lineTo(x + Math.cos(a - 2.4) * s, y + Math.sin(a - 2.4) * s); ctx.fill()
  }
  /** Labelled pill. */
  pill(s: string, x: number, y: number, color: string, o: { size?: number; alpha?: number; w?: number; solid?: boolean; mono?: boolean } = {}) {
    const size = o.size ?? 30, { ctx } = this
    this.alpha(o.alpha ?? 1, () => {
      ctx.font = `600 ${size}px ${o.mono ? MONO : DISPLAY}`
      const w = o.w ?? ctx.measureText(s).width + size * 1.5, h = size * 1.8
      this.box(x - w / 2, y - h / 2, w, h, { r: h / 2, fill: o.solid ? color : '#17100b', stroke: color, lw: 3 })
      this.text(s, x, y + 1, { size, color: o.solid ? '#120c07' : color, mono: o.mono })
    })
  }
  /** Chip package with pins and a die; the visual anchor of the course. */
  chip(x: number, y: number, s: number, o: { color?: string; label?: string; alpha?: number; heat?: number } = {}) {
    const col = o.color ?? C.brand
    this.alpha(o.alpha ?? 1, () => this.push(x, y, s / 200, () => {
      for (let i = 0; i < 7; i++) {
        const q = -72 + i * 24
        for (const [px, py, w, h] of [[q - 5, -122, 10, 26], [q - 5, 96, 10, 26], [-122, q - 5, 26, 10], [96, q - 5, 26, 10]]) this.box(px, py, w, h, { r: 3, fill: '#8a6a48' })
      }
      this.box(-100, -100, 200, 200, { r: 18, fill: '#1c140d', stroke: '#6b4e33', lw: 4 })
      if (o.heat) this.glow(0, 0, 130, col, o.heat)
      this.box(-58, -58, 116, 116, { r: 10, fill: '#2a1d12', stroke: col, lw: 4 })
      this.ctx.globalAlpha *= 0.5
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) this.box(-48 + i * 25, -48 + j * 25, 19, 19, { r: 3, fill: (i * 7 + j * 5) % 3 ? '#4a3420' : col + '88' })
      this.ctx.globalAlpha /= 0.5
      if (o.label) { this.box(-50, -20, 100, 40, { r: 8, fill: '#17100b' }); this.text(o.label, 0, 1, { size: 28, color: col }) }
    }))
  }
  /** Scene heading at the top. */
  head(s: string, k = 1, color = C.text) { this.text(s, W / 2, 66 - (1 - k) * 18, { size: 46, weight: 700, color, alpha: k }) }
}

export interface Scene { from: string; to: string; draw: (f: Frame) => void }

let backdrop: HTMLCanvasElement | null = null
function paintBackdrop() {
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H)
  for (const [x, y, r, col] of [[180, 40, 620, '#5a371766'], [1180, 700, 640, '#3d1f1266'], [900, 120, 420, '#4a340f33']] as const) {
    const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, '#0d090600'); g.fillStyle = q; g.fillRect(0, 0, W, H)
  }
  // faint routing pattern
  g.strokeStyle = '#e6b2730e'; g.lineWidth = 2
  for (let i = 0; i < 26; i++) {
    const y = 20 + i * 28, x = (i * 397) % 1100
    g.beginPath(); g.moveTo(0, y); g.lineTo(x, y); g.lineTo(x + 28, y + 28); g.lineTo(W, y + 28); g.stroke()
  }
  return c
}

const OUT = 0.25, IN = 0.4 // the old scene leaves before the new one arrives, so texts never overlap
export function makeDraw(script: Script, timing: Timing, scenes: Scene[]) {
  const ids = new Set(script.cues.map((c) => c.id))
  for (const s of scenes) if (!ids.has(s.from) || !ids.has(s.to)) throw new Error(`Scene ${s.from}..${s.to}: unknown cue`)
  // A scene stays up until the next one starts, so pauses between lines never show an empty stage.
  const spans = scenes.map((s, i) => [timing.cues[s.from][0], i + 1 < scenes.length ? timing.cues[scenes[i + 1].from][0] : timing.duration + 1])
  return (ctx: CanvasRenderingContext2D, t: number) => {
    backdrop ??= paintBackdrop()
    ctx.drawImage(backdrop, 0, 0, W, H)
    const f = new Frame(ctx, t, timing)
    for (let i = 0; i < 14; i++) { // slow drifting sparks, a pure function of t
      const x = ((i * 211 + t * (6 + (i % 5) * 3)) % (W + 80)) - 40, y = (i * 137) % H + Math.sin(t * 0.4 + i) * 18
      f.dot(x, y, 2 + (i % 3), C.brand, 0.1 + 0.08 * Math.sin(t + i * 2))
    }
    scenes.forEach((s, i) => {
      const [a, b] = spans[i]
      if (t < a || t >= b + OUT) return
      const vis = i === 0 ? 1 : easeOut(clamp((t - a - OUT * 0.8) / IN)), out = easeOut(clamp((t - b) / OUT))
      f.alpha(vis * (1 - out), () => f.push(W / 2 - 60 * out + 60 * (1 - vis), H / 2, 1, () => { ctx.translate(-W / 2, -H / 2); s.draw(f) }))
    })
  }
}
