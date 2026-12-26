/**
 * The daily check on Home: one "what would you do?" case and two questions on concepts. The choice depends only on the
 * date, the lessons opened so far and earlier answers, so it stays the same all day. A question answered wrongly comes
 * back after two days, until it is answered right.
 */
import { LESSONS } from '../academy/plan'
import type { LessonProgress } from '../academy/progress'
import type { DailyRecord, LogEntry, PhdItem } from './types'

export interface DailyQ { ref: string; kind: 'case' | 'concept'; lesson: string; intro?: string; q: string; options: string[]; answer: number[]; why: string[]; again?: boolean }

/** Small seeded generator (mulberry32), so a date always gives the same choice. */
export function seeded(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** Questions whose latest answer was wrong, at least two days old, oldest first. */
export function toRepeat(day: string, records: DailyRecord[]): string[] {
  const last = new Map<string, { right: boolean; day: string }>()
  for (const r of [...records].sort((a, b) => a.id.localeCompare(b.id))) if (r.id < day) for (const [ref, right] of Object.entries(r.right)) last.set(ref, { right, day: r.id })
  return [...last].filter(([, v]) => !v.right && Date.parse(day) - Date.parse(v.day) >= 2 * 864e5).sort((a, b) => a[1].day.localeCompare(b[1].day)).map(([ref]) => ref)
}

const opened = (p?: LessonProgress) => !!(p?.done || p?.read || (p?.t ?? 0) > 60)

/** Which lessons to ask about: those the user has opened, or the first ones of the Academy until there are three. */
export function lessonPool(progress: Record<string, LessonProgress>): string[] {
  const ready = LESSONS.filter((l) => l.load), seen = ready.filter((l) => opened(progress[l.id]))
  return [...seen, ...ready.filter((l) => !seen.includes(l)).slice(0, Math.max(0, 3 - seen.length))].map((l) => l.id)
}

async function byRef(ref: string): Promise<DailyQ | null> {
  const [kind, a, b] = ref.split('|')
  if (kind === 'case') {
    const x = (await import('../academy/review')).EXAMPLES[Number(a)]?.[Number(b)]
    return x ? { ref, kind, lesson: x.lesson, intro: x.scene, q: x.ask, options: x.options, answer: [x.answer], why: x.steps } : null
  }
  const l = LESSONS.find((x) => x.id === a)
  const m = l && (await (await import('../academy/questions')).lessonQuestions(l.name)).find((x) => x.id === b)
  return m ? { ref, kind: 'concept', lesson: a, q: m.q, options: m.options, answer: m.answer, why: [m.why] } : null
}

export async function pickDaily(day: string, progress: Record<string, LessonProgress>, records: DailyRecord[]): Promise<DailyQ[]> {
  const saved = records.find((r) => r.id === day)
  const repeats = toRepeat(day, records)
  const load = async (refs: string[]) => (await Promise.all(refs.map(byRef))).filter((x): x is DailyQ => !!x).map((x) => (repeats.includes(x.ref) ? { ...x, again: true } : x))
  if (saved?.qs.length) { const qs = await load(saved.qs); if (qs.length === saved.qs.length) return qs }

  const rnd = seeded(day), any = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]
  const asked = new Set(records.filter((r) => r.id < day).flatMap((r) => r.qs)), pool = lessonPool(progress)
  const { EXAMPLES } = await import('../academy/review')
  const cases = Object.entries(EXAMPLES).flatMap(([m, list]) => list.map((x, i) => ({ ref: `case|${m}|${i}`, lesson: x.lesson })))
  const fresh = cases.filter((c) => !asked.has(c.ref)), known = fresh.filter((c) => pool.includes(c.lesson))
  const repeatCase = repeats.find((r) => r.startsWith('case|'))
  const refs = [any(known.length ? known : fresh.length ? fresh : cases).ref]
  if (repeatCase && (!known.length || rnd() < 0.5)) refs[0] = repeatCase

  const repeat = repeats.find((r) => r.startsWith('concept|'))
  if (repeat) refs.push(repeat)
  const { lessonQuestions } = await import('../academy/questions')
  // lessons in random order; the first pass takes only questions that were never asked
  const order = pool.map((id) => [rnd(), id] as const).sort((a, b) => a[0] - b[0]).map(([, id]) => id)
  for (const again of [false, true]) for (const id of order) {
    if (refs.length >= 3) break
    const all = (await lessonQuestions(LESSONS.find((l) => l.id === id)!.name)).map((q) => `concept|${id}|${q.id}`)
    const free = all.filter((r) => !refs.includes(r) && (again || !asked.has(r)))
    if (free.length) refs.push(any(free))
  }
  return load(refs)
}

export const isRight = (q: DailyQ, picked: number[]) => [...picked].sort().join() === [...q.answer].sort().join()

/** Minutes logged on one item of the plan. */
export const minutesOn = (journal: LogEntry[], item: PhdItem) => journal.filter((j) => j.itemId === item.id).reduce((s, j) => s + (j.minutes ?? 0), 0)
