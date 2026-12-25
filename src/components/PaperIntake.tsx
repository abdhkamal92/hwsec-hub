import { AlertTriangle, CheckCircle2, Download, FileText, Loader2, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CATEGORIES } from '../lib/categories'
import { extractPages, indexDoc } from '../lib/fulltext'
import { downloadPdf, findDuplicate, lookup, type Meta, native, parseRef } from '../lib/papers'
import { base64ToBlob, type SharePayload } from '../lib/share'
import { backend, fileKey, nowIso, uid } from '../lib/store'
import type { DocCategory, DocCollection, LibraryDoc } from '../lib/types'
import { Modal } from './Modal'

interface Candidate { key: string; meta: Meta | null; blob: Blob | null; fileName?: string; error?: string; busy: boolean; added?: string }

const blankDoc = (): LibraryDoc => ({ id: uid(), title: '', authors: '', category: 'paper', tags: [], notes: '', status: 'to-read', chapterLinks: [], createdAt: nowIso(), updatedAt: nowIso() })
const titleFromFile = (n?: string) => (n ?? 'Untitled').replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * Add papers by DOI / arXiv id / ePrint / any article link, or from PDFs shared by another app.
 * Looks up metadata, fetches the open-access PDF when there is one, and warns about duplicates.
 */
export function PaperIntake({ open, onClose, share, docs, collections, upsert }: {
  open: boolean; onClose: () => void; share: SharePayload | null
  docs: LibraryDoc[]; collections: DocCollection[]; upsert: (d: LibraryDoc) => Promise<void>
}) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [items, setItems] = useState<Candidate[]>([])
  const [category, setCategory] = useState<DocCategory>('paper')
  const [coll, setColl] = useState('')
  const [fetchPdf, setFetchPdf] = useState(true)
  const patch = (key: string, p: Partial<Candidate>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)))

  const runLookup = async (text: string) => {
    const ref = parseRef(text)
    if (!ref) { setItems([{ key: uid(), meta: null, blob: null, busy: false, error: 'No DOI, arXiv id or link found in that text.' }]); return }
    const key = uid()
    setItems([{ key, meta: null, blob: null, busy: true }])
    try { patch(key, { meta: await lookup(ref), busy: false }) } catch (e) { patch(key, { busy: false, error: (e as Error).message, meta: ref.url ? { title: '', url: ref.url, doi: ref.doi, arxivId: ref.arxivId, sources: [] } : null }) }
  }

  // a share arrived: text → look it up; PDFs → read their first page for a DOI/arXiv id
  useEffect(() => {
    if (!open || !share) return
    if (share.files?.length) {
      const cands: Candidate[] = share.files.map((f) => ({ key: uid(), meta: null, fileName: f.name, busy: !f.error, error: f.error, blob: f.base64 ? base64ToBlob(f.base64) : null }))
      setItems(cands)
      cands.forEach(async (c) => {
        if (!c.blob) return
        try {
          const first = (await extractPages(c.blob, 2)).join('\n')
          const ref = parseRef(first.match(/(10\.\d{4,9}\/\S+|arXiv:\s*\d{4}\.\d{4,5})/i)?.[0] ?? '')
          const meta = ref ? await lookup(ref).catch(() => null) : null
          patch(c.key, { meta: meta ?? { title: titleFromFile(c.fileName), sources: [] }, busy: false })
        } catch { patch(c.key, { meta: { title: titleFromFile(c.fileName), sources: [] }, busy: false }) }
      })
    } else if (share.text) {
      setQ(share.text)
      void runLookup(`${share.text} ${share.subject ?? ''}`)
    }
  }, [open, share]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (!open) { setItems([]); setQ('') } }, [open])

  const add = async (c: Candidate, mode: 'new' | 'attach', existing?: LibraryDoc) => {
    patch(c.key, { busy: true, error: undefined })
    try {
      const m = c.meta ?? { sources: [] }
      let blob = c.blob
      if (!blob && fetchPdf && m.pdfUrl) blob = await downloadPdf(m.pdfUrl)
      const base: LibraryDoc = mode === 'attach' && existing ? existing : { ...blankDoc(), category: m.category ?? category }
      const { pdfUrl: _p, sources: _s, ...fields } = m
      let d: LibraryDoc = mode === 'attach' ? { ...base, updatedAt: nowIso() } : { ...base, ...fields, title: m.title || titleFromFile(c.fileName), authors: m.authors ?? '', category: category === 'paper' ? (m.category ?? 'paper') : category }
      if (coll && !d.collectionIds?.includes(coll)) d = { ...d, collectionIds: [...(d.collectionIds ?? []), coll] }
      if (blob) {
        const key = fileKey(d.id)
        await backend().putFile(key, blob)
        if (d.filePath) await backend().deleteFile(d.filePath)
        d = { ...d, filePath: key, fileName: c.fileName ?? `${(d.arxivId ?? d.doi ?? d.id).replace(/[^\w.-]+/g, '_')}.pdf`, fileSize: blob.size }
      }
      await upsert(d)
      if (blob) void indexDoc(d, blob).catch(() => {})
      patch(c.key, { busy: false, added: d.id, error: !blob && m.pdfUrl && fetchPdf ? `Added. The PDF could not be downloaded${native ? '' : ' in the browser'}; the link is saved.` : undefined })
    } catch (e) { patch(c.key, { busy: false, error: (e as Error).message }) }
  }

  return (
    <Modal open={open} onClose={onClose} title={share?.files?.length ? 'Add shared PDFs' : 'Add a paper'} wide>
      <div className="space-y-3">
        {!share?.files?.length && (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void runLookup(q) }}>
            <input className="input font-mono text-sm" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="DOI, arXiv id, ePrint or article link" />
            <button className="btn-primary shrink-0" disabled={!q.trim()}><Search size={15} /> Look up</button>
          </form>
        )}
        <p className="text-xs text-ink-400">Tip: in Chrome or Gmail tap Share → <b>Add to library</b> to send a paper here directly. Metadata from Crossref, DataCite, OpenAlex, arXiv or the publisher page; the open-access PDF is downloaded when one exists.</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value as DocCategory)} aria-label="Category">{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
          <select className="input" value={coll} onChange={(e) => setColl(e.target.value)} aria-label="Collection"><option value="">No collection</option>{collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <label className="flex items-center gap-2 text-sm text-ink-300"><input type="checkbox" checked={fetchPdf} onChange={(e) => setFetchPdf(e.target.checked)} /> Download open-access PDF</label>
        </div>
        {items.map((c) => {
          const m = c.meta
          const dup = m ? findDuplicate(docs, m) : undefined
          return (
            <div key={c.key} className="rounded-xl border border-white/[.08] bg-ink-850/60 p-3">
              {c.busy && !m && <div className="flex items-center gap-2 text-sm text-ink-300"><Loader2 size={15} className="animate-spin" /> Looking up{c.fileName ? ` ${c.fileName}` : ''}…</div>}
              {m && (<>
                <div className="font-semibold leading-snug">{m.title || titleFromFile(c.fileName)}</div>
                <div className="mt-0.5 text-xs text-ink-400">{[m.authors?.split(',').slice(0, 4).join(',') + ((m.authors?.split(',').length ?? 0) > 4 ? ' et al.' : ''), m.year, m.venue].filter(Boolean).join(' · ')}</div>
                <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                  {m.doi && <span className="chip font-mono">doi:{m.doi}</span>}
                  {m.arxivId && <span className="chip font-mono">arXiv:{m.arxivId}</span>}
                  {(c.blob || m.pdfUrl) ? <span className="chip text-emerald-300"><FileText size={10} /> {c.blob ? 'PDF attached' : 'open-access PDF found'}</span> : <span className="chip text-ink-400">no open-access PDF</span>}
                  {m.sources.length > 0 && <span className="chip text-ink-400">via {[...new Set(m.sources)].join(', ')}</span>}
                </div>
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
                </>)}
              </div>
            </div>
          )
        })}
        {share?.files?.length && items.some((c) => !c.added && c.meta && !findDuplicate(docs, c.meta)) && (
          <button className="btn-primary w-full" onClick={() => items.forEach((c) => { if (!c.added && c.meta && !findDuplicate(docs, c.meta)) void add(c, 'new') })}>Add all new</button>
        )}
      </div>
    </Modal>
  )
}
