import { BookOpen, Clapperboard, FileSearch, FileText, FlaskConical, Highlighter, ListVideo, Loader2, Search, X } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { lessonOfLab, LESSONS } from '../academy/plan'
import { LABS } from '../labs'
import { allCourses } from '../lib/courses'
import { useBackClose } from '../lib/back'
import { searchText } from '../lib/fulltext'
import { backend } from '../lib/store'
import type { Highlight, LibraryDoc } from '../lib/types'

interface Hit { group: 'Academy' | 'Courses' | 'Book' | 'Labs' | 'Library' | 'Highlights & notes' | 'Inside PDFs'; title: string; sub?: string; to: string }
const ICON: Record<Hit['group'], ReactNode> = { Academy: <Clapperboard size={14} />, Courses: <ListVideo size={14} />, 'Book': <BookOpen size={14} />, Labs: <FlaskConical size={14} />, Library: <FileText size={14} />, 'Highlights & notes': <Highlighter size={14} />, 'Inside PDFs': <FileSearch size={14} /> }
const snip = (t: string, i: number, n: number) => (i > 50 ? '…' : '') + t.slice(Math.max(0, i - 50), i + n + 80).replace(/\s+/g, ' ').replace(/[\^_]\{([^}]*)\}/g, '$1') + '…'

/** One search box over the lessons, labs, book, library metadata and notes, highlights, and the text of every PDF. */
export function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[]>([])
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useBackClose(open, onClose)
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 50); else { setQ(''); setHits([]) } }, [open])
  useEffect(() => {
    const needle = q.trim().toLowerCase()
    if (needle.length < 2) { setHits([]); return }
    let live = true
    const t = setTimeout(async () => {
      setBusy(true)
      const out: Hit[] = []
      for (const l of LESSONS) if (l.load && `${l.title} ${l.summary}`.toLowerCase().includes(needle)) out.push({ group: 'Academy', title: `${l.no} ${l.title}`, sub: l.summary, to: `/academy/${l.id}` })
      for (const l of LABS) if (l.title.toLowerCase().includes(needle)) out.push({ group: 'Labs', title: l.title, sub: lessonOfLab(l)?.lesson.title, to: `/labs/${l.id}` })
      for (const c of allCourses(await backend().list('courses'))) {
        if (`${c.title} ${c.author}`.toLowerCase().includes(needle)) out.push({ group: 'Courses', title: c.title, sub: c.author, to: `/academy/course/${c.id}` })
        for (const l of c.lessons) if (l.title.toLowerCase().includes(needle)) out.push({ group: 'Courses', title: l.title, sub: c.title, to: `/academy/course/${c.id}?l=${l.id}` })
      }
      const { BOOK } = await import('../content/book')
      for (const c of BOOK.chapters) for (const s of c.sections) {
        if (s.title.toLowerCase().includes(needle)) { out.push({ group: 'Book', title: `§${s.num} ${s.title}`, sub: `Chapter ${c.num}`, to: `/book/${c.num}#s-${s.num}` }); continue }
        for (const b of s.blocks) {
          const text = 'text' in b ? b.text : b.t === 'labels' ? b.items.join(' ') : ''
          const i = text.toLowerCase().indexOf(needle)
          if (i >= 0) { out.push({ group: 'Book', title: `§${s.num} ${s.title}`, sub: snip(text, i, needle.length), to: `/book/${c.num}#s-${s.num}` }); break }
        }
      }
      const docs = await backend().list('docs') as LibraryDoc[]
      for (const d of docs) {
        const hay = [d.title, d.authors, d.venue, d.abstract, d.notes, d.doi, d.arxivId, ...Object.values(d.structured ?? {}), ...d.tags].filter(Boolean).join(' \u2022 ')
        const i = hay.toLowerCase().indexOf(needle)
        if (i >= 0) out.push({ group: 'Library', title: d.title, sub: i < d.title.length ? [d.authors, d.year].filter(Boolean).join(' · ') : snip(hay, i, needle.length), to: `/library?edit=${d.id}` })
      }
      const hls = await backend().list('highlights') as Highlight[]
      for (const h of hls) {
        const hay = `${h.text} ${h.note}`
        const i = hay.toLowerCase().indexOf(needle)
        if (i < 0) continue
        const d = h.docId ? docs.find((x) => x.id === h.docId) : undefined
        out.push({ group: 'Highlights & notes', title: h.kind === 'book' ? `Book §${h.section}` : `${d?.title ?? 'PDF'} · p.${h.page}`, sub: snip(hay, i, needle.length), to: h.kind === 'book' ? `/book/${h.chapter}#s-${h.section}` : `/read/${h.docId}?page=${h.page}` })
      }
      if (live) setHits([...out])
      if (needle.length >= 3) {
        const th = await searchText(needle, undefined, 30)
        for (const h of th) { const d = docs.find((x) => x.id === h.docId); if (d) out.push({ group: 'Inside PDFs', title: `${d.title} · p.${h.page}`, sub: h.snippet, to: `/read/${d.id}?page=${h.page}&q=${encodeURIComponent(q.trim())}` }) }
      }
      if (live) { setHits(out); setBusy(false) }
    }, 250)
    return () => { live = false; clearTimeout(t) }
  }, [q])
  if (!open) return null
  const groups = [...new Set(hits.map((h) => h.group))]
  return createPortal(
    <div className="fixed inset-0 z-[60] bg-black/60" onClick={onClose}>
      <div className="safe-top mx-auto flex h-full max-w-2xl flex-col bg-ink-900 md:mt-16 md:h-[75vh] md:rounded-2xl md:border md:border-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-white/[.07] px-3 py-2.5">
          <Search size={18} className="shrink-0 text-ink-400" />
          <input ref={input} className="min-w-0 flex-1 bg-transparent py-1 text-base outline-none" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search lessons, labs, papers, notes and PDF text…" />
          {busy && <Loader2 size={16} className="animate-spin text-ink-400" />}
          <button className="btn-ghost px-2 py-1" onClick={onClose} aria-label="Close search"><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {q.trim().length >= 2 && !busy && hits.length === 0 && <div className="p-4 text-sm text-ink-400">Nothing found for “{q}”.</div>}
          {q.trim().length < 2 && <div className="p-4 text-sm text-ink-400">Searches lessons, lab titles, the book, your library (titles, abstracts, reading notes, tags), highlights and notes, and the full text of every PDF you added.</div>}
          {groups.map((g) => (
            <div key={g} className="mb-3">
              <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{ICON[g]} {g} · {hits.filter((h) => h.group === g).length}</div>
              {hits.filter((h) => h.group === g).slice(0, g === 'Book' ? 8 : 20).map((h, i) => (
                <button key={i} className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-white/[.05]" onClick={() => { onClose(); nav(h.to) }}>
                  <div className="truncate text-sm font-semibold">{h.title}</div>
                  {h.sub && <div className="line-clamp-2 break-words text-xs text-ink-400">{h.sub}</div>}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}
