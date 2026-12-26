import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../academy/review'
import { QUIZZES } from '../content/quizzes'
import { shuffled } from '../lib/shuffle'

interface Item { q: string; options: string[]; answer: number[] }
const scripts = import.meta.glob<{ quiz: Item[]; checkpoints: (Omit<Item, 'answer'> & { answer: number })[] }>('../academy/lessons/*/script.json', { eager: true, import: 'default' })
const lessons: Item[] = Object.values(scripts).flatMap((s) => [...s.quiz, ...s.checkpoints].map((x) => ({ ...x, answer: [x.answer].flat() })))
const all: Item[] = [...lessons, ...Object.values(QUIZZES).flat(), ...Object.values(EXAMPLES).flat().map((x) => ({ q: x.ask, options: x.options, answer: [x.answer] }))]

describe('questions do not give their answer away', () => {
  it('shows the options in a random order, every place equally often', () => {
    const at = [0, 0, 0, 0]
    for (let i = 0; i < 8000; i++) { const o = shuffled(4); expect([...o].sort()).toEqual([0, 1, 2, 3]); at[o.indexOf(1)]++ }
    for (const n of at) expect(n).toBeGreaterThan(1800) // 2000 expected, more than five sigma of room
  })
  it('has options that make sense in any order', () => { for (const x of all) expect(x.options.join(' | ')).not.toMatch(/(all|none|both) of (the above|these)|\boption [A-D]\b/i) })
  it('has valid answers and no double options', () => { for (const x of all) { expect(new Set(x.options).size, x.q).toBe(x.options.length); for (const a of x.answer) expect(x.options[a], x.q).toBeDefined() } })
  it('has no right answer that stands out by its length', () => {
    const bad = all.filter((x) => { if (x.answer.length > 1) return false; const right = x.options[x.answer[0]].length, wrong = Math.max(...x.options.filter((_, i) => i !== x.answer[0]).map((o) => o.length)); return right > wrong * 1.6 && right - wrong > 12 })
    expect(bad.map((x) => x.q)).toEqual([])
  })
})
