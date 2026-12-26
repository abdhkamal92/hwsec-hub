import { ArrowRight, CalendarClock, Clapperboard, ExternalLink, FileText, FlaskConical, Flag, GraduationCap, Library, Newspaper, Play, Sparkles, Target, Upload } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { lessonOfLab, LESSONS, MODULES } from '../academy/plan'
import { lessonDone, lessonStarted, upNext, useAcademyProgress } from '../academy/progress'
import { LABS } from '../labs'
import { markRead, useNews } from '../lib/news'
import { getDocPos } from '../lib/readingPos'
import { useCollection } from '../lib/store'
import { daysBetween, nextPhdItem, today } from './phdUtil'

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening' }
const dueLabel = (due: string) => { const d = daysBetween(today(), due); return d < 0 ? `${-d} days overdue` : d === 0 ? 'due today' : `in ${d} days` }

/** Daily dashboard: the next lesson, where you stopped reading, what is next in the PhD, what is new in the field. */
export default function HomePage() {
  const progress = useAcademyProgress()
  const attempts = useCollection('quizAttempts')
  const phd = useCollection('phd')
  const docs = useCollection('docs')
  const news = useNews()
  const done = LESSONS.filter((l) => lessonDone(progress[l.id])).length
  const pct = Math.round((done / LESSONS.length) * 100)
  const lesson = upNext(LESSONS, progress)[0] ?? LESSONS[0]
  const mod = MODULES.find((m) => m.lessons.includes(lesson))!
  const started = lessonStarted(progress[lesson.id])
  const avg = attempts.items.length ? attempts.items.reduce((a, x) => a + x.score / x.total, 0) / attempts.items.length : null
  const next = nextPhdItem(phd.items)
  const milestone = useMemo(() => phd.items.filter((i) => i.kind === 'milestone' && i.status !== 'done').sort((a, b) => a.due.localeCompare(b.due))[0], [phd.items])
  const docPos = getDocPos()
  const lastDoc = docPos ? docs.items.find((d) => d.id === docPos.docId) : undefined
  const fresh = useMemo(() => {
    const unread = news.items.filter((n) => !news.isRead(n))
    const ranked = [...unread.filter((n) => news.isNew(n)), ...unread.filter((n) => !news.isNew(n))]
    return ranked.slice(0, 4)
  }, [news])
  const newCount = news.items.filter((n) => news.isNew(n)).length
  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs text-ink-400">{date}</div>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">{greet()}</h1>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="chip"><Clapperboard size={12} /> {done} of {LESSONS.length} lessons</span>
          {avg !== null && <span className="chip"><GraduationCap size={12} /> quiz {Math.round(avg * 100)}%</span>}
        </div>
      </section>

      {/* Continue */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Link to={`/academy/${lesson.id}`} className="card card-hover relative overflow-hidden p-4">
          <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full" style={{ background: `radial-gradient(circle, ${mod.hue}40, transparent 70%)` }} />
          <div className="relative flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full" style={{ background: mod.hue, color: '#120c07' }}><Play size={24} fill="currentColor" className="ml-1" /></span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-ink-300">{started ? 'Continue the Academy' : done ? 'Next in the Academy' : 'Start the Academy'}</div>
              <div className="mt-1 line-clamp-2 font-bold leading-snug">{lesson.title}</div>
              <div className="mt-1 text-xs text-ink-400">Module {mod.num}: {mod.title}{lesson.minutes ? ` · ${lesson.minutes} min` : ''}</div>
            </div>
          </div>
          <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: mod.hue }} /></div>
        </Link>
        {lastDoc && docPos ? (
          <Link to={`/read/${lastDoc.id}`} className="card card-hover p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-300"><FileText size={15} className="text-amber-300" /> Continue reading</div>
            <div className="mt-2 line-clamp-2 font-bold leading-snug">{lastDoc.title}</div>
            <div className="mt-1 text-xs text-ink-400">Page {docPos.page} of {docPos.pages}</div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(docPos.page / docPos.pages) * 100}%` }} /></div>
          </Link>
        ) : (
          <Link to="/library" className="card card-hover flex items-center gap-3 p-4">
            <Upload size={20} className="shrink-0 text-amber-300" />
            <div><div className="font-bold">Add books and papers</div><div className="text-xs text-ink-400">Upload PDFs from your device or Google Drive, read them here and ask the AI about them.</div></div>
          </Link>
        )}
      </section>

      {/* Academy */}
      <section>
        <div className="mb-2 flex items-end justify-between"><h2 className="text-base font-bold">Academy modules</h2><Link to="/academy" className="flex items-center gap-1 text-sm text-indigo-300">All lessons <ArrowRight size={14} /></Link></div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => {
            const seen = m.lessons.filter((l) => lessonDone(progress[l.id])).length
            return (
              <Link key={m.num} to={`/academy#m-${m.num}`} className="card card-hover flex min-w-0 items-center gap-3 p-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-lg" style={{ background: m.hue + '22' }} aria-hidden>{m.icon}</div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold leading-snug">{m.title}</div>
                  <div className="text-xs text-ink-400">{seen} of {m.lessons.length} lessons</div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full rounded-full" style={{ width: `${(seen / m.lessons.length) * 100}%`, background: m.hue }} /></div>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* PhD */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Link to="/phd" className="card card-hover p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-300"><Target size={15} className="text-teal-300" /> Next PhD task</div>
          {next ? (<>
            <div className="mt-2 font-bold leading-snug">{next.title}</div>
            <div className="mt-1 flex items-center gap-2 text-xs text-ink-400"><CalendarClock size={12} /> {next.phase} · {dueLabel(next.due)}</div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full rounded-full bg-teal-400" style={{ width: `${next.progress}%` }} /></div>
          </>) : <div className="mt-2 text-sm text-ink-400">No open tasks. Add your plan in the PhD tracker.</div>}
        </Link>
        <Link to="/phd" className="card card-hover p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-300"><Flag size={15} className="text-rose-300" /> Next milestone</div>
          {milestone ? (<>
            <div className="mt-2 font-bold leading-snug">{milestone.title}</div>
            <div className="mt-1 text-xs text-ink-400">{milestone.due} · {dueLabel(milestone.due)}</div>
          </>) : <div className="mt-2 text-sm text-ink-400">No milestones yet.</div>}
        </Link>
      </section>

      {/* News */}
      <section className="card p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold"><Newspaper size={16} className="text-amber-300" /> Latest in hardware security {newCount > 0 && <span className="chip text-[10px] text-amber-200">{newCount} new</span>}</div>
          <Link to="/news" className="shrink-0 text-sm text-indigo-300">All news →</Link>
        </div>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {fresh.map((n) => (
            <a key={n.id} href={n.url} target="_blank" rel="noreferrer" onClick={() => markRead(n.id)} className="group flex min-w-0 flex-col rounded-xl border border-white/[.07] bg-ink-850/60 p-3 transition hover:border-indigo-400/40">
              <div className="flex items-center gap-2 text-[11px] text-ink-400"><span className="chip max-w-[60%] truncate">{n.source}</span><span>{n.published.slice(0, 10)}</span>{news.isNew(n) && <span className="font-bold text-amber-300">new</span>}</div>
              <div className="mt-2 line-clamp-2 break-words text-sm font-semibold leading-snug">{n.title}</div>
              <p className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-ink-400">{n.summary}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold text-indigo-300">{n.thumb ? <><Play size={12} /> Watch</> : <><ExternalLink size={12} /> Open</>}</span>
            </a>
          ))}
          {fresh.length === 0 && <div className="text-sm text-ink-400">{news.items.length ? 'You are all caught up.' : 'Loading the feed…'}</div>}
        </div>
      </section>

      {/* Quick actions */}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { to: '/quiz', icon: GraduationCap, label: 'Take a quiz', c: 'text-violet-300' },
          { to: '/labs', icon: FlaskConical, label: `${LABS.filter(lessonOfLab).length} labs`, c: 'text-emerald-300' },
          { to: '/library', icon: Library, label: `Library (${docs.items.length})`, c: 'text-amber-300' },
          { to: '/assistant', icon: Sparkles, label: 'Ask the AI', c: 'text-indigo-300' },
        ].map((a) => (
          <Link key={a.to} to={a.to} className="card card-hover flex items-center gap-2 p-3 text-sm font-semibold"><a.icon size={16} className={a.c} /> {a.label}</Link>
        ))}
      </section>
    </div>
  )
}
