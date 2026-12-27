import { hw8, rng, SBOX } from '../lib/hw'
import { normalCdf } from '../lib/labmath'

/** The models behind the slides. Pure functions, so the numbers on a slide can be tested. */

/* ---- module 3 ---- */
export interface Traces { inputs: Uint8Array; samples: Float32Array[]; key: number }
export const CPA_SAMPLES = 48, CPA_LEAK = 27
/** Simulated power traces of one S-box look-up. samples[t][i] = sample t of trace i. Signal: 1 unit per bit; noise: `sigma` units. */
export function traces(n: number, sigma: number, key: number, seed = 7): Traces {
  const r = rng(seed), inputs = new Uint8Array(n), samples = Array.from({ length: CPA_SAMPLES }, () => new Float32Array(n))
  for (let i = 0; i < n; i++) {
    inputs[i] = r.int(256)
    const h = hw8(SBOX[inputs[i] ^ key])
    for (let t = 0; t < CPA_SAMPLES; t++) samples[t][i] = 6 + 2 * Math.sin(t / 2.4) + (t === CPA_LEAK ? h : t === CPA_LEAK + 1 ? 0.5 * h : 0) + sigma * r.gauss()
  }
  return { inputs, samples, key }
}
/** Correlation of every key guess with every sample, over the first n traces. */
export function cpa(tr: Traces, n: number): Float32Array[] {
  const sy = new Float64Array(CPA_SAMPLES), syy = new Float64Array(CPA_SAMPLES)
  tr.samples.forEach((s, t) => { for (let i = 0; i < n; i++) { sy[t] += s[i]; syy[t] += s[i] * s[i] } })
  const h = new Float64Array(n)
  return Array.from({ length: 256 }, (_, k) => {
    let sx = 0, sxx = 0
    for (let i = 0; i < n; i++) { h[i] = hw8(SBOX[tr.inputs[i] ^ k]); sx += h[i]; sxx += h[i] * h[i] }
    const out = new Float32Array(CPA_SAMPLES)
    for (let t = 0; t < CPA_SAMPLES; t++) {
      const s = tr.samples[t]
      let sxy = 0
      for (let i = 0; i < n; i++) sxy += h[i] * s[i]
      const d = Math.sqrt((n * sxx - sx * sx) * (n * syy[t] - sy[t] * sy[t]))
      out[t] = d ? (n * sxy - sx * sy[t]) / d : 0
    }
    return out
  })
}
export const rhoOf = (snr: number) => 1 / Math.sqrt(1 + 1 / snr)
/** Traces to separate the right key, from Fisher's transform with z = 3.719 (99.99 %). About 28/ρ² for small ρ. */
export const tracesFor = (rho: number) => 3 + 8 * (3.719 / Math.log((1 + rho) / (1 - rho))) ** 2
/** Relative gate delay at supply v (alpha-power law), 1 at 0.9 V. */
export const delayAt = (v: number, vth = 0.35, alpha = 1.3) => (v / (v - vth) ** alpha) / (0.9 / (0.9 - vth) ** alpha)
/** Chance that at least one of n random vectors hits a trigger of `bits` bits. */
export const hitChance = (bits: number, n: number) => -Math.expm1(-n * 2 ** -bits)

/* ---- module 5 ---- */
export const phi = (c: ArrayLike<number>) => {
  const n = c.length, f = new Float64Array(n + 1)
  f[n] = 1
  for (let i = n - 1, p = 1; i >= 0; i--) { p *= c[i] ? -1 : 1; f[i] = p }
  return f
}
export const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s }
/** An arbiter PUF as four delays per stage: straight top, straight bottom, cross top→bottom, cross bottom→top (ps). */
export type Stage = [number, number, number, number]
export const makeChip = (n: number, seed: number, sigma = 1): Stage[] => { const r = rng(seed); return Array.from({ length: n }, () => [0, 1, 2, 3].map(() => 100 + r.gauss() * sigma) as Stage) }
/** The race itself, edge by edge: arrival times on the top and bottom wire after each stage. */
export function race(chip: Stage[], c: number[]) {
  let top = 0, bot = 0
  const pts = [{ top, bot }]
  chip.forEach((d, i) => { [top, bot] = c[i] ? [bot + d[3], top + d[2]] : [top + d[0], bot + d[1]]; pts.push({ top, bot }) })
  return pts
}
/** The same race as n + 1 weights: Δ = w · φ(c). */
export function weightsOf(chip: Stage[]) {
  const n = chip.length, w = new Float64Array(n + 1)
  chip.forEach((d, i) => { const p = d[0] - d[1], q = d[3] - d[2]; w[i] += (p - q) / 2; w[i + 1] += (p + q) / 2 })
  return w
}
/** Logistic regression on n challenge-response pairs of a random PUF; returns the accuracy on 2,000 unseen challenges. */
export function attackArbiter(stages: number, n: number, seed = 5): number {
  const r = rng(seed), d = stages + 1, w = Float64Array.from({ length: d }, () => r.gauss())
  const crp = () => { const x = phi(Array.from({ length: stages }, () => r.int(2))); return { x, y: dot(w, x) > 0 ? 1 : 0 } }
  const test = Array.from({ length: 2000 }, crp), train = Array.from({ length: n }, crp)
  const v = new Float64Array(d), m1 = new Float64Array(d), m2 = new Float64Array(d), g = new Float64Array(d)
  for (let ep = 1; ep <= 250; ep++) {
    g.fill(0)
    for (const { x, y } of train) { const e = 1 / (1 + Math.exp(-dot(v, x))) - y; for (let j = 0; j < d; j++) g[j] += e * x[j] }
    for (let j = 0; j < d; j++) { const q = g[j] / n; m1[j] = 0.9 * m1[j] + 0.1 * q; m2[j] = 0.999 * m2[j] + 0.001 * q * q; v[j] -= 0.1 * (m1[j] / (1 - 0.9 ** ep)) / (Math.sqrt(m2[j] / (1 - 0.999 ** ep)) + 1e-9) }
  }
  return test.filter(({ x, y }) => (dot(v, x) > 0 ? 1 : 0) === y).length / test.length
}
export const xorError = (e: number, k: number) => (1 - (1 - 2 * e) ** k) / 2
export const log2Factorial = (n: number) => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log2(i); return s }
export const minEntropy = (p: number) => -Math.log2(Math.max(p, 1 - p))
export const shannon = (p: number) => (p <= 0 || p >= 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p))
/** P(X > t) for X ~ Binomial(n, p). */
export function binomTail(n: number, p: number, t: number) {
  if (p <= 0) return 0
  let lp = 0, sum = 0
  for (let k = 1; k <= t + 1; k++) lp += Math.log((n - k + 1) / k)
  lp += (t + 1) * Math.log(p) + (n - t - 1) * Math.log1p(-p)
  for (let k = t + 1; k <= n; k++) { sum += Math.exp(lp); lp += Math.log((n - k) / (k + 1)) + Math.log(p / (1 - p)) }
  return Math.min(1, sum)
}
/** SP 800-90B cut-offs for binary samples with entropy h per bit and a false-alarm rate of 2^-a. */
export const rctCutoff = (h: number, a = 30) => 1 + Math.ceil(a / h)
export function aptCutoff(h: number, a = 30, w = 1024) {
  const p = 2 ** -h
  let c = Math.floor(w * p)
  while (c < w && binomTail(w, p, c) > 2 ** -a) c++
  return c + 1
}
/** Share of wrong decisions of a verifier that accepts up to `limit` errors in n bits. */
export const falseRejectRate = (n: number, e: number, limit: number) => binomTail(n, e, limit)
/** `apart`: chance that a bit of another chip differs, ideally 0.5. */
export const falseAcceptRate = (n: number, limit: number, apart = 0.5) => binomTail(n, 1 - apart, n - limit - 1)
/** Expected distance between two chips when every chip shares a systematic skew of `skew` (in units of the random σ). */
export const uniquenessAt = (skew: number) => { const p = normalCdf(skew); return 2 * p * (1 - p) }
export const binomPmf = (n: number, p: number, k: number) => { let l = k * Math.log(p) + (n - k) * Math.log1p(-p); for (let i = 1; i <= k; i++) l += Math.log((n - i + 1) / i); return Math.exp(l) }

/** Codes [n, k, t] for the key-generation slide. The last three are standard BCH parameters. */
export const CODES = [{ name: 'none', n: 1, k: 1, t: 0 }, { name: 'BCH [127, 64], t = 10', n: 127, k: 64, t: 10 }, { name: 'BCH [127, 29], t = 21', n: 127, k: 29, t: 21 }, { name: 'BCH [255, 47], t = 42', n: 255, k: 47, t: 42 }]
/** A 128-bit key from a PUF: majority vote over `rep` cells, then a block code. `ones` = share of cells that start at 1. */
export function keyDesign(ber: number, rep: number, code: (typeof CODES)[number], ones: number) {
  const inner = binomTail(rep, ber, (rep - 1) / 2), blocks = Math.ceil(128 / code.k), block = binomTail(code.n, inner, code.t), cells = blocks * code.n * rep
  return { inner, blocks, cells, fail: -Math.expm1(blocks * Math.log1p(-Math.min(block, 1 - 1e-15))), left: cells * minEntropy(ones) - (cells - blocks * code.k) }
}
/** Best guess for a bit sampled from a square wave whose phase has spread `s` (standard deviation in periods). */
export function phaseGuess(s: number) { let p = 0; for (let n = -12; n <= 12; n++) p += normalCdf((n + 0.25) / s) - normalCdf((n - 0.25) / s); return Math.max(0.5, Math.min(1, p)) }
