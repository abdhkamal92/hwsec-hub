import { AnimatePresence, motion } from 'framer-motion'
import { Bot, Check, ChevronDown, ChevronLeft, ChevronRight, Code2, FlaskConical, ImageIcon, Highlighter, Lightbulb, ListTree, Maximize, Minimize, Trash2, Type } from 'lucide-react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Modal } from '../components/Modal'
import { Segmented } from '../components/ui'
import { type Block, CHAPTER_ART, chapter } from '../content/book'
import { KIND_LABEL, LABS, labsForChapter, labsForSection } from '../labs'
import { getBookPos, getPrefs, type ReadPrefs, savePrefs, setBookPos } from '../lib/readingPos'
import { nowIso, uid, useCollection } from '../lib/store'
import { askAssistant } from '../lib/ask'
import { clearScope, paintHighlights } from '../lib/highlight'
import { type Picked, SelectionMenu } from '../components/SelectionMenu'
import { useBackClose } from '../lib/back'

const BOX_STYLE: Record<string, { color: string; icon: string }> = {
  What: { color: '#60a5fa', icon: '❓' }, Why: { color: '#f87171', icon: '⚠️' }, How: { color: '#34d399', icon: '⚙️' },
  'Mental Model': { color: '#c084fc', icon: '🧠' }, 'Hardware Lens': { color: '#fbbf24', icon: '🔌' }, 'Common Mistake': { color: '#fb7185', icon: '✋' },
  'Link To Your Research': { color: '#2dd4bf', icon: '🎓' }, 'TREND 2022–2026': { color: '#f472b6', icon: '📈' },
}
function boxStyle(kind: string) {
  const k = Object.keys(BOX_STYLE).find((x) => kind.toLowerCase().startsWith(x.toLowerCase()))
  return k ? { ...BOX_STYLE[k], label: k === 'TREND 2022–2026' ? 'Trend 2022–2026' : k } : { color: '#a3acd0', icon: '📌', label: kind }
}

/* The book tags statements with how far they can be trusted. Render those tags as chips. */
const TRUST: Record<string, { color: string; tip: string }> = {
  CHECKED: { color: '#34d399', tip: 'Verified for this edition against the cited source' },
  STANDARD: { color: '#94a3b8', tip: 'Long-established textbook or standards content' },
  'SOFTWARE-TESTED': { color: '#60a5fa', tip: 'Code that was executed; the printed output is real' },
  'RTL-SIMULATED': { color: '#a78bfa', tip: 'Verilog simulated with Icarus Verilog / proved with Yosys' },
  'NOT YET VERIFIED': { color: '#fbbf24', tip: 'Written but not run in the book’s toolchain' },
  ILLUSTRATIVE: { color: '#f472b6', tip: 'Simplified picture or toy numbers. Never evidence' },
}
const TRUST_RE = /(SOFTWARE-?TESTED|RTL-?SIMULATED|NOT YET VERIFIED|CHECKED|STANDARD|ILLUSTRATIVE)((?: for)? ?(?:\[R[\d]+\](?:, ?)?)+)?/g
/* ^{..} / _{..} markers written by scripts/fix_math.py from the PDF's raised/lowered text */
const SCRIPT_RE = /([\^_])\{([^}]*)\}/g
function Scripts({ text }: { text: string }) {
  if (!text.includes('{')) return <>{text}</>
  const out: React.ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(SCRIPT_RE)) {
    const i = m.index ?? 0
    if (i > last) out.push(text.slice(last, i))
    out.push(m[1] === '^' ? <sup key={i}>{m[2]}</sup> : <sub key={i}>{m[2]}</sub>)
    last = i + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return <>{out}</>
}
function Rich({ text }: { text: string }) {
  const out: React.ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(TRUST_RE)) {
    const i = m.index ?? 0
    if (i > last) out.push(<Scripts key={'s' + i} text={text.slice(last, i)} />)
    const key = m[1].replace('SOFTWARETESTED', 'SOFTWARE-TESTED').replace('RTLSIMULATED', 'RTL-SIMULATED')
    const t = TRUST[key] ?? TRUST.STANDARD
    out.push(
      <span key={i} title={t.tip} className="mx-0.5 inline-block rounded border px-1 py-px align-middle font-mono text-[9.5px] font-bold tracking-wider" style={{ color: t.color, borderColor: t.color + '55' }}>
        {key}{m[2] ? ' ' + m[2].replace(/^ ?for ?/, '').trim() : ''}
      </span>,
    )
    last = i + m[0].length
  }
  if (last < text.length) out.push(<Scripts key="end" text={text.slice(last)} />)
  return <>{out}</>
}

/* A figure cropped from the book PDF (scripts/extract_figures.py). Tap to enlarge. */
function Figure({ img, w, h, num, text }: { img: string; w?: number; h?: number; num: string; text: string }) {
  const [zoom, setZoom] = useState(false)
  const realWorld = text.startsWith('REAL WORLD')
  const caption = realWorld ? text.replace(/^REAL WORLD\s*/, '') : text
  return (
    <figure className="my-5">
      <button onClick={() => setZoom(true)} className="group block w-full overflow-hidden rounded-xl border border-white/[.08] bg-white p-2 transition hover:shadow-glow" aria-label={`Enlarge ${num}`}>
        <img src={`./figures/${img}`} width={w} height={h} loading="lazy" decoding="async" alt={caption.slice(0, 160)} className="mx-auto h-auto max-h-[560px] w-auto max-w-full" />
      </button>
      <figcaption className="mt-2 flex gap-2 text-sm text-ink-300">
        <ImageIcon size={15} className="mt-0.5 shrink-0 text-indigo-300" />
        <div>{realWorld && <span className="mr-1.5 rounded bg-amber-400/15 px-1.5 py-px font-mono text-[10px] font-bold text-amber-300">REAL WORLD</span>}<b className="text-indigo-200">{num}.</b> <Rich text={caption} /></div>
      </figcaption>
      <Modal open={zoom} onClose={() => setZoom(false)} title={num} wide>
        <div className="overflow-auto rounded-lg bg-white p-2"><img src={`./figures/${img}`} alt={caption.slice(0, 160)} className="mx-auto h-auto w-full min-w-[640px] max-w-none sm:min-w-0" /></div>
        <p className="mt-3 text-sm text-ink-300"><Rich text={caption} /></p>
      </Modal>
    </figure>
  )
}

function BlockView({ b }: { b: Block }) {
  const [open, setOpen] = useState(false)
  switch (b.t) {
    case 'p': {
      const anim = b.text.match(/^▶ ANIMATION (A\d+)\s*(.*)$/)
      if (anim) {
        const lab = LABS.find((l) => l.anim === anim[1])
        return (
          <Link to={lab ? `/labs/${lab.id}` : '/labs'} className="my-3 flex items-center gap-2 rounded-xl border border-teal-400/25 bg-teal-400/[.06] px-3 py-2 text-sm text-teal-100 hover:bg-teal-400/10">
            <FlaskConical size={16} className="shrink-0 text-teal-300" /><span><b>Animation {anim[1]}</b> · {anim[2] || lab?.title} — open the interactive version</span><ChevronRight size={16} className="ml-auto" />
          </Link>
        )
      }
      return <p><Rich text={b.text} /></p>
    }
    case 'li': return <li className="ml-5 list-disc"><Rich text={b.text} /></li>
    case 'h3': return <h3 className="mb-2 mt-7 text-lg font-bold tracking-tight"><span className="mr-2 font-mono text-sm text-indigo-300">{b.num}</span>{b.text}</h3>
    case 'box': {
      const s = boxStyle(b.kind)
      return (
        <div className="my-4 rounded-xl border-l-4 bg-white/[.03] p-4" style={{ borderColor: s.color }}>
          <div className="mb-1 font-mono text-[11px] font-bold uppercase tracking-[.15em]" style={{ color: s.color }}>{s.icon} {s.label}</div>
          <div className="leading-relaxed text-ink-200"><Rich text={b.text} /></div>
        </div>
      )
    }
    case 'figure': return b.img ? <Figure img={b.img} w={b.w} h={b.h} num={b.num} text={b.text} /> : <div className="my-3 flex gap-2 rounded-lg bg-indigo-500/[.06] px-3 py-2 text-sm text-ink-300"><ImageIcon size={16} className="mt-0.5 shrink-0 text-indigo-300" /><div><b className="text-indigo-200">{b.num}.</b> <Rich text={b.text} /></div></div>
    case 'labels': {
      // leftovers of diagrams the PDF split into words: axis ticks and lone symbols say nothing
      // without the picture, so only text-like ones (tables, worked examples) are shown
      const avg = b.items.reduce((a, x) => a + x.length, 0) / b.items.length
      const numeric = b.items.filter((x) => /^[\d\s.,−\-–]+$/.test(x)).length / b.items.length
      if (avg < 14 || numeric > 0.3) return null
      return (
        <div className="my-3 rounded-xl border border-white/[.07] bg-ink-850/60 px-4 py-3 text-sm leading-relaxed text-ink-300">
          {b.items.map((x, k) => <div key={k}><Scripts text={x} /></div>)}
        </div>
      )
    }
    case 'lab': return (
      <div className="my-4 overflow-hidden rounded-xl border border-emerald-400/20">
        <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between bg-emerald-500/[.07] px-4 py-2.5 text-left text-sm font-semibold text-emerald-200">
          <span className="flex items-center gap-2"><Code2 size={16} /> Book lab {b.title}</span><ChevronDown size={16} className={open ? 'rotate-180' : ''} />
        </button>
        {b.figs?.map((f) => <div key={f.img} className="px-3"><Figure {...f} /></div>)}
        {open && <pre className="max-h-[480px] overflow-auto bg-ink-950/80 p-4 font-mono text-[12px] leading-relaxed text-ink-300">{b.code}</pre>}
      </div>
    )
    default: return null
  }
}

export default function ChapterPage() {
  const { num } = useParams()
  const n = Number(num)
  const c = chapter(n)
  const nav = useNavigate()
  const loc = useLocation()
  const [tab, setTab] = useState<'read' | 'labs' | 'check' | 'problems' | 'refs'>('read')
  const reading = useCollection('reading')
  const [openLab, setOpenLab] = useState<string | null>(null)
  const [reveal, setReveal] = useState<Record<string, boolean>>({})
  const [levelFilter, setLevelFilter] = useState<'all' | '1' | '2' | '3'>('all')
  const [prefs, setPrefsState] = useState<ReadPrefs>(getPrefs)
  const setPrefs = (p: ReadPrefs) => { setPrefsState(p); savePrefs(p) }
  const [sheet, setSheet] = useState<null | 'toc' | 'type' | 'notes'>(null)
  const highlights = useCollection('highlights')
  const mine = useMemo(() => highlights.items.filter((h) => h.kind === 'book' && h.chapter === n).sort((a, b) => (a.section ?? '').localeCompare(b.section ?? '', undefined, { numeric: true })), [highlights.items, n])
  const articleRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (tab !== 'read') return
    const t = setTimeout(() => paintHighlights('book', articleRef.current, mine), 120)
    return () => clearTimeout(t)
  }, [mine, tab, prefs, n])
  useEffect(() => () => clearScope('book'), [])
  const saveHighlight = (p: Picked, color: string, note: string) => {
    const sec = (p.anchor instanceof Element ? p.anchor : p.anchor.parentElement)?.closest('section[id^="s-"]')?.id.slice(2)
    void highlights.upsert({ id: uid(), kind: 'book', chapter: n, section: sec, text: p.text, note, color, createdAt: nowIso(), updatedAt: nowIso() })
  }
  const [focus, setFocus] = useState(false)
  useBackClose(sheet !== null, () => setSheet(null))
  useBackClose(focus, () => setFocus(false))
  useEffect(() => { document.body.classList.toggle('reading-mode', focus); return () => document.body.classList.remove('reading-mode') }, [focus])
  const restored = useRef(false)
  // jump to a #section link, otherwise resume where the reader stopped in this chapter
  useEffect(() => {
    restored.current = false
    const id = loc.hash.slice(1)
    const t = setTimeout(() => {
      if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      else {
        const p = getBookPos(n), el = p && document.getElementById(`s-${p.section}`)
        if (p && el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + p.offset })
      }
      restored.current = true
    }, 250)
    return () => clearTimeout(t)
  }, [loc.hash, n])
  // remember the section on screen and the offset inside it
  useEffect(() => {
    if (!c || tab !== 'read') return
    let timer = 0
    const onScroll = () => {
      if (!restored.current) return
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        const secs = c.sections.map((s) => [s, document.getElementById(`s-${s.num}`)] as const).filter(([, el]) => el)
        const cur = [...secs].reverse().find(([, el]) => el!.getBoundingClientRect().top <= 120) ?? secs[0]
        if (!cur) return
        const [s, el] = cur
        setBookPos({ chapter: n, section: s.num, title: s.title, offset: Math.round(-el!.getBoundingClientRect().top), at: new Date().toISOString() })
      }, 400)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(timer) }
  }, [c, n, tab])
  const labs = useMemo(() => labsForChapter(n), [n])
  if (!c) return <div className="card p-8">Chapter not found.</div>
  const art = CHAPTER_ART[n]
  const isRead = (s: string) => reading.items.some((r) => r.id === `${n}:${s}`)
  const toggleRead = (s: string) => (isRead(s) ? reading.remove(`${n}:${s}`) : reading.upsert({ id: `${n}:${s}`, chapter: n, section: s, doneAt: nowIso() }))
  const readCount = c.sections.filter((s) => isRead(s.num)).length

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-white/[.06] p-6 md:p-8" style={{ background: `radial-gradient(600px 240px at 90% 0%, ${art.hue}33, transparent), linear-gradient(180deg, rgb(var(--ink-900)), rgb(var(--ink-950)))` }}>
        <div className="flex items-center justify-between text-sm">
          <Link to="/book" className="text-ink-400 hover:text-ink-100">← All chapters</Link>
          <div className="flex gap-2">
            {n > 1 && <button className="btn-ghost px-2" onClick={() => nav(`/book/${n - 1}`)} aria-label="Previous chapter"><ChevronLeft size={16} /></button>}
            {n < 9 && <button className="btn-ghost px-2" onClick={() => nav(`/book/${n + 1}`)} aria-label="Next chapter"><ChevronRight size={16} /></button>}
          </div>
        </div>
        <div className="mt-4 flex items-start gap-4">
          <motion.div initial={{ rotate: -12, scale: 0.8 }} animate={{ rotate: 0, scale: 1 }} className="hidden h-16 w-16 shrink-0 place-items-center rounded-2xl text-3xl sm:grid" style={{ background: art.hue + '26' }}>{art.icon}</motion.div>
          <div>
            <div className="eyebrow" style={{ color: art.hue }}>Chapter {c.num} · Part {c.part === 1 ? 'I' : 'II'}</div>
            <h1 className="h1 mt-1">{c.title}</h1>
            <p className="mt-2 text-ink-300">{c.subtitle}</p>
          </div>
        </div>
        {c.objectives.length > 0 && (
          <div className="mt-5 grid gap-2 md:grid-cols-2">
            {c.objectives.map((o, i) => <div key={i} className="flex gap-2 text-sm text-ink-300"><Check size={16} className="mt-0.5 shrink-0" style={{ color: art.hue }} />{o}</div>)}
          </div>
        )}
        {c.route && <div className="mt-4 rounded-xl bg-white/[.04] px-3 py-2 text-sm text-ink-300"><b>Route:</b> {c.route}</div>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Segmented value={tab} onChange={setTab} options={[
            { value: 'read', label: `Read (${readCount}/${c.sections.length})` }, { value: 'labs', label: `Labs (${labs.length})` },
            { value: 'check', label: `Self-check (${c.cyu.length})` }, { value: 'problems', label: `Problems (${c.problems.length})` }, { value: 'refs', label: 'References' },
          ]} />
          <Link to={`/quiz/${n}`} className="btn-ghost">Take the quiz</Link>
          <Link to={`/assistant?chapter=${n}`} className="btn-ghost"><Bot size={16} /> Ask AI about this chapter</Link>
        </div>
      </div>

      {tab === 'read' && (
        <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
          <nav className="hidden lg:block">
            <div className="sticky top-6 max-h-[calc(100vh-3rem)] space-y-0.5 overflow-auto pr-2">
              {c.sections.map((s) => (
                <a key={s.num} href={`#s-${s.num}`} onClick={(e) => { e.preventDefault(); document.getElementById(`s-${s.num}`)?.scrollIntoView({ behavior: 'smooth' }) }} className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-[13px] text-ink-300 hover:bg-white/[.04]">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isRead(s.num) ? 'bg-emerald-400' : 'bg-ink-600'}`} />
                  <span><span className="font-mono text-ink-500">{s.num}</span> {s.title}{labsForSection(s.num).filter((l) => l.chapter === n).length > 0 && <FlaskConical size={11} className="ml-1 inline text-emerald-300" />}</span>
                </a>
              ))}
            </div>
          </nav>
          <article ref={articleRef} className={`prose-book min-w-0 max-w-3xl ${prefs.serif ? 'font-serif-read' : ''}`} style={{ ['--rf' as string]: `${prefs.size}px`, ['--rlh' as string]: String(prefs.spacing) }}>
            {c.sections.map((s) => {
              const sLabs = labsForSection(s.num).filter((l) => l.chapter === n)
              return (
                <section key={s.num} id={`s-${s.num}`} className="scroll-mt-24 border-b border-white/[.05] pb-8 pt-6">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-2xl font-bold tracking-tight"><span className="mr-2 font-mono text-lg" style={{ color: art.hue }}>{s.num}</span>{s.title}</h2>
                    <button onClick={() => toggleRead(s.num)} className={`chip shrink-0 ${isRead(s.num) ? 'border-emerald-400/50 text-emerald-300' : ''}`}>{isRead(s.num) ? <><Check size={12} /> Read</> : 'Mark read'}</button>
                  </div>
                  {s.blocks.map((b, i) => <BlockView key={i} b={b} />)}
                  {sLabs.length > 0 && (
                    <div className="mt-6 space-y-3">
                      {sLabs.map((l) => (
                        <div key={l.id}>
                          {openLab === l.id ? (
                            <Suspense fallback={<div className="card h-64 animate-pulse" />}><l.component /></Suspense>
                          ) : (
                            <button onClick={() => setOpenLab(l.id)} className="card card-hover flex w-full items-center gap-4 p-4 text-left">
                              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500/30 to-indigo-500/30"><FlaskConical className="text-emerald-200" /></div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Interactive{l.anim ? ` · Animation ${l.anim}` : ''}</div>
                                <div className="font-semibold">{l.title}</div>
                                <div className="mt-1 flex flex-wrap gap-1">{l.kind.map((k) => <span key={k} className="chip text-[10px]">{KIND_LABEL[k]}</span>)}</div>
                              </div>
                              <span className="btn-primary">Open</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )
            })}
          </article>
          <div className="safe-bottom fixed bottom-[calc(env(safe-area-inset-bottom)+136px)] right-4 z-30 flex flex-col gap-2 md:bottom-24 md:right-6 reader-tools">
            <button className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-ink-850 text-ink-100 shadow-lg lg:hidden" onClick={() => setSheet('toc')} aria-label="Contents"><ListTree size={18} /></button>
            <button className="relative grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-ink-850 text-ink-100 shadow-lg" onClick={() => setSheet('notes')} aria-label="Highlights and notes"><Highlighter size={18} />{mine.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-black">{mine.length}</span>}</button>
            <button className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-ink-850 text-ink-100 shadow-lg" onClick={() => setSheet('type')} aria-label="Text size and spacing"><Type size={18} /></button>
            <button className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-ink-850 text-ink-100 shadow-lg" onClick={() => setFocus(!focus)} aria-label={focus ? 'Exit reading mode' : 'Reading mode'}>{focus ? <Minimize size={18} /> : <Maximize size={18} />}</button>
          </div>
          <SelectionMenu root={articleRef} source={`Book chapter ${c.num}: ${c.title}`} onSave={saveHighlight} />
          <AnimatePresence>
            {sheet && (
              <motion.div className="fixed inset-0 z-50 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(null)}>
                <motion.div className="safe-bottom absolute inset-x-0 bottom-0 max-h-[75vh] overflow-y-auto rounded-t-2xl border-t border-white/10 bg-ink-900 p-4 md:inset-x-auto md:bottom-6 md:right-6 md:w-96 md:rounded-2xl md:border" initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} onClick={(e) => e.stopPropagation()}>
                  {sheet === 'notes' ? (<>
                    <div className="mb-2 font-display font-bold">Highlights · Chapter {c.num}</div>
                    {mine.length === 0 && <p className="text-sm text-ink-400">Select text in the chapter, then tap a highlighter or the note button.</p>}
                    {mine.map((h) => (
                      <div key={h.id} className="mb-2 rounded-xl border border-white/[.07] p-2.5">
                        <button className="block w-full text-left" onClick={() => { setSheet(null); setTimeout(() => document.getElementById(`s-${h.section}`)?.scrollIntoView({ behavior: 'smooth' }), 50) }}>
                          <div className="font-mono text-[10px] text-ink-500">§{h.section}</div>
                          <div className="line-clamp-3 border-l-2 pl-2 text-sm text-ink-200" style={{ borderColor: h.color }}>{h.text}</div>
                          {h.note && <div className="mt-1 text-xs text-amber-100">📝 {h.note}</div>}
                        </button>
                        <div className="mt-1 flex justify-end gap-1">
                          <button className="btn-ghost px-2 py-0.5 text-xs" onClick={() => askAssistant({ question: 'Explain this passage precisely.', passage: h.text, source: `Book §${h.section}` })}><Bot size={12} /> Ask</button>
                          <button className="btn-ghost px-2 py-0.5 text-xs hover:text-rose-300" onClick={() => highlights.remove(h.id)} aria-label="Delete highlight"><Trash2 size={12} /></button>
                        </div>
                      </div>
                    ))}
                  </>) : sheet === 'toc' ? (<>
                    <div className="mb-2 font-display font-bold">Contents · Chapter {c.num}</div>
                    {c.sections.map((s) => (
                      <button key={s.num} onClick={() => { setSheet(null); setTimeout(() => document.getElementById(`s-${s.num}`)?.scrollIntoView({ behavior: 'smooth' }), 50) }} className="flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left text-sm text-ink-200 hover:bg-white/[.05]">
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isRead(s.num) ? 'bg-emerald-400' : 'bg-ink-600'}`} /><span><span className="font-mono text-ink-500">{s.num}</span> {s.title}</span>
                      </button>
                    ))}
                  </>) : (<>
                    <div className="mb-3 font-display font-bold">Reading comfort</div>
                    <label className="label">Text size · {prefs.size}px</label>
                    <input type="range" min={14} max={24} value={prefs.size} onChange={(e) => setPrefs({ ...prefs, size: Number(e.target.value) })} className="w-full accent-indigo-400" />
                    <label className="label mt-3">Line spacing · {prefs.spacing.toFixed(2)}</label>
                    <input type="range" min={1.4} max={2.2} step={0.05} value={prefs.spacing} onChange={(e) => setPrefs({ ...prefs, spacing: Number(e.target.value) })} className="w-full accent-indigo-400" />
                    <div className="mt-3"><Segmented value={prefs.serif ? 'serif' : 'sans'} onChange={(v) => setPrefs({ ...prefs, serif: v === 'serif' })} options={[{ value: 'sans', label: 'Sans' }, { value: 'serif', label: 'Serif' }]} /></div>
                    <p className="mt-3 text-xs text-ink-400" style={{ fontSize: prefs.size, lineHeight: prefs.spacing }}>Preview: a PUF turns manufacturing variation into a device fingerprint.</p>
                  </>)}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {tab === 'labs' && (
        <div className="space-y-6">
          {labs.map((l) => <Suspense key={l.id} fallback={<div className="card h-64 animate-pulse" />}><l.component /></Suspense>)}
        </div>
      )}

      {tab === 'check' && (
        <div className="grid gap-3">
          {c.cyu.length === 0 && <div className="card p-6 text-ink-400">This chapter has no “Check your understanding” boxes; use the problems and the quiz.</div>}
          {c.cyu.map((q) => (
            <div key={q.id} className="card p-4">
              <div className="flex gap-3"><span className="font-mono text-sm text-indigo-300">{q.id}</span><div className="flex-1">{q.text}</div></div>
              <button className="mt-3 text-sm font-semibold text-indigo-300" onClick={() => setReveal({ ...reveal, [q.id]: !reveal[q.id] })}><Lightbulb size={14} className="mr-1 inline" />{reveal[q.id] ? 'Hide answer' : 'Think first, then reveal'}</button>
              <AnimatePresence>{reveal[q.id] && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="mt-2 rounded-lg bg-emerald-500/[.07] p-3 text-sm text-emerald-100">{q.answer || 'Answer not found in the extracted text.'}</div></motion.div>}</AnimatePresence>
            </div>
          ))}
        </div>
      )}

      {tab === 'problems' && (
        <div className="space-y-3">
          <Segmented value={levelFilter} onChange={setLevelFilter} options={[{ value: 'all', label: 'All' }, { value: '1', label: '★ routine' }, { value: '2', label: '★★ thought' }, { value: '3', label: '★★★ research' }]} />
          {c.problems.filter((p) => levelFilter === 'all' || String(p.level) === levelFilter).map((p) => (
            <div key={p.id} className="card p-4">
              <div className="flex gap-3"><span className="shrink-0 font-mono text-sm text-amber-300">{p.id} {'★'.repeat(p.level)}</span><div className="flex-1">{p.text}</div></div>
              {p.solution && <button className="mt-3 text-sm font-semibold text-indigo-300" onClick={() => setReveal({ ...reveal, [p.id]: !reveal[p.id] })}>{reveal[p.id] ? 'Hide worked solution' : 'Show worked solution (Appendix A)'}</button>}
              {reveal[p.id] && <div className="mt-2 rounded-lg bg-indigo-500/[.07] p-3 text-sm text-ink-200">{p.solution}<div className="mt-2 text-xs text-ink-500">Superscripts and fractions were flattened by PDF extraction; check the printed appendix for exact typesetting.</div></div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'refs' && (
        <div className="card p-5">
          <ol className="space-y-1.5 text-sm text-ink-300">{c.references.map((r, i) => <li key={i} className={r.startsWith('[') ? 'mt-2' : 'pl-6 text-ink-400'}>{r.replace(/(https?:\/\/\S+)/g, '$1 ')}</li>)}</ol>
        </div>
      )}
    </div>
  )
}
