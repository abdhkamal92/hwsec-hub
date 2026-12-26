import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import type { PhdItem } from '../../lib/types'
import { addDays, after, daysBetween, progressOf, showDay, today } from '../../pages/phdUtil'
import { Segmented } from '../ui'
import type { Phd } from './usePhd'

const ZOOM = { weeks: 12, months: 4, plan: 1.5 }, ROW = 36, TOP = 40
interface Drag { id: string; edge: boolean; x: number; days: number }

/** The plan over time. With a mouse or pen, a bar can be dragged to new dates and its right end to a new due date. */
export function Gantt({ phd, onOpen }: { phd: Phd; onOpen: (i: PhdItem) => void }) {
  const { items } = phd
  const [zoom, setZoom] = useState<keyof typeof ZOOM>('months')
  const [drag, setDrag] = useState<Drag | null>(null)
  const [moved, setMoved] = useState<{ item: PhdItem; days: number; old: PhdItem[]; rest: PhdItem[] } | null>(null)
  const [busy, setBusy] = useState(false) // several saves in a row: no second click meanwhile
  const box = useRef<HTMLDivElement>(null), wasDrag = useRef(false)
  const day = ZOOM[zoom], phases = [...phd.colors.keys()], now = today()
  const sorted = useMemo(() => [...items].sort((a, b) => phases.indexOf(a.phase) - phases.indexOf(b.phase) || a.start.localeCompare(b.start)), [items]) // eslint-disable-line react-hooks/exhaustive-deps
  const first = sorted.reduce((m, i) => (i.start < m ? i.start : m), now), last = sorted.reduce((m, i) => (i.due > m ? i.due : m), addDays(now, 60))
  const s0 = `${addDays(first, -10).slice(0, 7)}-01`, W = (daysBetween(s0, last) + 45) * day, H = TOP + sorted.length * ROW + 8
  const x = (d: string) => daysBetween(s0, d) * day
  const months: string[] = []
  for (let d = s0; x(d) < W; d = `${addDays(d, 32).slice(0, 7)}-01`) months.push(d)
  const at = new Map(sorted.map((i, k) => [i.id, TOP + k * ROW + ROW / 2]))
  useEffect(() => { const b = box.current; if (b) b.scrollLeft = x(now) - b.clientWidth / 3 }, [zoom]) // eslint-disable-line react-hooks/exhaustive-deps

  const shown = (i: PhdItem): PhdItem => {
    if (drag?.id !== i.id || !drag.days) return i
    const due = addDays(i.due, drag.days)
    return drag.edge ? { ...i, due: due < i.start ? i.start : due } : { ...i, start: addDays(i.start, drag.days), due }
  }
  const down = (e: PointerEvent, i: PhdItem, edge = false) => {
    wasDrag.current = false
    if (e.pointerType === 'touch' || e.button) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ id: i.id, edge, x: e.clientX, days: 0 })
  }
  const move = (e: PointerEvent) => { if (drag) { const days = Math.round((e.clientX - drag.x) / day); if (days) wasDrag.current = true; if (days !== drag.days) setDrag({ ...drag, days }) } }
  const up = async (i: PhdItem) => {
    if (!drag) return
    const n = shown(i), days = daysBetween(i.due, n.due)
    setDrag(null)
    if (!days) return
    await phd.save(n)
    setMoved({ item: n, days, old: [i], rest: after(items, i.id).filter((r) => r.status !== 'done') })
  }
  const shiftRest = async () => {
    if (!moved) return
    setBusy(true)
    for (const r of moved.rest) await phd.save({ ...r, start: addDays(r.start, moved.days), due: addDays(r.due, moved.days) })
    setMoved({ ...moved, old: [...moved.old, ...moved.rest], rest: [] })
    setBusy(false)
  }
  // only the dates go back: other edits made since stay
  const undo = async () => { setBusy(true); for (const o of moved?.old ?? []) { const cur = items.find((i) => i.id === o.id); if (cur) await phd.save({ ...cur, start: o.start, due: o.due }) } setMoved(null); setBusy(false) }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={zoom} onChange={setZoom} options={[{ value: 'weeks', label: 'Weeks' }, { value: 'months', label: 'Months' }, { value: 'plan', label: 'Whole plan' }]} />
        <button className="btn-ghost py-1.5 text-xs" onClick={() => box.current?.scrollTo({ left: x(now) - box.current.clientWidth / 3, behavior: 'smooth' })}>Today</button>
        <span className="hidden text-xs text-ink-400 md:inline">Drag a bar to move it, or its right end to change the due date.</span>
      </div>
      {moved && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/10 p-3 text-sm" role="status">
          <span className="min-w-0 flex-1">“{moved.item.title}” is now due {showDay(moved.item.due)}, {Math.abs(moved.days)} days {moved.days > 0 ? 'later' : 'earlier'}.{moved.rest.length > 0 && ` ${moved.rest.length} later item${moved.rest.length > 1 ? 's wait' : ' waits'} for it.`}</span>
          {moved.rest.length > 0 && <button className="btn-primary py-1.5" disabled={busy} onClick={shiftRest}>Move {moved.rest.length > 1 ? 'them' : 'it'} too</button>}
          <button className="btn-ghost py-1.5" disabled={busy} onClick={undo}>Undo</button><button className="btn-ghost py-1.5" disabled={busy} onClick={() => setMoved(null)}>Keep</button>
        </div>
      )}
      <div className="card grid grid-cols-[minmax(120px,240px)_1fr] overflow-hidden">
        <div className="border-r border-white/[.06]" style={{ paddingTop: TOP }}>
          {sorted.map((i) => (
            <button key={i.id} onClick={() => onOpen(i)} style={{ height: ROW }} className="flex w-full items-center gap-2 px-3 text-left text-xs hover:bg-white/[.04]"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: phd.color(i) }} /><span className={`truncate ${i.status === 'done' ? 'text-ink-400 line-through' : ''}`}>{i.kind === 'milestone' ? '◆ ' : ''}{i.title}</span></button>
          ))}
        </div>
        <div className="overflow-x-auto" ref={box}>
          <svg width={W} height={H} className="block select-none">
            {months.map((m) => <g key={m}><line x1={x(m)} x2={x(m)} y1={0} y2={H} className="stroke-white/[.07]" />{(zoom !== 'plan' || ['01', '04', '07', '10'].includes(m.slice(5, 7))) && <text x={x(m) + 4} y={24} fontSize="11" className="fill-ink-400">{showDay(m, { month: 'short', year: '2-digit' })}</text>}</g>)}
            {sorted.flatMap((i) => i.dependsOn.filter((d) => at.has(d)).map((d) => {
              const a = shown(items.find((o) => o.id === d)!), b = shown(i), x1 = x(a.due), x2 = x(b.start), y1 = at.get(d)!, y2 = at.get(i.id)!
              return <path key={d + i.id} d={`M${x1},${y1} C${x1 + 24},${y1} ${x2 - 24},${y2} ${x2 - 3},${y2}`} fill="none" strokeWidth="1.3" className={b.start < a.due ? 'stroke-rose-400/80' : 'stroke-white/25'} />
            }))}
            <line x1={x(now)} x2={x(now)} y1={14} y2={H} stroke="#fbbf24" strokeDasharray="4 3" /><text x={x(now)} y={11} fontSize="10" textAnchor="middle" fill="#fbbf24">Today</text>
            {sorted.map((raw) => {
              const i = shown(raw), y = at.get(i.id)!, c = phd.color(i), w = Math.max(6, x(i.due) - x(i.start))
              const on = { onPointerMove: move, onPointerUp: () => up(raw), onPointerCancel: () => setDrag(null) }
              const open = () => { if (!wasDrag.current) onOpen(raw) }
              return i.kind === 'milestone' ? (
                <rect key={i.id} x={x(i.due) - 8} y={y - 8} width="16" height="16" rx="2" transform={`rotate(45 ${x(i.due)} ${y})`} fill={i.status === 'done' ? '#22c55e' : c} className="cursor-grab" onClick={open} onPointerDown={(e) => down(e, raw)} {...on}><title>{`${i.title}, ${showDay(i.due)}`}</title></rect>
              ) : (
                <g key={i.id}>
                  <g className="cursor-grab" onClick={open} onPointerDown={(e) => down(e, raw)} {...on}>
                    <title>{`${i.title}: ${showDay(i.start)} to ${showDay(i.due)}, ${progressOf(i)}%`}</title>
                    <rect x={x(i.start)} y={y - 10} width={w} height="20" rx="6" fill={c} opacity="0.3" stroke={i.status === 'blocked' || (i.status !== 'done' && i.due < now) ? '#ef4444' : 'none'} strokeWidth="2" />
                    <rect x={x(i.start)} y={y - 10} width={(w * progressOf(i)) / 100} height="20" rx="6" fill={c} />
                  </g>
                  <rect x={x(i.start) + w - 5} y={y - 10} width="10" height="20" fill="transparent" className="cursor-ew-resize" onPointerDown={(e) => down(e, raw, true)} {...on} />
                </g>
              )
            })}
          </svg>
        </div>
      </div>
    </div>
  )
}
