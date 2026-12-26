import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BOOK, CHAPTER_ART, sectionText } from '../content/book'
import { LABS } from '../labs'
import { useCollection } from '../lib/store'

export default function BookContentsPage() {
  const [q, setQ] = useState('')
  const reading = useCollection('reading')
  const hits = useMemo(() => {
    if (q.trim().length < 3) return []
    const needle = q.toLowerCase()
    const out: { ch: number; sec: string; title: string; snippet: string }[] = []
    for (const c of BOOK.chapters) for (const s of c.sections) {
      const t = sectionText(s), i = t.toLowerCase().indexOf(needle)
      if (i >= 0 || s.title.toLowerCase().includes(needle)) out.push({ ch: c.num, sec: s.num, title: s.title, snippet: i >= 0 ? '…' + t.slice(Math.max(0, i - 60), i + 120) + '…' : '' })
    }
    return out.slice(0, 40)
  }, [q])
  return (
    <div className="space-y-6">
      <div>
        <Link to="/book" className="text-sm text-ink-400 hover:text-ink-100">← Books</Link>
        <h1 className="h1 mt-1">{BOOK.title}</h1>
        <p className="mt-2 max-w-2xl text-ink-400">Nine chapters in two parts. Every section keeps the original text, with the interactive labs placed where they belong.</p>
      </div>
      <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-950/60 px-3"><Search size={16} className="text-ink-400" /><input className="w-full bg-transparent py-2.5 text-sm outline-none" placeholder="Search the whole book (e.g. fuzzy extractor, Rowhammer, SIGMA)…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {hits.length > 0 && (
        <div className="card divide-y divide-white/[.05]">
          {hits.map((h) => (
            <Link key={h.sec} to={`/book/${h.ch}#s-${h.sec}`} className="block p-3 hover:bg-white/[.03]">
              <div className="text-sm font-semibold">§{h.sec} {h.title}</div>
              {h.snippet && <div className="mt-0.5 text-xs text-ink-400">{h.snippet}</div>}
            </Link>
          ))}
        </div>
      )}
      {[1, 2].map((part) => (
        <section key={part}>
          <h2 className="mb-3 font-mono text-xs uppercase tracking-[.2em] text-ink-400">Part {part === 1 ? 'I · Foundations' : 'II · Deep dives'}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {BOOK.chapters.filter((c) => c.part === part).map((c) => {
              const read = reading.items.filter((r) => r.chapter === c.num).length
              const pct = Math.round((read / c.sections.length) * 100)
              return (
                <Link key={c.num} to={`/book/${c.num}`} className="card card-hover p-5">
                  <div className="flex items-start gap-4">
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: CHAPTER_ART[c.num].hue + '22', boxShadow: `0 0 30px -10px ${CHAPTER_ART[c.num].hue}` }}>{CHAPTER_ART[c.num].icon}</div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-xs text-ink-400">Chapter {c.num}</div>
                      <div className="text-lg font-bold leading-snug">{c.title}</div>
                      <div className="mt-1 text-sm text-ink-400">{c.subtitle}</div>
                      <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                        <span className="chip">{c.sections.length} sections</span><span className="chip">{LABS.filter((l) => l.chapter === c.num).length} labs</span>
                        <span className="chip">{c.cyu.length} self-checks</span><span className="chip">{c.problems.length} problems</span>
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: CHAPTER_ART[c.num].hue }} /></div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
