import { ChevronDown, ChevronRight, Code2, FlaskConical, ImageIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Block } from '../content/book'
import { LABS } from '../labs'
import { Modal } from './Modal'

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
export function Scripts({ text }: { text: string }) {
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

/** One block of the reference book: paragraph, figure, box, listing... */
export function BlockView({ b }: { b: Block }) {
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
