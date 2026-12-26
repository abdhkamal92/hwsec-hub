import { Check, CheckCircle2, Flame, RotateCcw, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LESSONS } from '../academy/plan'
import { getProgress } from '../academy/progress'
import { type DailyQ, isRight, pickDaily } from '../lib/daily'
import { useOrder } from '../lib/shuffle'
import { nowIso, useCollection } from '../lib/store'
import { today } from '../pages/phdUtil'

/** One case and two concept questions a day, with check boxes. The result is saved for the day and shared between devices. */
export function DailyCheck({ days }: { days: number }) {
  const daily = useCollection('daily')
  const [day, setDay] = useState(today)
  const [qs, setQs] = useState<DailyQ[] | null>(null), [failed, setFailed] = useState(false)
  const [at, setAt] = useState<number | null>(null), [sel, setSel] = useState<number[]>([])
  const rec = daily.items.find((d) => d.id === day), refs = rec?.qs.join()
  // an app left open overnight gets the new day's questions
  useEffect(() => { const f = () => { if (!document.hidden) setDay(today()) }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [])
  useEffect(() => {
    if (daily.loading) return
    let on = true
    setFailed(false)
    pickDaily(day, Object.fromEntries(LESSONS.map((l) => [l.id, getProgress(l.id)])), daily.items).then((q) => { if (on) setQs(q) }).catch(() => { if (on) setFailed(true) })
    return () => { on = false }
  }, [day, daily.loading, refs]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setAt(null); setSel([]) }, [day])
  const order = useOrder(qs?.map((q) => q.ref).join(), qs?.map((q) => q.options.length) ?? [])

  if (failed) return <section className="card p-5 text-sm text-ink-400">Today’s questions could not be loaded. Check the connection and reload.</section>
  if (!qs?.length) return <section className="card h-80 animate-pulse" aria-label="Loading today’s questions" />
  const answered = (q: DailyQ) => rec?.answers[q.ref]
  const open = qs.findIndex((q) => !answered(q)), i = at ?? (open < 0 ? qs.length : open), q = qs[i], score = qs.filter((x) => rec?.right[x.ref]).length
  const go = (n: number) => { setAt(n); setSel([]) }
  const dots = (
    <div className="flex gap-1.5">{qs.map((x, k) => { const a = answered(x), ok = rec?.right[x.ref]; return <button key={x.ref} onClick={() => go(k)} aria-label={`Question ${k + 1}${a ? (ok ? ', right' : ', wrong') : ''}`} aria-current={k === i} className={`grid h-7 w-7 place-items-center rounded-lg border text-xs font-bold ${a ? (ok ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300' : 'border-rose-400/60 bg-rose-500/20 text-rose-300') : 'border-white/15 text-ink-400'} ${k === i ? 'ring-2 ring-indigo-400/60' : ''}`}>{a && ok ? <Check size={14} strokeWidth={3} /> : k + 1}</button> })}</div>
  )
  if (!q) return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-3"><h2 className="font-bold">Today’s check</h2>{dots}</div>
      <div className="py-8 text-center">
        <div className="text-4xl font-bold">{score} of {qs.length}</div>
        <p className="mt-2 text-sm text-ink-300">{score === qs.length ? 'All right. New questions tomorrow.' : 'What you missed comes back in two days. New questions tomorrow.'}</p>
        {days > 0 && <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300"><Flame size={16} /> {days} day{days === 1 ? '' : 's'} in a row</p>}
      </div>
      <Link to="/quiz" className="btn-ghost w-full">More questions</Link>
    </section>
  )
  const mine = answered(q), multi = q.answer.length > 1, lesson = LESSONS.find((l) => l.id === q.lesson)
  const check = async () => {
    const answers = { ...rec?.answers, [q.ref]: sel }, right = { ...rec?.right, [q.ref]: isRight(q, sel) }
    setAt(i)
    await daily.upsert({ id: day, qs: qs.map((x) => x.ref), answers, right, ...(qs.every((x) => answers[x.ref]) ? { doneAt: rec?.doneAt ?? nowIso() } : {}), updatedAt: nowIso() })
  }
  return (
    <section className="card p-5" aria-label="Today’s check">
      <div className="flex items-center justify-between gap-3"><h2 className="font-bold">{q.kind === 'case' ? 'What would you do?' : 'Quick concept check'}</h2>{dots}</div>
      {q.again && <p className="mt-2 inline-flex items-center gap-1 text-xs text-amber-300"><RotateCcw size={12} /> You missed this one before</p>}
      {q.intro && <p className="mt-3 text-sm leading-relaxed text-ink-200">{q.intro}</p>}
      <p className="mt-3 font-semibold leading-snug">{q.q}</p>
      {multi && !mine && <p className="mt-1 text-xs text-ink-400">Tick all that are right.</p>}
      <div className="mt-3 space-y-2">
        {order[i].map((k) => {
          const on = (mine ?? sel).includes(k), good = q.answer.includes(k)
          return (
            <button key={k} role="checkbox" aria-checked={on} disabled={!!mine} onClick={() => setSel(multi ? (on ? sel.filter((x) => x !== k) : [...sel, k]) : on ? [] : [k])}
              className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-sm ${mine ? (good ? 'border-emerald-400/60 bg-emerald-500/10' : on ? 'border-rose-400/60 bg-rose-500/10' : 'border-white/[.06] text-ink-400') : on ? 'border-indigo-400/70 bg-indigo-500/15' : 'border-white/10 hover:bg-white/[.04]'}`}>
              <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${on ? 'border-indigo-300 bg-indigo-500 text-onaccent' : 'border-white/30'}`}>{on && <Check size={14} strokeWidth={3} />}</span>
              <span className="flex-1">{q.options[k]}</span>
              {mine && good && <CheckCircle2 size={18} className="shrink-0 text-emerald-300" />}{mine && on && !good && <XCircle size={18} className="shrink-0 text-rose-300" />}
            </button>
          )
        })}
      </div>
      {mine ? (<>
        <div className="mt-3 rounded-xl bg-white/[.04] p-3 text-sm" role="status"><b className={rec?.right[q.ref] ? 'text-emerald-300' : 'text-amber-300'}>{rec?.right[q.ref] ? 'Right.' : 'Not quite.'}</b>
          {q.why.length > 1 ? <ol className="mt-1 list-decimal space-y-1 pl-5 text-ink-200">{q.why.map((w) => <li key={w}>{w}</li>)}</ol> : <span className="text-ink-200"> {q.why[0]}</span>}
          {lesson && <Link to={`/academy/${lesson.id}`} className="mt-2 block text-xs font-semibold text-indigo-300">Lesson {lesson.id}: {lesson.title} →</Link>}
        </div>
        <button className="btn-primary mt-3 w-full" onClick={() => { const n = qs.findIndex((x, k) => k !== i && !answered(x)); go(n < 0 ? qs.length : n) }}>{open < 0 ? 'See today’s result' : 'Next question'}</button>
      </>) : <button className="btn-primary mt-3 w-full" disabled={!sel.length} onClick={check}>Check my answer</button>}
    </section>
  )
}
