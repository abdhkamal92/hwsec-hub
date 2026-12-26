import { ClipboardCopy, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useCollection } from '../../lib/store'
import type { DailyRecord, LogKind, PhdItem } from '../../lib/types'
import { activeDays, addDays, daysBetween, hours, showDay, streak, today, weekReport } from '../../pages/phdUtil'
import { Stat } from '../ui'
import type { Phd } from './usePhd'

const KIND: Record<LogKind, { label: string; color: string }> = { work: { label: 'Work', color: '#22c55e' }, idea: { label: 'Idea', color: '#fbbf24' }, decision: { label: 'Decision', color: '#3b82f6' }, blocker: { label: 'Problem', color: '#ef4444' }, meeting: { label: 'Meeting', color: '#a855f7' } }
const WEEKS = 18

export function Journal({ phd, daily, onOpen }: { phd: Phd; daily: DailyRecord[]; onOpen: (i: PhdItem) => void }) {
  const [kind, setKind] = useState<LogKind>('work'), [text, setText] = useState(''), [item, setItem] = useState(''), [min, setMin] = useState(0)
  const [report, setReport] = useState<string | null>(null), [copied, setCopied] = useState(false)
  const now = today(), minutes = new Map<string, number>()
  for (const j of phd.journal) minutes.set(j.date, (minutes.get(j.date) ?? 0) + (j.minutes ?? 0))
  const days = activeDays(daily, phd.journal, useCollection('courses').items), week = [...minutes].filter(([d]) => d > addDays(now, -7)).reduce((s, [, m]) => s + m, 0)
  const start = addDays(now, -(WEEKS - 1) * 7 - ((new Date(now).getUTCDay() + 1) % 7)) // weeks start on Saturday
  const list = [...phd.journal].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  const save = async () => { if (!text.trim()) return; await phd.log({ kind, text: text.trim(), itemId: item || undefined, minutes: min || undefined }); setText(''); setMin(0) }
  return (
    <div className="grid items-start grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-4">
        <form className="card space-y-3 p-4" onSubmit={(e) => { e.preventDefault(); void save() }}>
          <div className="flex flex-wrap gap-1.5">{(Object.keys(KIND) as LogKind[]).map((k) => <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className="chip px-3 py-1" style={kind === k ? { borderColor: KIND[k].color, background: KIND[k].color + '33', color: 'rgb(var(--fg))' } : undefined}>{KIND[k].label}</button>)}</div>
          <textarea className="input min-h-[72px]" value={text} onChange={(e) => setText(e.target.value)} placeholder="What happened today?" aria-label="Journal entry" />
          <div className="flex flex-wrap items-center gap-2">
            <select className="input w-auto max-w-full flex-1 py-1.5" value={item} onChange={(e) => setItem(e.target.value)} aria-label="Item"><option value="">Not linked to an item</option>{phd.items.filter((i) => i.status !== 'done').map((i) => <option key={i.id} value={i.id}>{i.title.slice(0, 70)}</option>)}</select>
            <select className="input w-auto py-1.5" value={min} onChange={(e) => setMin(Number(e.target.value))} aria-label="Time spent"><option value={0}>No time</option>{[15, 30, 60, 90, 120, 180, 240].map((m) => <option key={m} value={m}>{hours(m)}</option>)}</select>
            <button className="btn-primary" disabled={!text.trim()}>Save</button>
          </div>
        </form>
        {list.length === 0 && <p className="px-1 text-sm text-ink-400">Nothing written yet. Two lines a day are enough: in a year they are the raw material of your thesis.</p>}
        {list.slice(0, 100).map((j, k) => {
          const i = phd.items.find((x) => x.id === j.itemId)
          return (
            <div key={j.id}>
              {list[k - 1]?.date !== j.date && <h3 className="mb-1 mt-3 text-xs font-semibold text-ink-400">{j.date === now ? 'Today' : showDay(j.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>}
              <div className="card flex items-start gap-3 p-3 text-sm">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: KIND[j.kind].color }} />
                <div className="min-w-0 flex-1"><p className="whitespace-pre-wrap">{j.text}</p><div className="mt-0.5 text-xs text-ink-400">{KIND[j.kind].label}{j.minutes ? ` · ${hours(j.minutes)}` : ''}{i && i.title !== j.text && <> · <button className="inline text-left hover:text-indigo-300" onClick={() => onOpen(i)}>{i.title}</button></>}</div></div>
                <button className="p-1 text-ink-500 hover:text-rose-300" aria-label="Delete entry" onClick={() => confirm('Delete this entry?') && phd.removeLog(j.id)}><Trash2 size={14} /></button>
              </div>
            </div>
          )
        })}
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2"><Stat label="Last 7 days" value={hours(week)} tone="good" /><Stat label="Days in a row" value={streak(days, now)} /></div>
        <div className="card p-4">
          <div className="mb-2 text-sm font-semibold">Active days</div>
          <div className="grid grid-flow-col grid-rows-7 gap-1">
            {Array.from({ length: daysBetween(start, now) + 1 }, (_, k) => addDays(start, k)).map((d) => { const m = minutes.get(d) ?? 0; return <span key={d} title={`${showDay(d)}${m ? `: ${hours(m)}` : days.has(d) ? ': active' : ''}`} className="aspect-square rounded-[3px]" style={{ background: days.has(d) ? `rgba(52,211,153,${m >= 120 ? 1 : m >= 45 ? 0.75 : 0.5})` : 'rgb(var(--fg) / .07)' }} /> })}
          </div>
          <p className="mt-2 text-xs text-ink-400">A day counts when you answer the daily check or write in the journal. Darker green: more hours.</p>
        </div>
        <div className="card p-4">
          <div className="text-sm font-semibold">Weekly report</div>
          <p className="mt-1 text-xs text-ink-400">The last seven days as text, ready to send to your supervisor.</p>
          <button className="btn-ghost mt-3 w-full" onClick={async () => { const r = weekReport(phd.items, phd.journal); setReport(r); try { await navigator.clipboard.writeText(r); setCopied(true) } catch { setCopied(false) } }}><ClipboardCopy size={15} /> Make this week’s report</button>
          {report && <><p className="mt-2 text-xs text-emerald-300" role="status">{copied ? 'Copied. Paste it into a mail.' : 'Select the text and copy it.'}</p><textarea readOnly className="input mt-2 min-h-[220px] text-xs" value={report} onFocus={(e) => e.target.select()} aria-label="Weekly report" /></>}
        </div>
      </div>
    </div>
  )
}
