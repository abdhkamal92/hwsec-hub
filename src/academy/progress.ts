import { useSyncExternalStore } from 'react'

/** Per-lesson progress, kept on the device (included in the full backup). */
export const ACADEMY_KEY = 'hwsec.academy'
export interface LessonProgress { t: number; done?: boolean; quiz?: number } // seconds reached, watched to the end, best quiz score 0..1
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
}
export const useAcademyProgress = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, read)
