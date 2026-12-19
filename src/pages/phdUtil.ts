import type { PhdItem } from '../lib/types'

/** The next actionable item: not done, all dependencies done, earliest due date (milestones win ties). */
export function nextPhdItem(items: PhdItem[]) {
  const done = new Set(items.filter((i) => i.status === 'done').map((i) => i.id))
  return items
    .filter((i) => i.status !== 'done' && i.dependsOn.every((d) => done.has(d)))
    .sort((a, b) => a.due.localeCompare(b.due) || (a.kind === 'milestone' ? -1 : 1))[0]
}

export const daysBetween = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000)
export const today = () => new Date().toISOString().slice(0, 10)
export const addDays = (d: string, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10) }
