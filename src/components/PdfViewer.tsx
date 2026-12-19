import { Minus, Plus } from 'lucide-react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useEffect, useRef, useState } from 'react'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

/** In-app PDF renderer (pdf.js). Works inside the Android WebView, which cannot display PDFs natively. */
export default function PdfViewer({ blob }: { blob: Blob }) {
  const host = useRef<HTMLDivElement>(null)
  const [doc, setDoc] = useState<pdfjs.PDFDocumentProxy | null>(null)
  const [scale, setScale] = useState(1.2)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    blob.arrayBuffer().then((buf) => pdfjs.getDocument({ data: new Uint8Array(buf) }).promise).then((d) => !cancelled && setDoc(d)).catch((e) => setErr(String(e)))
    return () => { cancelled = true }
  }, [blob])
  useEffect(() => {
    if (!doc || !host.current) return
    const el = host.current
    el.innerHTML = ''
    let cancelled = false
    ;(async () => {
      const width = el.clientWidth || 800
      for (let p = 1; p <= doc.numPages && !cancelled; p++) {
        const page = await doc.getPage(p)
        const base = page.getViewport({ scale: 1 })
        const vp = page.getViewport({ scale: (width / base.width) * (scale / 1.2) })
        const canvas = document.createElement('canvas')
        const ratio = window.devicePixelRatio || 1
        canvas.width = vp.width * ratio
        canvas.height = vp.height * ratio
        canvas.style.width = `${vp.width}px`
        canvas.className = 'mx-auto mb-3 rounded-md bg-white shadow-lg'
        el.appendChild(canvas)
        const ctx = canvas.getContext('2d')!
        await page.render({ canvas, canvasContext: ctx, viewport: vp, transform: [ratio, 0, 0, ratio, 0, 0] }).promise
      }
    })()
    return () => { cancelled = true }
  }, [doc, scale])
  if (err) return <div className="text-sm text-rose-300">Could not render PDF: {err}</div>
  return (
    <div>
      <div className="sticky top-12 z-10 mb-2 flex items-center justify-end gap-2">
        <span className="text-xs text-ink-400">{doc ? `${doc.numPages} pages` : 'loading…'}</span>
        <button className="btn-ghost px-2" onClick={() => setScale((s) => Math.max(0.6, s - 0.2))} aria-label="Zoom out"><Minus size={14} /></button>
        <button className="btn-ghost px-2" onClick={() => setScale((s) => Math.min(3, s + 0.2))} aria-label="Zoom in"><Plus size={14} /></button>
      </div>
      <div ref={host} className="max-h-[75vh] overflow-auto rounded-xl bg-ink-950/60 p-3" />
    </div>
  )
}
