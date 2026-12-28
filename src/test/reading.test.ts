import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LESSONS } from '../academy/plan'
import { hasArabic, loadReading, parseReading } from '../academy/reading'
import { Prose } from '../components/Prose'
import { bidiParts } from '../lib/bidi'
import { newer } from '../lib/update'

describe('lesson readings', () => {
  it('splits a reading into text, exercise and solution', () => {
    const r = parseReading('Intro.\n\n## One\nText.\n\n## Exercise\n1. Why?\n\n## Solution\n1. Because.\n')
    expect(r).toMatchObject({ body: 'Intro.\n\n## One\nText.', exercise: '1. Why?', solution: '1. Because.', minutes: 1 })
  })

  it('gives every lesson a long text, an exercise and a solution', async () => {
    for (const l of LESSONS.filter((x) => x.load)) for (const lang of ['en', 'ar'] as const) {
      const r = await loadReading(l.name, lang)
      expect(r, `${l.name} ${lang}`).not.toBeNull()
      expect(r!.body.split(/\s+/).length, `${l.name} ${lang}: words`).toBeGreaterThan(lang === 'en' ? 350 : 300)
      const count = (s: string) => s.match(/^\d+\. /gm)?.length ?? 0
      expect(count(r!.exercise), `${l.name}: questions`).toBeGreaterThan(1)
      expect(count(r!.solution), `${l.name}: answers`).toBe(count(r!.exercise))
    }
  })

  it('has no broken markup', async () => {
    for (const l of LESSONS.filter((x) => x.load)) for (const lang of ['en', 'ar'] as const) {
      const r = (await loadReading(l.name, lang))!, text = [r.body, r.exercise, r.solution].join('\n\n')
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

describe('Arabic readings', () => {
  it('are Arabic, and knows which lessons have one', async () => {
    expect(hasArabic('basics')).toBe(true)
    expect(hasArabic('no-such-lesson')).toBe(false)
    for (const l of LESSONS.filter((x) => x.load)) expect(((await loadReading(l.name, 'ar'))!.body.match(/[\u0600-\u06ff]{2,}/g) ?? []).length, l.name).toBeGreaterThan(200)
  })

  const runs = (s: string) => bidiParts(s).filter((p) => p.ltr).map((p) => p.text)
  it('keep formulas and terms together from left to right', () => {
    expect(runs('الحسبة 8 × 256 = 2048، يعني كتير.')).toEqual(['8 × 256 = 2048'])
    expect(runs('الـ σ^{2} والـ (a0 ⊕ a1) سر')).toEqual(['σ^{2}', '(a0 ⊕ a1)'])
    expect(runs('قيمة (زي RSA) و −45 °C.')).toEqual(['RSA', '−45 °C'])
    expect(runs('كلام عربي بس.')).toEqual([])
    expect(bidiParts('في 1.2 ns (تقريبًا).').map((p) => p.text).join('')).toBe('في 1.2 ns (تقريبًا).')
  })
})

describe('Arabic text on the page', () => {
  it('keeps a marked word inside its English phrase', () => {
    const html = renderToStaticMarkup(createElement(Prose, { rtl: true, text: 'يلخبط الـ *secure* world، و*منطقة الـ key* كمان' }))
    expect(html).toContain('<bdi dir="ltr"><i>secure</i> world</bdi>')
    expect(html).toContain('منطقة الـ <bdi dir="ltr">key</bdi></i>')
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
