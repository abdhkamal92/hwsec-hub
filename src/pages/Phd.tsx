import { motion } from 'framer-motion'
import { CalendarClock, Flag, Pencil, Plus, Sparkles, Target, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Modal } from '../components/Modal'
import { Empty, Segmented, Slider, Stat } from '../components/ui'
import { nowIso, uid, useCollection } from '../lib/store'
import type { PhdItem, PhdStatus } from '../lib/types'
import { addDays, daysBetween, nextPhdItem, today } from './phdUtil'

const STATUS: Record<PhdStatus, { label: string; color: string }> = {
  todo: { label: 'To do', color: '#94a3b8' }, 'in-progress': { label: 'In progress', color: '#f59e0b' }, done: { label: 'Done', color: '#22c55e' }, blocked: { label: 'Blocked', color: '#ef4444' },
}
const PHASE_COLORS = ['#d6954d', '#c6aa55', '#c4683c', '#f59e0b', '#ec4899', '#3b82f6', '#22c55e', '#ef4444']

/** Editable starter plan with dates relative to today. It is a template, not your real schedule. */
function template(): PhdItem[] {
  const t = today()
  const mk = (title: string, phase: string, s: number, e: number, kind: 'task' | 'milestone' = 'task', deps: string[] = []): PhdItem => ({ id: uid(), title, description: '', kind, phase, status: 'todo', start: addDays(t, s), due: addDays(t, e), progress: 0, dependsOn: deps, createdAt: nowIso(), updatedAt: nowIso() })
  const a = mk('Systematic literature review: PUF-based IoT authentication', 'Literature', 0, 90)
  const b = mk('Reproduce PUFchain baseline', 'Reproduction', 30, 150, 'task', [a.id])
  const c = mk('Threat model + protocol design (ProVerif/Tamarin)', 'Design', 120, 240, 'task', [a.id])
  const d = mk('Survey paper submitted', 'Publication', 100, 100, 'milestone', [a.id])
  const e = mk('FPGA PUF characterisation with error bars (Basys 3)', 'Experiments', 150, 300, 'task', [b.id])
  const f = mk('Modelling-attack evaluation of chosen PUF', 'Experiments', 240, 330, 'task', [e.id])
  const g = mk('Conference paper (e.g. HOST/CHES-style venue)', 'Publication', 330, 330, 'milestone', [c.id, f.id])
  const h = mk('Thesis chapters drafting', 'Writing', 300, 540, 'task', [g.id])
  const i = mk('Thesis submission', 'Writing', 600, 600, 'milestone', [h.id])
  return [a, b, c, d, e, f, g, h, i]
}

function ItemForm({ initial, all, onSave, onCancel }: { initial: PhdItem; all: PhdItem[]; onSave: (i: PhdItem) => void; onCancel: () => void }) {
  const [it, setIt] = useState(initial)
  const set = <K extends keyof PhdItem>(k: K, v: PhdItem[K]) => setIt({ ...it, [k]: v })
  const phases = [...new Set(all.map((x) => x.phase))]
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!it.title.trim()) return; onSave({ ...it, due: it.kind === 'milestone' ? it.start : it.due < it.start ? it.start : it.due, updatedAt: nowIso() }) }}>
      <Segmented value={it.kind} onChange={(v) => set('kind', v)} options={[{ value: 'task', label: 'Task' }, { value: 'milestone', label: 'Milestone' }]} />
      <div><label className="label">Title</label><input className="input" value={it.title} onChange={(e) => set('title', e.target.value)} autoFocus /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">Phase / work package</label><input className="input" list="phases" value={it.phase} onChange={(e) => set('phase', e.target.value)} /><datalist id="phases">{phases.map((p) => <option key={p} value={p} />)}</datalist></div>
        <div><label className="label">Status</label><select className="input" value={it.status} onChange={(e) => set('status', e.target.value as PhdStatus)}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">{it.kind === 'milestone' ? 'Date' : 'Start'}</label><input className="input" type="date" value={it.start} onChange={(e) => set('start', e.target.value)} /></div>
        {it.kind === 'task' && <div><label className="label">Due</label><input className="input" type="date" value={it.due} onChange={(e) => set('due', e.target.value)} /></div>}
      </div>
      {it.kind === 'task' && <Slider label="Progress" value={it.progress} min={0} max={100} step={5} onChange={(v) => set('progress', v)} fmt={(v) => `${v}%`} />}
      <div>
        <label className="label">Depends on</label>
        <div className="flex max-h-28 flex-wrap gap-1.5 overflow-auto">{all.filter((x) => x.id !== it.id).map((x) => <button type="button" key={x.id} onClick={() => set('dependsOn', it.dependsOn.includes(x.id) ? it.dependsOn.filter((d) => d !== x.id) : [...it.dependsOn, x.id])} className={`chip ${it.dependsOn.includes(x.id) ? 'border-indigo-400 text-white' : ''}`}>{x.title.slice(0, 40)}</button>)}</div>
      </div>
      <div><label className="label">Notes</label><textarea className="input min-h-[80px]" value={it.description} onChange={(e) => set('description', e.target.value)} /></div>
      <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button><button className="btn-primary">Save</button></div>
    </form>
  )
}

function Gantt({ items, onEdit }: { items: PhdItem[]; onEdit: (i: PhdItem) => void }) {
  const sorted = [...items].sort((a, b) => a.phase.localeCompare(b.phase) || a.start.localeCompare(b.start))
  const min = sorted.reduce((m, i) => (i.start < m ? i.start : m), today())
  const max = sorted.reduce((m, i) => (i.due > m ? i.due : m), addDays(today(), 30))
  const startD = new Date(min); startD.setDate(1)
  const s0 = startD.toISOString().slice(0, 10)
  const span = Math.max(30, daysBetween(s0, max) + 30)
  const W = Math.max(720, span * 2.2), ROW = 34, LEFT = 0, H = sorted.length * ROW + 40
  const x = (d: string) => LEFT + (daysBetween(s0, d) / span) * W
  const months: string[] = []
  for (let d = new Date(s0); d.toISOString().slice(0, 10) <= addDays(s0, span); d.setMonth(d.getMonth() + 1)) months.push(d.toISOString().slice(0, 10))
  const phases = [...new Set(sorted.map((i) => i.phase))]
  const idx = new Map(sorted.map((i, k) => [i.id, k]))
  return (
    <div className="card grid grid-cols-[minmax(140px,220px)_1fr] overflow-hidden">
      <div className="border-r border-white/[.06]">
        <div className="h-10 border-b border-white/[.06]" />
        {sorted.map((i) => (
          <button key={i.id} onClick={() => onEdit(i)} className="flex h-[34px] w-full items-center gap-2 truncate px-3 text-left text-xs hover:bg-white/[.03]">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: PHASE_COLORS[phases.indexOf(i.phase) % PHASE_COLORS.length] }} />
            <span className="truncate">{i.kind === 'milestone' ? '◆ ' : ''}{i.title}</span>
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <svg width={W} height={H}>
          {months.map((m) => (
            <g key={m}>
              <line x1={x(m)} x2={x(m)} y1={0} y2={H} stroke="currentColor" className="text-white/[.06]" />
              <text x={x(m) + 4} y={24} fontSize="10" className="fill-ink-400">{new Date(m).toLocaleDateString('en', { month: 'short', year: '2-digit' })}</text>
            </g>
          ))}
          {sorted.flatMap((i) => i.dependsOn.filter((d) => idx.has(d)).map((d) => {
            const from = sorted[idx.get(d)!], y1 = 40 + idx.get(d)! * ROW + ROW / 2, y2 = 40 + idx.get(i.id)! * ROW + ROW / 2
            const x1 = x(from.due), x2 = x(i.start)
            return <path key={d + i.id} d={`M${x1} ${y1} C ${x1 + 20} ${y1}, ${x2 - 20} ${y2}, ${x2} ${y2}`} fill="none" stroke="#e6b273" strokeOpacity={0.45} strokeDasharray="3 3" />
          }))}
          {sorted.map((i, k) => {
            const y = 40 + k * ROW, col = PHASE_COLORS[phases.indexOf(i.phase) % PHASE_COLORS.length]
            if (i.kind === 'milestone') return (
              <g key={i.id} onClick={() => onEdit(i)} className="cursor-pointer">
                <motion.rect initial={{ scale: 0 }} animate={{ scale: 1 }} x={x(i.start) - 8} y={y + 9} width={16} height={16} transform={`rotate(45 ${x(i.start)} ${y + 17})`} fill={i.status === 'done' ? '#22c55e' : '#fbbf24'} />
              </g>
            )
            const w = Math.max(6, x(i.due) - x(i.start))
            return (
              <g key={i.id} onClick={() => onEdit(i)} className="cursor-pointer">
                <motion.rect initial={{ width: 0 }} animate={{ width: w }} x={x(i.start)} y={y + 8} height={18} rx={6} fill={col} fillOpacity={0.25} stroke={col} />
                <rect x={x(i.start)} y={y + 8} width={(w * i.progress) / 100} height={18} rx={6} fill={col} fillOpacity={0.75} />
                {i.status === 'blocked' && <text x={x(i.start) + w + 4} y={y + 21} fontSize="10" fill="#ef4444">blocked</text>}
              </g>
            )
          })}
          <line x1={x(today())} x2={x(today())} y1={30} y2={H} stroke="#ef4444" strokeWidth={1.5} />
          <text x={x(today()) + 3} y={38} fontSize="10" fill="#ef4444">today</text>
        </svg>
      </div>
    </div>
  )
}

export default function PhdPage() {
  const phd = useCollection('phd')
  const [view, setView] = useState<'gantt' | 'timeline' | 'milestones' | 'list'>('gantt')
  const [editing, setEditing] = useState<PhdItem | null>(null)
  const items = phd.items
  const next = nextPhdItem(items)
  const blank = (): PhdItem => ({ id: uid(), title: '', description: '', kind: 'task', phase: items[0]?.phase ?? 'Research', status: 'todo', start: today(), due: addDays(today(), 30), progress: 0, dependsOn: [], createdAt: nowIso(), updatedAt: nowIso() })
  const done = items.filter((i) => i.status === 'done').length
  const overdue = items.filter((i) => i.status !== 'done' && i.due < today()).length
  const milestones = useMemo(() => items.filter((i) => i.kind === 'milestone').sort((a, b) => a.start.localeCompare(b.start)), [items])
  const timeline = useMemo(() => [...items].sort((a, b) => a.start.localeCompare(b.start)), [items])
  const del = async (i: PhdItem) => { if (confirm(`Delete “${i.title}”?`)) await phd.remove(i.id) }
  const seed = async () => { for (const t of template()) await phd.upsert(t) }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><div className="eyebrow">PhD progress</div><h1 className="h1 mt-1">Plan, track, deliver</h1></div>
        <div className="flex gap-2">
          {items.length === 0 && <button className="btn-ghost" onClick={seed}><Sparkles size={16} /> Load editable template</button>}
          <button className="btn-primary" onClick={() => setEditing(blank())}><Plus size={16} /> Add item</button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Overall" value={items.length ? `${Math.round((items.reduce((a, i) => a + (i.status === 'done' ? 100 : i.progress), 0) / items.length))}%` : '—'} sub={`${done}/${items.length} done`} />
        <Stat label="In progress" value={items.filter((i) => i.status === 'in-progress').length} tone="warn" />
        <Stat label="Overdue" value={overdue} tone={overdue ? 'bad' : 'good'} />
        <Stat label="Next milestone" value={milestones.find((m) => m.status !== 'done') ? `${daysBetween(today(), milestones.find((m) => m.status !== 'done')!.start)} d` : '—'} sub={milestones.find((m) => m.status !== 'done')?.title.slice(0, 30)} tone="info" />
      </div>
      {next && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card flex flex-wrap items-center gap-4 border-teal-400/30 bg-gradient-to-r from-teal-500/10 to-transparent p-4">
          <Target className="text-teal-300" />
          <div className="min-w-0 flex-1"><div className="text-xs font-semibold uppercase tracking-wider text-teal-300">Next item</div><div className="font-semibold">{next.title}</div><div className="text-xs text-ink-400">{next.phase} · due {next.due} ({daysBetween(today(), next.due)} days)</div></div>
          <button className="btn-ghost" onClick={() => phd.upsert({ ...next, status: 'in-progress', updatedAt: nowIso() })} disabled={next.status === 'in-progress'}>Start</button>
          <button className="btn-primary" onClick={() => phd.upsert({ ...next, status: 'done', progress: 100, updatedAt: nowIso() })}>Mark done</button>
        </motion.div>
      )}
      <Segmented value={view} onChange={setView} options={[{ value: 'gantt', label: 'Gantt' }, { value: 'timeline', label: 'Timeline' }, { value: 'milestones', label: 'Milestones' }, { value: 'list', label: 'List' }]} />
      {items.length === 0 ? (
        <Empty icon={<CalendarClock size={32} />} title="No items yet">Add your tasks and milestones, or load the template (relative dates, fully editable) and adapt it to your real plan.</Empty>
      ) : view === 'gantt' ? <Gantt items={items} onEdit={setEditing} />
        : view === 'timeline' ? (
          <div className="relative ml-3 border-l border-white/10 pl-6">
            {timeline.map((i, k) => (
              <motion.div key={i.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.03 }} className="relative mb-5">
                <span className="absolute -left-[33px] top-1 grid h-4 w-4 place-items-center rounded-full border-2" style={{ borderColor: STATUS[i.status].color, background: i.status === 'done' ? STATUS[i.status].color : 'rgb(var(--ink-950))' }} />
                <div className="font-mono text-xs text-ink-400">{i.start}{i.kind === 'task' ? ` → ${i.due}` : ''}</div>
                <button onClick={() => setEditing(i)} className="text-left font-semibold hover:text-indigo-300">{i.kind === 'milestone' && <Flag size={14} className="mr-1 inline text-amber-300" />}{i.title}</button>
                <div className="text-xs text-ink-400">{i.phase} · <span style={{ color: STATUS[i.status].color }}>{STATUS[i.status].label}</span>{i.kind === 'task' ? ` · ${i.progress}%` : ''}</div>
              </motion.div>
            ))}
          </div>
        ) : view === 'milestones' ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {milestones.map((m) => {
              const d = daysBetween(today(), m.start)
              return (
                <button key={m.id} onClick={() => setEditing(m)} className="card card-hover p-5 text-left">
                  <Flag className={m.status === 'done' ? 'text-emerald-300' : 'text-amber-300'} />
                  <div className="mt-2 font-semibold">{m.title}</div>
                  <div className="text-sm text-ink-400">{m.start} · {m.phase}</div>
                  <div className={`mt-3 text-3xl font-bold ${m.status === 'done' ? 'text-emerald-300' : d < 0 ? 'text-rose-300' : 'text-white'}`}>{m.status === 'done' ? 'Done' : d < 0 ? `${-d} d late` : `${d} days`}</div>
                </button>
              )
            })}
            {milestones.length === 0 && <div className="text-ink-400">No milestones yet.</div>}
          </div>
        ) : (
          <div className="card divide-y divide-white/[.05]">
            {timeline.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center gap-3 p-3">
                <span className="chip" style={{ color: STATUS[i.status].color }}>{STATUS[i.status].label}</span>
                <div className="min-w-0 flex-1"><div className="truncate font-medium">{i.kind === 'milestone' ? '◆ ' : ''}{i.title}</div><div className="text-xs text-ink-400">{i.phase} · {i.start} → {i.due}</div></div>
                <select className="input w-auto py-1 text-xs" value={i.status} onChange={(e) => phd.upsert({ ...i, status: e.target.value as PhdStatus, progress: e.target.value === 'done' ? 100 : i.progress, updatedAt: nowIso() })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
                <button className="btn-ghost px-2" onClick={() => setEditing(i)} aria-label="Edit"><Pencil size={14} /></button>
                <button className="btn-ghost px-2 hover:text-rose-300" onClick={() => del(i)} aria-label="Delete"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing && items.some((x) => x.id === editing.id) ? 'Edit item' : 'New item'}>
        {editing && <ItemForm initial={editing} all={items} onSave={async (i) => { await phd.upsert(i); setEditing(null) }} onCancel={() => setEditing(null)} />}
      </Modal>
    </div>
  )
}
