import { BookMarked, BookOpen, Bot, CheckSquare, Download, ExternalLink, FileSearch, FileText, FolderPlus, GitCompare, Link2, Loader2, Pencil, Plus, RefreshCw, Search, Square, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Modal } from '../components/Modal'
import { fillGaps, PaperIntake } from '../components/PaperIntake'
import { Empty, Segmented } from '../components/ui'
import { META as BOOK } from '../content/meta'
import { saveOrShare } from '../lib/backup'
import { CATEGORIES, COLL_COLORS, STATUS } from '../lib/categories'
import { toBibtex, toRis } from '../lib/cite'
import { dropDocText, indexDoc, indexMissing, searchText, type TextHit, useIndexStatus } from '../lib/fulltext'
import { findDuplicate, lookup, parseRef } from '../lib/papers'
import { describePdf } from '../lib/pdfmeta'
import { getDocPos } from '../lib/readingPos'
import { clearIncomingShare, useIncomingShare } from '../lib/share'
import { backend, fileKey, nowIso, uid, useCollection } from '../lib/store'
import { type DocCategory, type DocCollection, type LibraryDoc, PAPER_NOTE_FIELDS, type PaperNotes, type ReadStatus } from '../lib/types'
import { loadZotero } from '../lib/zotero'

export { CATEGORIES }
const emptyNotes = (): PaperNotes => ({ problem: '', method: '', results: '', limitations: '', idea: '' })

function DocEditor({ initial, docs, collections, onSave, onCancel }: { initial: LibraryDoc; docs: LibraryDoc[]; collections: DocCollection[]; onSave: (d: LibraryDoc, file?: File) => Promise<void>; onCancel: () => void }) {
  const [d, setD] = useState(initial)
  const [tab, setTab] = useState<'notes' | 'details'>(initial.title ? 'notes' : 'details')
  const [file, setFile] = useState<File | undefined>()
  const [ident, setIdent] = useState('')
  const [reading, setReading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = <K extends keyof LibraryDoc>(k: K, v: LibraryDoc[K]) => setD({ ...d, [k]: v })
  const notes = d.structured ?? emptyNotes()
  const dup = findDuplicate(docs, d, d.id)
  // a chosen PDF fills the fields that are still empty
  const pick = async (f?: File) => {
    if (!f) return
    setFile(f); setErr(null); setReading(true)
    try { const { meta } = await describePdf(f, f.name, d.category); setD((x) => fillGaps(x, meta)) } catch { setErr('The details could not be read from this file. You can still save it.') } finally { setReading(false) }
  }
  const importId = async () => {
    const ref = parseRef(ident)
    if (!ref) return setErr('No DOI, arXiv id or link found')
    setErr(null); setBusy(true)
    try { const { pdfUrl: _p, sources: _s, ...m } = await lookup(ref); setD({ ...d, ...Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined)) }) } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (!d.title.trim()) { setTab('details'); return setErr('Title is required') } setBusy(true); try { await onSave({ ...d, updatedAt: nowIso() }, file) } catch (er) { setErr(String((er as Error).message)) } finally { setBusy(false) } }}>
      <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/15 p-3 text-sm text-ink-300 hover:bg-white/[.03]">
        {reading ? <Loader2 size={16} className="shrink-0 animate-spin" /> : <Upload size={16} className="shrink-0" />}
        <span className="min-w-0 flex-1 truncate">{reading ? 'Reading the details from the PDF…' : file ? `${file.name} (${(file.size / 1e6).toFixed(1)} MB), saved when you press Save` : d.fileName ? `${d.fileName}. Tap to replace it` : 'Upload the PDF of this item'}</span>
        <input type="file" accept="application/pdf,.pdf" className="hidden" aria-label="Upload the PDF" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'notes', label: 'Reading notes' }, { value: 'details', label: 'Details' }]} />
      {tab === 'notes' ? (
        <div className="space-y-2.5">
          {PAPER_NOTE_FIELDS.map((f) => (
            <div key={f.key}>
              <label className="label">{f.label}</label>
              <textarea className="input min-h-[64px] text-sm" value={notes[f.key]} placeholder={f.hint} onChange={(e) => set('structured', { ...notes, [f.key]: e.target.value })} />
            </div>
          ))}
          <div><label className="label">Free notes</label><textarea className="input min-h-[90px] text-sm" value={d.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Anything else: quotes, questions for your supervisor, what to reproduce…" /></div>
        </div>
      ) : (<>
        <div className="flex gap-2">
          <input className="input font-mono text-sm" placeholder="DOI, arXiv id or link to fill the fields" value={ident} onChange={(e) => setIdent(e.target.value)} />
          <button type="button" className="btn-ghost shrink-0" onClick={importId} disabled={!ident || busy}><Link2 size={15} /> Fill</button>
        </div>
        <div><label className="label">Title</label><input className="input" value={d.title} onChange={(e) => set('title', e.target.value)} /></div>
        {dup && <div className="rounded-lg bg-amber-400/10 p-2 text-xs text-amber-100">Looks like a duplicate of “{dup.title}”.</div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Authors</label><input className="input" value={d.authors} onChange={(e) => set('authors', e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label">Year</label><input className="input" type="number" value={d.year ?? ''} onChange={(e) => set('year', e.target.value ? Number(e.target.value) : undefined)} /></div>
            <div><label className="label">{d.category === 'book' ? 'Publisher' : 'Venue'}</label><input className="input" value={d.venue ?? ''} onChange={(e) => set('venue', e.target.value)} placeholder={d.category === 'book' ? 'Springer, Wiley…' : 'CHES, HOST…'} /></div>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">DOI</label><input className="input font-mono text-sm" value={d.doi ?? ''} onChange={(e) => set('doi', e.target.value.trim().toLowerCase() || undefined)} /></div>
          <div><label className="label">{d.category === 'book' ? 'ISBN' : 'arXiv id'}</label>{d.category === 'book' ? <input className="input font-mono text-sm" value={d.isbn ?? ''} onChange={(e) => set('isbn', e.target.value.replace(/[^\dXx]/g, '') || undefined)} /> : <input className="input font-mono text-sm" value={d.arxivId ?? ''} onChange={(e) => set('arxivId', e.target.value.trim() || undefined)} />}</div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Category</label><select className="input" value={d.category} onChange={(e) => set('category', e.target.value as DocCategory)}>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
          <div><label className="label">Status</label><select className="input" value={d.status} onChange={(e) => set('status', e.target.value as ReadStatus)}>{STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
        </div>
        <div><label className="label">Open-access link</label><input className="input" value={d.url ?? ''} onChange={(e) => set('url', e.target.value)} placeholder="https://arxiv.org/abs/… or https://eprint.iacr.org/…" /></div>
        {collections.length > 0 && (
          <div><label className="label">Collections</label>
            <div className="flex flex-wrap gap-1.5">{collections.map((c) => { const on = d.collectionIds?.includes(c.id); return <button type="button" key={c.id} onClick={() => set('collectionIds', on ? d.collectionIds!.filter((x) => x !== c.id) : [...(d.collectionIds ?? []), c.id])} className="chip" style={on ? { borderColor: c.color, color: c.color } : undefined}>{c.name}</button> })}</div>
          </div>
        )}
        <div><label className="label">Tags (comma-separated)</label><input className="input" value={d.tags.join(', ')} onChange={(e) => set('tags', e.target.value.split(',').map((t) => t.trim()).filter(Boolean))} placeholder="PUF, ML attack, IoT" /></div>
        <div>
          <label className="label">Related book chapters</label>
          <div className="flex flex-wrap gap-1.5">{BOOK.chapters.map((c) => <button type="button" key={c.num} onClick={() => set('chapterLinks', d.chapterLinks.includes(c.num) ? d.chapterLinks.filter((x) => x !== c.num) : [...d.chapterLinks, c.num])} className={`chip ${d.chapterLinks.includes(c.num) ? 'border-indigo-400 text-white' : ''}`}>Ch {c.num}</button>)}</div>
        </div>
        {d.abstract && <details className="text-xs text-ink-300"><summary className="cursor-pointer text-ink-400">Abstract</summary><p className="mt-1 leading-relaxed">{d.abstract}</p></details>}
      </>)}
      {err && <div className="text-sm text-rose-300">{err}</div>}
      <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button><button className="btn-primary" disabled={busy || reading}>{busy ? 'Saving…' : 'Save'}</button></div>
    </form>
  )
}

function CollectionsModal({ open, onClose, collections, docs }: { open: boolean; onClose: () => void; collections: ReturnType<typeof useCollection<'collections'>>; docs: LibraryDoc[] }) {
  const [name, setName] = useState('')
  const add = async () => { if (!name.trim()) return; await collections.upsert({ id: uid(), name: name.trim(), color: COLL_COLORS[collections.items.length % COLL_COLORS.length], createdAt: nowIso(), updatedAt: nowIso() }); setName('') }
  return (
    <Modal open={open} onClose={onClose} title="Collections">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void add() }}>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. PUFchain, Secure enrollment, Attestation" />
        <button className="btn-primary shrink-0" disabled={!name.trim()}><Plus size={15} /> Add</button>
      </form>
      <div className="mt-3 space-y-2">
        {collections.items.map((c) => (
          <div key={c.id} className="flex items-center gap-2 rounded-xl border border-white/[.07] p-2">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: c.color }} />
            <input className="min-w-0 flex-1 bg-transparent text-sm outline-none" defaultValue={c.name} onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && collections.upsert({ ...c, name: e.target.value.trim(), updatedAt: nowIso() })} />
            <span className="text-xs text-ink-400">{docs.filter((d) => d.collectionIds?.includes(c.id)).length}</span>
            <button className="btn-ghost px-2 py-1 hover:text-rose-300" aria-label={`Delete ${c.name}`} onClick={() => confirm(`Delete collection “${c.name}”? Papers stay in the library.`) && collections.remove(c.id)}><Trash2 size={14} /></button>
          </div>
        ))}
        {collections.items.length === 0 && <p className="text-sm text-ink-400">Group papers by research thread. A paper can be in several collections.</p>}
      </div>
    </Modal>
  )
}

export default function LibraryPage() {
  const docs = useCollection('docs')
  const collections = useCollection('collections')
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const share = useIncomingShare()
  const idx = useIndexStatus()
  const [cat, setCat] = useState<'all' | DocCategory>('all')
  const [coll, setColl] = useState<string>('all')
  const [status, setStatus] = useState<'all' | ReadStatus>('all')
  const [q, setQ] = useState('')
  const [inPdf, setInPdf] = useState(false)
  const [textHits, setTextHits] = useState<TextHit[] | null>(null)
  const [editing, setEditing] = useState<LibraryDoc | null>(null)
  const [intake, setIntake] = useState<DocCategory | null>(null)
  const [manage, setManage] = useState(false)
  const [sel, setSel] = useState<Set<string> | null>(null)

  // deep links: ?intake=share (from the share sheet), ?add=1, ?edit=<id>
  useEffect(() => {
    if (params.get('intake') || params.get('add')) { setIntake(params.get('add') === 'book' ? 'book' : 'paper'); setParams({}, { replace: true }) }
  }, [params, setParams])
  useEffect(() => {
    const id = params.get('edit')
    if (id && !docs.loading) { const d = docs.items.find((x) => x.id === id); if (d) setEditing(d); setParams({}, { replace: true }) }
  }, [params, docs.loading, docs.items, setParams])
  useEffect(() => { if (share) setIntake('paper') }, [share])
  // build the full-text index for PDFs added before v0.9, in the background
  useEffect(() => { if (!docs.loading && docs.items.length) { const t = setTimeout(() => void indexMissing(docs.items), 1500); return () => clearTimeout(t) } }, [docs.loading, docs.items])

  useEffect(() => {
    if (!inPdf || q.trim().length < 3) { setTextHits(null); return }
    let live = true
    const t = setTimeout(async () => { const h = await searchText(q); if (live) setTextHits(h) }, 300)
    return () => { live = false; clearTimeout(t) }
  }, [q, inPdf, idx.done])

  const recent = useMemo(() => docs.items.map((d) => ({ d, pos: d.filePath ? getDocPos(d.id) : null })).filter((x) => x.pos).sort((a, b) => b.pos!.at.localeCompare(a.pos!.at)).slice(0, 3), [docs.items])
  const list = useMemo(() => docs.items
    .filter((d) => (cat === 'all' || d.category === cat) && (status === 'all' || d.status === status) && (coll === 'all' || d.collectionIds?.includes(coll)))
    .filter((d) => !q || [d.title, d.authors, d.venue, d.notes, d.abstract, d.doi, d.arxivId, ...Object.values(d.structured ?? {}), ...d.tags].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [docs.items, cat, status, coll, q])
  const save = async (d: LibraryDoc, file?: File) => {
    if (file) {
      const key = fileKey(d.id)
      await backend().putFile(key, file)
      if (d.filePath) await backend().deleteFile(d.filePath)
      d = { ...d, filePath: key, fileName: file.name, fileSize: file.size }
      void indexDoc(d, file).catch(() => {})
    }
    await docs.upsert(d)
    setEditing(null)
  }
  const open = (d: LibraryDoc) => d.filePath ? nav(`/read/${d.id}`) : d.url ? window.open(d.url, '_blank', 'noreferrer') : setEditing(d)
  const del = async (d: LibraryDoc) => {
    if (d.filePath) await backend().deleteFile(d.filePath)
    await dropDocText(d.id)
    await docs.remove(d.id)
  }
  const selected = docs.items.filter((d) => sel?.has(d.id))
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const exportCites = async (fmt: 'bib' | 'ris', items: LibraryDoc[]) => {
    const txt = fmt === 'bib' ? toBibtex(items) : toRis(items)
    const name = coll !== 'all' ? collections.items.find((c) => c.id === coll)?.name ?? 'library' : 'library'
    await saveOrShare(new Blob([txt], { type: fmt === 'bib' ? 'application/x-bibtex' : 'application/x-research-info-systems' }), `${name.replace(/[^\w-]+/g, '_')}.${fmt}`)
  }
  const docById = (id: string) => docs.items.find((d) => d.id === id)
  const zot = loadZotero()

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><div className="eyebrow">Research library</div><h1 className="h1 mt-1">Papers, books and articles</h1></div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => setIntake('paper')}><Plus size={16} /> Add paper</button>
          <button className="btn-primary" onClick={() => setIntake('book')}><BookOpen size={16} /> Add book</button>
        </div>
      </div>
      <p className="-mt-2 text-xs text-ink-400">Upload PDFs, paste a DOI, arXiv id or link, or share a paper from Chrome or Gmail. Title, authors, year and the rest are filled in for you. The Android file picker also shows Google Drive.</p>
      {idx.running && <div className="flex items-center gap-2 text-xs text-ink-400"><Loader2 size={13} className="animate-spin" /> Indexing PDF text for search {idx.done}/{idx.total}: <span className="truncate">{idx.current}</span></div>}

      {recent.length > 0 && !sel && (
        <div>
          <div className="label">Continue reading</div>
          <div className="grid gap-2 sm:grid-cols-3">
            {recent.map(({ d, pos }) => (
              <button key={d.id} onClick={() => nav(`/read/${d.id}`)} className="card card-hover p-3 text-left">
                <div className="line-clamp-2 text-sm font-semibold">{d.title}</div>
                <div className="mt-1 text-[11px] text-ink-400">Page {pos!.page} of {pos!.pages}</div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-indigo-400" style={{ width: `${(pos!.page / pos!.pages) * 100}%` }} /></div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* collections */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button className={`chip shrink-0 ${coll === 'all' ? 'border-indigo-400 text-white' : ''}`} onClick={() => setColl('all')}>All · {docs.items.length}</button>
        {collections.items.map((c) => (
          <button key={c.id} className="chip shrink-0" style={coll === c.id ? { borderColor: c.color, color: c.color } : undefined} onClick={() => setColl(coll === c.id ? 'all' : c.id)}>
            <span className="h-2 w-2 rounded-full" style={{ background: c.color }} /> {c.name} · {docs.items.filter((d) => d.collectionIds?.includes(c.id)).length}
          </button>
        ))}
        <button className="chip shrink-0 text-ink-400" onClick={() => setManage(true)}><FolderPlus size={12} /> {collections.items.length ? 'Manage' : 'New collection'}</button>
      </div>

      <div className="grid grid-cols-4 gap-2 md:grid-cols-8">
        {CATEGORIES.map((c) => (
          <button key={c.value} onClick={() => setCat(cat === c.value ? 'all' : c.value)} className={`card card-hover p-2.5 text-center ${cat === c.value ? 'border-indigo-400/50' : ''}`}>
            <div className="text-lg">{c.icon}</div><div className="text-[11px] font-semibold">{c.label}</div><div className="font-mono text-xs text-ink-400">{docs.items.filter((d) => d.category === c.value).length}</div>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-w-0 flex-1 basis-60 items-center gap-2 rounded-xl border border-white/10 bg-ink-950/60 px-3"><Search size={16} className="shrink-0 text-ink-400" /><input className="w-full bg-transparent py-2 text-sm outline-none" placeholder={inPdf ? 'Search inside every PDF…' : 'Search titles, authors, notes, tags…'} value={q} onChange={(e) => setQ(e.target.value)} />{q && <button onClick={() => setQ('')} aria-label="Clear search"><X size={14} /></button>}</label>
        <button className={`chip ${inPdf ? 'border-indigo-400 text-white' : ''}`} onClick={() => setInPdf(!inPdf)}><FileSearch size={12} /> Inside PDFs</button>
        <Segmented value={status} onChange={setStatus} options={[{ value: 'all', label: 'All' }, ...STATUS.map((s) => ({ value: s.value, label: s.label }))]} />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button className="btn-ghost px-2.5 py-1 text-xs" onClick={() => setSel(sel ? null : new Set())}>{sel ? <><X size={13} /> Done selecting</> : <><CheckSquare size={13} /> Select</>}</button>
        <button className="btn-ghost px-2.5 py-1 text-xs" onClick={() => exportCites('bib', list)} disabled={!list.length}><Download size={13} /> BibTeX ({list.length})</button>
        <button className="btn-ghost px-2.5 py-1 text-xs" onClick={() => exportCites('ris', list)} disabled={!list.length}><Download size={13} /> RIS</button>
        <Link to="/settings#zotero" className="btn-ghost px-2.5 py-1 text-xs"><RefreshCw size={13} /> Zotero{zot.lastSync ? ` · synced ${zot.lastSync.slice(0, 10)}` : ''}</Link>
      </div>

      {sel && (
        <div className="sticky top-14 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-400/30 bg-ink-900/95 p-2 text-xs">
          <span className="font-semibold">{sel.size} selected</span>
          <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setSel(new Set(list.map((d) => d.id)))}>All</button>
          <select className="input w-auto py-1 text-xs" value="" onChange={async (e) => { const c = e.target.value; if (!c) return; for (const d of selected) if (!d.collectionIds?.includes(c)) await docs.upsert({ ...d, collectionIds: [...(d.collectionIds ?? []), c], updatedAt: nowIso() }) }} disabled={!sel.size || !collections.items.length}>
            <option value="">Add to collection…</option>{collections.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button className="btn-ghost px-2 py-1 text-xs" disabled={!sel.size} onClick={() => exportCites('bib', selected)}><Download size={13} /> .bib</button>
          <button className="btn-ghost px-2 py-1 text-xs" disabled={!sel.size} onClick={() => exportCites('ris', selected)}><Download size={13} /> .ris</button>
          <button className="btn-ghost px-2 py-1 text-xs" disabled={sel.size < 2 || sel.size > 5} onClick={() => nav(`/assistant?docs=${[...sel].join(',')}&preset=compare`)}><GitCompare size={13} /> Compare with AI</button>
          <button className="btn-ghost px-2 py-1 text-xs hover:text-rose-300" disabled={!sel.size} onClick={async () => { if (!confirm(`Delete ${sel.size} item(s) and their PDFs?`)) return; for (const d of selected) await del(d); setSel(new Set()) }}><Trash2 size={13} /> Delete</button>
        </div>
      )}

      {textHits && (
        <div className="card p-3">
          <div className="label">Inside PDFs · {textHits.length} page{textHits.length === 1 ? '' : 's'}</div>
          <div className="space-y-1.5">
            {textHits.map((h) => { const d = docById(h.docId); return d && (
              <Link key={h.docId + h.page} to={`/read/${h.docId}?page=${h.page}&q=${encodeURIComponent(q)}`} className="block rounded-lg px-2 py-1.5 hover:bg-white/[.04]">
                <div className="truncate text-sm font-semibold">{d.title} <span className="font-mono text-xs font-normal text-ink-400">p.{h.page}</span></div>
                <div className="line-clamp-2 break-words text-xs text-ink-400">{h.snippet}</div>
              </Link>
            ) })}
            {textHits.length === 0 && <div className="text-sm text-ink-400">No page contains that text{idx.running ? ' yet (indexing is still running)' : ''}.</div>}
          </div>
        </div>
      )}

      {docs.error && <div className="text-sm text-rose-300">{docs.error}</div>}
      {list.length === 0 ? (
        <Empty icon={<BookMarked size={32} />} title={docs.items.length ? 'Nothing matches' : 'Your library is empty'}>Upload PDFs of papers and books, add papers by DOI or arXiv id, or share them from your browser. Files stay on this device and are included in the full backup.</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {list.map((d) => {
            const st = STATUS.find((s) => s.value === d.status)!
            const filled = d.structured ? Object.values(d.structured).filter((v) => v.trim()).length : 0
            return (
              <div key={d.id} className={`card card-hover flex min-w-0 flex-col p-4 ${sel?.has(d.id) ? 'border-indigo-400/60' : ''}`} onClick={sel ? () => toggle(d.id) : undefined}>
                <div className="flex items-start gap-3">
                  {sel ? <button className="mt-0.5 text-indigo-300" aria-label="Select">{sel.has(d.id) ? <CheckSquare size={20} /> : <Square size={20} />}</button> : <div className="text-2xl">{CATEGORIES.find((c) => c.value === d.category)?.icon}</div>}
                  <div className="min-w-0 flex-1">
                    <button onClick={(e) => { if (sel) return; e.stopPropagation(); open(d) }} className="text-left font-semibold leading-snug hover:text-indigo-300">{d.title}</button>
                    <div className="truncate text-xs text-ink-400">{d.authors}{d.year ? ` · ${d.year}` : ''}{d.venue ? ` · ${d.venue}` : ''}</div>
                  </div>
                  <span className="chip shrink-0" style={{ color: st.color, borderColor: st.color + '66' }}>{st.label}</span>
                </div>
                {(d.structured?.problem || d.notes) && <p className="mt-2 line-clamp-2 text-sm text-ink-300">{d.structured?.problem || d.notes}</p>}
                <div className="mt-2 flex flex-wrap gap-1">
                  {d.collectionIds?.map((id) => { const c = collections.items.find((x) => x.id === id); return c && <span key={id} className="chip text-[10px]" style={{ color: c.color, borderColor: c.color + '66' }}>{c.name}</span> })}
                  {d.tags.map((t) => <span key={t} className="chip text-[10px]">#{t}</span>)}
                  {d.chapterLinks.map((c) => <span key={c} className="chip text-[10px] text-indigo-300">Ch {c}</span>)}
                  {filled > 0 && <span className="chip text-[10px] text-emerald-300">notes {filled}/5</span>}
                  {d.zoteroKey && <span className="chip text-[10px] text-ink-400">Zotero</span>}
                </div>
                {!sel && (
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                    {d.filePath ? <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => open(d)}><FileText size={14} /> Read</button> : <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setEditing(d)}><Upload size={14} /> Upload PDF</button>}
                    {d.url && <a className="btn-ghost px-2.5 py-1.5 text-xs" href={d.url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Source</a>}
                    <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => nav(`/assistant?doc=${d.id}`)}><Bot size={14} /> Ask AI</button>
                    <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setEditing(d)} aria-label="Edit and notes"><Pencil size={14} /> Notes</button>
                    <button className="btn-ghost px-2.5 py-1.5 text-xs hover:text-rose-300" onClick={() => confirm(`Delete “${d.title}”?`) && del(d)} aria-label="Delete"><Trash2 size={14} /></button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing && docs.items.some((x) => x.id === editing.id) ? editing.title.slice(0, 60) : 'Add document'}>
        {editing && <DocEditor key={editing.id} initial={editing} docs={docs.items} collections={collections.items} onSave={save} onCancel={() => setEditing(null)} />}
      </Modal>
      <PaperIntake open={!!intake} kind={intake ?? 'paper'} collection={coll !== 'all' ? coll : ''} onClose={() => { setIntake(null); clearIncomingShare() }} share={share} docs={docs.items} collections={collections.items} upsert={docs.upsert} />
      <CollectionsModal open={manage} onClose={() => setManage(false)} collections={collections} docs={docs.items} />
    </div>
  )
}
