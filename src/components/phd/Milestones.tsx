import { Check, Flag } from 'lucide-react'
import type { PhdItem } from '../../lib/types'
import { before, daysBetween, progressOfAll, showDay, today } from '../../pages/phdUtil'
import { Bar } from '../ui'
import type { Phd } from './usePhd'

/** The road to the thesis: for each milestone the days left, how ready the work before it is, and its checklist. */
export function Milestones({ phd, onOpen }: { phd: Phd; onOpen: (i: PhdItem) => void }) {
  const list = phd.items.filter((i) => i.kind === 'milestone').sort((a, b) => a.due.localeCompare(b.due)), current = list.find((m) => m.status !== 'done')
  if (!list.length) return <div className="card p-6 text-sm text-ink-400">No milestones yet. Add an item and choose “Milestone”: a paper submitted, an exam passed, a chapter accepted.</div>
  return (
    <ol className="relative ml-4 space-y-4 border-l-2 border-white/10 pl-7">
      {list.map((m) => {
        const done = m.status === 'done', d = daysBetween(today(), m.due), needs = before(phd.items, m.id), open = needs.filter((n) => n.status !== 'done'), ready = needs.length ? Math.round(progressOfAll(needs)) : null
        return (
          <li key={m.id} className={`card relative p-4 ${m === current ? 'border-amber-400/50' : ''}`}>
            <span className={`absolute -left-[42px] top-5 grid h-7 w-7 place-items-center rounded-full ${done ? 'bg-emerald-500 text-black' : m === current ? 'bg-amber-400 text-black' : 'border-2 border-white/20 bg-ink-900 text-ink-400'}`}>{done ? <Check size={16} strokeWidth={3} /> : <Flag size={13} />}</span>
            <div className="flex flex-wrap items-start gap-x-4 gap-y-1">
              <button className="min-w-0 flex-1 basis-52 text-left" onClick={() => onOpen(m)}><span className="block font-bold leading-snug hover:text-indigo-300">{m.title}</span><span className="text-xs text-ink-400">{showDay(m.due)} · {m.phase}</span></button>
              <span className={`text-2xl font-bold ${done ? 'text-emerald-300' : d < 0 ? 'text-rose-300' : ''}`}>{done ? 'Done' : d < 0 ? `${-d} days late` : d === 0 ? 'Today' : `${d} days`}</span>
            </div>
            {!done && ready !== null && <div className="mt-3"><div className="mb-1 text-xs text-ink-400">Work before it: {ready}%{open.length > 0 && `, ${open.length} item${open.length > 1 ? 's' : ''} open`}</div><Bar value={ready} color={phd.color(m)} />
              <div className="mt-2 flex flex-wrap gap-1.5">{open.slice(0, 4).map((n) => <button key={n.id} className="chip hover:border-indigo-400" onClick={() => onOpen(n)}><span className="max-w-[15rem] truncate">{n.title}</span></button>)}</div></div>}
            {!done && !!m.steps?.length && <div className="mt-3 grid gap-1 sm:grid-cols-2">{m.steps.map((s) => (
              <button key={s.id} role="checkbox" aria-checked={s.done} onClick={() => phd.toggleStep(m, s.id)} className="flex items-center gap-2 rounded-lg px-1 py-1 text-left text-sm hover:bg-white/[.05]"><span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${s.done ? 'border-emerald-400 bg-emerald-500 text-black' : 'border-white/30'}`}>{s.done && <Check size={14} strokeWidth={3} />}</span><span className={s.done ? 'text-ink-400 line-through' : ''}>{s.text}</span></button>
            ))}</div>}
          </li>
        )
      })}
    </ol>
  )
}
