import { BookMarked, Bot, ExternalLink, FileText, Link2, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react'
import { lazy, Suspense, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal } from '../components/Modal'
import { Empty, Segmented } from '../components/ui'
import { BOOK } from '../content/book'
import { backend, nowIso, uid, useCollection } from '../lib/store'
import type { DocCategory, LibraryDoc, ReadStatus } from '../lib/types'

const PdfViewer = lazy(() => import('../components/PdfViewer'))
export const CATEGORIES: { value: DocCategory; label: string; icon: string }[] = [
  { value: 'paper', label: 'Papers', icon: '📄' }, { value: 'magazine', label: 'Magazines', icon: '📰' }, { value: 'article', label: 'Articles', icon: '📝' },
  { value: 'thesis', label: 'Theses', icon: '🎓' }, { value: 'standard', label: 'Standards', icon: '📏' }, { value: 'book', label: 'Books', icon: '📚' },
  { value: 'slides', label: 'Slides', icon: '🖥️' }, { value: 'other', label: 'Other', icon: '📦' },
]
const STATUS: { value: ReadStatus; label: string; color: string }[] = [
  { value: 'to-read', label: 'To read', color: '#94a3b8' }, { value: 'reading', label: 'Reading', color: '#f59e0b' }, { value: 'done', label: 'Done', color: '#22c55e' },
]
const blank = (): LibraryDoc => ({ id: uid(), title: '', authors: '', category: 'paper', tags: [], notes: '', status: 'to-read', chapterLinks: [], createdAt: nowIso(), updatedAt: nowIso() })

/** Import metadata from a DOI (Crossref, then DataCite — both allow browser CORS). Also accepts arXiv IDs via their DataCite DOI. */
async function fetchDoi(input: string): Promise<Partial<LibraryDoc>> {
  let doi = input.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//, '')
  const arxiv = doi.match(/^(?:arxiv:)?(\d{4}\.\d{4,5})(v\d+)?$/i)
  if (arxiv) doi = `10.48550/arXiv.${arxiv[1]}`
  const cr = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`)
  if (cr.ok) {
    const m = (await cr.json()).message
    return {
      title: m.title?.[0] ?? '', authors: (m.author ?? []).map((a: { given?: string; family?: string }) => `${a.given ?? ''} ${a.family ?? ''}`.trim()).join(', '),
      year: m.issued?.['date-parts']?.[0]?.[0], venue: m['container-title']?.[0] ?? '', url: `https://doi.org/${doi}`,
      category: m.type === 'journal-article' || m.type === 'proceedings-article' ? 'paper' : m.type === 'dissertation' ? 'thesis' : 'article',
    }
  }
  const dc = await fetch(`https://api.datacite.org/dois/${encodeURIComponent(doi)}`)
  if (!dc.ok) throw new Error('DOI not found in Crossref or DataCite')
  const a = (await dc.json()).data.attributes
  return {
    title: a.titles?.[0]?.title ?? '', authors: (a.creators ?? []).map((c: { name: string }) => c.name).join('; '), year: a.publicationYear,
    venue: a.publisher ?? '', url: arxiv ? `https://arxiv.org/abs/${arxiv[1]}` : `https://doi.org/${doi}`, category: 'paper',
  }
}

function DocForm({ initial, onSave, onCancel }: { initial: LibraryDoc; onSave: (d: LibraryDoc, file?: File) => Promise<void>; onCancel: () => void }) {
  const [d, setD] = useState(initial)
  const [file, setFile] = useState<File | undefined>()
  const [doi, setDoi] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = <K extends keyof LibraryDoc>(k: K, v: LibraryDoc[K]) => setD({ ...d, [k]: v })
  const importDoi = async () => {
    setErr(null); setBusy(true)
    try { setD({ ...d, ...(await fetchDoi(doi)) }) } catch (e) { setErr(String((e as Error).message)) } finally { setBusy(false) }
  }
  return (
    <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (!d.title.trim()) return setErr('Title is required'); setBusy(true); try { await onSave({ ...d, updatedAt: nowIso() }, file) } catch (er) { setErr(String((er as Error).message)) } finally { setBusy(false) } }}>
      <div className="flex gap-2">
        <input className="input font-mono" placeholder="DOI or arXiv ID (e.g. 10.1109/… or 2401.01234)" value={doi} onChange={(e) => setDoi(e.target.value)} />
        <button type="button" className="btn-ghost shrink-0" onClick={importDoi} disabled={!doi || busy}><Link2 size={15} /> Import</button>
      </div>
      <div><label className="label">Title</label><input className="input" value={d.title} onChange={(e) => set('title', e.target.value)} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">Authors</label><input className="input" value={d.authors} onChange={(e) => set('authors', e.target.value)} /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">Year</label><input className="input" type="number" value={d.year ?? ''} onChange={(e) => set('year', e.target.value ? Number(e.target.value) : undefined)} /></div>
          <div><label className="label">Venue</label><input className="input" value={d.venue ?? ''} onChange={(e) => set('venue', e.target.value)} placeholder="CHES, HOST…" /></div>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">Category</label><select className="input" value={d.category} onChange={(e) => set('category', e.target.value as DocCategory)}>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
        <div><label className="label">Status</label><select className="input" value={d.status} onChange={(e) => set('status', e.target.value as ReadStatus)}>{STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
      </div>
      <div><label className="label">Open-access link</label><input className="input" value={d.url ?? ''} onChange={(e) => set('url', e.target.value)} placeholder="https://arxiv.org/abs/… or https://eprint.iacr.org/…" /></div>
      <div><label className="label">Tags (comma-separated)</label><input className="input" value={d.tags.join(', ')} onChange={(e) => set('tags', e.target.value.split(',').map((t) => t.trim()).filter(Boolean))} placeholder="PUF, ML attack, IoT" /></div>
      <div>
        <label className="label">Related book chapters</label>
        <div className="flex flex-wrap gap-1.5">{BOOK.chapters.map((c) => <button type="button" key={c.num} onClick={() => set('chapterLinks', d.chapterLinks.includes(c.num) ? d.chapterLinks.filter((x) => x !== c.num) : [...d.chapterLinks, c.num])} className={`chip ${d.chapterLinks.includes(c.num) ? 'border-indigo-400 text-white' : ''}`}>Ch {c.num}</button>)}</div>
      </div>
      <div>
        <label className="label">PDF file {d.fileName && <span className="normal-case text-ink-300">(current: {d.fileName})</span>}</label>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/15 p-3 text-sm text-ink-300 hover:bg-white/[.03]">
          <Upload size={16} /> {file ? `${file.name} (${(file.size / 1e6).toFixed(1)} MB)` : 'Choose a PDF to upload'}
          <input type="file" accept="application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0])} />
        </label>
      </div>
      <div><label className="label">Notes</label><textarea className="input min-h-[90px]" value={d.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Key idea, threat model, what to reproduce, how it relates to your thesis…" /></div>
      {err && <div className="text-sm text-rose-300">{err}</div>}
      <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></div>
    </form>
  )
}

export default function LibraryPage() {
  const docs = useCollection('docs')
  const nav = useNavigate()
  const [cat, setCat] = useState<'all' | DocCategory>('all')
  const [status, setStatus] = useState<'all' | ReadStatus>('all')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<LibraryDoc | null>(null)
  const [viewing, setViewing] = useState<{ doc: LibraryDoc; blob: Blob | null } | null>(null)
  const list = useMemo(() => docs.items
    .filter((d) => (cat === 'all' || d.category === cat) && (status === 'all' || d.status === status))
    .filter((d) => !q || [d.title, d.authors, d.venue, d.notes, ...d.tags].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [docs.items, cat, status, q])
  const save = async (d: LibraryDoc, file?: File) => {
    if (file) {
      const key = `doc-${d.id}.pdf`
      await backend().putFile(key, file)
      d = { ...d, filePath: key, fileName: file.name, fileSize: file.size }
    }
    await docs.upsert(d)
    setEditing(null)
  }
  const open = async (d: LibraryDoc) => setViewing({ doc: d, blob: d.filePath ? await backend().getFileBlob(d.filePath) : null })
  const del = async (d: LibraryDoc) => {
    if (!confirm(`Delete “${d.title}”?`)) return
    if (d.filePath) await backend().deleteFile(d.filePath)
    await docs.remove(d.id)
  }
  const counts = (c: DocCategory) => docs.items.filter((d) => d.category === c).length
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><div className="eyebrow">Research library</div><h1 className="h1 mt-1">Your open-access papers</h1></div>
        <button className="btn-primary" onClick={() => setEditing(blank())}><Plus size={16} /> Add document</button>
      </div>
      <div className="grid grid-cols-4 gap-2 md:grid-cols-8">
        {CATEGORIES.map((c) => (
          <button key={c.value} onClick={() => setCat(cat === c.value ? 'all' : c.value)} className={`card card-hover p-3 text-center ${cat === c.value ? 'border-indigo-400/50' : ''}`}>
            <div className="text-xl">{c.icon}</div><div className="text-[11px] font-semibold">{c.label}</div><div className="font-mono text-xs text-ink-400">{counts(c.value)}</div>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-ink-950/60 px-3"><Search size={16} className="text-ink-400" /><input className="w-full bg-transparent py-2 text-sm outline-none" placeholder="Search title, authors, tags, notes…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <Segmented value={status} onChange={setStatus} options={[{ value: 'all', label: 'All' }, ...STATUS.map((s) => ({ value: s.value, label: s.label }))]} />
      </div>
      {docs.error && <div className="text-sm text-rose-300">{docs.error}</div>}
      {list.length === 0 ? (
        <Empty icon={<BookMarked size={32} />} title={docs.items.length ? 'Nothing matches' : 'Your library is empty'}>Add papers by DOI or arXiv ID, or upload PDFs. Files stay on this device until you connect Supabase in Settings.</Empty>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((d) => {
            const st = STATUS.find((s) => s.value === d.status)!
            return (
              <div key={d.id} className="card card-hover flex flex-col p-4">
                <div className="flex items-start gap-3">
                  <div className="text-2xl">{CATEGORIES.find((c) => c.value === d.category)?.icon}</div>
                  <div className="min-w-0 flex-1">
                    <button onClick={() => open(d)} className="text-left font-semibold leading-snug hover:text-indigo-300">{d.title}</button>
                    <div className="truncate text-xs text-ink-400">{d.authors}{d.year ? ` · ${d.year}` : ''}{d.venue ? ` · ${d.venue}` : ''}</div>
                  </div>
                  <span className="chip shrink-0" style={{ color: st.color, borderColor: st.color + '66' }}>{st.label}</span>
                </div>
                {d.notes && <p className="mt-2 line-clamp-2 text-sm text-ink-300">{d.notes}</p>}
                <div className="mt-3 flex flex-wrap gap-1">{d.tags.map((t) => <span key={t} className="chip text-[10px]">#{t}</span>)}{d.chapterLinks.map((c) => <span key={c} className="chip text-[10px] text-indigo-300">Ch {c}</span>)}</div>
                <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                  {d.filePath && <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => open(d)}><FileText size={14} /> PDF</button>}
                  {d.url && <a className="btn-ghost px-2.5 py-1.5 text-xs" href={d.url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Source</a>}
                  <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => nav(`/assistant?doc=${d.id}`)}><Bot size={14} /> Ask AI</button>
                  <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setEditing(d)}><Pencil size={14} /></button>
                  <button className="btn-ghost px-2.5 py-1.5 text-xs hover:text-rose-300" onClick={() => del(d)} aria-label="Delete"><Trash2 size={14} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing && docs.items.some((x) => x.id === editing.id) ? 'Edit document' : 'Add document'}>
        {editing && <DocForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />}
      </Modal>
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.doc.title ?? ''} wide>
        {viewing && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button className="btn-ghost" onClick={() => nav(`/assistant?doc=${viewing.doc.id}`)}><Bot size={15} /> Chat with this paper</button>
              <a className="btn-ghost" href="https://notebooklm.google.com/" target="_blank" rel="noreferrer"><ExternalLink size={15} /> Open NotebookLM</a>
              {viewing.doc.url && <a className="btn-ghost" href={viewing.doc.url} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Source</a>}
            </div>
            <p className="text-xs text-ink-400">NotebookLM has no public consumer API yet, so this opens it in a new tab; upload the PDF there manually.</p>
            {viewing.blob ? <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-white/[.03]" />}><PdfViewer blob={viewing.blob} /></Suspense> : <div className="rounded-xl border border-white/10 p-6 text-sm text-ink-400">No PDF uploaded for this item.{viewing.doc.notes && <p className="mt-3 whitespace-pre-wrap text-ink-200">{viewing.doc.notes}</p>}</div>}
          </div>
        )}
      </Modal>
    </div>
  )
}
