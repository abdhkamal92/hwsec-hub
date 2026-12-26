import { BookOpen, Bot, CheckCircle2, ExternalLink, FileText, Newspaper, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useNews } from '../lib/news'
import { docFromNews, findDuplicate } from '../lib/papers'
import { getDocPos } from '../lib/readingPos'
import { buildProfile, loadKeywords, score, splitKeywords } from '../lib/relevance'
import { nowIso, useCollection } from '../lib/store'
import type { LibraryDoc, PaperNotes } from '../lib/types'

const ASK: { key: keyof PaperNotes; q: string }[] = [
  { key: 'problem', q: 'Which problem does it solve, and who is the attacker?' },
  { key: 'method', q: 'How did they do it? Describe the design or the experiment in your own words.' },
  { key: 'results', q: 'What is the strongest number in the paper, and what does it prove?' },
  { key: 'limitations', q: 'What would you criticise as a reviewer?' },
  { key: 'idea', q: 'What can you take from it for your own PhD?' },
]
const noNotes: PaperNotes = { problem: '', method: '', results: '', limitations: '', idea: '' }
const nextAsk = (d?: LibraryDoc) => ASK.find((a) => !d?.structured?.[a.key]?.trim())

/** Asks which paper to read today and leads through it, one question at a time. The answers are the paper's reading notes. */
export function PaperTalk() {
  const docs = useCollection('docs'), phd = useCollection('phd'), colls = useCollection('collections'), news = useNews()
  const [pick, setPick] = useState<string | null>(null), [text, setText] = useState('')
  const candidates = useMemo(() => {
    const at = (d: LibraryDoc) => getDocPos(d.id)?.at ?? ''
    return docs.items.filter((d) => d.category !== 'book' && d.status !== 'done').sort((a, b) => at(b).localeCompare(at(a)) || Number(b.status === 'reading') - Number(a.status === 'reading') || a.createdAt.localeCompare(b.createdAt))
  }, [docs.items])
  const fresh = useMemo(() => {
    const profile = buildProfile(splitKeywords(loadKeywords()), docs.items, phd.items, colls.items)
    return news.items.filter((n) => (n.sourceKind === 'arxiv' || n.sourceKind === 'eprint') && !findDuplicate(docs.items, docFromNews(n))).map((n) => ({ n, s: score(n, profile).score })).sort((a, b) => b.s - a.s)[0]?.n
  }, [news.items, docs.items, phd.items, colls.items])
  const doc = docs.items.find((d) => d.id === pick) ?? candidates[0], ask = nextAsk(doc), pos = doc && getDocPos(doc.id)
  const choose = (id: string) => { setPick(id); setText('') }
  const save = async () => {
    if (!doc || !ask || !text.trim()) return
    setPick(doc.id)
    await docs.upsert({ ...doc, structured: { ...noNotes, ...doc.structured, [ask.key]: text.trim() }, status: doc.status === 'to-read' ? 'reading' : doc.status, updatedAt: nowIso() })
    setText('')
  }
  const add = (
    <div className="flex flex-wrap gap-2 border-t border-white/[.07] pt-3">
      <Link to="/library?add=paper" className="btn-ghost"><Plus size={15} /> Add paper</Link><Link to="/book?add=1" className="btn-ghost"><BookOpen size={15} /> Add book</Link>
    </div>
  )
  return (
    <section className="card flex flex-col gap-3 p-5" aria-label="Paper of the day">
      <h2 className="font-bold">Which paper shall we discuss today?</h2>
      {candidates.length > 0 && (
        <select className="input" value={doc?.id} onChange={(e) => choose(e.target.value)} aria-label="Paper">
          {doc && !candidates.includes(doc) && <option value={doc.id}>{doc.title.slice(0, 90)}</option>}
          {candidates.map((d) => <option key={d.id} value={d.id}>{d.title.slice(0, 90)}</option>)}
        </select>
      )}
      {doc ? (<>
        <div className="flex flex-wrap gap-2">
          {doc.filePath ? <Link to={`/read/${doc.id}`} className="btn-ghost"><FileText size={15} /> {pos ? `Continue at page ${pos.page}` : 'Read it'}</Link> : doc.url && <a href={doc.url} target="_blank" rel="noreferrer" className="btn-ghost"><ExternalLink size={15} /> Open the source</a>}
          <Link to={`/assistant?doc=${doc.id}&preset=discuss`} className="btn-ghost"><Bot size={15} /> Discuss it with the AI</Link>
        </div>
        {ask ? (
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void save() }}>
            <label className="block text-sm font-semibold" htmlFor="paper-answer">{ask.q}</label>
            <textarea id="paper-answer" className="input min-h-[76px]" value={text} onChange={(e) => setText(e.target.value)} placeholder="Two sentences are enough" />
            <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-1 text-xs text-ink-400">{ASK.map((a) => <span key={a.key} className={`h-2 w-5 rounded-full ${doc.structured?.[a.key]?.trim() ? 'bg-emerald-400' : a === ask ? 'bg-indigo-400' : 'bg-white/10'}`} />)}<span className="ml-1">question {ASK.indexOf(ask) + 1} of 5</span></span><button className="btn-primary" disabled={!text.trim()}>Save and go on</button></div>
          </form>
        ) : (
          <div className="rounded-xl bg-emerald-500/10 p-3 text-sm"><p className="flex gap-2"><CheckCircle2 size={18} className="shrink-0 text-emerald-300" /> You answered all five questions. They are in this paper’s reading notes.</p>
            <div className="mt-2 flex flex-wrap gap-2"><Link to={`/library?edit=${doc.id}`} className="btn-ghost py-1.5">See the notes</Link>{doc.status !== 'done' && <button className="btn-ghost py-1.5" onClick={() => { setPick(null); void docs.upsert({ ...doc, status: 'done', updatedAt: nowIso() }) }}>Mark as read, next paper</button>}</div></div>
        )}
      </>) : <p className="text-sm text-ink-400">No open papers in your Library. Add one of yours, or start with this one from the news.</p>}
      {fresh && (
        <div className="rounded-xl border border-white/[.07] p-3 text-sm">
          <div className="flex items-center gap-1.5 text-xs text-ink-400"><Newspaper size={13} /> New and close to your topic</div>
          <a href={fresh.url} target="_blank" rel="noreferrer" className="mt-1 line-clamp-2 font-semibold hover:text-indigo-300">{fresh.title}</a>
          <button className="mt-1.5 text-xs font-semibold text-indigo-300" onClick={async () => { const d = docFromNews(fresh); await docs.upsert(d); choose(d.id) }}>Add it and discuss it</button>
        </div>
      )}
      <div className="mt-auto">{add}</div>
    </section>
  )
}
