import { ArrowLeft, Bot, ExternalLink } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useParams } from 'react-router-dom'
import { backend, nowIso, useCollection } from '../lib/store'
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

  const initial = getDocPos(id)?.page ?? 1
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
        {doc && <button className="btn-ghost px-2.5 text-xs" onClick={() => nav(`/assistant?doc=${doc.id}`)}><Bot size={15} /> Ask AI</button>}
        {doc?.url && <a className="btn-ghost px-2" href={doc.url} target="_blank" rel="noreferrer" aria-label="Source"><ExternalLink size={15} /></a>}
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        {blob === undefined ? <div className="m-4 h-96 animate-pulse rounded-xl bg-white/[.03]" />
          : blob === null ? <div className="m-4 rounded-xl border border-white/10 p-6 text-sm text-ink-400">No PDF is attached to this item. Edit it in the Library to upload one.{doc?.notes && <p className="mt-3 whitespace-pre-wrap text-ink-200">{doc.notes}</p>}</div>
          : <Suspense fallback={<div className="m-4 h-96 animate-pulse rounded-xl bg-white/[.03]" />}><PdfViewer blob={blob} initialPage={initial} onPage={onPage} fill /></Suspense>}
      </div>
    </div>,
    document.body,
  )
}
