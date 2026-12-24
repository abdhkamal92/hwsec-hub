import { describe, expect, it } from 'vitest'
import arbiterScript from '../academy/lessons/arbiter/script.json'
import arbiterTiming from '../academy/lessons/arbiter/timing.json'
import powerScript from '../academy/lessons/power/script.json'
import powerTiming from '../academy/lessons/power/timing.json'
import { demoChips, fingerprints, gaps, makeChip, respond, SMALL } from '../academy/lessons/arbiter/sim'
import { cpaRun, KEY, tracesNeeded, tvla } from '../academy/lessons/power/sim'
import { LESSONS, MODULES } from '../academy/plan'
import type { Script, Timing } from '../academy/types'
import { BOOK } from '../content/book'
import { LABS } from '../labs'

const RECORDINGS = Object.keys(import.meta.glob('../../public/academy/*.mp3'))

describe('academy plan', () => {
  it('covers every teaching section of the book once and links only to labs that exist', () => {
    expect(MODULES).toHaveLength(10)
    expect(LESSONS.length).toBeLessThan(50)
    const planned = LESSONS.flatMap((l) => l.sections), real = BOOK.chapters.flatMap((c) => c.sections.map((s) => s.num))
    expect(new Set(planned).size).toBe(planned.length)
    for (const s of planned) expect(real, `§${s}`).toContain(s)
    // Lab listings, one-page summaries, the glossary and the outlook are reference pages, not lessons.
    expect(real.filter((s) => !planned.includes(s))).toEqual(['1.12', '1.13', '1.15', '1.16', '2.13', '2.14', '3.14', '4.15', '4.16'])
    for (const l of LESSONS) for (const x of l.labs) expect(LABS.map((y) => y.id), `${l.id} ${x}`).toContain(x)
  })
})

describe.each([['power', powerScript, powerTiming], ['arbiter', arbiterScript, arbiterTiming]] as const)('lesson %s', (name, s, t) => {
  const script = s as unknown as Script, timing = t as unknown as Timing
  it('has a time for every line, in order, and runs 5 to 8 minutes', () => {
    let last = 0
    for (const c of script.cues) { const [a, b] = timing.cues[c.id]; expect(a).toBeGreaterThanOrEqual(last); expect(b).toBeGreaterThan(a); last = b }
    expect(Object.keys(timing.cues)).toHaveLength(script.cues.length)
    expect(timing.duration).toBeGreaterThan(last)
    expect(timing.duration).toBeGreaterThan(300); expect(timing.duration).toBeLessThan(480)
  })
  it('has its recording and valid questions', () => {
    expect(timing.voice).toBeTruthy()
    expect(RECORDINGS).toContain(`../../public/academy/${name}.mp3`)
    for (const c of script.checkpoints) { expect(timing.cues[c.after]).toBeDefined(); expect(c.options[c.answer]).toBeDefined() }
    for (const q of script.quiz) for (const a of q.answer) expect(q.options[a]).toBeDefined()
  })
})

describe('simulations shown in the videos', () => {
  it('CPA finds the key, and the numbers match the narration', () => {
    const r = cpaRun(), last = r.rho[r.rho.length - 1]
    expect(last.indexOf(Math.max(...last))).toBe(KEY)
    expect(r.best).toBeGreaterThan(3 * r.rival)
    expect(tracesNeeded(0.2) / tracesNeeded(0.4)).toBeCloseTo(4, 0)
  })
  it('TVLA flags only the leaking device', () => {
    const { a, b } = tvla()
    expect(Math.abs(a[24])).toBeGreaterThan(4.5)
    expect(Math.max(...b.map(Math.abs))).toBeLessThan(4.5)
  })
  it('the race: one flipped bit and a second chip both change the winner', () => {
    const d = demoChips()
    expect([gaps(d.a, d.c)[SMALL] < 0, gaps(d.a, d.c2)[SMALL] < 0, gaps(d.b, d.c)[SMALL] < 0]).toEqual([true, false, false])
    expect(d.c.filter((v, i) => v !== d.c2[i])).toHaveLength(1)
    expect(fingerprints().hd / 128).toBeGreaterThan(0.4); expect(fingerprints().hd / 128).toBeLessThan(0.6)
  })
  it('the arbiter PUF really is linear in the parity features', () => {
    // 65 weights recovered from the stage delays must predict every response.
    const n = 64, chip = makeChip(7, n), w = new Float64Array(n + 1)
    chip.forEach((g, i) => { const d0 = g.p - g.q, d1 = g.r - g.s; w[i] += (d0 - d1) / 2; w[i + 1] += (d0 + d1) / 2 })
    for (let k = 0; k < 200; k++) {
      const c = Array.from({ length: n }, (_, i) => (Math.imul(k * 73 + i * 151 + 7, 2654435761) >>> 13) & 1)
      let par = 1, dot = w[n]
      for (let i = n - 1; i >= 0; i--) { par *= c[i] ? -1 : 1; dot += w[i] * par }
      expect(dot < 0 ? 1 : 0).toBe(respond(chip, c))
    }
  })
})
