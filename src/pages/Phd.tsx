import { CalendarClock, Flag, Plus, Search, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Board } from '../components/phd/Board'
import { Gantt } from '../components/phd/Gantt'
import { ItemModal } from '../components/phd/ItemModal'
import { ItemWork } from '../components/phd/ItemWork'
import { Journal } from '../components/phd/Journal'
import { Milestones } from '../components/phd/Milestones'
import { Overview } from '../components/phd/Overview'
import { usePhd } from '../components/phd/usePhd'
import { Empty, Segmented } from '../components/ui'
import { useFocus } from '../lib/focus'
import { nowIso, uid, useCollection } from '../lib/store'
import type { PhdItem, PhdStatus } from '../lib/types'
import { template } from './phdTemplate'
import { addDays, agenda, dueLabel, nextPhdItem, progressOf, showDay, STATUS, today } from './phdUtil'

type View = 'week' | 'board' | 'gantt' | 'milestones' | 'journal' | 'list'

export default function PhdPage() {
  const phd = usePhd(), docs = useCollection('docs'), daily = useCollection('daily'), { focus } = useFocus()
  const [params, setParams] = useSearchParams()
  const view = (params.get('view') ?? 'week') as View
  const setView = (v: View) => setParams({ view: v }, { replace: true })
  const [open, setOpen] = useState<PhdItem | null>(null)
  const [q, setQ] = useState(''), [phase, setPhase] = useState('')
  const { items } = phd
  const add = () => setOpen({ id: uid(), title: '', description: '', kind: 'task', phase: nextPhdItem(items)?.phase ?? 'Research', status: 'todo', start: today(), due: addDays(today(), 14), progress: 0, dependsOn: [], createdAt: nowIso(), updatedAt: nowIso() })
  useEffect(() => { if (params.get('add')) { add(); setParams({}, { replace: true }) } }, [params]) // eslint-disable-line react-hooks/exhaustive-deps
  const now = today(), a = agenda(items, now)
  const task = items.find((i) => i.id === focus?.itemId && i.status !== 'done') ?? [...items].filter((i) => i.status === 'in-progress').sort((x, y) => x.due.localeCompare(y.due))[0] ?? nextPhdItem(items)
  const line = (i: PhdItem) => (
    <button key={i.id} onClick={() => setOpen(i)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-white/[.05]">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: phd.color(i) }} />
      <span className="min-w-0 flex-1"><span className="block font-medium leading-snug">{i.kind === 'milestone' && <Flag size={13} className="mr-1 inline text-amber-300" />}{i.title}</span><span className="text-xs text-ink-400">{i.phase}{i.kind === 'task' && ` · ${progressOf(i)}%`}</span></span>
      <span className={`shrink-0 text-xs ${i.status !== 'done' && i.due < now ? 'text-rose-300' : 'text-ink-400'}`}>{i.status === 'done' ? 'done' : dueLabel(i.due)}</span>
    </button>
  )
  const all: [string, PhdItem[]][] = [['Late', a.overdue], ['Due in the next 7 days', a.dueSoon], ['In progress', a.active], ['Blocked', a.blocked], ['Can start now', a.canStart], ['Finished in the last 7 days', a.finished]]
  const groups = all.map(([t, l]) => [t, l.filter((i) => i.id !== task?.id)] as const)
  const list = items.filter((i) => (!phase || i.phase === phase) && (!q || `${i.title} ${i.description} ${i.steps?.map((s) => s.text).join(' ') ?? ''}`.toLowerCase().includes(q.toLowerCase()))).sort((x, y) => x.start.localeCompare(y.start))
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="h1">PhD tracker</h1>
        <button className="btn-primary" onClick={add}><Plus size={16} /> Add item</button>
      </div>
      {phd.loading ? <div className="card h-60 animate-pulse" /> : items.length === 0 ? (
        <Empty icon={<CalendarClock size={32} />} title="Your plan starts here">
          <p>Load a ready plan with phases, steps and milestones, then change it to match yours. Its dates start from today.</p>
          <button className="btn-primary mt-4" onClick={async () => { for (const t of template()) await phd.save(t) }}><Sparkles size={16} /> Start from a ready plan</button>
        </Empty>
      ) : <div className="card p-5"><Overview phd={phd} onMilestone={setOpen} /></div>}
      {(items.length > 0 || phd.journal.length > 0) && <>
        <Segmented value={view} onChange={setView} options={[{ value: 'week', label: 'This week' }, { value: 'board', label: 'Board' }, { value: 'gantt', label: 'Gantt' }, { value: 'milestones', label: 'Milestones' }, { value: 'journal', label: 'Journal' }, { value: 'list', label: `All (${items.length})` }]} />
        {view === 'board' ? <Board phd={phd} onOpen={setOpen} />
          : view === 'gantt' ? <Gantt phd={phd} onOpen={setOpen} />
          : view === 'milestones' ? <Milestones phd={phd} onOpen={setOpen} />
          : view === 'journal' ? <Journal phd={phd} daily={daily.items} onOpen={setOpen} />
          : view === 'list' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <label className="flex min-w-0 flex-1 basis-52 items-center gap-2 rounded-xl border border-white/10 bg-ink-950/60 px-3"><Search size={16} className="shrink-0 text-ink-400" /><input className="w-full bg-transparent py-2 text-sm outline-none" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks, steps and notes" /></label>
                <select className="input w-auto" value={phase} onChange={(e) => setPhase(e.target.value)} aria-label="Phase"><option value="">All phases</option>{[...phd.colors.keys()].map((p) => <option key={p}>{p}</option>)}</select>
              </div>
              <div className="card divide-y divide-white/[.05] px-2">
                {list.map((i) => (
                  <div key={i.id} className="flex flex-wrap items-center gap-2 py-2.5">
                    <button className="min-w-0 flex-1 basis-56 text-left" onClick={() => setOpen(i)}><span className="block px-1 text-sm font-medium hover:text-indigo-300">{i.kind === 'milestone' ? '◆ ' : ''}{i.title}</span><span className="px-1 text-xs text-ink-400">{i.phase} · {i.kind === 'task' && `${showDay(i.start)} to `}{showDay(i.due)}</span></button>
                    <select className="input w-auto py-1 text-xs" aria-label={`Status of ${i.title}`} value={i.status} onChange={(e) => phd.setStatus(i, e.target.value as PhdStatus)}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
                  </div>
                ))}
                {list.length === 0 && <p className="p-4 text-sm text-ink-400">Nothing matches.</p>}
              </div>
            </div>
          ) : (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {task && <section className="card p-5"><button className="mb-3 block w-full text-left" onClick={() => setOpen(task)}><span className="text-xs text-ink-400">Work on this first · {task.phase} · {dueLabel(task.due)}</span><span className="block text-lg font-bold leading-snug hover:text-indigo-300">{task.title}</span></button><ItemWork key={task.id} item={task} phd={phd} /></section>}
              <section className="card space-y-4 p-4">
                {groups.filter(([, l]) => l.length).map(([t, l]) => <div key={t}><h3 className={`px-2 text-xs font-semibold ${t === 'Late' ? 'text-rose-300' : 'text-ink-400'}`}>{t}</h3>{l.map(line)}</div>)}
                {groups.every(([, l]) => !l.length) && <p className="p-2 text-sm text-ink-400">Nothing else is due, and nothing else can start this week.</p>}
              </section>
            </div>
          )}
      </>}
      <ItemModal open={open} phd={phd} docs={docs.items} onClose={() => setOpen(null)} onOpen={setOpen} />
    </div>
  )
}
