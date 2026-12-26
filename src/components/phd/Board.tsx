import { ArrowRight, Flag } from 'lucide-react'
import { useState } from 'react'
import type { PhdItem, PhdStatus } from '../../lib/types'
import { dueLabel, progressOf, STATUS, today } from '../../pages/phdUtil'
import { Bar } from '../ui'
import type { Phd } from './usePhd'

const NEXT: Partial<Record<PhdStatus, PhdStatus>> = { todo: 'in-progress', 'in-progress': 'done', blocked: 'in-progress' }

/** Drag a card to another column with the mouse, or use its arrow button. */
export function Board({ phd, onOpen }: { phd: Phd; onOpen: (i: PhdItem) => void }) {
  const [over, setOver] = useState<PhdStatus | null>(null)
  return (
    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:px-0">
      {(Object.keys(STATUS) as PhdStatus[]).map((s) => {
        const list = phd.items.filter((i) => i.status === s).sort((a, b) => (s === 'done' ? b.due.localeCompare(a.due) : a.due.localeCompare(b.due)))
        return (
          <section key={s} aria-label={STATUS[s].label} onDragOver={(e) => { e.preventDefault(); setOver(s) }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null) }}
            onDrop={(e) => { e.preventDefault(); setOver(null); const i = phd.items.find((x) => x.id === e.dataTransfer.getData('text/plain')); if (i && i.status !== s) void phd.setStatus(i, s) }}
            className={`w-[78vw] max-w-xs shrink-0 snap-center rounded-2xl border p-2 md:w-auto md:max-w-none ${over === s ? 'border-indigo-400 bg-indigo-500/10' : 'border-white/[.07] bg-white/[.02]'}`}>
            <h3 className="flex items-center gap-2 px-1 pb-2 text-sm font-bold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS[s].color }} />{STATUS[s].label}<span className="font-normal text-ink-400">{list.length}</span></h3>
            <div className="min-h-16 space-y-2">
              {list.map((i) => (
                <div key={i.id} draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', i.id); e.dataTransfer.effectAllowed = 'move' }} className="card card-hover cursor-grab p-3">
                  <button className="block w-full text-left text-sm font-semibold leading-snug" onClick={() => onOpen(i)}>{i.kind === 'milestone' && <Flag size={13} className="mr-1 inline text-amber-300" />}{i.title}</button>
                  <div className="mt-2 flex items-center gap-2 text-xs text-ink-400"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: phd.color(i) }} /><span className="min-w-0 flex-1 truncate">{i.phase}</span>
                    {s !== 'done' && <span className={`shrink-0 ${i.due < today() ? 'text-rose-300' : ''}`}>{dueLabel(i.due)}</span>}
                    {NEXT[s] && <button className="rounded-lg border border-white/10 p-1 hover:bg-white/10" onClick={() => phd.setStatus(i, NEXT[s]!)} aria-label={`Move “${i.title}” to ${STATUS[NEXT[s]!].label}`}><ArrowRight size={14} /></button>}</div>
                  {s !== 'done' && progressOf(i) > 0 && <Bar value={progressOf(i)} color={phd.color(i)} className="mt-2 h-1" />}
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
