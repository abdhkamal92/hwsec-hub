import { rng } from '../../../lib/hw'

/** Additive-delay arbiter PUF, same convention as book §5.2: D = t(top) - t(bottom), D_i = s_i D_{i-1} + d_i, answer 1 when D < 0. */
export interface Stage { p: number; q: number; r: number; s: number } // ps offsets: straight top/bottom, crossed to-top/to-bottom
export const makeChip = (seed: number, n: number): Stage[] => { const R = rng(seed); return Array.from({ length: n }, () => ({ p: R.gauss(), q: R.gauss(), r: R.gauss(), s: R.gauss() })) }
/** Gap (ps) after each stage, starting from 0. */
export function gaps(chip: Stage[], c: number[]) {
  let d = 0
  const out = [0]
  chip.forEach((g, i) => { d = c[i] ? -d + (g.r - g.s) : d + (g.p - g.q); out.push(d) })
  return out
}
export const respond = (chip: Stage[], c: number[]) => (gaps(chip, c)[chip.length] < 0 ? 1 : 0)

/** A small six-stage chip and a challenge whose last-bit neighbour gives the other winner. Searched once, deterministic. */
export const SMALL = 6
let demo: { a: Stage[]; b: Stage[]; c: number[]; c2: number[]; bit: number } | null = null
export function demoChips() {
  if (demo) return demo
  const c = [1, 0, 1, 1, 0, 1]
  for (let seed = 1; ; seed++) {
    const a = makeChip(seed, SMALL), b = makeChip(seed + 5000, SMALL), g = gaps(a, c), h = gaps(b, c), bit = 3
    const c2 = c.slice(); c2[bit] = 0
    const g2 = gaps(a, c2), big = (v: number) => Math.abs(v) > 1.6
    if (g[SMALL] < 0 && g2[SMALL] > 0 && h[SMALL] > 0 && big(g[SMALL]) && big(g2[SMALL]) && big(h[SMALL]) && Math.max(...g.map(Math.abs), ...g2.map(Math.abs), ...h.map(Math.abs)) < 5) return (demo = { a, b, c, c2, bit })
  }
}

/** 128 answers from two 64-stage chips to the same 128 random challenges. */
let prints: { a: number[]; b: number[]; hd: number } | null = null
export function fingerprints() {
  if (prints) return prints
  const A = makeChip(101, 64), B = makeChip(202, 64), R = rng(9)
  const cs = Array.from({ length: 128 }, () => Array.from({ length: 64 }, () => R.int(2)))
  const a = cs.map((c) => respond(A, c)), b = cs.map((c) => respond(B, c))
  return (prints = { a, b, hd: a.filter((v, i) => v !== b[i]).length })
}
