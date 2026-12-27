import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { MODULES } from '../academy/plan'
import { DECKS } from '../slides'
import * as S from '../slides/sim'

describe('slide decks', () => {
  for (const [num, d] of Object.entries(DECKS)) it(`module ${num} is complete`, async () => {
    const deck = await d.load(), m = MODULES.find((x) => x.num === +num)!
    expect(deck.slides).toHaveLength(d.count)
    expect(new Set(deck.slides.map((s) => s.id)).size).toBe(d.count)
    expect([...new Set(deck.slides.flatMap((s) => s.lesson ?? []))]).toEqual(m.lessons.map((l) => l.id)) // every lesson, in order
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
