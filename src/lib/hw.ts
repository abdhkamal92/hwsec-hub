// Numeric and cryptographic helpers shared by the labs. Real algorithms, small sizes, for teaching.

/** Deterministic PRNG (mulberry32) so lab results are reproducible from a seed. */
export function rng(seed = 2026) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const gauss = () => {
    let u = 0, v = 0
    while (u === 0) u = next()
    while (v === 0) v = next()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
  const int = (n: number) => Math.floor(next() * n)
  return { next, gauss, int }
}

export const hw8 = (x: number) => {
  x = x - ((x >> 1) & 0x55)
  x = (x & 0x33) + ((x >> 2) & 0x33)
  return (x + (x >> 4)) & 0x0f
}
export const popcount = (x: number) => {
  let c = 0
  while (x) {
    c += x & 1
    x >>>= 1
  }
  return c
}

// AES S-box (FIPS-197)
export const SBOX = Uint8Array.from(
  '637c777bf26b6fc53001672bfed7ab76ca82c97dfa5947f0add4a2af9ca472c0b7fd9326363ff7cc34a5e5f171d8311504c723c31896059a071280e2eb27b27509832c1a1b6e5aa0523bd6b329e32f8453d100ed20fcb15b6acbbe394a4c58cfd0efaafb434d338545f9027f503c9fa851a3408f929d38f5bcb6da2110fff3d2cd0c13ec5f974417c4a77e3d645d197360814fdc222a908846eeb814de5e0bdbe0323a0a4906245cc2d3ac629195e479e7c8376d8dd54ea96c56f4ea657aae08ba78252e1ca6b4c6e8dd741f4bbd8b8a703eb5664803f60e613557b986c11d9ee1f8981169d98e949b1e87e9ce5528df8ca1890dbfe6426841992d0fb054bb16'
    .match(/../g)!
    .map((h) => parseInt(h, 16)),
)

export function pearson(x: ArrayLike<number>, y: ArrayLike<number>) {
  const n = x.length
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0
  for (let i = 0; i < n; i++) {
    sx += x[i]; sy += y[i]; sxx += x[i] * x[i]; syy += y[i] * y[i]; sxy += x[i] * y[i]
  }
  const num = n * sxy - sx * sy
  const den = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy))
  return den === 0 ? 0 : num / den
}

export function modpow(b: bigint, e: bigint, m: bigint) {
  let r = 1n
  b %= m
  if (b < 0n) b += m
  while (e > 0n) {
    if (e & 1n) r = (r * b) % m
    b = (b * b) % m
    e >>= 1n
  }
  return r
}
export function egcd(a: bigint, b: bigint): [bigint, bigint, bigint] {
  if (b === 0n) return [a, 1n, 0n]
  const [g, x, y] = egcd(b, a % b)
  return [g, y, x - (a / b) * y]
}
export function modinv(a: bigint, m: bigint) {
  const [g, x] = egcd(((a % m) + m) % m, m)
  if (g !== 1n) throw new Error('not invertible')
  return ((x % m) + m) % m
}
export const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))

export async function sha256Hex(data: string | Uint8Array) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
  const h = await crypto.subtle.digest('SHA-256', bytes as BufferSource)
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
export async function sha256Bytes(data: Uint8Array) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', data as BufferSource))
}
export const hexToBytes = (h: string) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)))
export const hexToBits = (h: string) => [...h].flatMap((c) => parseInt(c, 16).toString(2).padStart(4, '0').split('').map(Number))

export async function hmacHex(key: string, msg: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const s = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg))
  return [...new Uint8Array(s)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function histogram(values: number[], bins: number, lo: number, hi: number) {
  const h = new Array(bins).fill(0)
  for (const v of values) {
    const i = Math.min(bins - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * bins)))
    h[i]++
  }
  return h
}

/** Wilson score interval for a binomial proportion (used for PUF metrics with error bars). */
export function wilson(k: number, n: number, z = 1.96) {
  if (n === 0) return [0, 1]
  const p = k / n
  const d = 1 + (z * z) / n
  const c = (p + (z * z) / (2 * n)) / d
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d
  return [Math.max(0, c - h), Math.min(1, c + h)]
}

export const fmtSci = (x: number, d = 2) => {
  if (!isFinite(x)) return '∞'
  if (x === 0) return '0'
  const e = Math.floor(Math.log10(Math.abs(x)))
  if (e >= -2 && e < 5) return x.toFixed(Math.max(0, d - Math.max(0, e)))
  return `${(x / 10 ** e).toFixed(d)}×10^${e}`
}

export function humanTime(seconds: number) {
  if (!isFinite(seconds)) return 'forever'
  const units: [string, number][] = [['years', 31557600], ['days', 86400], ['hours', 3600], ['minutes', 60], ['seconds', 1]]
  for (const [u, s] of units) if (seconds >= s) {
    const v = seconds / s
    if (u === 'years' && v > 1e6) return `${fmtSci(v)} years`
    return `${v.toFixed(v < 10 ? 1 : 0)} ${u}`
  }
  return `${(seconds * 1000).toFixed(2)} ms`
}
