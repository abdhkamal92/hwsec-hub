import { ArrowLeft, Check, ExternalLink, Loader2, Play, RefreshCw, Search, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { unit } from '../components/courses/CourseShelf'
import { YouTube } from '../components/courses/YouTube'
import { Bar } from '../components/ui'
import { canRefresh, clock, doneCount, isVideo, lessonUrl, nextLesson, refreshCourse, secondsLeft, setDone, setHidden, setLast, setPosition, shortTitles, useCourses } from '../lib/courses'
import { useCollection } from '../lib/store'
import type { CourseLesson } from '../lib/types'
import { hours, showDay } from './phdUtil'

/** One followed course or book: a checkbox per lesson, and for videos a player that ticks what was watched to the end. */
export default function CoursePage() {
  const { id = '' } = useParams(), nav = useNavigate(), [params, setParams] = useSearchParams()
  const { courses, loading } = useCourses(), { remove } = useCollection('courses')
  const [q, setQ] = useState(''), [upTo, setUpTo] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState<string | null>(null), [sure, setSure] = useState(false)
  const c = courses.find((x) => x.id === id), wanted = params.get('l')
  const current = c?.lessons.find((l) => l.id === wanted)
  useEffect(() => { if (wanted && !loading) document.getElementById(c && isVideo(c) ? 'player' : `l-${wanted}`)?.scrollIntoView({ block: 'center' }) }, [wanted, loading]) // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <div className="card h-64 animate-pulse" />
  if (!c) return <div className="card space-y-3 p-8 text-center"><p>This course is not in your list.</p><Link className="btn-ghost" to="/academy">Back to the Academy</Link></div>

  const titles = shortTitles(c.lessons.map((l) => l.title)), n = doneCount(c), all = c.lessons.length, next = nextLesson(c), left = secondsLeft(c), video = isVideo(c)
  const no = (l: CourseLesson) => c.lessons.indexOf(l) + 1
  const open = (l: CourseLesson) => { void setLast(c.id, l.id); setParams({ l: l.id }, { replace: true }) }
  const needle = q.trim().toLowerCase(), shown = c.lessons.filter((l) => !needle || `${l.title} ${l.note ?? ''}`.toLowerCase().includes(needle) || String(no(l)) === needle)
  const after = current && c.lessons[no(current)]
  const mark = Math.min(all, Math.floor(Number(upTo)))
  const refresh = async () => {
    setBusy(true); setMsg(null)
    try { const k = await refreshCourse(c); setMsg(k ? `${k} new ${unit(c, k)} added.` : 'The list is up to date.') } catch (e) { setMsg(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link to="/academy" className="inline-flex items-center gap-1 text-sm text-indigo-300"><ArrowLeft size={15} /> Academy</Link>
      <header>
        <h1 className="h1" dir="auto">{c.title}</h1>
        {c.author && <p className="mt-1 text-ink-400" dir="auto">{c.author}</p>}
        <div className="mt-4 flex justify-between gap-3 text-sm"><span>{n} of {all} {unit(c, all)} finished{left > 0 && `, ${hours(Math.round(left / 60))} left`}</span><b>{Math.round((n / all) * 100)}%</b></div>
        <Bar value={(n / all) * 100} className="mt-1.5 h-2" />
        <div className="mt-4 flex flex-wrap gap-2">
          {video && next && next !== current && <button className="btn-primary max-w-full" onClick={() => open(next)}><Play size={16} className="shrink-0" fill="currentColor" /><span className="truncate" dir="auto">{n || c.last ? 'Continue' : 'Start'}: {no(next)}. {titles[no(next) - 1]}</span></button>}
          {c.url && <a className="btn-ghost" href={c.url} target="_blank" rel="noreferrer"><ExternalLink size={15} /> {video ? 'Open on YouTube' : 'Open its page'}</a>}
        </div>
      </header>

      {video && current && (
        <section id="player" className="card space-y-3 p-3 md:p-4" aria-label="Player">
          <YouTube id={current.id} start={c.at[current.id] ?? 0} url={lessonUrl(c, current)} onEnd={(l) => void setDone(c.id, [l], true)} onLeave={(l, sec) => void setPosition(c.id, l, sec)} />
          <h2 className="font-bold" dir="auto">{no(current)}. {titles[no(current) - 1]}</h2>
          <div className="flex flex-wrap gap-2">
            <button className={c.done[current.id] ? 'btn-ghost' : 'btn-primary'} onClick={() => void setDone(c.id, [current.id], !c.done[current.id])}><Check size={16} /> {c.done[current.id] ? 'Finished' : 'Mark as finished'}</button>
            {after && <button className="btn-ghost" onClick={() => open(after)}>Next video</button>}
            <a className="btn-ghost" href={lessonUrl(c, current)} target="_blank" rel="noreferrer"><ExternalLink size={15} /> YouTube</a>
          </div>
        </section>
      )}

      <section className="card p-2 md:p-3" aria-label="Lessons">
        {all > 15 && <label className="mb-2 flex items-center gap-2 px-2 pt-1"><Search size={16} className="shrink-0 text-ink-400" /><input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Find a ${unit(c, 1)} by name or number`} /></label>}
        <ul>
          {shown.map((l) => {
            const day = c.done[l.id], title = titles[no(l) - 1], at = c.at[l.id]
            const text = <><span className={`block text-sm leading-snug ${day ? 'text-ink-400' : 'font-semibold'}`} dir="auto">{no(l)}. {title}</span><span className="block text-xs text-ink-400">{l.note && <span className="block">{l.note}</span>}{[l.sec > 0 && clock(l.sec), day ? `finished ${showDay(day)}` : at > 0 && `stopped at ${clock(at)}`].filter(Boolean).join(', ')}</span></>
            return (
              <li key={l.id} id={`l-${l.id}`} className={`flex items-center gap-1 rounded-xl ${l === current || (!video && l.id === wanted) ? 'bg-indigo-500/15' : 'hover:bg-white/[.03]'}`}>
                <label className="grid h-12 w-11 shrink-0 cursor-pointer place-items-center"><input type="checkbox" className="h-5 w-5 cursor-pointer accent-indigo-400" checked={!!day} onChange={(e) => void setDone(c.id, [l.id], e.target.checked)} aria-label={`Finished: ${l.title}`} /></label>
                {video ? <button className="min-w-0 flex-1 py-2 text-left" onClick={() => open(l)}>{text}</button> : <div className="min-w-0 flex-1 py-2">{text}</div>}
                {video && <a className="grid h-11 w-11 shrink-0 place-items-center text-ink-400 hover:text-indigo-300" href={lessonUrl(c, l)} target="_blank" rel="noreferrer" aria-label={`Open on YouTube: ${l.title}`}><ExternalLink size={15} /></a>}
              </li>
            )
          })}
          {!shown.length && <li className="p-4 text-sm text-ink-400">Nothing found for “{q}”.</li>}
        </ul>
      </section>

      <section className="card space-y-4 p-4 text-sm" aria-label="Manage this course">
        <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (mark > 0) { void setDone(c.id, c.lessons.slice(0, mark).map((l) => l.id), true); setUpTo('') } }}>
          <label htmlFor="upto">I already finished everything up to number</label>
          <input id="upto" className="input w-20" type="number" min={1} max={all} value={upTo} onChange={(e) => setUpTo(e.target.value)} />
          <button className="btn-ghost" disabled={!(mark > 0)}>Tick them</button>
        </form>
        <div className="flex flex-wrap items-center gap-2">
          {canRefresh(c) && <button className="btn-ghost" disabled={busy} onClick={() => void refresh()}>{busy ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />} Look for new videos</button>}
          {!sure ? <button className="btn-ghost" onClick={() => setSure(true)}><Trash2 size={15} /> Remove from my list</button>
            : c.own ? <><span>This also deletes its ticks.</span><button className="btn-danger" onClick={() => { void remove(c.id); nav('/academy') }}>Remove</button><button className="btn-ghost" onClick={() => setSure(false)}>Keep</button></>
              : <><span>Its ticks are kept. You can bring it back from the Academy page.</span><button className="btn-danger" onClick={() => { void setHidden(c.id, true); nav('/academy') }}>Remove</button><button className="btn-ghost" onClick={() => setSure(false)}>Keep</button></>}
          {msg && <span role="status" className="text-ink-300">{msg}</span>}
        </div>
      </section>
    </div>
  )
}
