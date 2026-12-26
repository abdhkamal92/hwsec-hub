import { AlertTriangle, CheckCircle2, Download, FileText, Loader2, Pencil, Search, Upload } from 'lucide-react'
import { type DragEvent, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CATEGORIES } from '../lib/categories'
import { indexDoc } from '../lib/fulltext'
import { downloadPdf, findDuplicate, lookup, type Meta, native, parseRef } from '../lib/papers'
import { describePdf } from '../lib/pdfmeta'
import { base64ToBlob, type SharePayload } from '../lib/share'
import { backend, fileKey, nowIso, uid } from '../lib/store'
import type { DocCategory, DocCollection, LibraryDoc } from '../lib/types'
import { Modal } from './Modal'

interface Candidate { key: string; meta: Meta | null; blob: Blob | null; fileName?: string; error?: string; note?: string; missing?: string[]; editing?: boolean; busy: boolean; added?: string }

const blankDoc = (): LibraryDoc => ({ id: uid(), title: '', authors: '', category: 'paper', tags: [], notes: '', status: 'to-read', chapterLinks: [], createdAt: nowIso(), updatedAt: nowIso() })
const titleFromFile = (n?: string) => (n ?? 'Untitled').replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim()

const shortAuthors = (a?: string) => { const p = (a ?? '').split(a?.includes(';') ? ';' : ',').map((x) => x.trim()).filter(Boolean); return p.slice(0, 4).join(', ') + (p.length > 4 ? ' et al.' : '') }
/** Details for an item already in the library: only its empty fields are filled. */
export const fillGaps = (d: LibraryDoc, m: Partial<LibraryDoc>): LibraryDoc => {
  const out = { ...d } as Record<string, unknown>
  for (const [k, v] of Object.entries(m)) if (k !== 'category' && k !== 'sources' && k !== 'pdfUrl' && v !== undefined && (!out[k] || (Array.isArray(out[k]) && !(out[k] as unknown[]).length))) out[k] = v
  return out as unknown as LibraryDoc
}
const isPdfFile = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)

/**
 * Add papers and books: upload PDFs (picker or drag and drop), paste a DOI / arXiv id / ePrint / article link, or
 * receive PDFs shared by another app. Reads the details from the file, completes them online, lets the user correct
 * them before saving, fetches the open-access PDF when there is one, and warns about duplicates.
 */
export function PaperIntake({ open, onClose, share = null, kind = 'paper', collection = '', docs, collections, upsert, onAdded }: {
  open: boolean; onClose: () => void; share?: SharePayload | null; kind?: DocCategory; collection?: string
  docs: LibraryDoc[]; collections: DocCollection[]; upsert: (d: LibraryDoc) => Promise<void>; onAdded?: (d: LibraryDoc) => void
}) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [items, setItems] = useState<Candidate[]>([])
  const [category, setCategory] = useState<DocCategory | 'auto'>('auto')
  const [coll, setColl] = useState('')
  const [over, setOver] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const [fetchPdf, setFetchPdf] = useState(true)
  const patch = (key: string, p: Partial<Candidate>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)))

  const runLookup = async (text: string) => {
    const ref = parseRef(text)
    if (!ref) { setItems((xs) => [...xs, { key: uid(), meta: null, blob: null, busy: false, error: 'No DOI, arXiv id or link found in that text.' }]); return }
    const key = uid()
    setItems((xs) => [...xs, { key, meta: null, blob: null, busy: true }])
    try { patch(key, { meta: await lookup(ref), busy: false }) } catch (e) { patch(key, { busy: false, error: (e as Error).message, meta: ref.url ? { title: '', url: ref.url, doi: ref.doi, arxivId: ref.arxivId, sources: [] } : null }) }
  }

  /** Read the details out of each PDF, one file at a time to keep phones responsive. */
  const readFiles = async (cands: Candidate[]) => {
    setItems((xs) => [...xs, ...cands])
    for (const c of cands) {
      if (!c.blob) continue
      try {
        const { meta, missing, note } = await describePdf(c.blob, c.fileName ?? 'document.pdf', kind === 'book' ? 'book' : undefined)
        patch(c.key, { meta, missing, note, editing: missing.includes('title'), busy: false })
      } catch (e) {
        const locked = (e as Error).name === 'PasswordException'
        patch(c.key, { busy: false, editing: true, meta: { title: titleFromFile(c.fileName), sources: [] }, note: locked ? 'This PDF is protected by a password, so its details could not be read.' : 'This file could not be opened as a PDF, so its details could not be read.' })
      }
    }
  }
  const upload = (files: FileList | null) => {
    const all = Array.from(files ?? [])
    void readFiles(all.map((f) => isPdfFile(f) ? { key: uid(), meta: null, blob: f, fileName: f.name, busy: true } : { key: uid(), meta: null, blob: null, fileName: f.name, busy: false, error: `${f.name} is not a PDF. Only PDF files can be added.` }))
  }
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files) }

  // a share arrived: text is looked up, PDFs are read like uploads
  useEffect(() => {
    if (!open || !share) return
    if (share.files?.length) void readFiles(share.files.map((f) => ({ key: uid(), meta: null, fileName: f.name, busy: !f.error, error: f.error, blob: f.base64 ? base64ToBlob(f.base64) : null })))
    else if (share.text) {
      setQ(share.text)
      void runLookup(`${share.text} ${share.subject ?? ''}`)
    }
  }, [open, share]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) { setCategory(kind === 'paper' ? 'auto' : kind); setColl(collection) } else { setItems([]); setQ(''); setOver(false) }
  }, [open, kind, collection])

  const add = async (c: Candidate, mode: 'new' | 'attach', existing?: LibraryDoc) => {
    patch(c.key, { busy: true, error: undefined })
    try {
      const m = c.meta ?? { sources: [] }
      let blob = c.blob
      if (!blob && fetchPdf && m.pdfUrl) blob = await downloadPdf(m.pdfUrl)
      const base: LibraryDoc = mode === 'attach' && existing ? existing : blankDoc()
      const { pdfUrl: _p, sources: _s, ...fields } = m
      let d: LibraryDoc = mode === 'attach' ? { ...fillGaps(base, fields), updatedAt: nowIso() } : { ...base, ...fields, title: m.title?.trim() || titleFromFile(c.fileName), authors: m.authors ?? '', tags: m.tags ?? [], category: category === 'auto' ? (m.category ?? kind) : category }
      if (coll && !d.collectionIds?.includes(coll)) d = { ...d, collectionIds: [...(d.collectionIds ?? []), coll] }
      if (blob) {
        const key = fileKey(d.id)
        await backend().putFile(key, blob)
        if (d.filePath) await backend().deleteFile(d.filePath)
        d = { ...d, filePath: key, fileName: c.fileName ?? `${(d.arxivId ?? d.doi ?? d.id).replace(/[^\w.-]+/g, '_')}.pdf`, fileSize: blob.size }
      }
      await upsert(d)
      if (blob) void indexDoc(d, blob).catch(() => {})
      onAdded?.(d)
      patch(c.key, { busy: false, editing: false, added: d.id, error: !blob && m.pdfUrl && fetchPdf ? `Added. The PDF could not be downloaded${native ? '' : ' in the browser'}; the link is saved.` : undefined })
    } catch (e) { patch(c.key, { busy: false, error: (e as Error).message }) }
  }

  const edit = (c: Candidate, m: Partial<Meta>) => patch(c.key, { meta: { sources: [], ...c.meta, ...m } })
  const fresh = items.filter((c) => !c.added && !c.busy && c.meta && !findDuplicate(docs, c.meta))
  const noun = kind === 'book' ? 'book' : 'paper'

  return (
    <Modal open={open} onClose={onClose} title={share?.files?.length ? 'Add shared PDFs' : kind === 'book' ? 'Add a book' : 'Add a paper'} wide>
      <div className="space-y-3" onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false) }} onDrop={drop}>
        <button type="button" onClick={() => picker.current?.click()} className={`flex w-full flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${over ? 'border-indigo-400 bg-indigo-400/10' : 'border-white/15 hover:border-indigo-400/60 hover:bg-white/[.03]'}`}>
          <Upload size={26} className="text-indigo-300" />
          <span className="font-semibold">Upload {noun} PDFs</span>
          <span className="text-xs text-ink-400"><span className="hidden md:inline">Drop files here or click to choose. </span>Title, authors, year and the rest are read from the file, and you can correct them before saving.</span>
        </button>
        <input ref={picker} type="file" accept="application/pdf,.pdf" multiple className="hidden" aria-label={`Upload ${noun} PDFs`} onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void runLookup(q) }}>
          <input className="input font-mono text-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="or paste a DOI, arXiv id, ePrint or article link" aria-label="DOI, arXiv id or link" />
          <button className="btn-ghost shrink-0" disabled={!q.trim()}><Search size={15} /> Look up</button>
        </form>
        <div className="grid gap-2 sm:grid-cols-3">
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value as DocCategory | 'auto')} aria-label="Category"><option value="auto">Category: detect</option>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
          <select className="input" value={coll} onChange={(e) => setColl(e.target.value)} aria-label="Collection"><option value="">No collection</option>{collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <label className="flex items-center gap-2 text-sm text-ink-300"><input type="checkbox" checked={fetchPdf} onChange={(e) => setFetchPdf(e.target.checked)} /> Download open-access PDF for links</label>
        </div>
        {fresh.length > 1 && <button className="btn-primary w-full" onClick={() => fresh.forEach((c) => void add(c, 'new'))}>Add all {fresh.length}</button>}
        {items.map((c) => {
          const m = c.meta
          const dup = m ? findDuplicate(docs, m) : undefined
          return (
            <div key={c.key} className="rounded-xl border border-white/[.08] bg-ink-850/60 p-3">
              {c.busy && !m && <div className="flex items-center gap-2 text-sm text-ink-300"><Loader2 size={15} className="animate-spin" /> <span className="min-w-0 truncate">{c.fileName ? `Reading ${c.fileName}` : 'Looking up'}…</span></div>}
              {m && c.editing && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="sm:col-span-2"><span className="label">Title</span><input className="input" value={m.title ?? ''} onChange={(e) => edit(c, { title: e.target.value })} /></label>
                  <label className="sm:col-span-2"><span className="label">Authors</span><input className="input" value={m.authors ?? ''} onChange={(e) => edit(c, { authors: e.target.value })} placeholder="First Last, First Last" /></label>
                  <label><span className="label">Year</span><input className="input" type="number" value={m.year ?? ''} onChange={(e) => edit(c, { year: e.target.value ? Number(e.target.value) : undefined })} /></label>
                  <label><span className="label">{kind === 'book' || m.category === 'book' ? 'Publisher' : 'Venue'}</span><input className="input" value={m.venue ?? ''} onChange={(e) => edit(c, { venue: e.target.value || undefined })} /></label>
                  <label className="sm:col-span-2"><span className="label">Tags (comma-separated)</span><input className="input" defaultValue={m.tags?.join(', ') ?? ''} onChange={(e) => edit(c, { tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} /></label>
                </div>
              )}
              {m && (<>
                {!c.editing && <><div className="font-semibold leading-snug">{m.title || titleFromFile(c.fileName)}</div>
                <div className="mt-0.5 text-xs text-ink-400">{[shortAuthors(m.authors), m.year, m.venue].filter(Boolean).join(' · ')}</div></>}
                <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                  {m.doi && <span className="chip font-mono">doi:{m.doi}</span>}
                  {m.arxivId && <span className="chip font-mono">arXiv:{m.arxivId}</span>}
                  {m.isbn && <span className="chip font-mono">ISBN {m.isbn}</span>}
                  {!!m.pageCount && <span className="chip">{m.pageCount} page{m.pageCount > 1 ? 's' : ''}</span>}
                  {(c.blob || m.pdfUrl) ? <span className="chip text-emerald-300"><FileText size={10} /> {c.blob ? 'PDF attached' : 'open-access PDF found'}</span> : <span className="chip text-ink-400">no open-access PDF</span>}
                  {m.sources.length > 0 && <span className="chip text-ink-400">from {[...new Set(m.sources)].join(', ')}</span>}
                </div>
                {!c.editing && !!m.tags?.length && <div className="mt-1 flex flex-wrap gap-1 text-[10px]">{m.tags.map((t) => <span key={t} className="chip text-indigo-300">#{t}</span>)}</div>}
                {!c.added && !!c.missing?.length && <div className="mt-2 text-xs text-amber-200">Not found: {c.missing.join(', ')}. You can type {c.missing.length > 1 ? 'them' : 'it'} in with Edit details.</div>}
                {c.note && <div className="mt-2 text-xs text-amber-200">{c.note}</div>}
                {m.abstract && <details className="mt-2 text-xs text-ink-300"><summary className="cursor-pointer text-ink-400">Abstract</summary><p className="mt-1 leading-relaxed">{m.abstract}</p></details>}
                {dup && !c.added && <div className="mt-2 flex items-start gap-2 rounded-lg bg-amber-400/10 p-2 text-xs text-amber-100"><AlertTriangle size={14} className="mt-0.5 shrink-0" /> Already in your library: “{dup.title}”{dup.filePath ? ' (with PDF)' : ''}.</div>}
              </>)}
              {c.error && <div className="mt-2 text-xs text-rose-300">{c.error}</div>}
              <div className="mt-2 flex flex-wrap gap-2">
                {c.added ? (<>
                  <span className="flex items-center gap-1 text-sm text-emerald-300"><CheckCircle2 size={15} /> Added</span>
                  <button className="btn-ghost px-2.5 py-1 text-xs" onClick={() => { onClose(); nav(`/library?edit=${c.added}`) }}>Write notes</button>
                </>) : m && (<>
                  {dup ? (<>
                    <button className="btn-ghost px-2.5 py-1 text-xs" onClick={() => { onClose(); nav(dup.filePath ? `/read/${dup.id}` : `/library?edit=${dup.id}`) }}>Open existing</button>
                    {!dup.filePath && (c.blob || m.pdfUrl) && <button className="btn-primary px-2.5 py-1 text-xs" disabled={c.busy} onClick={() => add(c, 'attach', dup)}><Download size={13} /> Attach PDF to it</button>}
                    <button className="btn-ghost px-2.5 py-1 text-xs" disabled={c.busy} onClick={() => add(c, 'new')}>Add anyway</button>
                  </>) : <button className="btn-primary px-3 py-1.5 text-sm" disabled={c.busy} onClick={() => add(c, 'new')}>{c.busy ? <Loader2 size={14} className="animate-spin" /> : null} Add to library</button>}
                  <button className="btn-ghost px-2.5 py-1 text-xs" onClick={() => patch(c.key, { editing: !c.editing })}><Pencil size={13} /> {c.editing ? 'Done editing' : 'Edit details'}</button>
                </>)}
              </div>
            </div>
          )
        })}
        <p className="text-xs text-ink-400">On the phone you can also tap Share, then <b>Add to library</b>, in Chrome or Gmail. Only an identifier or the title is sent to Crossref, DataCite, OpenAlex, arXiv, ePrint or Open Library to complete the details.</p>
      </div>
    </Modal>
  )
}
