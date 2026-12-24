import { describe, expect, it } from 'vitest'
import { rng } from '../lib/hw'
import * as L from '../lib/labmath'

describe('lab calculations', () => {
  it('Shamir: any three of five cards give the secret, and two leave every secret possible', () => {
    const s = L.split(123, [77, 201], 5)
    for (const pick of [[0, 1, 2], [0, 2, 4], [1, 3, 4]]) expect(L.combine(pick.map((i) => s[i]))).toBe(123)
    expect(new Set(Array.from({ length: L.P }, (_, y) => L.combine([s[0], s[1], [3, y]]))).size).toBe(L.P)
  })
  it('RSA-CRT: a correct signature verifies, a faulty one gives a prime', () => {
    for (const m of [65, 588, 1234]) {
      const good = L.rsaCrt(m), bad = L.rsaCrt(m, 5)
      expect(good).toBe(L.powmod(m, L.RSA.d, L.RSA.n)); expect(L.powmod(good, L.RSA.e, L.RSA.n)).toBe(m)
      expect(L.gcd(good - bad, L.RSA.n)).toBe(L.RSA.p)
      expect(L.gcd(L.mod(L.powmod(bad, L.RSA.e, L.RSA.n) - m, L.RSA.n), L.RSA.n)).toBe(L.RSA.p)
    }
  })
  it('the toy curve has 19 points, and a repeated nonce gives the key', () => {
    expect(L.mul(19, L.CURVE.G)).toBeNull(); expect(L.mul(18, L.CURVE.G)).not.toBeNull()
    let tried = 0
    for (let d = 1; d < 19; d++) for (let k = 1; k < 19; k++) { const a = L.ecdsaSign(4, d, k), b = L.ecdsaSign(11, d, k); if (!a.r) continue; expect(L.recoverKey(4, a.s, 11, b.s, a.r)).toEqual({ k, d }); tried++ }
    expect(tried).toBeGreaterThan(200)
  })
  it('the SAT-style attack ends with keys that all behave like the real chip', () => {
    let keys = Array.from({ length: 64 }, (_, k) => k), rounds = 0
    for (let x = L.distinguishing(keys); x !== null; x = L.distinguishing(keys)) { const o = L.locked(x, L.LOCK_KEY); keys = keys.filter((k) => L.locked(x!, k) === o); rounds++ }
    expect(keys).toContain(L.LOCK_KEY); expect(rounds).toBeGreaterThan(1); expect(rounds).toBeLessThan(8)
  })
  it('half precision: 0.5 with the top exponent bit flipped is 32768', () => {
    expect(L.toHalf(0.5)).toBe(0x3800); expect(L.half(0x3800 ^ 0x4000)).toBe(32768); expect(L.half(0x3801)).toBeCloseTo(0.5005, 4); expect(L.half(0xb800)).toBe(-0.5)
  })
  it('biometrics: moving the threshold trades one error for the other', () => {
    expect(L.falseAccept(0.5)).toBeGreaterThan(L.falseAccept(0.6)); expect(L.falseReject(0.5)).toBeLessThan(L.falseReject(0.6)); expect(L.normalCdf(1.96)).toBeCloseTo(0.975, 3)
  })
  it('the sign model is right on clean signs, survives random noise, and falls to a small directed change', () => {
    const { w, score } = L.trainSigns(), x = L.sign(0), r = rng(3).next
    expect(score(x)).toBeGreaterThan(0); expect(score(L.sign(1))).toBeLessThan(0)
    const need = score(x) / w.reduce((t, v) => t + Math.abs(v), 0)
    expect(need).toBeLessThan(0.1)
    expect(score(x.map((v) => v + 2 * need * (r() < 0.5 ? -1 : 1)))).toBeGreaterThan(0)
  })
  it('passwords: salt makes the thief start again for every user', () => {
    const s = 26 ** 8; expect(L.crackSeconds(s, 1e10, 1000, true).all / L.crackSeconds(s, 1e10, 1000, false).all).toBe(1000)
  })
})
