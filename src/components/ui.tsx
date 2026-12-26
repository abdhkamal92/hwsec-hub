import { motion } from 'framer-motion'
import { FlaskConical, Info } from 'lucide-react'
import { type ReactNode, useId } from 'react'

export function LabShell(props: { title: string; intro: ReactNode; children: ReactNode; takeaway?: ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card overflow-clip">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[.06] bg-gradient-to-r from-indigo-500/10 via-transparent to-teal-500/10 px-5 py-4">
        <div>
          <div className="eyebrow flex items-center gap-2"><FlaskConical size={13} /> Interactive lab</div>
          <h3 className="mt-1 text-lg font-bold tracking-tight">{props.title}</h3>
        </div>
      </header>
      <div className="px-5 pt-4 text-sm leading-relaxed text-ink-300">{props.intro}</div>
      <div className="p-5">{props.children}</div>
      {props.takeaway && (
        <div className="mx-5 mb-5 flex gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[.06] p-3 text-sm text-amber-100/90">
          <Info size={18} className="mt-0.5 shrink-0 text-amber-300" />
          <div>{props.takeaway}</div>
        </div>
      )}
    </motion.section>
  )
}

export function Slider(p: { label: ReactNode; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; fmt?: (v: number) => ReactNode }) {
  const id = useId()
  return (
    <label htmlFor={id} className="block">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-semibold uppercase tracking-wider text-ink-400">{p.label}</span>
        <span className="font-mono text-ink-200">{p.fmt ? p.fmt(p.value) : p.value}</span>
      </div>
      <input id={id} type="range" className="w-full" min={p.min} max={p.max} step={p.step ?? 1} value={p.value} onChange={(e) => p.onChange(Number(e.target.value))} />
    </label>
  )
}

export function Toggle(p: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; color?: string; hint?: ReactNode }) {
  return (
    <button type="button" onClick={() => p.onChange(!p.checked)} className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition ${p.checked ? 'border-white/20 bg-white/[.07]' : 'border-white/[.06] bg-transparent hover:bg-white/[.03]'}`}>
      <span className="relative h-5 w-9 shrink-0 rounded-full transition" style={{ background: p.checked ? (p.color ?? '#f79a4b') : '#5a514f' }}>
        <motion.span layout className="absolute top-0.5 h-4 w-4 rounded-full bg-white" style={{ left: p.checked ? 18 : 2 }} />
      </span>
      <span className="min-w-0">
        <span className="block font-medium text-ink-100">{p.label}</span>
        {p.hint && <span className="block text-xs text-ink-400">{p.hint}</span>}
      </span>
    </button>
  )
}

export function Stat(p: { label: ReactNode; value: ReactNode; tone?: 'good' | 'bad' | 'warn' | 'info'; sub?: ReactNode }) {
  const tone = { good: 'text-emerald-300', bad: 'text-rose-300', warn: 'text-amber-300', info: 'text-indigo-300' }[p.tone ?? 'info']
  return (
    <div className="rounded-xl border border-white/[.06] bg-ink-950/50 px-3 py-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{p.label}</div>
      <div className={`mt-0.5 font-mono text-lg font-semibold ${tone}`}>{p.value}</div>
      {p.sub && <div className="text-xs text-ink-400">{p.sub}</div>}
    </div>
  )
}

/** Small dependency-free SVG chart: lines and/or bars, auto-scaled. */
export function Chart(p: {
  series: { data: number[]; color: string; width?: number; dash?: string; label?: string; opacity?: number }[]
  bars?: { data: number[]; color: string | ((i: number) => string) }
  height?: number
  yMin?: number
  yMax?: number
  xLabel?: string
  yLabel?: string
  markers?: { x: number; color: string; label?: string }[]
  hLines?: { y: number; color: string; label?: string }[]
}) {
  const W = 600, H = p.height ?? 200, pad = { l: 40, r: 10, t: 10, b: 24 }
  const all = [...p.series.flatMap((s) => s.data), ...(p.bars?.data ?? []), ...(p.hLines?.map((h) => h.y) ?? [])]
  let lo = p.yMin ?? Math.min(0, ...all)
  let hi = p.yMax ?? Math.max(...all, 1e-9)
  if (hi === lo) hi = lo + 1
  const n = Math.max(...p.series.map((s) => s.data.length), p.bars?.data.length ?? 0, 2)
  const x = (i: number) => pad.l + (i / (n - 1)) * (W - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b)
  const ticks = [lo, (lo + hi) / 2, hi]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#ffffff10" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#b8aba5" fontFamily="monospace">{Math.abs(t) >= 1000 || (Math.abs(t) < 0.01 && t !== 0) ? t.toExponential(1) : +t.toFixed(2)}</text>
        </g>
      ))}
      {p.bars && p.bars.data.map((v, i) => {
        const bw = (W - pad.l - pad.r) / p.bars!.data.length
        const c = typeof p.bars!.color === 'function' ? p.bars!.color(i) : p.bars!.color
        return <rect key={i} x={pad.l + i * bw + 0.5} width={Math.max(1, bw - 1)} y={Math.min(y(v), y(Math.max(lo, 0)))} height={Math.abs(y(v) - y(Math.max(lo, 0)))} fill={c} rx={1} />
      })}
      {p.hLines?.map((h, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={y(h.y)} y2={y(h.y)} stroke={h.color} strokeDasharray="4 4" />
          {h.label && <text x={W - pad.r - 4} y={y(h.y) - 4} textAnchor="end" fontSize="10" fill={h.color}>{h.label}</text>}
        </g>
      ))}
      {p.series.map((s, si) => (
        <polyline key={si} fill="none" stroke={s.color} strokeWidth={s.width ?? 1.6} strokeDasharray={s.dash} opacity={s.opacity ?? 1} strokeLinejoin="round"
          points={s.data.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
      ))}
      {p.markers?.map((m, i) => (
        <g key={i}>
          <line x1={x(m.x)} x2={x(m.x)} y1={pad.t} y2={H - pad.b} stroke={m.color} strokeDasharray="3 3" />
          {m.label && <text x={x(m.x) + 4} y={pad.t + 10} fontSize="10" fill={m.color}>{m.label}</text>}
        </g>
      ))}
      {p.xLabel && <text x={W - pad.r} y={H - 4} textAnchor="end" fontSize="10" fill="#b8aba5">{p.xLabel}</text>}
      {p.yLabel && <text x={4} y={pad.t + 8} fontSize="10" fill="#b8aba5">{p.yLabel}</text>}
    </svg>
  )
}

const ACTORS = {
  alice: { name: 'Alice', role: 'the device', color: '#3b82f6', emoji: '🔐' },
  bob: { name: 'Bob', role: 'the verifier', color: '#22c55e', emoji: '🖥️' },
  eve: { name: 'Eve', role: 'only listens', color: '#f59e0b', emoji: '👂' },
  mallory: { name: 'Mallory', role: 'changes things', color: '#ef4444', emoji: '😈' },
}
export type ActorId = keyof typeof ACTORS
export function Actor({ id, size = 56, active = false, label }: { id: ActorId; size?: number; active?: boolean; label?: ReactNode }) {
  const a = ACTORS[id]
  return (
    <div className="flex flex-col items-center gap-1">
      <motion.div
        animate={active ? { scale: [1, 1.08, 1], boxShadow: [`0 0 0 0 ${a.color}00`, `0 0 24px 4px ${a.color}66`, `0 0 0 0 ${a.color}00`] } : {}}
        transition={{ duration: 1.4, repeat: active ? Infinity : 0 }}
        className="grid place-items-center rounded-2xl border-2"
        style={{ width: size, height: size, borderColor: a.color, background: `${a.color}1a`, fontSize: size * 0.45 }}
      >
        {a.emoji}
      </motion.div>
      <div className="text-center leading-tight">
        <div className="text-sm font-bold" style={{ color: a.color }}>{a.name}</div>
        <div className="text-[10px] uppercase tracking-wider text-ink-400">{label ?? a.role}</div>
      </div>
    </div>
  )
}

export function Segmented<T extends string>(p: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap rounded-xl border border-white/10 bg-ink-950/60 p-1">
      {p.options.map((o) => (
        <button key={o.value} onClick={() => p.onChange(o.value)} className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition ${p.value === o.value ? 'text-onaccent' : 'text-ink-400 hover:text-ink-200'}`}>
          {p.value === o.value && <motion.span layoutId={`seg-${p.options.map((x) => x.value).join()}`} className="absolute inset-0 rounded-lg bg-indigo-500" />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Mono({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <code className={`rounded bg-white/[.06] px-1.5 py-0.5 font-mono text-[0.85em] text-indigo-200 ${className}`}>{children}</code>
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="card grid place-items-center gap-2 px-6 py-14 text-center">
      <div className="text-indigo-300">{icon}</div>
      <div className="font-semibold">{title}</div>
      <div className="max-w-md text-sm text-ink-400">{children}</div>
    </div>
  )
}

export function Ring({ value, mark, className = 'h-32 w-32', color = '#ffb066', children }: { value: number; mark?: number; className?: string; color?: string; children?: ReactNode }) {
  const r = 44, c = 2 * Math.PI * r, a = ((mark ?? 0) / 100) * 2 * Math.PI - Math.PI / 2
  return (
    <div className={`relative shrink-0 ${className}`}>
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="8" className="stroke-white/[.08]" />
        <motion.circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} transform="rotate(-90 50 50)" initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(100, value) / 100) }} transition={{ duration: 0.7 }} opacity={value > 0 ? 1 : 0} />
        {mark !== undefined && mark > 0 && <line x1={50 + 38 * Math.cos(a)} y1={50 + 38 * Math.sin(a)} x2={50 + 50 * Math.cos(a)} y2={50 + 50 * Math.sin(a)} strokeWidth="1.8" className="stroke-ink-100" />}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}
export function Bar({ value, color = '#ffb066', className = 'h-1.5' }: { value: number; color?: string; className?: string }) {
  return <div className={`overflow-hidden rounded-full bg-white/[.07] ${className}`}><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(100, value)}%`, background: color }} /></div>
}
