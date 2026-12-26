import { CalendarClock, FileText, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { minutesOn } from '../../lib/daily'
import type { LibraryDoc, PhdItem, PhdStatus } from '../../lib/types'
import { dueLabel, hours, showDay, STATUS } from '../../pages/phdUtil'
import { Modal } from '../Modal'
import { ItemForm } from './ItemForm'
import { ItemWork } from './ItemWork'
import type { Phd } from './usePhd'

/** One item: work on it straight away, or edit it. `open` is an item of the plan or a new one. */
export function ItemModal({ open, phd, docs, onClose, onOpen }: { open: PhdItem | null; phd: Phd; docs: LibraryDoc[]; onClose: () => void; onOpen: (i: PhdItem) => void }) {
  const live = open && phd.items.find((i) => i.id === open.id)
  const [edit, setEdit] = useState(false)
  useEffect(() => setEdit(false), [open?.id])
  const papers = docs.filter((d) => live?.docIds?.includes(d.id)), logs = live ? phd.journal.filter((j) => j.itemId === live.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : []
  const needs = live ? phd.items.filter((i) => live.dependsOn.includes(i.id)) : []
  return (
    <Modal open={!!open} onClose={onClose} title={!live ? 'New item' : live.kind === 'milestone' ? 'Milestone' : 'Task'}>
      {open && (!live || edit
        ? <ItemForm key={open.id} initial={live ?? open} all={phd.items} docs={docs} onCancel={() => (live ? setEdit(false) : onClose())}
            onSave={async (i) => { await phd.save(i); if (live) setEdit(false); else onClose() }}
            onDelete={live ? async () => { if (confirm(`Delete “${live.title}”?`)) { onClose(); await phd.remove(live.id) } } : undefined} />
        : <div className="space-y-4">
            <div>
              <div className="flex items-start gap-2"><h3 className="flex-1 text-lg font-bold leading-snug">{live.title}</h3><button className="btn-ghost shrink-0 px-2.5" onClick={() => setEdit(true)}><Pencil size={14} /> Edit</button></div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-400"><span className="chip" style={{ borderColor: phd.color(live) + '88' }}>{live.phase}</span><CalendarClock size={12} />{live.kind === 'task' && `${showDay(live.start)} to `}{showDay(live.due)}{live.status !== 'done' && <span className={dueLabel(live.due).includes('overdue') ? 'text-rose-300' : ''}>({dueLabel(live.due)})</span>}</div>
            </div>
            <div className="flex flex-wrap gap-1.5">{(Object.keys(STATUS) as PhdStatus[]).map((s) => <button key={s} aria-pressed={live.status === s} onClick={() => phd.setStatus(live, s)} className="chip px-3 py-1" style={live.status === s ? { borderColor: STATUS[s].color, background: STATUS[s].color + '33', color: 'rgb(var(--fg))' } : undefined}>{STATUS[s].label}</button>)}</div>
            <ItemWork item={live} phd={phd} all />
            {live.description && <p className="whitespace-pre-wrap rounded-xl bg-white/[.04] p-3 text-sm text-ink-200">{live.description}</p>}
            {needs.length > 0 && <div><div className="label">Starts after</div>{needs.map((n) => <button key={n.id} onClick={() => onOpen(n)} className="flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left text-sm hover:text-indigo-300"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: STATUS[n.status].color }} />{n.title}</button>)}</div>}
            {papers.length > 0 && <div><div className="label">Papers</div>{papers.map((d) => <Link key={d.id} to={d.filePath ? `/read/${d.id}` : `/library?edit=${d.id}`} className="flex items-center gap-2 py-1 text-sm hover:text-indigo-300"><FileText size={14} className="shrink-0" />{d.title}</Link>)}</div>}
            {logs.length > 0 && <div><div className="label">Journal{minutesOn(phd.journal, live) > 0 && ` · ${hours(minutesOn(phd.journal, live))}`}</div>{logs.slice(0, 8).map((j) => <div key={j.id} className="flex gap-3 py-1 text-sm"><span className="shrink-0 text-xs leading-5 text-ink-400">{showDay(j.date, { day: 'numeric', month: 'short' })}</span><span>{j.text}{j.minutes ? ` · ${hours(j.minutes)}` : ''}</span></div>)}</div>}
          </div>)}
    </Modal>
  )
}
