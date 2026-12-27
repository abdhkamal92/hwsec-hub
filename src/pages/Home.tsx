import { ArrowRight, BookOpen, Flame, FlaskConical, GraduationCap, Library, Newspaper, Play, Plus, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { LESSONS, MODULES } from '../academy/plan'
import { lessonDone, lessonStarted, upNext, useAcademyProgress } from '../academy/progress'
import { DailyCheck } from '../components/DailyCheck'
import { ArticlePicks, CourseLines } from '../components/courses/CourseShelf'
import { PaperTalk } from '../components/PaperTalk'
import { ItemModal } from '../components/phd/ItemModal'
import { ItemWork } from '../components/phd/ItemWork'
import { Overview } from '../components/phd/Overview'
import { usePhd } from '../components/phd/usePhd'
import { Bar } from '../components/ui'
import { LABS } from '../labs'
import { useFocus } from '../lib/focus'
import { markRead, useNews } from '../lib/news'
import { useCollection } from '../lib/store'
import type { PhdItem } from '../lib/types'
import { template } from './phdTemplate'
import { activeDays, addDays, dueLabel, nextPhdItem, showDay, streak, today } from './phdUtil'

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening' }

/** The day's page: the PhD first, then a short check, a paper to discuss, the Academy, and a door to everything else. */
export default function HomePage() {
  const phd = usePhd(), daily = useCollection('daily'), docs = useCollection('docs'), attempts = useCollection('quizAttempts'), courses = useCollection('courses')
  const progress = useAcademyProgress(), news = useNews(), { focus } = useFocus()
  const [open, setOpen] = useState<PhdItem | null>(null)
  const now = today(), days = useMemo(() => activeDays(daily.items, phd.journal, courses.items), [daily.items, phd.journal, courses.items]), row = streak(days, now)
  // what is being timed, else what was started, else what the plan says comes next
  const task = phd.items.find((i) => i.id === focus?.itemId && i.status !== 'done') ?? phd.items.filter((i) => i.status === 'in-progress').sort((a, b) => a.due.localeCompare(b.due))[0] ?? nextPhdItem(phd.items)
  const ready = LESSONS.filter((l) => l.load), done = ready.filter((l) => lessonDone(progress[l.id])).length, pct = Math.round((done / ready.length) * 100)
  const lesson = upNext(LESSONS, progress)[0] ?? LESSONS[0], mod = MODULES.find((m) => m.lessons.includes(lesson))!
  const avg = attempts.items.length ? Math.round((attempts.items.reduce((a, x) => a + x.score / x.total, 0) / attempts.items.length) * 100) : null
  const books = docs.items.filter((d) => d.category === 'book').length + 1, fresh = news.items.filter((n) => !news.isRead(n)).slice(0, 3), newCount = news.items.filter(news.isNew).length

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><div className="text-xs text-ink-400">{showDay(now, { weekday: 'long', day: 'numeric', month: 'long' })}</div><h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">{greet()}</h1></div>
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">{Array.from({ length: 7 }, (_, k) => addDays(now, k - 6)).map((d) => <span key={d} title={`${showDay(d)}${days.has(d) ? ': active' : ''}`} className="text-center"><span className={`block h-3 w-3 rounded-full ${days.has(d) ? 'bg-emerald-400' : d === now ? 'border-2 border-amber-400' : 'bg-white/10'}`} /><span className="text-[10px] text-ink-400">{showDay(d, { weekday: 'narrow' })}</span></span>)}</div>
          <span className="flex items-center gap-1 text-sm font-semibold"><Flame size={16} className={row ? 'text-amber-300' : 'text-ink-500'} /> {row} day{row === 1 ? '' : 's'}</span>
        </div>
      </header>

      {/* two columns on a laptop; on a phone one column in the order PhD, check, paper, Academy */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
        <div className="contents lg:block lg:space-y-4">
          <section className="card order-1 space-y-5 p-5" aria-label="PhD progress">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold">My PhD</h2><Link to="/phd" className="flex items-center gap-1 text-sm text-indigo-300">Open the tracker <ArrowRight size={14} /></Link></div>
            {phd.loading ? <div className="h-60 animate-pulse rounded-xl bg-white/[.03]" /> : phd.items.length === 0 ? (
              <div className="space-y-3 rounded-xl border border-dashed border-white/15 p-5">
                <p className="font-semibold">There is no plan yet, so there is no progress to show.</p>
                <p className="text-sm text-ink-400">Start from a ready plan with phases, steps and milestones and change its dates, or add your first task yourself.</p>
                <div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={async () => { for (const t of template()) await phd.save(t) }}><Sparkles size={16} /> Start from a ready plan</button><Link to="/phd?add=1" className="btn-ghost"><Plus size={16} /> Add my first task</Link></div>
              </div>
            ) : (<>
              <Overview phd={phd} onMilestone={setOpen} />
              {task ? (
                <div className="rounded-xl border border-white/[.08] bg-ink-850/60 p-4">
                  <button className="mb-3 block w-full text-left" onClick={() => setOpen(task)}><span className="text-xs text-ink-400">Work on this today · {task.phase} · <span className={task.due < now ? 'text-rose-300' : ''}>{dueLabel(task.due)}</span></span><span className="block font-bold leading-snug hover:text-indigo-300">{task.title}</span></button>
                  <ItemWork key={task.id} item={task} phd={phd} />
                </div>
              ) : <p className="text-sm text-emerald-300">Everything in the plan is done.</p>}
            </>)}
          </section>
          <div className="order-3"><PaperTalk /></div>
        </div>
        <div className="contents lg:block lg:space-y-4">
          <div className="order-2"><DailyCheck days={row} /></div>
          <section className="card order-4 flex flex-col gap-4 p-5" aria-label="Academy progress">
            <div className="flex items-center justify-between"><h2 className="font-bold">Academy</h2><Link to="/academy" className="flex items-center gap-1 text-sm text-indigo-300">All lessons <ArrowRight size={14} /></Link></div>
            <div><div className="mb-1.5 flex justify-between text-sm"><span>{done} of {ready.length} lessons finished</span><b>{pct}%</b></div><Bar value={pct} className="h-2" /></div>
            <Link to={`/academy/${lesson.id}`} className="flex items-center gap-4 rounded-xl border border-white/[.08] p-3 hover:border-indigo-400/50">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full" style={{ background: mod.hue, color: '#120c07' }}><Play size={20} fill="currentColor" className="ml-0.5" /></span>
              <span className="min-w-0"><span className="block text-xs text-ink-400">{lessonStarted(progress[lesson.id]) ? 'Continue' : 'Next lesson'}{lesson.minutes ? ` · ${lesson.minutes} min` : ''}</span><span className="block font-bold leading-snug">{lesson.title}</span></span>
            </Link>
            <div>
              <div className="mb-2 text-xs text-ink-400">Modules</div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {MODULES.map((m) => { const seen = m.lessons.filter((l) => lessonDone(progress[l.id])).length; return <Link key={m.num} to={`/academy#m-${m.num}`} title={`${m.title}: ${seen} of ${m.lessons.length}`} aria-label={`${m.title}: ${seen} of ${m.lessons.length} lessons`} className="rounded-lg p-1.5 text-center text-lg hover:brightness-125" style={{ background: m.hue + '22' }}>{m.icon}<Bar value={(seen / m.lessons.length) * 100} color={m.hue} className="mt-1 h-1" /></Link> })}
              </div>
            </div>
            <CourseLines />
          </section>
        </div>
      </div>

      <ArticlePicks />

      <section aria-label="Everything else" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { to: '/library', icon: Library, label: 'Library', sub: `${docs.items.length} item${docs.items.length === 1 ? '' : 's'}` },
          { to: '/book', icon: BookOpen, label: 'Books', sub: `${books} on the shelf` },
          { to: '/labs', icon: FlaskConical, label: 'Labs', sub: `${LABS.length} to try` },
          { to: '/quiz', icon: GraduationCap, label: 'Quizzes', sub: avg === null ? 'none taken yet' : `average ${avg}%` },
          { to: '/news', icon: Newspaper, label: 'News', sub: newCount ? `${newCount} new` : `${news.items.length} items` },
          { to: '/assistant', icon: Sparkles, label: 'AI assistant', sub: 'ask anything' },
        ].map((a) => <Link key={a.to} to={a.to} className="card card-hover flex items-center gap-3 p-3"><a.icon size={18} className="shrink-0 text-indigo-300" /><span className="min-w-0"><b className="block text-sm">{a.label}</b><span className="block truncate text-xs text-ink-400">{a.sub}</span></span></Link>)}
      </section>

      {fresh.length > 0 && (
        <section className="card p-4">
          <div className="flex items-center justify-between"><h2 className="font-bold">Latest in hardware security</h2><Link to="/news" className="text-sm text-indigo-300">All news →</Link></div>
          <div className="mt-1 divide-y divide-white/[.06]">{fresh.map((n) => <a key={n.id} href={n.url} target="_blank" rel="noreferrer" onClick={() => markRead(n.id)} className="block py-2.5 hover:text-indigo-300"><span className="line-clamp-2 text-sm font-semibold">{n.title}</span><span className="text-xs text-ink-400">{n.source} · {n.published.slice(0, 10)}</span></a>)}</div>
        </section>
      )}
      <ItemModal open={open} phd={phd} docs={docs.items} onClose={() => setOpen(null)} onOpen={setOpen} />
    </div>
  )
}
