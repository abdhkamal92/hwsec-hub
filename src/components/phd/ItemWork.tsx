import { Check, Pause, Play, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useFocus } from '../../lib/focus'
import type { PhdItem } from '../../lib/types'
import { hours, progressOf } from '../../pages/phdUtil'
import { Bar } from '../ui'
import type { Phd } from './usePhd'

/** Tick, time and write down work on one item. Used on Home, in the tracker and in the item's own window. */
export function ItemWork({ item, phd, all = false }: { item: PhdItem; phd: Phd; all?: boolean }) {
  const { focus, clock } = useFocus()
  const [step, setStep] = useState(''), [note, setNote] = useState(''), [said, setSaid] = useState('')
  const steps = item.steps ?? [], open = steps.filter((s) => !s.done), done = item.status === 'done'
  const shown = all ? steps : [...steps.filter((s) => s.done).slice(-1), ...open.slice(0, 3)]
  const mine = focus?.itemId === item.id
  const stop = async () => { const m = await phd.stop(); setSaid(m > 0 ? `${hours(m)} saved in the journal.` : 'Under a minute, so nothing was saved.') }
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3"><Bar value={progressOf(item)} color={phd.color(item)} className="h-2 flex-1" /><span className="font-mono text-xs text-ink-300">{progressOf(item)}%{steps.length > 0 && ` · ${steps.length - open.length} of ${steps.length} steps`}</span></div>
      {shown.length > 0 && (
        <ul className="space-y-1">
          {shown.map((s) => (
            <li key={s.id} className="group flex items-center gap-1">
              <button role="checkbox" aria-checked={s.done} onClick={() => phd.toggleStep(item, s.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-white/[.05]">
                <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${s.done ? 'border-emerald-400 bg-emerald-500 text-black' : 'border-white/30'}`}>{s.done && <Check size={14} strokeWidth={3} />}</span>
                <span className={s.done ? 'text-ink-400 line-through' : ''}>{s.text}</span>
              </button>
              {all && <button className="p-1.5 text-ink-500 hover:text-rose-300" onClick={() => phd.removeStep(item, s.id)} aria-label={`Delete step ${s.text}`}><Trash2 size={14} /></button>}
            </li>
          ))}
          {!all && open.length > 3 && <li className="px-2 text-xs text-ink-400">and {open.length - 3} more</li>}
        </ul>
      )}
      {(all || !steps.length) && !done && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (step.trim()) { void phd.addStep(item, step.trim()); setStep('') } }}>
          <input className="input py-1.5" value={step} onChange={(e) => setStep(e.target.value)} placeholder={steps.length ? 'Add a step' : 'What is the first small step?'} aria-label="New step" />
          <button className="btn-ghost shrink-0 px-2.5" disabled={!step.trim()} aria-label="Add step"><Plus size={16} /></button>
        </form>
      )}
      {!steps.length && item.kind === 'task' && !done && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-400">Progress {[0, 25, 50, 75, 90].map((p) => <button key={p} onClick={() => phd.save({ ...item, progress: p, status: p > 0 && item.status === 'todo' ? 'in-progress' : item.status })} className={`chip ${item.progress === p ? 'border-indigo-400 text-white' : ''}`}>{p}%</button>)}</div>
      )}
      <div className="flex flex-wrap gap-2">
        {!done && (mine
          ? <button className="btn bg-amber-500 text-black" onClick={stop}><Pause size={15} /> Stop <span className="font-mono">{clock}</span></button>
          : <button className="btn-ghost" onClick={() => { setSaid(''); void phd.start(item) }}><Play size={15} /> Start working</button>)}
        {done ? <button className="btn-ghost" onClick={() => phd.setStatus(item, 'in-progress')}>Reopen</button>
          : <button className={!open.length && steps.length ? 'btn-primary' : 'btn-ghost'} onClick={async () => { if (mine) await phd.stop(); await phd.setStatus(item, 'done') }}><Check size={15} /> Mark done</button>}
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (note.trim()) { void phd.log({ text: note.trim(), itemId: item.id }); setNote(''); setSaid('Saved in the journal.') } }}>
        <input className="input py-1.5" value={note} onChange={(e) => { setNote(e.target.value); setSaid('') }} placeholder="What did you do or find out?" aria-label="Journal note" />
        <button className="btn-ghost shrink-0" disabled={!note.trim()}>Save</button>
      </form>
      {said && <p className="text-xs text-emerald-300" role="status">{said}</p>}
    </div>
  )
}
