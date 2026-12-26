import { useState } from 'react'
import type { LibraryDoc, PhdItem, PhdStatus } from '../../lib/types'
import { STATUS, withStatus } from '../../pages/phdUtil'
import { Segmented } from '../ui'

export function ItemForm({ initial, all, docs, onSave, onCancel, onDelete }: { initial: PhdItem; all: PhdItem[]; docs: LibraryDoc[]; onSave: (i: PhdItem) => void; onCancel: () => void; onDelete?: () => void }) {
  const [it, setIt] = useState(initial)
  const set = <K extends keyof PhdItem>(k: K, v: PhdItem[K]) => setIt({ ...it, [k]: v })
  const flip = (l: string[], id: string) => (l.includes(id) ? l.filter((d) => d !== id) : [...l, id])
  const phases = [...new Set(all.map((x) => x.phase))]
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!it.title.trim() || !it.start || !it.due) return; onSave({ ...it, title: it.title.trim(), phase: it.phase.trim() || 'General', due: it.kind === 'milestone' ? it.start : it.due < it.start ? it.start : it.due }) }}>
      <Segmented value={it.kind} onChange={(v) => set('kind', v)} options={[{ value: 'task', label: 'Task' }, { value: 'milestone', label: 'Milestone' }]} />
      <div><label className="label" htmlFor="phd-title">Title</label><input id="phd-title" className="input" value={it.title} onChange={(e) => set('title', e.target.value)} autoFocus required /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="phd-phase">Phase</label><input id="phd-phase" className="input" list="phases" value={it.phase} onChange={(e) => set('phase', e.target.value)} /><datalist id="phases">{phases.map((p) => <option key={p} value={p} />)}</datalist></div>
        <div><label className="label" htmlFor="phd-status">Status</label><select id="phd-status" className="input" value={it.status} onChange={(e) => setIt(withStatus(it, e.target.value as PhdStatus))}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="phd-start">{it.kind === 'milestone' ? 'Date' : 'Start'}</label><input id="phd-start" className="input" type="date" required value={it.start} onChange={(e) => set('start', e.target.value)} /></div>
        {it.kind === 'task' && <div><label className="label" htmlFor="phd-due">Due</label><input id="phd-due" className="input" type="date" required value={it.due} onChange={(e) => set('due', e.target.value)} /></div>}
      </div>
      {all.some((x) => x.id !== it.id) && <div>
        <div className="label">Starts after</div>
        <div className="flex max-h-28 flex-wrap gap-1.5 overflow-auto">{all.filter((x) => x.id !== it.id).map((x) => <button type="button" key={x.id} aria-pressed={it.dependsOn.includes(x.id)} onClick={() => set('dependsOn', flip(it.dependsOn, x.id))} className={`chip ${it.dependsOn.includes(x.id) ? 'border-indigo-400 text-white' : ''}`}>{x.title.slice(0, 40)}</button>)}</div>
      </div>}
      {docs.length > 0 && <div>
        <label className="label" htmlFor="phd-doc">Papers for this item</label>
        <select id="phd-doc" className="input" value="" onChange={(e) => e.target.value && set('docIds', flip(it.docIds ?? [], e.target.value))}><option value="">Link a paper from the Library…</option>{docs.filter((d) => !it.docIds?.includes(d.id)).map((d) => <option key={d.id} value={d.id}>{d.title.slice(0, 80)}</option>)}</select>
        <div className="mt-1.5 flex flex-wrap gap-1.5">{docs.filter((d) => it.docIds?.includes(d.id)).map((d) => <button type="button" key={d.id} className="chip border-indigo-400 text-white" onClick={() => set('docIds', flip(it.docIds ?? [], d.id))}>{d.title.slice(0, 50)} ×</button>)}</div>
      </div>}
      <div><label className="label" htmlFor="phd-notes">Notes</label><textarea id="phd-notes" className="input min-h-[80px]" value={it.description} onChange={(e) => set('description', e.target.value)} /></div>
      <div className="flex gap-2">{onDelete && <button type="button" className="btn-ghost mr-auto hover:text-rose-300" onClick={onDelete}>Delete</button>}<span className="flex-1" /><button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button><button className="btn-primary">Save</button></div>
    </form>
  )
}
