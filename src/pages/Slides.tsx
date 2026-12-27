import { ArrowLeft, ChevronLeft, ChevronRight, Download, ListTree, Maximize2, MessageSquareText, Minimize2 } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { LESSONS, MODULES } from '../academy/plan'
import { OnPaper } from '../slides/parts'
import { getProgress, saveProgress } from '../academy/progress'
import { DECKS, hasSlides, slidesKey } from '../slides'
import type { Deck, Slide } from '../slides/types'

const W = 1280, H = 720
const lessonAt = (id?: string) => LESSONS.find((l) => l.id === id)

/** One slide at its natural size. */
function Stage({ deck, slide, n, moduleTitle, moduleNum }: { deck: Deck; slide: Slide; n: number; moduleTitle: string; moduleNum: number }) {
  if (slide.kind === 'cover') return <div className="deck-slide" style={{ width: W, height: H, padding: '44px 56px 36px' }}><slide.Body /></div>
  return (
    <section className="deck-slide flex flex-col" style={{ width: W, height: H, padding: '30px 56px 18px' }} aria-label={slide.title}>
      <div style={{ fontSize: 15, color: 'var(--d-mut)' }}>{slide.lesson ? `${lessonAt(slide.lesson)?.no}  ${lessonAt(slide.lesson)?.title}` : `Module ${moduleNum}: ${moduleTitle}`}</div>
      <h2 className="font-display font-bold" style={{ fontSize: 32, lineHeight: 1.2, marginTop: 3 }}>{slide.title}</h2>
      <div className="min-h-0 flex-1" style={{ paddingTop: 18, paddingBottom: 10 }}><slide.Body /></div>
      <div className="flex justify-between gap-6" style={{ fontSize: 14, color: 'var(--d-mut)' }}>
        <span>{slide.refs?.map((r, i) => <span key={r}>{i > 0 && '; '}<a href={deck.refs[r].url} target="_blank" rel="noreferrer" className="hover:underline">{deck.refs[r].short}</a></span>)}</span><span className="tabular-nums">{n}</span>
      </div>
    </section>
  )
}

/** Every slide on its own page, in the light colours, for the browser's "Save as PDF". */
function PrintAll({ deck, title, moduleNum, hue, onDone }: { deck: Deck; title: string; moduleNum: number; hue: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 600), name = document.title
    document.title = `Module ${moduleNum} slides, ${title}`
    window.addEventListener('afterprint', onDone)
    return () => { clearTimeout(t); document.title = name; window.removeEventListener('afterprint', onDone) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <div className="deck deck-print light-scope" style={{ ['--d-hue' as string]: hue }}>
      <style>{`@page { size: ${W}px ${H}px; margin: 0 }`}</style>
      <OnPaper.Provider value>{deck.slides.map((s, i) => <Stage key={s.id} deck={deck} slide={s} n={i + 1} moduleTitle={title} moduleNum={moduleNum} />)}</OnPaper.Provider>
    </div>, document.body)
}

export default function SlidesPage() {
  const { num } = useParams()
  const m = MODULES.find((x) => String(x.num) === num)
  const [params, setParams] = useSearchParams()
  const [deck, setDeck] = useState<Deck | null>(null)
  const [failed, setFailed] = useState(false)
  const [contents, setContents] = useState(() => window.innerWidth >= 1200)
  const [notes, setNotes] = useState(() => window.innerHeight >= 700)
  const [present, setPresent] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [scale, setScale] = useState(0)
  const root = useRef<HTMLDivElement>(null), area = useRef<HTMLDivElement>(null), current = useRef<HTMLButtonElement>(null)
  const there = !!m && hasSlides(m.key)

  useEffect(() => { document.body.classList.add('reading-mode'); return () => document.body.classList.remove('reading-mode') }, [])
  useEffect(() => {
    let on = true
    setDeck(null); setFailed(false)
    if (m && there) DECKS[m.key].load().then((d) => { if (on) setDeck(d) }, () => { if (on) setFailed(true) })
    return () => { on = false }
  }, [m, there])
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    const fit = () => setScale(Math.min(el.clientWidth / W, el.clientHeight / H))
    fit()
    const o = new ResizeObserver(fit)
    o.observe(el)
    return () => o.disconnect()
  }, [deck])

  const count = deck?.slides.length ?? 0
  // the slide in the address wins, then the first slide of a lesson, then the place where the reader stopped
  const asked = params.get('s'), lesson = params.get('lesson')
  const at = !deck || !m ? 0 : Math.min(count - 1, Math.max(0, asked ? (parseInt(asked, 10) || 1) - 1 : lesson ? deck.slides.findIndex((s) => s.lesson === lesson) : getProgress(slidesKey(m.key)).t))
  const go = useCallback((i: number) => { if (i >= 0 && i < count) setParams({ s: String(i + 1) }, { replace: true }) }, [count, setParams])
  useEffect(() => {
    if (!deck || !m) return
    const key = slidesKey(m.key), last = at === count - 1
    if (getProgress(key).t !== at || (last && !getProgress(key).done)) saveProgress(key, { t: at, ...(last ? { done: true } : {}) })
    current.current?.scrollIntoView({ block: 'nearest' })
  }, [deck, m, at, count])

  const togglePresent = useCallback(() => {
    if (present) { setPresent(false); if (document.fullscreenElement) void document.exitFullscreen() }
    else { setPresent(true); void root.current?.requestFullscreen?.().catch(() => { /* the slide still fills the window */ }) }
  }, [present])
  useEffect(() => { const f = () => { if (!document.fullscreenElement) setPresent(false) }; document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return
      if (e.key === ' ' && /^(BUTTON|A)$/.test(el.tagName)) return
      const to = { ArrowRight: at + 1, PageDown: at + 1, ' ': at + 1, ArrowLeft: at - 1, PageUp: at - 1, Home: 0, End: count - 1 }[e.key]
      if (to !== undefined) { e.preventDefault(); go(to) }
      else if (e.key === 'f') togglePresent()
      else if (e.key === 'n') setNotes((v) => !v)
      else if (e.key === 'Escape' && present) togglePresent()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [at, count, go, present, togglePresent])

  if (!m || !there) return <div className="card p-8">There are no slides for this module yet. <Link to="/academy" className="text-indigo-300">Back to the Academy</Link></div>
  const slide = deck?.slides[at]
  const tool = 'btn-ghost px-3 max-lg:px-2'
  // portal: the page-transition wrapper is transformed, which would trap a fixed element inside it
  return createPortal(
    <div ref={root} className="deck deck-view fixed inset-0 z-40 flex flex-col bg-ink-950 text-ink-100" style={{ ['--d-hue' as string]: m.hue }}>
      {!present && <div className="flex items-center gap-2 border-b border-white/10 bg-ink-900 px-3 pb-2" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 8px)' }}>
        <Link to={`/academy#m-${m.num}`} className="btn-ghost px-2" aria-label="Back to the Academy"><ArrowLeft size={18} /></Link>
        <div className="min-w-0 flex-1 truncate px-1 text-sm font-semibold">Module {m.num}: {m.title}</div>
        <button className={tool} aria-pressed={contents} onClick={() => setContents(!contents)} aria-label="Contents"><ListTree size={17} /><span className="max-lg:hidden">Contents</span></button>
        <button className={tool} aria-pressed={notes} onClick={() => setNotes(!notes)} aria-label="Notes"><MessageSquareText size={17} /><span className="max-lg:hidden">Notes</span></button>
        <button className={tool} disabled={!deck || printing} onClick={() => setPrinting(true)} aria-label="Save as PDF"><Download size={17} /><span className="max-lg:hidden">Save as PDF</span></button>
        <button className={tool} onClick={togglePresent} aria-label="Full screen"><Maximize2 size={17} /><span className="max-lg:hidden">Full screen</span></button>
      </div>}
      <div className="flex min-h-0 flex-1">
        {contents && !present && deck && <nav className="w-64 shrink-0 overflow-y-auto border-r border-white/10 p-2 max-md:hidden" aria-label="Slides">
          {deck.slides.map((s, i) => {
            const head = s.lesson !== deck.slides[i - 1]?.lesson
            return <div key={s.id}>{head && <div className="px-2 pb-1 pt-3 text-xs font-semibold leading-snug text-ink-400">{s.lesson ? `${lessonAt(s.lesson)?.no} ${lessonAt(s.lesson)?.title}` : i ? 'Putting it together' : 'Overview'}</div>}
              <button ref={i === at ? current : undefined} onClick={() => go(i)} aria-current={i === at ? 'page' : undefined} className={`flex w-full gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] leading-snug ${i === at ? 'font-semibold text-ink-100' : 'text-ink-300 hover:bg-white/[.05]'}`} style={i === at ? { background: m.hue + '33' } : undefined}><span className="w-5 shrink-0 text-right tabular-nums text-ink-400">{i + 1}</span><span>{s.title}</span></button></div>
          })}
        </nav>}
        <div className="flex min-w-0 flex-1 flex-col">
          <div ref={area} className="relative min-h-0 flex-1 overflow-hidden">
            {slide && deck && scale > 0 && <div key={slide.id} className="absolute left-1/2 top-1/2" style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${scale})` }}><Stage deck={deck} slide={slide} n={at + 1} moduleNum={m.num} moduleTitle={m.title} /></div>}
            {!deck && <div className="grid h-full place-items-center text-ink-400">{failed ? 'The slides could not be loaded. Check your connection and open them again.' : 'Loading the slides…'}</div>}
          </div>
          {!present && <p className="px-4 pb-1 text-center text-xs text-ink-400 md:hidden portrait:block landscape:hidden">Turn the phone sideways to read the slides.</p>}
          {notes && !present && slide && <div className="h-[104px] shrink-0 overflow-y-auto border-t border-white/10 bg-ink-900 px-6 py-3 text-[15px] leading-relaxed text-ink-200"><div className="mx-auto max-w-4xl">{slide.notes}</div></div>}
        </div>
      </div>
      <div className={present ? 'absolute bottom-3 right-[8%] flex items-center gap-1 opacity-30 transition-opacity focus-within:opacity-100 hover:opacity-100' : 'flex items-center justify-center gap-3 border-t border-white/10 bg-ink-900 px-3 pt-2'} style={present ? undefined : { paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)' }}>
        <button className={present ? 'btn-ghost px-2 py-1' : 'btn-ghost'} disabled={at === 0} onClick={() => go(at - 1)} aria-label="Previous slide"><ChevronLeft size={18} />{!present && 'Previous'}</button>
        <span className="min-w-16 text-center text-sm tabular-nums text-ink-300">{count ? `${at + 1} of ${count}` : ''}</span>
        <button className={present ? 'btn-ghost px-2 py-1' : 'btn-primary'} disabled={at >= count - 1} onClick={() => go(at + 1)} aria-label="Next slide">{!present && 'Next'}<ChevronRight size={18} /></button>
        {present && <button className="btn-ghost px-2 py-1" onClick={togglePresent} aria-label="Leave full screen"><Minimize2 size={16} /></button>}
      </div>
      {printing && deck && <PrintAll moduleNum={m.num} deck={deck} title={m.title} hue={m.hue} onDone={() => setPrinting(false)} />}
    </div>, document.body)
}
