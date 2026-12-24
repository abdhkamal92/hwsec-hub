import { hw8, rng, SBOX } from '../../../lib/hw'

/** Same model as the book's Lab 2.1: leak = HW(Sbox(p ^ key)) + Gaussian noise. */
export const KEY = 0x2b
export const N_MAX = 2000
export const SIGMA = 2

export interface CpaRun { p: Uint8Array; leak: Float64Array; checkpoints: number[]; rho: Float32Array[]; best: number; rival: number }
let run: CpaRun | null = null

/** |rho| of all 256 guesses at growing trace counts. Computed once, on first use (about 20 ms). */
export function cpaRun(): CpaRun {
  if (run) return run
  const R = rng(21), p = new Uint8Array(N_MAX), leak = new Float64Array(N_MAX)
  for (let i = 0; i < N_MAX; i++) { p[i] = R.int(256); leak[i] = hw8(SBOX[p[i] ^ KEY]) + SIGMA * R.gauss() }
  const checkpoints: number[] = []
  for (let k = 0; k <= 60; k++) checkpoints.push(Math.round(10 * (N_MAX / 10) ** (k / 60)))
  const rho = checkpoints.map(() => new Float32Array(256))
  for (let g = 0; g < 256; g++) {
    let sx = 0, sxx = 0, sxy = 0, sy = 0, syy = 0, c = 0
    for (let i = 0; i < N_MAX; i++) {
      const h = hw8(SBOX[p[i] ^ g]), y = leak[i]
      sx += h; sxx += h * h; sxy += h * y; sy += y; syy += y * y
      while (c < checkpoints.length && checkpoints[c] === i + 1) {
        const n = i + 1, den = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy))
        rho[c][g] = den ? Math.abs((n * sxy - sx * sy) / den) : 0
        c++
      }
    }
  }
  const last = rho[rho.length - 1]
  let rival = 0
  for (let g = 0; g < 256; g++) if (g !== KEY && last[g] > rival) rival = last[g]
  run = { p, leak, checkpoints, rho, best: last[KEY], rival }
  return run
}

/** Welch t over 56 samples for a device that leaks at sample 24 (A) and one that does not (B). */
let tv: { a: number[]; b: number[] } | null = null
export function tvla() {
  if (tv) return tv
  const R = rng(5), n = 3000
  const trace = (leaks: boolean) => Array.from({ length: 56 }, (_, s) => {
    let m1 = 0, v1 = 0, m2 = 0, v2 = 0
    for (let i = 0; i < n; i++) {
      const on = leaks && s === 24
      const x = (on ? hw8(SBOX[0x53 ^ KEY]) : 4) + 6 * R.gauss(), y = (on ? hw8(SBOX[R.int(256) ^ KEY]) : 4) + 6 * R.gauss()
      m1 += x; v1 += x * x; m2 += y; v2 += y * y
    }
    m1 /= n; m2 /= n; v1 = v1 / n - m1 * m1; v2 = v2 / n - m2 * m2
    return (m1 - m2) / Math.sqrt(v1 / n + v2 / n)
  })
  tv = { a: trace(true), b: trace(false) }
  return tv
}

/** Traces needed to tell rho from zero at confidence 1 - 1e-4 (book §7.4). */
export const tracesNeeded = (rho: number) => 3 + 8 * (3.719 / Math.log((1 + rho) / (1 - rho))) ** 2
