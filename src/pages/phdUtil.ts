import type { DailyRecord, LogEntry, PhdItem, PhdStatus } from '../lib/types'

/** The next actionable item: not done, all dependencies done, earliest due date (milestones win ties). */
export function nextPhdItem(items: PhdItem[]) {
  const done = new Set(items.filter((i) => i.status === 'done').map((i) => i.id))
  return items
    .filter((i) => i.status !== 'done' && i.dependsOn.every((d) => done.has(d) || !items.some((x) => x.id === d)))
    .sort((a, b) => a.due.localeCompare(b.due) || (a.kind === 'milestone' ? -1 : 1))[0]
}

// Dates are plain yyyy-mm-dd strings. "Today" is the user's own day; the arithmetic is done in UTC, where every day has 24 hours.
const pad = (n: number) => String(n).padStart(2, '0')
export const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => localDay(new Date())
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
export const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10)
export const showDay = (d: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(d).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o })
export const dueLabel = (due: string, now = today()) => {
  const d = daysBetween(now, due), n = Math.abs(d), days = `${n} day${n === 1 ? '' : 's'}`
  return d < 0 ? `${days} overdue` : d === 0 ? 'due today' : d === 1 ? 'due tomorrow' : `in ${days}`
}

export const STATUS: Record<PhdStatus, { label: string; color: string }> = {
  todo: { label: 'To do', color: '#94a3b8' }, 'in-progress': { label: 'In progress', color: '#f59e0b' }, blocked: { label: 'Blocked', color: '#ef4444' }, done: { label: 'Done', color: '#22c55e' },
}
const PHASE_COLORS = ['#ffc78f', '#3b82f6', '#22c55e', '#ec4899', '#a855f7', '#f59e0b', '#14b8a6', '#ef4444']
/** Phases in the order the plan reaches them, each with a colour. */
export function phasesOf(items: PhdItem[]) {
  const names = [...new Set([...items].sort((a, b) => a.start.localeCompare(b.start)).map((i) => i.phase))]
  return new Map(names.map((n, k) => [n, PHASE_COLORS[k % PHASE_COLORS.length]]))
}

export const progressOf = (i: PhdItem) => (i.status === 'done' ? 100 : i.progress)
const fromSteps = (i: PhdItem) => (i.steps?.length ? Math.round((i.steps.filter((s) => s.done).length / i.steps.length) * 100) : null)
export function withStatus(i: PhdItem, status: PhdStatus, now = today()): PhdItem {
  if (status === 'done') return { ...i, status, progress: 100, doneAt: i.doneAt ?? now }
  // reopened: its 100 % came from being done
  const progress = fromSteps(i) ?? (i.status === 'done' ? (status === 'todo' ? 0 : 90) : i.progress)
  return { ...i, status, progress, doneAt: undefined }
}
/** New steps set the progress, and the first finished one starts the task. */
export function withSteps(i: PhdItem, steps: PhdItem['steps']): PhdItem {
  const n = { ...i, steps }, p = fromSteps(n)
  if (p === null || i.status === 'done') return n
  return { ...n, progress: p, status: p > 0 && i.status === 'todo' ? 'in-progress' : i.status }
}

/** Longer tasks count for more. Milestones are moments, not work: they count only in a plan that has nothing else. */
function weigh(items: PhdItem[]) {
  const tasks = items.filter((i) => i.kind === 'task')
  return (tasks.length ? tasks : items).map((i) => ({ i, w: i.kind === 'task' ? Math.max(1, daysBetween(i.start, i.due)) : 1 }))
}
export function progressOfAll(items: PhdItem[]) {
  const all = weigh(items), sum = all.reduce((a, x) => a + x.w, 0)
  return sum ? all.reduce((a, x) => a + x.w * progressOf(x.i), 0) / sum : 0
}
/** Where the plan's own dates say the work should be today, assuming each task advances evenly. */
export function expectedProgress(items: PhdItem[], now = today()) {
  const all = weigh(items), sum = all.reduce((a, x) => a + x.w, 0)
  const share = (i: PhdItem) => (now >= i.due ? 1 : now <= i.start ? 0 : daysBetween(i.start, now) / Math.max(1, daysBetween(i.start, i.due)))
  return sum ? all.reduce((a, x) => a + x.w * share(x.i) * 100, 0) / sum : 0
}

/** Everything that must happen before an item, directly or not. Safe with circular links. */
export function before(items: PhdItem[], id: string): PhdItem[] {
  const by = new Map(items.map((i) => [i.id, i])), seen = new Set<string>([id])
  const walk = (x: string) => by.get(x)?.dependsOn.forEach((d) => { if (by.has(d) && !seen.has(d)) { seen.add(d); walk(d) } })
  walk(id); seen.delete(id)
  return items.filter((i) => seen.has(i.id))
}
/** Everything that waits for an item, directly or not. */
export const after = (items: PhdItem[], id: string) => items.filter((i) => i.id !== id && before(items, i.id).some((b) => b.id === id))

export const nextMilestone = (items: PhdItem[]) => items.filter((i) => i.kind === 'milestone' && i.status !== 'done').sort((a, b) => a.due.localeCompare(b.due))[0]

export function agenda(items: PhdItem[], now = today()) {
  const open = items.filter((i) => i.status !== 'done').sort((a, b) => a.due.localeCompare(b.due)), week = addDays(now, 7), used = new Set<string>()
  const take = (f: (i: PhdItem) => boolean) => open.filter((i) => !used.has(i.id) && f(i) && !!used.add(i.id))
  const done = new Set(items.filter((i) => i.status === 'done').map((i) => i.id)), ids = new Set(items.map((i) => i.id))
  return {
    overdue: take((i) => i.due < now),
    dueSoon: take((i) => i.due <= week),
    active: take((i) => i.status === 'in-progress'),
    blocked: take((i) => i.status === 'blocked'),
    canStart: take((i) => i.start <= week && i.dependsOn.every((d) => done.has(d) || !ids.has(d))),
    finished: items.filter((i) => i.status === 'done' && i.doneAt && i.doneAt > addDays(now, -7) && i.doneAt <= now),
  }
}

/** Days with a finished daily check, a journal entry, or a finished lesson of a followed course. */
export const activeDays = (daily: DailyRecord[], journal: LogEntry[], courses: { done: Record<string, string> }[] = []) => new Set([...daily.filter((d) => d.doneAt).map((d) => d.id), ...journal.map((j) => j.date), ...courses.flatMap((c) => Object.values(c.done))])
/** Days in a row up to today. A day that is not over yet does not break the row. */
export function streak(days: Set<string>, now = today()) {
  let n = 0
  for (let d = days.has(now) ? now : addDays(now, -1); days.has(d); d = addDays(d, -1)) n++
  return n
}

export const hours = (min: number) => (min < 60 ? `${min} min` : `${Math.round(min / 6) / 10} h`)
/** The last seven days as text to paste into a mail to the supervisor. */
export function weekReport(items: PhdItem[], journal: LogEntry[], now = today()) {
  const from = addDays(now, -6), a = agenda(items, now), log = journal.filter((j) => j.date >= from && j.date <= now).sort((x, y) => x.date.localeCompare(y.date))
  const name = (id?: string) => items.find((i) => i.id === id)?.title
  const part = (title: string, lines: string[]) => (lines.length ? `${title}\n${lines.map((l) => `- ${l}`).join('\n')}\n` : '')
  const entry = (j: LogEntry) => { const t = name(j.itemId); return `${j.text}${t && t !== j.text ? ` (${t})` : ''}` }
  const min = log.reduce((s, j) => s + (j.minutes ?? 0), 0), m = nextMilestone(items)
  return [
    `PhD progress, ${showDay(from)} to ${showDay(now)}`,
    `Overall ${Math.round(progressOfAll(items))}% (the plan's dates expect ${Math.round(expectedProgress(items, now))}%).${min ? ` Logged work: ${hours(min)}.` : ''}\n`,
    part('Finished', a.finished.map((i) => i.title)),
    part('Work done', log.filter((j) => j.kind === 'work').map(entry)),
    part('Decisions and meetings', log.filter((j) => j.kind === 'decision' || j.kind === 'meeting').map(entry)),
    part('Ideas', log.filter((j) => j.kind === 'idea').map(entry)),
    part('Problems', [...log.filter((j) => j.kind === 'blocker').map(entry), ...items.filter((i) => i.status === 'blocked').map((i) => `Blocked: ${i.title}`)]),
    part('Late', a.overdue.map((i) => `${i.title} (${dueLabel(i.due, now)})`)),
    part('In progress', items.filter((i) => i.status === 'in-progress').map((i) => `${i.title}: ${i.progress}%, due ${showDay(i.due)}`)),
    m ? `Next milestone: ${m.title}, ${showDay(m.due)}` : '',
  ].filter(Boolean).join('\n')
}
