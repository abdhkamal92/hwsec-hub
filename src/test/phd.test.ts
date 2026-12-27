import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../academy/review'
import { LESSONS } from '../academy/plan'
import { isRight, lessonPool, pickDaily, toRepeat } from '../lib/daily'
import type { DailyRecord, LogEntry, PhdItem } from '../lib/types'
import { activeDays, addDays, after, agenda, before, daysBetween, expectedProgress, localDay, progressOfAll, streak, weekReport, withStatus, withSteps } from '../pages/phdUtil'

const item = (id: string, o: Partial<PhdItem> = {}): PhdItem => ({ id, title: id, description: '', kind: 'task', phase: 'P', status: 'todo', start: '2027-01-01', due: '2027-01-11', progress: 0, dependsOn: [], createdAt: '', updatedAt: '', ...o })
const entry = (date: string, o: Partial<LogEntry> = {}): LogEntry => ({ id: date, date, kind: 'work', text: 'x', createdAt: date, updatedAt: date, ...o })

describe('dates', () => {
  it('adds days across the change to summer time, in any time zone', () => {
    for (let d = '2027-01-01', i = 0; i < 365; i++, d = addDays(d, 1)) expect(addDays('2027-01-01', i)).toBe(d)
    expect(daysBetween('2027-04-29', '2027-05-01')).toBe(2)
  })
  it('today is the day on the user’s own clock', () => { expect(localDay(new Date(2027, 0, 5, 0, 30))).toBe('2027-01-05') })
})

describe('plan progress', () => {
  it('weighs tasks by length and leaves milestones out', () => {
    const items = [item('a', { due: '2027-01-31', progress: 50 }), item('b', { due: '2027-01-11', status: 'done' }), item('m', { kind: 'milestone' })]
    expect(progressOfAll(items)).toBeCloseTo((30 * 50 + 10 * 100) / 40)
    expect(progressOfAll([])).toBe(0)
  })
  it('expects what the dates say', () => {
    expect(expectedProgress([item('a')], '2027-01-06')).toBe(50)
    expect(expectedProgress([item('a')], '2026-12-01')).toBe(0)
    expect(expectedProgress([item('a')], '2027-02-01')).toBe(100)
  })
  it('steps set the progress and start the task', () => {
    const i = withSteps(item('a'), [{ id: '1', text: '', done: true }, { id: '2', text: '', done: false }])
    expect([i.progress, i.status]).toEqual([50, 'in-progress'])
    const done = withStatus(i, 'done', '2027-01-05')
    expect([done.progress, done.doneAt]).toEqual([100, '2027-01-05'])
    expect(withStatus(done, 'in-progress')).toMatchObject({ progress: 50, doneAt: undefined })
  })
  it('follows dependencies both ways, also in a circle', () => {
    const items = [item('a'), item('b', { dependsOn: ['a'] }), item('c', { dependsOn: ['b'] })]
    expect(before(items, 'c').map((i) => i.id)).toEqual(['a', 'b'])
    expect(after(items, 'a').map((i) => i.id)).toEqual(['b', 'c'])
    expect(before([item('a', { dependsOn: ['b'] }), item('b', { dependsOn: ['a'] })], 'a').map((i) => i.id)).toEqual(['b'])
  })
  it('lists each item once in the agenda', () => {
    const a = agenda([item('late'), item('soon', { due: '2027-02-03' }), item('busy', { due: '2027-05-01', status: 'in-progress' }), item('free', { due: '2027-05-01' }), item('waits', { due: '2027-06-01', dependsOn: ['free'] })], '2027-02-01')
    expect([a.overdue, a.dueSoon, a.active, a.canStart].map((l) => l.map((i) => i.id))).toEqual([['late'], ['soon'], ['busy'], ['free']])
  })
})

describe('streak and report', () => {
  it('counts days in a row; today may still be open', () => {
    const days = activeDays([{ id: '2027-01-03', qs: [], answers: {}, right: {}, doneAt: 'x', updatedAt: '' }, { id: '2027-01-01', qs: [], answers: {}, right: {}, updatedAt: '' }], [entry('2027-01-02')])
    expect(streak(days, '2027-01-04')).toBe(2)
    expect(streak(days, '2027-01-03')).toBe(2)
    expect(streak(days, '2027-01-05')).toBe(0)
  })
  it('reports only the last seven days', () => {
    const r = weekReport([item('Survey', { status: 'in-progress', progress: 40 })], [entry('2027-01-08', { text: 'Read two papers', minutes: 90 }), entry('2026-12-20', { text: 'old' })], '2027-01-09')
    expect(r).toContain('Read two papers'); expect(r).toContain('1.5 h'); expect(r).toContain('Survey: 40%'); expect(r).not.toContain('old')
  })
})

describe('daily check', () => {
  const rec = (id: string, right: Record<string, boolean>): DailyRecord => ({ id, qs: Object.keys(right), answers: {}, right, doneAt: id, updatedAt: id })
  it('gives one case and two concepts, the same all day, from opened lessons', async () => {
    const progress = Object.fromEntries(['3.1', '3.2', '3.3'].map((l) => [l, { t: 100 }]))
    const a = await pickDaily('2027-01-05', progress, []), b = await pickDaily('2027-01-05', progress, [])
    expect(a.map((q) => q.kind)).toEqual(['case', 'concept', 'concept'])
    expect(a.map((q) => q.ref)).toEqual(b.map((q) => q.ref))
    expect(new Set(a.map((q) => q.ref)).size).toBe(3)
    a.forEach((q) => { expect(q.lesson).toMatch(/^3\.[123]$/); expect(isRight(q, q.answer)).toBe(true); expect(isRight(q, [])).toBe(false) })
  })
  it('works for a new user, and never repeats a question in the first 60 days', async () => {
    expect(lessonPool({})).toEqual(LESSONS.filter((l) => l.load).slice(0, 3).map((l) => l.id))
    const all = Object.fromEntries(LESSONS.map((l) => [l.id, { t: 0, done: true }])), records: DailyRecord[] = [], concepts = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const day = addDays('2027-01-01', i), q = await pickDaily(day, all, records)
      expect(q).toHaveLength(3)
      q.slice(1).forEach((x) => { expect(concepts.has(x.ref)).toBe(false); concepts.add(x.ref) })
      records.push(rec(day, Object.fromEntries(q.map((x) => [x.ref, true]))))
    }
    const cases = records.map((r) => r.qs[0])
    expect(new Set(cases).size).toBe(Math.min(60, Object.values(EXAMPLES).flat().length))
  })
  it('brings a wrong answer back after two days, until it is right', async () => {
    const id = (await pickDaily('2027-01-05', {}, []))[1].ref, wrong = rec('2027-01-05', { [id]: false })
    expect(toRepeat('2027-01-06', [wrong])).toEqual([])
    expect(toRepeat('2027-01-07', [wrong])).toEqual([id])
    expect((await pickDaily('2027-01-07', {}, [wrong])).find((q) => q.ref === id)?.again).toBe(true)
    expect(toRepeat('2027-01-09', [wrong, rec('2027-01-07', { [id]: true })])).toEqual([])
  })
})
