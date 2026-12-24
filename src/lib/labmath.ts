import { rng } from './hw'

/** Small, exact calculations behind the Academy labs. Toy sizes on purpose: every number can be checked by hand. */

export const mod = (a: number, n: number) => ((a % n) + n) % n
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
export function powmod(b: number, e: number, n: number) { let r = 1; b = mod(b, n); while (e) { if (e & 1) r = (r * b) % n; b = (b * b) % n; e >>= 1 } return r }
export function inv(a: number, n: number) { let [r0, r1, s0, s1] = [n, mod(a, n), 0, 1]; while (r1) { const q = Math.floor(r0 / r1);[r0, r1] = [r1, r0 - q * r1];[s0, s1] = [s1, s0 - q * s1] } return mod(s0, n) }

/* Password guessing: average time in seconds to find one given password, or all of `users`. */
export const HASHES = [
  { id: 'sha256', name: 'SHA-256 (fast)', rate: 1e10 },
  { id: 'bcrypt', name: 'bcrypt, cost 12', rate: 1e4 },
  { id: 'argon2id', name: 'Argon2id, 19 MiB', rate: 1e3 },
] as const
export function crackSeconds(space: number, rate: number, users: number, salted: boolean) { return { one: space / 2 / rate, all: (salted ? users : 1) * space / rate } }

/* Biometric scores: two normal distributions and a threshold. */
export function normalCdf(z: number) { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p }
export const GENUINE = { mean: 0.78, sd: 0.07 }, IMPOSTOR = { mean: 0.35, sd: 0.08 }
export const falseAccept = (t: number) => 1 - normalCdf((t - IMPOSTOR.mean) / IMPOSTOR.sd)
export const falseReject = (t: number) => normalCdf((t - GENUINE.mean) / GENUINE.sd)

/* Shamir secret sharing modulo the prime 257, so that a share is one small number. */
export const P = 257
export type Share = [x: number, y: number]
export const split = (secret: number, coeffs: number[], n: number): Share[] => Array.from({ length: n }, (_, i) => [i + 1, [secret, ...coeffs].reduceRight((acc, c) => (acc * (i + 1) + c) % P, 0)])
export const combine = (s: Share[]) => s.reduce((sum, [xi, yi], i) => mod(sum + yi * s.reduce((l, [xj], j) => (j === i ? l : mod(l * mod(-xj, P) * inv(xi - xj, P), P)), 1), P), 0)

/* RSA with the Chinese remainder theorem: p = 61, q = 53. A fault in one half gives away the other prime. */
export const RSA = { p: 61, q: 53, n: 3233, e: 17, d: 2753 }
export function rsaCrt(m: number, fault = 0) {
  const { p, q, d } = RSA, sp = powmod(m, d % (p - 1), p), sq = mod(powmod(m, d % (q - 1), q) + fault, q)
  return sq + q * mod(inv(q, p) * (sp - sq), p)
}

/* ECDSA on y² = x³ + 2x + 2 over F17: the group has 19 points, G = (5, 1). */
type Pt = [number, number] | null
export const CURVE = { p: 17, a: 2, n: 19, G: [5, 1] as Pt }
export function add(A: Pt, B: Pt): Pt {
  if (!A) return B
  if (!B) return A
  const { p, a } = CURVE
  if (A[0] === B[0] && mod(A[1] + B[1], p) === 0) return null
  const l = A[0] === B[0] ? mod((3 * A[0] * A[0] + a) * inv(2 * A[1], p), p) : mod((B[1] - A[1]) * inv(B[0] - A[0], p), p)
  const x = mod(l * l - A[0] - B[0], p)
  return [x, mod(l * (A[0] - x) - A[1], p)]
}
export function mul(k: number, A: Pt): Pt { let R: Pt = null; for (let i = 0; i < k; i++) R = add(R, A); return R }
export function ecdsaSign(h: number, d: number, k: number) { const n = CURVE.n, R = mul(k, CURVE.G)!, r = R[0] % n; return { r, s: mod(inv(k, n) * (h + r * d), n) } }
/** Two signatures with the same nonce: solve for the nonce, then for the key. */
export function recoverKey(h1: number, s1: number, h2: number, s2: number, r: number) { const n = CURVE.n, k = mod((h1 - h2) * inv(s1 - s2, n), n); return { k, d: mod((s1 * k - h1) * inv(r, n), n) } }

/* Logic locking: 5 inputs, 6 key bits, 3 outputs. The attack keeps only keys that agree with the real chip. */
export const LOCK_KEY = 0b101101
export function locked(x: number, key: number) {
  const i = (b: number) => (x >> b) & 1, k = (b: number) => (key >> b) & 1
  const a = (i(0) & i(1)) ^ k(0) ^ 1, b = (i(2) | i(3)) ^ k(1), c = (a & i(4)) ^ k(2) ^ 1, d = (b ^ i(1)) ^ k(3) ^ 1, e = (c | b) & (i(0) ^ k(4)), f = (d & a) ^ (i(3) & (k(5) ^ 1))
  return (e ^ i(2)) | (f << 1) | ((c ^ d) << 2)
}
/** The next input on which the remaining keys disagree, chosen to leave as few keys as possible in the worst case. */
export function distinguishing(keys: number[]): number | null {
  let best: number | null = null, size = keys.length
  for (let x = 0; x < 32; x++) { const groups = new Map<number, number>(); for (const k of keys) { const o = locked(x, k); groups.set(o, (groups.get(o) ?? 0) + 1) } const worst = Math.max(...groups.values()); if (worst < size) { size = worst; best = x } }
  return best
}

/* 16-bit floating point, bit 15 = sign, 14..10 = exponent, 9..0 = fraction. */
export function half(bits: number) { const s = bits >> 15 ? -1 : 1, e = (bits >> 10) & 31, f = bits & 1023; return e === 31 ? (f ? NaN : s * Infinity) : e ? s * 2 ** (e - 15) * (1 + f / 1024) : s * 2 ** -14 * (f / 1024) }
export function toHalf(v: number) { let best = 0, err = Infinity; for (let b = 0; b < 0x7c00; b++) { const d = Math.abs(half(b) - Math.abs(v)); if (d < err) { err = d; best = b } } return best | (v < 0 ? 0x8000 : 0) }


/* Two road signs, 20 × 20 pixels, with a different symbol and a different faint texture. The model is trained on noisy pictures of both. */
export const SIDE = 20
const EIGHTY = ['###.###', '#.#.#.#', '###.#.#', '#.#.#.#', '###.###']
export function sign(kind: 0 | 1): number[] {
  const r = rng(99).next
  return Array.from({ length: SIDE * SIDE }, (_, i) => {
    const c = i % SIDE, y = Math.floor(i / SIDE), dx = Math.abs(c - 9.5), dy = Math.abs(y - 9.5), t = r() < 0.5 ? -1 : 1
    const mark = kind ? EIGHTY[y - 7]?.[c - 6] === '#' : dx < 6 && dy < 2
    return (Math.max(dx, dy, (dx + dy) / 1.35) < 8.6 ? (mark ? 0.9 : 0.55) : 0.2) + t * 0.035 * (kind ? -1 : 1)
  })
}
export function trainSigns() {
  const { gauss } = rng(5), n = SIDE * SIDE, w = new Array<number>(n).fill(0), mid = new Array<number>(n).fill(0), N = 300, A = sign(0), B = sign(1)
  for (let s = 0; s < N; s++) for (let i = 0; i < n; i++) { const a = A[i] + 0.1 * gauss(), b = B[i] + 0.1 * gauss(); w[i] += (a - b) / N; mid[i] += (a + b) / 2 / N }
  const bias = -w.reduce((t, v, i) => t + v * mid[i], 0)
  return { w, score: (x: number[]) => x.reduce((t, v, i) => t + v * w[i], bias) }
}
