import { Check, CheckCircle2, Clock3, ListChecks, Play, Presentation, Trophy } from 'lucide-react'
import { hasReading } from '../academy/reading'
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CourseShelf } from '../components/courses/CourseShelf'
import { LESSONS, MODULES } from '../academy/plan'
import { lessonDone, lessonStarted, upNext, useAcademyProgress } from '../academy/progress'
import type { LessonMeta } from '../academy/types'
import { DECKS, hasSlides, slidesKey } from '../slides'

const ready = LESSONS.filter((l) => l.load)

export default function AcademyPage() {
  const progress = useAcademyProgress()
  const { hash } = useLocation()
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }) }, [hash])
  const done = ready.filter((l) => lessonDone(progress[l.id])).length
  const started = (l: LessonMeta) => lessonStarted(progress[l.id])
  const next = upNext(LESSONS, progress).slice(0, 2)
  const row = (l: LessonMeta, hue: string) => {
    const p = progress[l.id]
    if (!l.load && hasReading(l.name)) return (
      <Link key={l.id} to={`/academy/${l.id}?step=read`} className="flex items-center gap-3 rounded-xl px-1 py-2 hover:bg-white/[.04]">
        <span className="w-9 shrink-0 font-mono text-xs text-ink-400">{l.no}</span><span className="min-w-0 flex-1 text-sm">{l.title}</span><span className="shrink-0 text-xs text-ink-400">read now, video coming</span>
      </Link>
    )
    if (!l.load) return (
      <div key={l.id} className="flex items-center gap-3 px-1 py-2 text-ink-400">
        <span className="w-9 shrink-0 font-mono text-xs">{l.no}</span><span className="min-w-0 flex-1 text-sm">{l.title}</span><span className="shrink-0 text-xs">planned</span>
      </div>
    )
    return (
      <Link key={l.id} to={`/academy/${l.id}${p?.done && !p.read ? '?step=read' : ''}`} className="my-1 flex items-center gap-3 rounded-xl border px-3 py-3 hover:bg-white/[.04]" style={{ borderColor: hue + '66', background: hue + '14' }}>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full" style={{ background: p?.done ? '#34d399' : hue, color: '#120c07' }}>{p?.done ? <Check size={22} strokeWidth={3} aria-label="Video finished" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}</span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold leading-snug">{l.title}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-ink-400">
            {lessonDone(p) ? <b className="text-emerald-300">Lesson finished</b> : p?.done ? <><span className="text-emerald-300">Video finished</span><span>reading next</span></> : p?.read ? <span className="text-emerald-300">Reading finished</span> : <span className="inline-flex items-center gap-1"><Clock3 size={12} /> {l.minutes} min</span>}
            {p?.quiz !== undefined && <span>quiz {Math.round(p.quiz * 100)} %</span>}{!p?.done && started(l) && <span>continue</span>}</span>
        </span>
      </Link>
    )
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">Hardware Security Academy</h1>
        <p className="mt-2 max-w-2xl text-ink-400">Learn security from the first password to attacks on real silicon and on AI, in short animated lessons narrated in Egyptian Arabic with English terms. Each lesson has three steps: watch, read in depth, try it yourself. {MODULES.length} modules, {ready.length === LESSONS.length ? `${ready.length} videos, about ${Math.round(ready.reduce((n, l) => n + l.minutes!, 0) / 6) / 10} hours` : `${LESSONS.length} videos planned, ${ready.length} ready to watch`}{done > 0 ? `, ${done} finished` : ''}.</p>
      </div>
      {next.length > 0 && <section><h2 className="mb-2 text-lg font-bold">{next.some(started) ? 'Continue' : 'Watch next'}</h2><div className="grid gap-x-3 md:grid-cols-2">{next.map((l) => row(l, MODULES.find((m) => m.lessons.includes(l))!.hue))}</div></section>}
      <CourseShelf />
      <div className="grid items-start gap-3 md:grid-cols-2">
        {MODULES.map((m) => (
          <section key={m.num} id={`m-${m.num}`} className="card scroll-mt-24 p-4">
            <div className="mb-2 flex items-center gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: m.hue + '22' }} aria-hidden>{m.icon}</div>
              <div className="min-w-0"><h2 className="text-lg font-bold leading-snug">{m.num}. {m.title}</h2><p className="text-sm text-ink-400">{m.goal}</p><p className="mt-0.5 text-xs text-ink-400">{m.lessons.filter((l) => lessonDone(progress[l.id])).length} of {m.lessons.length} lessons finished</p></div>
            </div>
            {hasSlides(m.key) && (
              <Link to={`/academy/module/${m.num}/slides`} className="my-1 flex items-center gap-3 rounded-xl border-2 px-3 py-3 hover:bg-white/[.04]" style={{ borderColor: m.hue }}>
                <span className="grid h-10 w-10 shrink-0 place-items-center" style={{ color: m.hue }}><Presentation size={26} /></span>
                <span className="min-w-0 flex-1"><b className="block text-sm">Module slides</b><span className="text-xs text-ink-400">{DECKS[m.key].count} interactive slides{progress[slidesKey(m.key)]?.done ? <span className="text-emerald-300">, finished</span> : progress[slidesKey(m.key)]?.t ? `, you are on ${progress[slidesKey(m.key)].t + 1}` : ''}</span></span>
              </Link>
            )}
            {m.lessons.map((l) => row(l, m.hue))}
            {m.lessons.some((l) => l.load) && <Link to={`/academy/module/${m.num}`} className="mt-2 flex items-center gap-3 rounded-xl border border-dashed px-3 py-3 text-sm hover:bg-white/[.04]" style={{ borderColor: m.hue + '88' }}>
              <span className="grid w-10 shrink-0 place-items-center" style={{ color: m.hue }}>{progress[`review:${m.key}`]?.done ? <CheckCircle2 size={20} /> : <ListChecks size={20} />}</span>
              <span className="min-w-0 flex-1"><b className="block">Module review</b><span className="text-xs text-ink-400">attacks with solutions, and questions</span></span>
            </Link>}
          </section>
        ))}
      </div>
      <Link to="/academy/final" className="card card-hover flex items-center gap-4 border-amber-400/40 p-5">
        <Trophy size={36} className="shrink-0 text-amber-300" />
        <span><b className="block text-lg">Put it all together</b><span className="text-sm text-ink-400">Case studies of real incidents, products to protect, a security test plan and the final exam</span></span>
      </Link>
    </div>
  )
}
