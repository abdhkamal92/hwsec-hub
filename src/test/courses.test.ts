import { describe, expect, it } from 'vitest'
import { allCourses, ARTICLES, articlesToRead, doneCount, lastDone, nextLesson, nextLessons, shortTitles, youtubeLink } from '../lib/courses'
import { mergeRecord, type Obj } from '../lib/sync'
import type { CourseRecord } from '../lib/types'
import { activeDays } from '../pages/phdUtil'

const rec = (p: Partial<CourseRecord> & { id: string }): CourseRecord => ({ done: {}, at: {}, createdAt: '2026-12-26', updatedAt: '2026-12-26', ...p })
const [austin, book, elzero] = allCourses([])

describe('built-in courses', () => {
  it('have every lesson once, with a length for each video', () => {
    expect([austin, book, elzero].map((c) => c.lessons.length)).toEqual([7, 14, 152])
    for (const c of [austin, elzero]) for (const l of c.lessons) { expect(l.id).toMatch(/^[\w-]{11}$/); expect(l.sec).toBeGreaterThan(60) }
    for (const c of allCourses([])) expect(new Set(c.lessons.map((l) => l.id)).size).toBe(c.lessons.length)
  })
  it('can be hidden, and keep ticks', () => {
    expect(allCourses([rec({ id: austin.id, hidden: true })]).map((c) => c.id)).not.toContain(austin.id)
    expect(doneCount(allCourses([rec({ id: austin.id, done: { [austin.lessons[0].id]: '2026-12-26', gone: '2026-12-26' } })])[0])).toBe(1)
  })
})
it('lists magazine articles with where to find each, and no link', () => {
  const list = allCourses([]).find((c) => c.id === 'magazine-articles')!
  expect(list.url).toBe('')
  for (const l of list.lessons) expect(l.note).toMatch(/^.+, page \d+\. .+/)
})
it('adds the articles that arrive by sync, once, new ones first, and keeps ticks', () => {
  const list = (records: CourseRecord[]) => allCourses(records).find((c) => c.id === ARTICLES)!, built = list([]).lessons
  const sent = rec({ id: 'magazine-picks', lessons: [built[0], { id: 'new', title: 'New one', sec: 0, note: 'CAS Magazine, page 3. Why.', added: '2027-01-09' }] })
  expect(list([sent]).lessons.map((l) => l.id)).toEqual([...built.map((l) => l.id), 'new'])
  expect(allCourses([sent]).length).toBe(allCourses([]).length)
  const all = [sent, rec({ id: ARTICLES, done: { [built[0].id]: '2027-01-10' } })]
  expect(doneCount(list(all))).toBe(1)
  expect(articlesToRead(allCourses(all)).map((l) => l.id)).toEqual(['new', ...built.slice(1).map((l) => l.id)])
})
it('continues where the user is, then returns to what was skipped', () => {
  const [a, b, c] = austin.lessons.map((l) => l.id), at = (done: string[], last?: string) => nextLesson({ ...austin, last, done: Object.fromEntries(done.map((d) => [d, 'x'])) })?.id
  expect(at([])).toBe(a)
  expect(at([], b)).toBe(b)
  expect(at([b], b)).toBe(c)
  expect(at(austin.lessons.slice(1).map((l) => l.id), austin.lessons[6].id)).toBe(a)
  expect(at(austin.lessons.map((l) => l.id))).toBeUndefined()
})
it('lists the next lessons from where the user is, then what was skipped', () => {
  const ids = austin.lessons.map((l) => l.id), c = { ...austin, last: ids[4], done: { [ids[4]]: '2026-12-25', [ids[1]]: '2026-12-26', gone: '2027-01-01' } }
  expect(nextLessons(c, 3).map((l) => l.id)).toEqual([ids[5], ids[6], ids[0]])
  expect(lastDone(c)).toBe('2026-12-26')
  expect(lastDone(austin)).toBeUndefined()
})
it('shortens repeated titles only when something is left', () => {
  expect(shortTitles(elzero.lessons.map((l) => l.title))[20]).toBe('Lists')
  expect(shortTitles(austin.lessons.map((l) => l.title))[3]).toBe('Side Channel Attacks')
  expect(shortTitles(book.lessons.map((l) => l.title))[5]).toBe('Bench Time: Fault Injection Lab')
  expect(shortTitles(['Lecture 1', 'Lecture 2'])).toEqual(['Lecture 1', 'Lecture 2'])
  expect(shortTitles(['Alpha', 'Beta'])).toEqual(['Alpha', 'Beta'])
})
it('reads YouTube links', () => {
  expect(youtubeLink('https://www.youtube.com/playlist?list=PLPokM2qEmTDClgPTX_GOLeMZkuf7o38yS')).toEqual({ list: 'PLPokM2qEmTDClgPTX_GOLeMZkuf7o38yS', video: undefined })
  expect(youtubeLink('youtu.be/6EtTyaI2TKc?t=3')).toEqual({ list: undefined, video: '6EtTyaI2TKc' })
  expect(youtubeLink('https://m.youtube.com/watch?v=6EtTyaI2TKc&list=RD6EtTyaI2TKc')).toEqual({ list: undefined, video: '6EtTyaI2TKc' })
  expect(youtubeLink('https://nostarch.com/hardwarehacking')).toBeNull()
  expect(youtubeLink('')).toBeNull()
})
it('keeps ticks from two devices, and an untick', () => {
  const base = rec({ id: 'x', done: { a: '1' } }), merge = (m: Partial<CourseRecord>, t: Partial<CourseRecord>) => mergeRecord(base as unknown as Obj, { ...base, ...m } as unknown as Obj, { ...base, ...t } as unknown as Obj).done
  expect(merge({ done: { a: '1', b: '2' } }, { done: { a: '1', c: '3' } })).toEqual({ a: '1', b: '2', c: '3' })
  expect(merge({ done: {} }, { done: { a: '1', c: '3' } })).toEqual({ c: '3' })
})
it('counts a day with a finished lesson as an active day', () => {
  expect([...activeDays([], [], [{ done: { a: '2026-12-26' } }])]).toEqual(['2026-12-26'])
})
