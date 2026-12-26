import { ListTree, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PaperIntake } from '../components/PaperIntake'
import { Bar } from '../components/ui'
import { META } from '../content/meta'
import { getBookPos, getDocPos } from '../lib/readingPos'
import { useCollection } from '../lib/store'

const COVERS = ['#7a4b22', '#1e4d6b', '#2f5d3a', '#6b2d3f', '#4a3b78', '#7a5a16']
const Cover = ({ title, by, color }: { title: string; by?: string; color: string }) => (
  <div className="flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-r-xl rounded-l-md border-l-[6px] border-black/40 p-3 text-[#fff] shadow-lg transition group-hover:-translate-y-1" style={{ background: `linear-gradient(150deg, ${color}, #14100c)` }}>
    <span className="line-clamp-5 font-display text-sm font-bold leading-snug sm:text-base">{title}</span><span className="line-clamp-2 text-xs opacity-80">{by}</span>
  </div>
)

/** The shelf. Touching a book opens it where the reader stopped. */
export default function BooksPage() {
  const docs = useCollection('docs'), collections = useCollection('collections'), reading = useCollection('reading')
  const [params, setParams] = useSearchParams(), [adding, setAdding] = useState(false)
  useEffect(() => { if (params.get('add')) { setAdding(true); setParams({}, { replace: true }) } }, [params, setParams])
  const books = docs.items.filter((d) => d.category === 'book').sort((a, b) => (getDocPos(b.id)?.at ?? b.createdAt).localeCompare(getDocPos(a.id)?.at ?? a.createdAt))
  const at = getBookPos(), sections = META.chapters.reduce((n, c) => n + c.sections.length, 0)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><h1 className="h1">Books</h1><button className="btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> Add book</button></div>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
        <div>
          <Link to={`/book/${at?.chapter ?? 1}`} className="group block" aria-label={`Open ${META.title}`}>
            <Cover title={META.title} by={`Edition ${META.edition}`} color={COVERS[0]} />
            <div className="mt-2 text-xs text-ink-400">{at ? `Chapter ${at.chapter}, ${at.title}` : 'Start reading'}</div>
            <Bar value={(reading.items.length / sections) * 100} className="mt-1.5 h-1" />
          </Link>
          <Link to="/book/contents" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-300"><ListTree size={13} /> Contents</Link>
        </div>
        {books.map((d, i) => {
          const p = getDocPos(d.id)
          return (
            <Link key={d.id} to={d.filePath ? `/read/${d.id}` : `/library?edit=${d.id}`} className="group block" aria-label={`Open ${d.title}`}>
              <Cover title={d.title} by={d.authors} color={COVERS[(i + 1) % COVERS.length]} />
              <div className="mt-2 text-xs text-ink-400">{!d.filePath ? 'No PDF yet. Tap to add it' : p ? `Page ${p.page} of ${p.pages}` : 'Start reading'}</div>
              {p && <Bar value={(p.page / p.pages) * 100} className="mt-1.5 h-1" />}
            </Link>
          )
        })}
      </div>
      <PaperIntake open={adding} kind="book" onClose={() => setAdding(false)} docs={docs.items} collections={collections.items} upsert={docs.upsert} />
    </div>
  )
}
