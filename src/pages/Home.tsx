import { motion } from 'framer-motion'
import { ArrowRight, BookOpen, ExternalLink, FlaskConical, GraduationCap, Library, Newspaper, Play, Target } from 'lucide-react'
import { useEffect, useState } from 'react'
import AttackMap from '../components/AttackMap'
import { Link } from 'react-router-dom'
import { CHAPTER_ART, META as BOOK } from '../content/meta'
import { LABS } from '../labs'
import { useCollection } from '../lib/store'
import type { NewsItem } from '../lib/types'
import { nextPhdItem } from './phdUtil'


export default function HomePage() {
  const reading = useCollection('reading')
  const attempts = useCollection('quizAttempts')
  const phd = useCollection('phd')
  const docs = useCollection('docs')
  const [news, setNews] = useState<NewsItem[]>([])
  useEffect(() => { fetch('./data/news.json').then((r) => r.json()).then((j) => setNews(j.items ?? [])).catch(() => {}) }, [])
  const totalSections = BOOK.chapters.reduce((a, c) => a + c.sections.length, 0)
  const avg = attempts.items.length ? attempts.items.reduce((a, x) => a + x.score / x.total, 0) / attempts.items.length : null
  const next = nextPhdItem(phd.items)
  const lastRead = [...reading.items].sort((a, b) => b.doneAt.localeCompare(a.doneAt))[0]
  const stats = [
    { label: 'Sections read', value: `${reading.items.length}/${totalSections}`, icon: BookOpen, to: '/book' },
    { label: 'Interactive labs', value: LABS.length, icon: FlaskConical, to: '/labs' },
    { label: 'Quiz average', value: avg === null ? '—' : `${Math.round(avg * 100)}%`, icon: GraduationCap, to: '/quiz' },
    { label: 'Library items', value: docs.items.length, icon: Library, to: '/library' },
  ]
  return (
    <div className="space-y-8">
      <section className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
                    <h1 className="text-[2.1rem] font-extrabold leading-[1.08] tracking-tight md:text-5xl">
            Learn it by <span className="bg-gradient-to-r from-indigo-200 via-indigo-400 to-fuchsia-400 bg-clip-text text-transparent">breaking it</span>.<br />Research it by building it.
          </h1>
          <p className="mt-4 max-w-xl text-ink-300">The whole book as an interactive lab — real AES, ECDSA, CPA, PUF modelling and NTT running in your browser — plus your PhD library, tracker, quizzes and a hardware-security news feed in one place.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link to={lastRead ? `/book/${lastRead.chapter}#s-${lastRead.section}` : '/book/1'} className="btn-primary">{lastRead ? `Continue: §${lastRead.section}` : 'Start with Chapter 1'} <ArrowRight size={16} /></Link>
            <Link to="/labs" className="btn-ghost">Browse {LABS.length} labs</Link>
          </div>
        </div>
        <AttackMap />
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link to={s.to} className="card card-hover block p-4">
              <s.icon size={18} className="text-indigo-300" />
              <div className="mt-2 text-2xl font-bold">{s.value}</div>
              <div className="text-xs text-ink-400">{s.label}</div>
            </Link>
          </motion.div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Link to="/phd" className="card card-hover p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink-300"><Target size={16} className="text-teal-300" /> Next PhD item</div>
          {next ? (<>
            <div className="mt-2 text-lg font-bold">{next.title}</div>
            <div className="text-sm text-ink-400">{next.phase} · due {next.due}</div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-gradient-to-r from-teal-400 to-indigo-400" style={{ width: `${next.progress}%` }} /></div>
          </>) : <div className="mt-2 text-sm text-ink-400">No open items yet. Add your plan in the PhD tracker.</div>}
        </Link>
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink-300"><Newspaper size={16} className="text-amber-300" /> Latest in hardware security</div>
            <Link to="/news" className="shrink-0 text-sm text-indigo-300">See all →</Link>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {news.slice(0, 4).map((n) => (
              <a key={n.id} href={n.url} target="_blank" rel="noreferrer" className="group flex min-w-0 flex-col rounded-xl border border-white/[.07] bg-ink-850/60 p-3 transition hover:border-indigo-400/40">
                <div className="flex items-center gap-2 text-[11px] text-ink-400"><span className="chip max-w-[60%] truncate">{n.source}</span><span>{n.published.slice(0, 10)}</span></div>
                <div className="mt-2 line-clamp-2 break-words text-sm font-semibold leading-snug">{n.title}</div>
                <p className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-ink-400">{n.summary}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold text-indigo-300 group-hover:text-indigo-200">{n.thumb ? <><Play size={12} /> Watch</> : <><ExternalLink size={12} /> Open</>}</span>
              </a>
            ))}
            {news.length === 0 && <div className="text-sm text-ink-400">The feed is refreshed daily by a GitHub Action.</div>}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between"><h2 className="h2">Chapters</h2><Link to="/book" className="text-sm text-indigo-300">All chapters →</Link></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BOOK.chapters.map((c) => {
            const read = reading.items.filter((r) => r.chapter === c.num).length
            return (
              <Link key={c.num} to={`/book/${c.num}`} className="card card-hover group relative overflow-hidden p-4">
                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full transition group-hover:scale-125" style={{ background: `radial-gradient(circle, ${CHAPTER_ART[c.num].hue}40, transparent 70%)` }} />
                <div className="relative flex items-start gap-3">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl" style={{ background: CHAPTER_ART[c.num].hue + '22' }}>{CHAPTER_ART[c.num].icon}</div>
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-ink-400">CH {c.num} · {c.part === 1 ? 'Foundations' : 'Deep dive'}</div>
                    <div className="font-semibold leading-snug">{c.title}</div>
                    <div className="mt-2 flex items-center gap-2 text-xs text-ink-400"><span>{LABS.filter((l) => l.chapter === c.num).length} labs</span>·<span>{read}/{c.sections.length} read</span></div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
