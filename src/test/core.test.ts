import { describe, expect, it } from 'vitest'
import { gcd, hw8, modinv, modpow, pearson, popcount, rng, SBOX, wilson } from '../lib/hw'
import { mod, mpow, nttMulNegacyclic, schoolbookNegacyclic } from '../lib/pqc'
import { phi } from '../labs/ch5'
import { nextPhdItem } from '../pages/phdUtil'
import type { PhdItem } from '../lib/types'
import { LESSONS } from '../academy/plan'
import { BOOK } from '../content/book'

describe('bit and statistics helpers', () => {
  it('Hamming weight and popcount', () => {
    expect(hw8(0)).toBe(0)
    expect(hw8(0xff)).toBe(8)
    expect(hw8(0xa5)).toBe(4)
    expect(popcount(0xffffffff)).toBe(32)
  })
  it('AES S-box known values and bijectivity', () => {
    expect(SBOX[0x00]).toBe(0x63)
    expect(SBOX[0x53]).toBe(0xed)
    expect(new Set(SBOX).size).toBe(256)
  })
  it('Pearson correlation', () => {
    expect(pearson([1, 2, 3, 4], [2, 4, 6, 8])).toBeCloseTo(1, 12)
    expect(pearson([1, 2, 3, 4], [8, 6, 4, 2])).toBeCloseTo(-1, 12)
  })
  it('seeded RNG is deterministic', () => {
    const a = rng(7).next, b = rng(7).next
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
  it('Wilson interval contains the point estimate', () => {
    const [lo, hi] = wilson(30, 100) as unknown as [number, number]
    expect(lo).toBeLessThan(0.3)
    expect(hi).toBeGreaterThan(0.3)
  })
})

describe('BigInt number theory (RSA, DH)', () => {
  it('modpow and modinv', () => {
    expect(modpow(4n, 13n, 497n)).toBe(445n)
    const p = 61n, q = 53n, n = p * q, e = 17n, d = modinv(e, (p - 1n) * (q - 1n))
    expect(d).toBe(2753n)
    expect(modpow(modpow(65n, e, n), d, n)).toBe(65n)
    expect(gcd(84n, 36n)).toBe(12n)
  })
})

describe('NTT (Chapter 8)', () => {
  it('toy parameters q=17, n=8, psi=3 match schoolbook negacyclic product', () => {
    expect(mpow(3, 16, 17)).toBe(1)
    expect(mpow(3, 8, 17)).toBe(16) // psi^n = -1
    const r = rng(1).next
    const a = Array.from({ length: 8 }, () => Math.floor(r() * 17))
    const b = Array.from({ length: 8 }, () => Math.floor(r() * 17))
    expect(nttMulNegacyclic(a, b, 3, 17).c).toEqual(schoolbookNegacyclic(a, b, 17))
  })
  it('q=7681, n=256 matches schoolbook', () => {
    const q = 7681
    // find a primitive 512th root of unity psi (psi^256 = -1)
    let psi = 0
    for (let g = 2; g < q; g++) { const c = mpow(g, (q - 1) / 512, q); if (mpow(c, 256, q) === q - 1) { psi = c; break } }
    expect(psi).toBeGreaterThan(0)
    const r = rng(2).next
    const a = Array.from({ length: 256 }, () => Math.floor(r() * q))
    const b = Array.from({ length: 256 }, () => Math.floor(r() * q))
    expect(nttMulNegacyclic(a, b, psi, q).c).toEqual(schoolbookNegacyclic(a, b, q))
  })
  it('mod handles negatives', () => { expect(mod(-1, 3329)).toBe(3328) })
})

describe('Arbiter PUF parity feature map', () => {
  it('phi is the suffix product of (1 - 2c)', () => {
    expect(Array.from(phi([0, 0, 0]))).toEqual([1, 1, 1, 1])
    expect(Array.from(phi([1, 0, 0]))).toEqual([-1, 1, 1, 1])
    expect(Array.from(phi([0, 0, 1]))).toEqual([-1, -1, -1, 1])
  })
})

describe('PhD tracker', () => {
  const base = { start: '2027-01-01', progress: 0, notes: '', createdAt: '', updatedAt: '' }
  const items = [
    { ...base, id: 'a', title: 'Lit review', kind: 'task', status: 'done', due: '2027-02-01', dependsOn: [] },
    { ...base, id: 'b', title: 'PUF test chip', kind: 'task', status: 'todo', due: '2027-03-01', dependsOn: ['a'] },
    { ...base, id: 'c', title: 'Qualifier', kind: 'milestone', status: 'todo', due: '2027-03-01', dependsOn: ['a'] },
    { ...base, id: 'd', title: 'Paper', kind: 'task', status: 'todo', due: '2027-01-15', dependsOn: ['b'] },
  ] as unknown as PhdItem[]
  it('next item skips blocked dependencies and prefers milestones on ties', () => {
    expect(nextPhdItem(items)?.id).toBe('c')
  })
})

describe('book content', () => {
  it('has nine chapters, each with sections and problems, and no control characters', () => {
    expect(BOOK.chapters.length).toBe(9)
    for (const c of BOOK.chapters) {
      expect(c.sections.length).toBeGreaterThan(5)
      expect(c.problems.length).toBeGreaterThan(5)
    }
    expect(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(JSON.stringify(BOOK))).toBe(false)
  })
})

describe('Android widget summary', async () => {
  const { widgetSummary } = await import('../lib/widget')
  it('picks next item, next open milestone, latest news and lesson totals', () => {
    const base = { description: '', phase: '', start: '2027-01-01', progress: 0, createdAt: '', updatedAt: '' }
    const phd = [
      { ...base, id: 'm1', title: 'Qualifier', kind: 'milestone', status: 'todo', due: '2027-05-01', dependsOn: ['t1'] },
      { ...base, id: 't1', title: 'Survey', kind: 'task', status: 'in-progress', due: '2027-02-01', dependsOn: [] },
    ] as unknown as PhdItem[]
    const news = [
      { id: 'a', source: 'arXiv', sourceKind: 'arxiv', title: 'old', url: '', summary: '', published: '2026-12-01', tags: [] },
      { id: 'b', source: 'ePrint', sourceKind: 'eprint', title: 'new', url: '', summary: '', published: '2026-12-18', tags: [] },
    ] as never
    const w = widgetSummary(phd, 5, news)
    expect(w.next?.title).toBe('Survey')
    expect(w.milestone?.title).toBe('Qualifier')
    expect(w.news?.title).toBe('new')
    expect(w.read).toBe(5)
    expect(w.total).toBe(LESSONS.filter((l) => l.load).length)
  })
})
