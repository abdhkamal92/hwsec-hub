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

/* ---- module 0 ---- */
/** Guesses per second of one RTX 4090. The first is measured (hashcat 6.2.6); the others are scaled from its measured rate to the settings OWASP recommends. */
export const RATES: [name: string, perSecond: number][] = [
  ['SHA-256, once', 2.2e10],
  ['PBKDF2, 600,000 rounds', (8.8657e6 * 999) / 6e5],
  ['bcrypt, cost 10', (184000 * 32) / 1024],
  ['scrypt, N = 2¹⁷', (7126 * 16384) / 131072],
]
export const ALPHABETS: [name: string, size: number][] = [['digits', 10], ['a to z', 26], ['a to z, A to Z, 0 to 9', 62], ['all 95 printable', 95], ['random words, list of 7,776', 7776]]
/** Average seconds until a random password is found. */
export const crackTime = (size: number, length: number, rate: number) => size ** length / 2 / rate
export const anyFalseMatch = (fmr: number, n: number) => -Math.expm1(n * Math.log1p(-fmr))
/** Alarms in a day: true ones, false ones, and the share that is real. */
export function alarms(events: number, attacks: number, detect: number, falseRate: number) { const hit = attacks * detect, wrong = (events - attacks) * falseRate; return { hit, wrong, share: hit / (hit + wrong) } }

/* ---- module 1 ---- */
/** A pulse from cycle `at`, `width` cycles long: does it cover the same instruction in both cores, the second one `delay` cycles later? */
export const pulseHits = (width: number, delay: number) => ({ a: true, b: delay < width })
/** The attack tree of the threat-model reading: OR takes the minimum, AND the sum. */
export function treeCost(fix: { flash?: boolean; debug?: boolean; mask?: boolean }) {
  const paths: [string, number][] = [['Power analysis of the AES', fix.mask ? 150000 : 15000], ['Read the external flash', fix.flash ? Infinity : 200], ['Debug port: find pads + break password', fix.debug ? Infinity : 50 + 1000], ['Open the package + probe the bus', 60000]]
  return { paths, cost: Math.min(...paths.map((p) => p[1])) }
}
/** One day of household power in watts, one value a minute (invented). */
export function dayLoad() {
  const r = rng(11), use: [from: number, to: number, w: number][] = [[395, 402, 2000], [405, 425, 900], [430, 436, 1200], [780, 800, 1500], [1080, 1125, 2200], [1130, 1260, 180], [1150, 1154, 2000], [1290, 1300, 1100]]
  return Array.from({ length: 1440 }, (_, m) => 90 + (m % 47 < 16 ? 110 : 0) + (m > 1070 && m < 1390 ? 120 : 0) + use.reduce((s, [a, b, w]) => s + (m >= a && m < b ? w : 0), 0) + 12 * r.gauss())
}
export const averaged = (v: number[], step: number) => Array.from({ length: Math.ceil(v.length / step) }, (_, i) => { const s = v.slice(i * step, (i + 1) * step); return s.reduce((a, b) => a + b, 0) / s.length })

/* ---- module 2 ---- */
const xt = (a: number) => ((a << 1) ^ (a & 0x80 ? 0x11b : 0)) & 255
function expand(key: ArrayLike<number>) {
  const w = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => key[4 * i + j]))
  for (let i = 4, rc = 1; i < 44; i++) {
    let t = [...w[i - 1]]
    if (i % 4 === 0) { t = [SBOX[t[1]] ^ rc, SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]]; rc = xt(rc) }
    w.push(t.map((v, j) => v ^ w[i - 4][j]))
  }
  return Array.from({ length: 11 }, (_, r) => w.slice(4 * r, 4 * r + 4).flat())
}
/** AES-128. Returns the state after the first key addition and after each of the 10 rounds; the last one is the ciphertext. */
export function aesRounds(key: ArrayLike<number>, block: ArrayLike<number>): number[][] {
  const rk = expand(key), out = [Array.from(block, (v, i) => v ^ rk[0][i])]
  for (let r = 1; r <= 10; r++) {
    const p = out[r - 1], s = Array.from({ length: 16 }, (_, i) => SBOX[p[(i + 4 * (i % 4)) % 16]]) // SubBytes and ShiftRows
    if (r < 10) for (let c = 0; c < 16; c += 4) { const a = s.slice(c, c + 4); for (let j = 0; j < 4; j++) s[c + j] = xt(a[j]) ^ xt(a[(j + 1) % 4]) ^ a[(j + 1) % 4] ^ a[(j + 2) % 4] ^ a[(j + 3) % 4] }
    out.push(s.map((v, i) => v ^ rk[r][i]))
  }
  return out
}
export const AES_KEY = Array.from({ length: 16 }, (_, i) => i)
const block = (a: number, b: number) => [a, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, b >> 8, b & 255]
/** A picture of small numbers, one per block, encrypted with AES. Shown is the first byte of each ciphertext block. */
export const ecb = (pic: number[]) => { const seen = new Map<number, number>(); return pic.map((v) => { if (!seen.has(v)) seen.set(v, aesRounds(AES_KEY, Array(16).fill(v))[10][0]); return seen.get(v)! }) }
export const ctr = (pic: number[], nonce: number) => pic.map((v, i) => v ^ aesRounds(AES_KEY, block(nonce, i))[10][0])

const K = Uint32Array.from('428a2f98 71374491 b5c0fbcf e9b5dba5 3956c25b 59f111f1 923f82a4 ab1c5ed5 d807aa98 12835b01 243185be 550c7dc3 72be5d74 80deb1fe 9bdc06a7 c19bf174 e49b69c1 efbe4786 0fc19dc6 240ca1cc 2de92c6f 4a7484aa 5cb0a9dc 76f988da 983e5152 a831c66d b00327c8 bf597fc7 c6e00bf3 d5a79147 06ca6351 14292967 27b70a85 2e1b2138 4d2c6dfc 53380d13 650a7354 766a0abb 81c2c92e 92722c85 a2bfe8a1 a81a664b c24b8b70 c76c51a3 d192e819 d6990624 f40e3585 106aa070 19a4c116 1e376c08 2748774c 34b0bcb5 391c0cb3 4ed8aa4a 5b9cca4f 682e6ff3 748f82ee 78a5636f 84c87814 8cc70208 90befffa a4506ceb bef9a3f7 c67178f2'.split(' '), (x) => parseInt(x, 16))
const IV = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
export const shaPad = (length: number) => { const p = [0x80, ...Array((119 - (length % 64)) % 64).fill(0)], bits = length * 8; return [...p, 0, 0, 0, 0, bits >>> 24, (bits >>> 16) & 255, (bits >>> 8) & 255, bits & 255] }
/** SHA-256 as eight words. `from` and `before` continue from a known state after `before` bytes: that is length extension. */
export function sha256(msg: number[], from: number[] = IV, before = 0): number[] {
  const m = [...msg, ...shaPad(before + msg.length)], ror = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  let s = [...from]
  for (let o = 0; o < m.length; o += 64) {
    const w = Array.from({ length: 16 }, (_, i) => (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3])
    for (let i = 16; i < 64; i++) { const a = w[i - 15], b = w[i - 2]; w[i] = (w[i - 16] + (ror(a, 7) ^ ror(a, 18) ^ (a >>> 3)) + w[i - 7] + (ror(b, 17) ^ ror(b, 19) ^ (b >>> 10))) | 0 }
    let [a, b, c, d, e, f, g, h] = s
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [h, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0]
    }
    s = [a, b, c, d, e, f, g, h].map((v, i) => (v + s[i]) >>> 0)
  }
  return s
}
export const bytes = (s: string) => Array.from(s, (c) => c.charCodeAt(0))
export const hex = (words: number[]) => words.map((w) => w.toString(16).padStart(8, '0')).join('')
export const wordBits = (words: number[]) => words.flatMap((w) => Array.from({ length: 32 }, (_, i) => (w >>> (31 - i)) & 1))
/** Chance of at least one collision among 2^q random values of n bits. */
export const collision = (q: number, n: number) => -Math.expm1(-(2 ** (2 * q - n - 1)))
/** Levels of 3:2 carry-save adders that bring n operands down to two. */
export const csaLevels = (n: number) => { const steps = [n]; while (n > 2) { n = Math.floor(n / 3) * 2 + (n % 3); steps.push(n) } return steps }
/** Shannon and min-entropy of a byte that has one value with probability p and is uniform otherwise. */
export const byteEntropy = (p: number) => ({ shannon: (p > 0 ? -p * Math.log2(p) : 0) + (p < 1 ? -(1 - p) * Math.log2((1 - p) / 255) : 0) + 0, min: -Math.log2(Math.max(p, (1 - p) / 255)) + 0 })
