import { describe, expect, it } from 'vitest'
import { LESSONS } from '../academy/plan'
import { loadReading, parseReading } from '../academy/reading'
import { newer } from '../lib/update'

describe('lesson readings', () => {
  it('splits a reading into text, exercise and solution', () => {
    const r = parseReading('Intro.\n\n## One\nText.\n\n## Exercise\n1. Why?\n\n## Solution\n1. Because.\n')
    expect(r).toMatchObject({ body: 'Intro.\n\n## One\nText.', exercise: '1. Why?', solution: '1. Because.', minutes: 1 })
  })

  it('gives every lesson a long text, an exercise and a solution', async () => {
    for (const l of LESSONS.filter((x) => x.load)) {
      const r = await loadReading(l.name)
      expect(r, l.name).not.toBeNull()
      expect(r!.body.split(/\s+/).length, `${l.name}: words`).toBeGreaterThan(350)
      const count = (s: string) => s.match(/^\d+\. /gm)?.length ?? 0
      expect(count(r!.exercise), `${l.name}: questions`).toBeGreaterThan(1)
      expect(count(r!.solution), `${l.name}: answers`).toBe(count(r!.exercise))
    }
  })

  it('has no broken markup', async () => {
    for (const l of LESSONS.filter((x) => x.load)) {
      const r = (await loadReading(l.name))!, text = [r.body, r.exercise, r.solution].join('\n\n')
      expect((text.match(/^```/gm) ?? []).length % 2, `${l.name}: code fences`).toBe(0)
      const prose = text.replace(/^```[\s\S]*?^```/gm, '')
      for (const line of prose.split('\n')) expect((line.match(/\*\*/g) ?? []).length % 2, `${l.name}: bold in "${line.slice(0, 60)}"`).toBe(0)
      expect(prose.match(/[\^_]\{[^}]*$/m), `${l.name}: open super- or subscript`).toBeNull()
      for (const table of prose.match(/(^\|.*\n?)+/gm) ?? []) {
        const widths = new Set(table.trim().split('\n').map((row) => row.replace(/\|\s*$/, '').split('|').length))
        expect([...widths], `${l.name}: columns of "${table.slice(0, 50)}"`).toHaveLength(1)
      }
    }
  })
})

describe('app versions', () => {
  it('compares them as numbers, not as text', () => {
    expect(newer('0.14.0', '0.13.0')).toBe(true)
    expect(newer('0.10.0', '0.9.9')).toBe(true)
    expect(newer('1.0.0', '1.0.0')).toBe(false)
    expect(newer('0.13.9', '0.14.0')).toBe(false)
  })
})
