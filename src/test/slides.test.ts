import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { MODULES } from '../academy/plan'
import { DECKS } from '../slides'
import * as S from '../slides/sim'

describe('slide decks', () => {
  for (const [key, d] of Object.entries(DECKS)) it(`deck ${key} is complete`, async () => {
    const deck = await d.load(), m = MODULES.find((x) => x.key === key)!
    expect(deck.slides).toHaveLength(d.count)
    expect(new Set(deck.slides.map((s) => s.id)).size).toBe(d.count)
    const elsewhere = Object.values(DECKS).filter((x) => x !== d).flatMap((x) => x.also ?? []) // lessons that moved here but kept their slides
    expect([...new Set(deck.slides.flatMap((s) => s.lesson ?? []))]).toEqual([...m.lessons.map((l) => l.id).filter((id) => id !== 'basics' && id !== 'authn' && !elsewhere.includes(id)), ...(d.also ?? [])]) // every lesson, in order; the two introductions have none
    const cited = new Set(deck.slides.flatMap((s) => s.refs ?? []))
    expect([...cited].filter((r) => !deck.refs[r])).toEqual([])
    expect(Object.keys(deck.refs).filter((r) => !cited.has(r))).toEqual([])
    for (const s of deck.slides) {
      expect(s.notes.length, s.id).toBeGreaterThan(80)
      const html = renderToString(createElement(MemoryRouter, null, createElement(s.Body)))
      expect(html, s.id).not.toMatch(/NaN|undefined|Infinity/)
    }
  })
})
describe('slide models', () => {
  it('attacks', () => {
    const tr = S.traces(1000, 6, 0x3c), peak = S.cpa(tr, 1000).map((a) => Math.max(...a.map(Math.abs)))
    expect(peak.indexOf(Math.max(...peak))).toBe(0x3c)
    expect(peak[0x3c]).toBeCloseTo(S.rhoOf(2 / 36), 1)
    expect(S.tracesFor(0.08) / (28 / 0.0064)).toBeCloseTo(1, 1)
    expect(S.delayAt(0.65)).toBeCloseTo(1.59, 2)
    expect(S.hitChance(40, 604800e7)).toBeCloseTo(0.996, 3)
  })
  it('passwords, alarms and attack trees', () => {
    expect(S.crackTime(26, 8, 1e10)).toBeCloseTo(10.4, 1)
    expect(S.anyFalseMatch(1e-5, 2000)).toBeCloseTo(0.0198, 4)
    expect(S.alarms(1e6, 10, 0.99, 1e-3).share).toBeCloseTo(0.0098, 4)
    expect([S.treeCost({}), S.treeCost({ mask: true }), S.treeCost({ flash: true }), S.treeCost({ flash: true, debug: true }), S.treeCost({ flash: true, debug: true, mask: true })].map((t) => t.cost)).toEqual([200, 200, 1050, 15000, 60000])
  })
  it('AES and SHA-256 give the published values', () => {
    const h = (a: number[]) => a.map((v) => v.toString(16).padStart(2, '0')).join('')
    expect(h(S.aesRounds(S.AES_KEY, Array.from({ length: 16 }, (_, i) => i * 17))[10])).toBe('69c4e0d86a7b0430d8cdb78070b4c55a') // FIPS 197, appendix C.1
    expect(S.hex(S.sha256(S.bytes('abc')))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(S.hex(S.sha256(S.bytes('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')))).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1')
    const m = S.bytes('secret message'), pad = S.shaPad(m.length), more = S.bytes('!')
    expect(S.sha256(more, S.sha256(m), m.length + pad.length)).toEqual(S.sha256([...m, ...pad, ...more]))
    const one = Array(16).fill(0), a = S.aesRounds(S.AES_KEY, one), b = S.aesRounds(S.AES_KEY, [128, ...one.slice(1)])
    expect([0, 1, 2].map((r) => a[r].filter((v, i) => v !== b[r][i]).length)).toEqual([1, 4, 16])
    expect(S.csaLevels(7)).toEqual([7, 5, 4, 3, 2]); expect(S.csaLevels(6)).toEqual([6, 4, 3, 2])
    expect(Math.log2(S.collision(32, 96))).toBeCloseTo(-33, 5)
    expect(S.byteEntropy(0.5).shannon).toBeCloseTo(5, 1); expect(S.byteEntropy(0.5).min).toBe(1)
  })
  it('the arbiter model equals the race', () => {
    const chip = S.makeChip(8, 97)
    for (let c = 0; c < 256; c++) { const bits = Array.from({ length: 8 }, (_, i) => (c >> i) & 1), p = S.race(chip, bits)[8]; expect(S.dot(S.weightsOf(chip), S.phi(bits))).toBeCloseTo(p.top - p.bot, 9) }
    expect(S.attackArbiter(64, 2500)).toBeGreaterThan(0.97)
  })
  it('counts entropy and errors as in the readings', () => {
    expect(S.xorError(0.015, 10)).toBeCloseTo(0.131, 3)
    expect(S.log2Factorial(128)).toBeCloseTo(716, 0)
    expect(S.log2Factorial(64)).toBeCloseTo(296, 0)
    expect(S.minEntropy(0.586)).toBeCloseTo(0.771, 3)
    expect(S.uniquenessAt(1)).toBeCloseTo(0.267, 3)
    expect(S.binomTail(64, 0.06, 13)).toBeCloseTo(2e-5, 5)
    expect(S.binomTail(5, 0.1, 2)).toBeCloseTo(0.00856, 5)
    expect(S.falseAcceptRate(128, 32)).toBeLessThan(1e-7)
    expect(S.rctCutoff(0.5)).toBe(61)
    const a = S.aptCutoff(0.5); expect(S.binomTail(1024, 2 ** -0.5, a - 1)).toBeLessThanOrEqual(2 ** -30); expect(S.binomTail(1024, 2 ** -0.5, a - 2)).toBeGreaterThan(2 ** -30)
    expect(S.keyDesign(0.06, 3, S.CODES[1], 0.5).left).toBeCloseTo(128, 6)
    expect(S.keyDesign(0.06, 3, S.CODES[1], 0.52).left).toBeLessThan(128)
    expect(S.phaseGuess(0.5)).toBeCloseTo(0.505, 2)
  })
})
