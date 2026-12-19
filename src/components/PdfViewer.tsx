import { ChevronDown, ChevronUp, Minus, Plus, Search, X } from 'lucide-react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clearScope, paintHighlights } from '../lib/highlight'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

/**
 * In-app PDF reader (pdf.js) for papers and whole books.
 * - only pages near the screen are drawn; far pages are released, so a 600-page book stays light
 * - pinch or +/- to zoom; invisible text layer for selecting/copying text; search with jump-to-page
 * - reports the current page so the caller can reopen at the same place
 */
interface Props { blob: Blob; initialPage?: number; onPage?: (page: number, pages: number) => void; fill?: boolean; initialQuery?: string; highlights?: { page?: number; text: string; color: string }[]; goto?: { page: number; key: number } }
const KEEP = 3 // pages kept rendered around the visible ones

export default function PdfViewer({ blob, initialPage = 1, onPage, fill, initialQuery, highlights, goto }: Props) {
  const hlRef = useRef(highlights ?? [])
  hlRef.current = highlights ?? []
  const scroller = useRef<HTMLDivElement>(null)
  const [doc, setDoc] = useState<pdfjs.PDFDocumentProxy | null>(null)
  const [ratio, setRatio] = useState(1.414) // height / width of page 1, used for placeholders
  const [width, setWidth] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [pinch, setPinch] = useState(1)
  const [page, setPage] = useState(initialPage)
  const [err, setErr] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [hits, setHits] = useState<{ page: number; snippet: string }[] | null>(null)
  const [hitIdx, setHitIdx] = useState(0)
  const textCache = useRef(new Map<number, string>())
  const rendered = useRef(new Map<number, { cancel: () => void }>())
  const visible = useRef(new Set<number>())

  useEffect(() => {
    let cancelled = false
    let d: pdfjs.PDFDocumentProxy | null = null
    blob.arrayBuffer().then((buf) => pdfjs.getDocument({ data: new Uint8Array(buf) }).promise).then(async (pd) => {
      if (cancelled) { void pd.loadingTask.destroy(); return }
      d = pd
      const p1 = await pd.getPage(1)
      const vp = p1.getViewport({ scale: 1 })
      setRatio(vp.height / vp.width)
      setDoc(pd)
    }).catch((e) => setErr(String(e?.message ?? e)))
    return () => { cancelled = true; void d?.loadingTask.destroy() }
  }, [blob])

  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const ro = new ResizeObserver(() => setWidth(Math.min(el.clientWidth - 16, 1400)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const pageW = width * zoom
  const pages = doc?.numPages ?? 0

  const renderPage = useCallback(async (n: number, host: HTMLDivElement) => {
    if (!doc || rendered.current.has(n) || pageW <= 0) return
    let cancelled = false
    let task: { cancel: () => void } | null = null
    rendered.current.set(n, { cancel: () => { cancelled = true; task?.cancel() } })
    try {
      const p = await doc.getPage(n)
      if (cancelled) return
      const base = p.getViewport({ scale: 1 })
      const vp = p.getViewport({ scale: pageW / base.width })
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(vp.width * dpr); canvas.height = Math.floor(vp.height * dpr)
      canvas.style.cssText = `width:${vp.width}px;height:${vp.height}px;display:block`
      const rt = p.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined })
      task = rt
      await rt.promise
      if (cancelled) return
      host.style.height = `${vp.height}px`
      host.style.setProperty('--total-scale-factor', String(vp.scale))
      host.style.setProperty('--scale-factor', String(vp.scale))
      host.replaceChildren(canvas)
      const tl = document.createElement('div')
      tl.className = 'textLayer'
      host.appendChild(tl)
      const text = await p.getTextContent()
      if (cancelled) return
      textCache.current.set(n, text.items.map((i) => ('str' in i ? i.str : '')).join(' '))
      await new pdfjs.TextLayer({ textContentSource: text, container: tl, viewport: vp }).render()
      markHits(tl)
      paintHighlights(`pdf-${n}`, tl, hlRef.current.filter((h) => h.page === n))
    } catch (e) {
      if (!cancelled && !String(e).includes('Rendering cancelled')) host.textContent = `Page ${n} could not be drawn.`
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, pageW])

  const qRef = useRef('')
  qRef.current = hits ? q : ''
  function markHits(tl: Element) {
    const needle = qRef.current.trim().toLowerCase()
    const spans = Array.from(tl.querySelectorAll('span'))
    const exact = spans.filter((s) => !!needle && (s.textContent ?? '').toLowerCase().includes(needle))
    // a phrase often spans several text runs: fall back to runs holding any of its words
    const words = needle.split(/\s+/).filter((w) => w.length > 2)
    const hit = exact.length || words.length < 2 ? new Set(exact) : new Set(spans.filter((s) => { const t = (s.textContent ?? '').toLowerCase(); return words.some((w) => t.includes(w)) }))
    spans.forEach((s) => s.classList.toggle('hit', hit.has(s)))
  }

  // repaint saved highlights when they change
  useEffect(() => {
    scroller.current?.querySelectorAll<HTMLElement>('[data-page]').forEach((h) => {
      const tl = h.querySelector('.textLayer'); const n = Number(h.dataset.page)
      if (tl) paintHighlights(`pdf-${n}`, tl, (highlights ?? []).filter((x) => x.page === n))
    })
  }, [highlights])
  useEffect(() => () => { for (let i = 1; i <= (doc?.numPages ?? 0); i++) clearScope(`pdf-${i}`) }, [doc])

  const release = (n: number, host?: HTMLElement | null) => {
    clearScope(`pdf-${n}`)
    rendered.current.get(n)?.cancel()
    rendered.current.delete(n)
    if (host) host.replaceChildren()
  }

  // zoom or width change: drop everything and redraw what is on screen
  useEffect(() => {
    rendered.current.forEach((r) => r.cancel())
    rendered.current.clear()
    scroller.current?.querySelectorAll<HTMLDivElement>('[data-page]').forEach((h) => { h.replaceChildren(); h.style.height = `${pageW * ratio}px` })
    visible.current.forEach((n) => { const h = scroller.current?.querySelector<HTMLDivElement>(`[data-page="${n}"]`); if (h) renderPage(n, h) })
  }, [pageW, renderPage]) // eslint-disable-line react-hooks/exhaustive-deps

  // which pages are on screen
  useEffect(() => {
    const root = scroller.current
    if (!root || !doc || pageW <= 0) return
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const n = Number((e.target as HTMLElement).dataset.page)
        if (e.isIntersecting) { visible.current.add(n); renderPage(n, e.target as HTMLDivElement) } else visible.current.delete(n)
      }
      const vis = [...visible.current]
      if (vis.length) {
        const lo = Math.min(...vis) - KEEP, hi = Math.max(...vis) + KEEP
        rendered.current.forEach((_, n) => { if (n < lo || n > hi) release(n, root.querySelector(`[data-page="${n}"]`)) })
      }
    }, { root, rootMargin: '150% 0px' })
    root.querySelectorAll('[data-page]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [doc, pageW, renderPage])

  // current page indicator + restore position once
  const restored = useRef(false)
  useEffect(() => {
    const root = scroller.current
    if (!root || !doc || pageW <= 0) return
    if (!restored.current) {
      restored.current = true
      const target = root.querySelector<HTMLElement>(`[data-page="${Math.min(initialPage, doc.numPages)}"]`)
      if (target && initialPage > 1) root.scrollTop = target.offsetTop - 8
    }
    let t = 0
    const onScroll = () => {
      clearTimeout(t)
      t = window.setTimeout(() => {
        const mid = root.scrollTop + root.clientHeight * 0.35
        let cur = 1
        root.querySelectorAll<HTMLElement>('[data-page]').forEach((el) => { if (el.offsetTop <= mid) cur = Number(el.dataset.page) })
        setPage(cur)
        onPage?.(cur, doc.numPages)
      }, 150)
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => root.removeEventListener('scroll', onScroll)
  }, [doc, pageW, initialPage, onPage])

  // pinch to zoom: scale the pages with CSS while the fingers move, redraw sharp on release
  useEffect(() => {
    const root = scroller.current
    if (!root) return
    let d0 = 0, f = 1
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const start = (e: TouchEvent) => { if (e.touches.length === 2) { d0 = dist(e.touches); f = 1 } }
    const move = (e: TouchEvent) => { if (e.touches.length === 2 && d0) { e.preventDefault(); f = Math.max(0.5, Math.min(3, dist(e.touches) / d0)); setPinch(f) } }
    const end = () => {
      if (!d0) return
      d0 = 0
      const frac = root.scrollTop / Math.max(1, root.scrollHeight)
      setPinch(1)
      setZoom((z) => Math.max(0.6, Math.min(4, z * f)))
      requestAnimationFrame(() => requestAnimationFrame(() => { root.scrollTop = frac * root.scrollHeight }))
    }
    root.addEventListener('touchstart', start, { passive: true })
    root.addEventListener('touchmove', move, { passive: false })
    root.addEventListener('touchend', end)
    return () => { root.removeEventListener('touchstart', start); root.removeEventListener('touchmove', move); root.removeEventListener('touchend', end) }
  }, [])

  const jump = (n: number) => {
    const el = scroller.current?.querySelector<HTMLElement>(`[data-page="${n}"]`)
    if (el && scroller.current) scroller.current.scrollTop = el.offsetTop - 8
  }
  const runSearch = async (jumpFirst = true) => {
    if (!doc || !q.trim()) return
    const needle = q.trim().toLowerCase(), out: { page: number; snippet: string }[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      let t = textCache.current.get(n)
      if (t === undefined) { const c = await (await doc.getPage(n)).getTextContent(); t = c.items.map((i) => ('str' in i ? i.str : '')).join(' '); textCache.current.set(n, t) }
      const i = t.toLowerCase().indexOf(needle)
      if (i >= 0) out.push({ page: n, snippet: '…' + t.slice(Math.max(0, i - 40), i + needle.length + 60) + '…' })
    }
    setHits(out); setHitIdx(0)
    qRef.current = out.length ? q : ''
    if (out[0] && jumpFirst) jump(out[0].page)
    if (!jumpFirst) { const i = out.findIndex((h) => h.page >= page); setHitIdx(Math.max(0, i)) }
    scroller.current?.querySelectorAll('.textLayer').forEach((tl) => markHits(tl))
  }
  useEffect(() => { if (goto) jump(goto.page) }, [goto]) // eslint-disable-line react-hooks/exhaustive-deps
  const askedQ = useRef(false)
  useEffect(() => {
    if (!doc || !initialQuery || askedQ.current || pageW <= 0) return
    askedQ.current = true
    setQ(initialQuery); setSearchOpen(true)
  }, [doc, initialQuery, pageW])
  useEffect(() => { if (askedQ.current && q === initialQuery && searchOpen && !hits && doc) void runSearch(false) }, [q, searchOpen, doc]) // eslint-disable-line react-hooks/exhaustive-deps
  const placeholders = useMemo(() => Array.from({ length: pages }, (_, i) => i + 1), [pages])

  if (err) return <div className="p-4 text-sm text-rose-300">Could not open this PDF: {err}</div>
  return (
    <div className={`flex flex-col ${fill ? 'min-h-0 flex-1' : 'h-[75vh]'}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[.06] px-2 py-1.5">
        <span className="font-mono text-xs text-ink-300">{doc ? `${page} / ${pages}` : 'opening…'}</span>
        <div className="ml-auto flex items-center gap-1">
          <button className="btn-ghost px-2 py-1" onClick={() => setSearchOpen(!searchOpen)} aria-label="Search in document"><Search size={15} /></button>
          <button className="btn-ghost px-2 py-1" onClick={() => setZoom((z) => Math.max(0.6, z / 1.2))} aria-label="Zoom out"><Minus size={15} /></button>
          <button className="btn-ghost px-2 py-1 font-mono text-xs" onClick={() => setZoom(1)} aria-label="Fit width">{Math.round(zoom * 100)}%</button>
          <button className="btn-ghost px-2 py-1" onClick={() => setZoom((z) => Math.min(4, z * 1.2))} aria-label="Zoom in"><Plus size={15} /></button>
        </div>
        {searchOpen && (
          <form className="flex w-full items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); void runSearch() }}>
            <input className="input py-1.5" autoFocus value={q} onChange={(e) => { setQ(e.target.value); setHits(null) }} placeholder="Find in document…" />
            {hits && hits.length > 0 && <>
              <span className="shrink-0 font-mono text-[11px] text-ink-400">{hitIdx + 1}/{hits.length}</span>
              <button type="button" className="btn-ghost px-2 py-1" onClick={() => { const i = (hitIdx - 1 + hits.length) % hits.length; setHitIdx(i); jump(hits[i].page) }} aria-label="Previous match"><ChevronUp size={15} /></button>
              <button type="button" className="btn-ghost px-2 py-1" onClick={() => { const i = (hitIdx + 1) % hits.length; setHitIdx(i); jump(hits[i].page) }} aria-label="Next match"><ChevronDown size={15} /></button>
            </>}
            {hits && hits.length === 0 && <span className="shrink-0 text-xs text-ink-400">no match</span>}
            <button type="button" className="btn-ghost px-2 py-1" onClick={() => { setSearchOpen(false); setHits(null); setQ('') }} aria-label="Close search"><X size={15} /></button>
          </form>
        )}
        {hits && hits[hitIdx] && <div className="w-full truncate text-[11px] text-ink-400">p. {hits[hitIdx].page}: {hits[hitIdx].snippet}</div>}
      </div>
      <div ref={scroller} className="relative min-h-0 flex-1 overflow-auto bg-ink-950 py-2" style={{ touchAction: 'pan-x pan-y' }}>
        <div style={{ transform: pinch !== 1 ? `scale(${pinch})` : undefined, transformOrigin: 'top center' }}>
          {placeholders.map((n) => (
            <div key={n} data-page={n} className="relative mx-auto mb-2 overflow-hidden bg-white shadow-lg" style={{ width: pageW || undefined, height: pageW ? pageW * ratio : 400 }} />
          ))}
        </div>
      </div>
    </div>
  )
}
