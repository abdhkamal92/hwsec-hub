import { useSyncExternalStore } from 'react'

/** Per-lesson progress, kept on the device (included in the full backup). */
export const ACADEMY_KEY = 'hwsec.academy'
export interface LessonProgress { t: number; done?: boolean; read?: boolean; quiz?: number } // seconds reached, watched to the end, reading finished, best quiz score 0..1
type State = Record<string, LessonProgress>

let cache: State | null = null
const subs = new Set<() => void>()
function read(): State {
  if (cache) return cache
  try { const v = JSON.parse(localStorage.getItem(ACADEMY_KEY) || '{}'); cache = v && typeof v === 'object' && !Array.isArray(v) ? v : {} } catch { cache = {} }
  return cache!
}
export const getProgress = (id: string): LessonProgress => read()[id] ?? { t: 0 }
export function saveProgress(id: string, p: Partial<LessonProgress>) {
  cache = { ...read(), [id]: { ...getProgress(id), ...p } }
  try { localStorage.setItem(ACADEMY_KEY, JSON.stringify(cache)) } catch { /* storage full: keep it for this visit */ }
  subs.forEach((f) => f())
  hooks.forEach((f) => f())
}
/** For sync: change every lesson's entry at once. `onProgress` reports only what the user did. */
export function changeProgress<T>(f: (all: Map<string, LessonProgress>) => T): T {
  const m = new Map(Object.entries(read())), before = JSON.stringify(cache), out = f(m), next = Object.fromEntries(m)
  if (JSON.stringify(next) !== before) {
    cache = next
    try { localStorage.setItem(ACADEMY_KEY, JSON.stringify(cache)) } catch { /* as above */ }
    subs.forEach((s) => s())
  }
  return out
}
/** After a restored backup has replaced the stored value. */
export const rereadProgress = () => { cache = null; subs.forEach((f) => f()) }
const hooks = new Set<() => void>()
export function onProgress(f: () => void) { hooks.add(f); return () => { hooks.delete(f) } }
export const useAcademyProgress = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, read)
/** A video alone is not a lesson: it is finished once it was watched and its reading was read. */
export const lessonDone = (p?: LessonProgress) => !!(p?.done && p.read)
export const lessonStarted = (p?: LessonProgress) => !lessonDone(p) && (!!p?.done || !!p?.read || (p?.t ?? 0) > 5)
/** What to study: lessons already started, then the next new ones in order. */
export function upNext<T extends { id: string; load?: unknown }>(lessons: T[], progress: Record<string, LessonProgress>): T[] {
  const open = lessons.filter((l) => l.load && !lessonDone(progress[l.id])), started = (l: T) => lessonStarted(progress[l.id])
  return [...open.filter(started), ...open.filter((l) => !started(l))]
}
