import { ArrowLeft, Bot, ExternalLink, Highlighter, NotebookPen, Trash2, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { type Picked, SelectionMenu } from '../components/SelectionMenu'
import { askAssistant } from '../lib/ask'
import { useBackClose } from '../lib/back'
import { backend, nowIso, uid, useCollection } from '../lib/store'
import { getDocPos, setDocPos } from '../lib/readingPos'

const PdfViewer = lazy(() => import('../components/PdfViewer'))

/** Full-screen reader for a library PDF (paper or whole book). Reopens at the last page. */
export default function ReaderPage() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const docs = useCollection('docs')
  const doc = docs.items.find((d) => d.id === id)
  const [blob, setBlob] = useState<Blob | null | undefined>(undefined)
  const [page, setPage] = useState<{ p: number; n: number } | null>(null)
  const [params] = useSearchParams()
  const highlights = useCollection('highlights')
  const mine = useMemo(() => highlights.items.filter((h) => h.kind === 'doc' && h.docId === id).sort((a, b) => (a.page ?? 0) - (b.page ?? 0)), [highlights.items, id])
  const [panel, setPanel] = useState(false)
  const [goto, setGoto] = useState<{ page: number; key: number }>()
  useBackClose(panel, () => setPanel(false))
  const wrap = useRef<HTMLDivElement>(null)
  const saveHl = (p: Picked, color: string, note: string) => {
    const el = p.anchor instanceof Element ? p.anchor : p.anchor.parentElement
    const pg = Number(el?.closest<HTMLElement>('[data-page]')?.dataset.page) || page?.p
    void highlights.upsert({ id: uid(), kind: 'doc', docId: id, page: pg, text: p.text, note, color, createdAt: nowIso(), updatedAt: nowIso() })
  }

  useEffect(() => {
    document.body.classList.add('reading-mode', 'reader-full')
    return () => document.body.classList.remove('reading-mode', 'reader-full')
  }, [])
  useEffect(() => {
    if (!doc) return
    if (!doc.filePath) { setBlob(null); return }
    let live = true
    backend().getFileBlob(doc.filePath).then((b) => { if (live) setBlob(b) })
    return () => { live = false }
  }, [doc?.id, doc?.filePath]) // eslint-disable-line react-hooks/exhaustive-deps

  const initial = Number(params.get('page')) || getDocPos(id)?.page || 1
  const onPage = (p: number, n: number) => {
    setPage({ p, n })
    if (doc) setDocPos({ docId: doc.id, title: doc.title, page: p, pages: n, at: nowIso() })
    if (doc && doc.status === 'to-read' && p > 1) void docs.upsert({ ...doc, status: 'reading', updatedAt: nowIso() })
  }

  // portal: the page-transition wrapper is transformed, which would trap a fixed element inside it
  return createPortal(
    <div className="fixed inset-0 z-40 flex flex-col bg-ink-950">
      <div className="safe-top flex items-center gap-2 border-b border-white/10 bg-ink-900/95 px-2 py-2">
        <button className="btn-ghost px-2" onClick={() => nav(-1)} aria-label="Back"><ArrowLeft size={18} /></button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{doc?.title ?? (docs.loading ? 'Loading…' : 'Document not found')}</div>
          {page && <div className="text-[11px] text-ink-400">Page {page.p} of {page.n} · {Math.round((page.p / page.n) * 100)}%</div>}
        </div>
        {doc && <button className="btn-ghost relative px-2" onClick={() => setPanel(true)} aria-label="Highlights and notes"><Highlighter size={16} />{mine.length > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-black">{mine.length}</span>}</button>}
        {doc && <button className="btn-ghost px-2" onClick={() => nav(`/library?edit=${doc.id}`)} aria-label="Reading notes"><NotebookPen size={16} /></button>}
        {doc && <button className="btn-ghost px-2.5 text-xs" onClick={() => nav(`/assistant?doc=${doc.id}`)}><Bot size={15} /> Ask AI</button>}
        {doc?.url && <a className="btn-ghost px-2" href={doc.url} target="_blank" rel="noreferrer" aria-label="Source"><ExternalLink size={15} /></a>}
      </div>
      <div ref={wrap} className="flex min-h-0 flex-1 flex-col">
        {blob === undefined ? <div className="m-4 h-96 animate-pulse rounded-xl bg-white/[.03]" />
          : blob === null ? <div className="m-4 rounded-xl border border-white/10 p-6 text-sm text-ink-400">{doc?.filePath ? 'This PDF is not on this device yet. Check the connection, and open the app on the device that has it so that it can upload.' : 'No PDF is attached to this item. Edit it in the Library to upload one.'}{doc?.notes && <p className="mt-3 whitespace-pre-wrap text-ink-200">{doc.notes}</p>}</div>
          : <Suspense fallback={<div className="m-4 h-96 animate-pulse rounded-xl bg-white/[.03]" />}><PdfViewer blob={blob} initialPage={initial} onPage={onPage} fill initialQuery={params.get('q') ?? undefined} highlights={mine} goto={goto} /></Suspense>}
      </div>
      {doc && <SelectionMenu root={wrap} source={`${doc.title}, page ${page?.p ?? '?'}`} onSave={saveHl} />}
      {panel && (
        <div className="fixed inset-0 z-50 bg-black/50" onClick={() => setPanel(false)}>
          <div className="safe-bottom absolute inset-x-0 bottom-0 max-h-[75vh] overflow-y-auto rounded-t-2xl border-t border-white/10 bg-ink-900 p-4 md:inset-x-auto md:right-6 md:top-16 md:bottom-auto md:w-96 md:rounded-2xl md:border" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between"><div className="font-display font-bold">Highlights · {mine.length}</div><button className="btn-ghost px-2 py-1" onClick={() => setPanel(false)} aria-label="Close"><X size={16} /></button></div>
            {mine.length === 0 && <p className="text-sm text-ink-400">Long-press text on a page to select it, then tap a highlighter, the note button or Ask AI.</p>}
            {mine.map((h) => (
              <div key={h.id} className="mb-2 rounded-xl border border-white/[.07] p-2.5">
                <button className="block w-full text-left" onClick={() => { setPanel(false); if (h.page) setGoto({ page: h.page, key: Date.now() }) }}>
                  <div className="font-mono text-[10px] text-ink-500">p.{h.page}</div>
                  <div className="line-clamp-3 border-l-2 pl-2 text-sm text-ink-200" style={{ borderColor: h.color }}>{h.text}</div>
                  {h.note && <div className="mt-1 text-xs text-amber-100">📝 {h.note}</div>}
                </button>
                <div className="mt-1 flex justify-end gap-1">
                  <button className="btn-ghost px-2 py-0.5 text-xs" onClick={() => askAssistant({ question: 'Explain this passage precisely.', passage: h.text, source: `${doc?.title}, page ${h.page}` })}><Bot size={12} /> Ask</button>
                  <button className="btn-ghost px-2 py-0.5 text-xs hover:text-rose-300" onClick={() => highlights.remove(h.id)} aria-label="Delete highlight"><Trash2 size={12} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}
