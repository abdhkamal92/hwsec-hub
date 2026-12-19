/* Number-theoretic transform and modular reduction helpers (Chapter 8). Pure, tested in pqc.test.ts. */
export const mod = (a: number, q: number) => ((a % q) + q) % q
export const mpow = (b: number, e: number, q: number) => { let r = 1; b = mod(b, q); while (e > 0) { if (e & 1) r = (r * b) % q; b = (b * b) % q; e >>= 1 } return r }
export const bitrev = (i: number, bits: number) => { let r = 0; for (let k = 0; k < bits; k++) r |= ((i >> k) & 1) << (bits - 1 - k); return r }

/** Iterative Cooley–Tukey NTT, recording every stage for visualisation. */
export function nttStages(a: number[], w: number, q: number) {
  const n = a.length, bits = Math.log2(n)
  const x = a.map((_, i) => a[bitrev(i, bits)])
  const stages: { vals: number[]; pairs: [number, number, number][] }[] = [{ vals: [...x], pairs: [] }]
  for (let len = 2; len <= n; len <<= 1) {
    const wl = mpow(w, n / len, q)
    const pairs: [number, number, number][] = []
    for (let i = 0; i < n; i += len) {
      let ww = 1
      for (let j = 0; j < len / 2; j++) {
        const u = x[i + j], v = (x[i + j + len / 2] * ww) % q
        x[i + j] = (u + v) % q
        x[i + j + len / 2] = mod(u - v, q)
        pairs.push([i + j, i + j + len / 2, ww])
        ww = (ww * wl) % q
      }
    }
    stages.push({ vals: [...x], pairs })
  }
  return stages
}
export function nttMulNegacyclic(a: number[], b: number[], psi: number, q: number) {
  const n = a.length, w = (psi * psi) % q
  const pa = a.map((v, i) => (v * mpow(psi, i, q)) % q), pb = b.map((v, i) => (v * mpow(psi, i, q)) % q)
  const A = nttStages(pa, w, q).at(-1)!.vals, B = nttStages(pb, w, q).at(-1)!.vals
  const C = A.map((v, i) => (v * B[i]) % q)
  const winv = mpow(w, q - 2, q), ninv = mpow(n, q - 2, q), psiInv = mpow(psi, q - 2, q)
  const c = nttStages(C, winv, q).at(-1)!.vals
  return { A, B, C, c: c.map((v, i) => (((v * ninv) % q) * mpow(psiInv, i, q)) % q) }
}
export function schoolbookNegacyclic(a: number[], b: number[], q: number) {
  const n = a.length, c = new Array(n).fill(0)
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = i + j, p = a[i] * b[j]
    if (k < n) c[k] = mod(c[k] + p, q)
    else c[k - n] = mod(c[k - n] - p, q) // x^n = −1
  }
  return c
}

