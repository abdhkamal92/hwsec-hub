import { type CSSProperties, createContext, type ReactNode, useContext, useState } from 'react'

/** Building blocks of the slides. Sizes are stage pixels (1280 × 720); colours come from .deck in index.css. */
export type Tone = 'blue' | 'red' | 'green' | 'gold' | 'violet' | 'mut' | 'hue'
/** True in the PDF, where nobody can click: steps and closing questions show everything. */
export const OnPaper = createContext(false)
// Text and lines in the module's colour use --d-ink, which is darker on the light theme.
export const tone = (t: Tone) => `var(--d-${t === 'hue' ? 'ink' : t})`
export const tint = (t: Tone, pct = 14) => `color-mix(in srgb, var(--d-${t}) ${pct}%, transparent)`

export const Split = ({ cols = '1fr 1fr', gap = 28, children, style }: { cols?: string; gap?: number; children: ReactNode; style?: CSSProperties }) => <div className="grid h-full" style={{ gridTemplateColumns: cols, gridTemplateRows: 'minmax(0, 1fr)', gap, ...style }}>{children}</div>
export const Stack = ({ gap = 16, children, center }: { gap?: number; children: ReactNode; center?: boolean }) => <div className={`flex h-full min-w-0 flex-col ${center ? 'justify-center' : ''}`} style={{ gap }}>{children}</div>
export const P = ({ children, size = 20 }: { children: ReactNode; size?: number }) => <p style={{ fontSize: size, lineHeight: 1.45 }}>{children}</p>
export const Dim = ({ children, size = 16 }: { children: ReactNode; size?: number }) => <p style={{ fontSize: size, lineHeight: 1.45, color: 'var(--d-mut)' }}>{children}</p>
export const T = ({ t, children }: { t: Tone; children: ReactNode }) => <b style={{ color: tone(t) }}>{children}</b>
export const V = ({ children }: { children: ReactNode }) => <i className="deck-math">{children}</i>
export const Eq = ({ children, size = 24 }: { children: ReactNode; size?: number }) => <div className="deck-math whitespace-nowrap" style={{ fontSize: size, lineHeight: 1.5 }}>{children}</div>
export const Code = ({ children, size = 17 }: { children: ReactNode; size?: number }) => <pre className="overflow-hidden rounded-xl px-5 py-4 font-mono" style={{ fontSize: size, lineHeight: 1.55, background: 'var(--d-card)' }}>{children}</pre>
export function Points({ items, size = 20, gap = 12 }: { items: ReactNode[]; size?: number; gap?: number }) {
  return <ul className="flex flex-col" style={{ gap, fontSize: size, lineHeight: 1.4 }}>{items.map((x, i) => <li key={i} className="flex gap-3"><span className="mt-[.55em] h-2 w-2 shrink-0 rounded-full" style={{ background: 'var(--d-hue)' }} /><span>{x}</span></li>)}</ul>
}
/** The sentence to remember from a slide that shows a lot. */
export const Key = ({ children }: { children: ReactNode }) => <div className="rounded-xl px-5 py-3" style={{ background: tint('hue', 13), fontSize: 19, lineHeight: 1.4 }}>{children}</div>
export function Num({ label, value, t = 'hue', sub }: { label: ReactNode; value: ReactNode; t?: Tone; sub?: ReactNode }) {
  return <div className="min-w-0"><div style={{ fontSize: 15, color: 'var(--d-mut)' }}>{label}</div><div className="font-display whitespace-nowrap font-bold tabular-nums" style={{ fontSize: 30, lineHeight: 1.2, color: tone(t) }}>{value}</div>{sub && <div style={{ fontSize: 15, color: 'var(--d-mut)', lineHeight: 1.35 }}>{sub}</div>}</div>
}
export function Btn({ on, onClick, children, t = 'hue', disabled }: { on?: boolean; onClick: () => void; children: ReactNode; t?: Tone; disabled?: boolean }) {
  return <button onClick={onClick} disabled={disabled} aria-pressed={on} className="rounded-lg border px-4 py-2 text-left font-semibold transition-colors disabled:opacity-40" style={{ fontSize: 17, borderColor: on ? tone(t) : 'var(--d-line)', background: on ? tint(t, 22) : 'var(--d-card)' }}>{children}</button>
}
export function Range({ label, value, min, max, step = 1, onChange, show }: { label: ReactNode; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; show?: ReactNode }) {
  return (
    <label className="block" style={{ fontSize: 17 }}>
      <span className="flex justify-between gap-3"><span>{label}</span><b className="whitespace-nowrap tabular-nums" style={{ color: tone('hue') }}>{show ?? value}</b></span>
      {/* the focus goes back to the deck after a drag, so that the arrow keys turn the page again */}
      <input type="range" className="mt-1.5 w-full" style={{ accentColor: 'var(--d-hue)', height: 22 }} min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} onPointerUp={(e) => e.currentTarget.blur()} />
    </label>
  )
}

/** A comparison table. "Test yourself" covers the answers; a click on a cell uncovers it. */
export function Table({ head, rows, cols, size = 19, test = true, pad = 10 }: { head: ReactNode[]; rows: ReactNode[][]; cols?: string; size?: number; test?: boolean; pad?: number }) {
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [row, setRow] = useState<number | null>(null)
  return (
    <div className="flex min-h-0 flex-col">
      <table className="w-full table-fixed border-collapse text-left" style={{ fontSize: size, lineHeight: 1.35 }}>
        {cols && <colgroup>{cols.split(' ').map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>}
        <thead><tr>{head.map((h, i) => <th key={i} className="font-semibold" style={{ padding: `6px 12px 8px ${i ? 12 : 10}px`, color: 'var(--d-mut)', borderBottom: '2px solid var(--d-hue)' }}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={i} onClick={() => !hidden && setRow(row === i ? null : i)} style={{ background: row === i ? tint('hue', 15) : undefined, borderBottom: '1px solid var(--d-line)' }}>
            {r.map((c, j) => {
              const cover = hidden && j > 0 && !open.has(`${i}.${j}`)
              return <td key={j} className="align-top" style={{ padding: `${pad}px 12px ${pad}px ${j ? 12 : 10}px`, fontWeight: j ? 400 : 700 }}>
                {cover ? <button className="block w-full rounded-md" style={{ background: 'var(--d-line)' }} onClick={() => setOpen(new Set([...open, `${i}.${j}`]))} aria-label="Show the answer"><span className="invisible">{c}</span></button> : c}
              </td>
            })}
          </tr>))}</tbody>
      </table>
      {test && <button className="no-print mt-3 self-start rounded-lg border px-3 py-1.5 font-semibold" style={{ fontSize: 15, borderColor: 'var(--d-line)', color: 'var(--d-mut)' }} onClick={() => { setHidden(!hidden); setOpen(new Set()); setRow(null) }}>{hidden ? 'Show the whole table' : 'Test yourself: cover the answers'}</button>}
    </div>
  )
}

export interface Leaf { name: string; facts: [label: string, text: ReactNode][] }
export interface Branch { name: string; note: string; t: Tone; leaves: Leaf[] }
/** A classification: root, branches, and leaves that open their fact sheet. */
export function Taxonomy({ root, branches, start = [0, 0], side = 360 }: { root: ReactNode; branches: Branch[]; start?: [number, number]; side?: number }) {
  const [[b, l], pick] = useState<[number, number]>(start)
  const sel = branches[b].leaves[l], n = branches.length
  return (
    <Split cols={`minmax(0, 1fr) ${side}px`} gap={24}>
      <div className="grid h-full" style={{ gridTemplateColumns: '122px 40px minmax(0, 1fr)' }}>
        <div className="flex items-center"><div className="w-full rounded-xl px-2 py-4 text-center font-bold" style={{ background: tint('hue', 22), fontSize: 18, lineHeight: 1.25 }}>{root}</div></div>
        <svg viewBox={`0 0 40 ${n * 100}`} preserveAspectRatio="none" className="h-full w-full" aria-hidden>
          {branches.map((x, i) => <path key={i} d={`M0 ${n * 50} C 22 ${n * 50}, 18 ${i * 100 + 50}, 40 ${i * 100 + 50}`} fill="none" stroke={tone(x.t)} strokeWidth={i === b ? 3.5 : 1.5} vectorEffect="non-scaling-stroke" />)}
        </svg>
        <div className="grid" style={{ gridTemplateRows: `repeat(${n}, minmax(0, 1fr))` }}>
          {branches.map((x, i) => (
            <div key={i} className="flex flex-col justify-center" style={{ borderLeft: `4px solid ${tone(x.t)}`, margin: '7px 0', paddingLeft: 14 }}>
              <div style={{ fontSize: 17, lineHeight: 1.3 }}><T t={x.t}>{x.name}</T> <span style={{ color: 'var(--d-mut)', fontSize: 15 }}>{x.note}</span></div>
              <div className="mt-2 flex flex-wrap gap-2">
                {x.leaves.map((y, j) => { const on = i === b && j === l; return <button key={j} onClick={() => pick([i, j])} aria-pressed={on} className="rounded-lg border px-3 py-1.5 font-semibold" style={{ fontSize: 16, borderColor: on ? tone(x.t) : 'var(--d-line)', background: on ? tint(x.t, 24) : 'var(--d-card)' }}>{y.name}</button> })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <Sheet title={sel.name} t={branches[b].t} facts={sel.facts} />
    </Split>
  )
}
export function Sheet({ title, t, facts }: { title: ReactNode; t: Tone; facts: [string, ReactNode][] }) {
  return (
    <div className="flex flex-col justify-center rounded-2xl px-6 py-5" style={{ background: 'var(--d-card)' }} aria-live="polite">
      <h3 className="font-display font-bold" style={{ fontSize: 24, color: tone(t), lineHeight: 1.2 }}>{title}</h3>
      <dl className="mt-3 flex flex-col gap-3">{facts.map(([k, v]) => <div key={k}><dt style={{ fontSize: 15, color: 'var(--d-mut)' }}>{k}</dt><dd style={{ fontSize: 17, lineHeight: 1.35 }}>{v}</dd></div>)}</dl>
    </div>
  )
}

/** A process shown one step at a time: the list on the left, the picture of the current step on the right. */
export function Steps({ steps, view, cols = '400px minmax(0, 1fr)' }: { steps: [title: string, text: ReactNode][]; view: (i: number) => ReactNode; cols?: string }) {
  const paper = useContext(OnPaper)
  const [i, set] = useState(paper ? steps.length - 1 : 0)
  return (
    <Split cols={cols}>
      <div className="flex flex-col justify-center gap-2">
        {steps.map(([a, b], j) => (
          <button key={j} onClick={() => set(j)} aria-pressed={i === j} className="flex gap-3 rounded-xl border px-4 py-2.5 text-left" style={{ borderColor: i === j ? tone('hue') : 'transparent', background: i === j ? tint('hue', 14) : 'transparent', opacity: j <= i ? 1 : 0.65 }}>
            <span className="font-mono font-bold" style={{ fontSize: 18, color: tone('hue') }}>{j + 1}</span>
            <span><b style={{ fontSize: 18 }}>{a}</b>{(paper || i === j) && <span className="block" style={{ fontSize: 16, lineHeight: 1.4, color: 'var(--d-mut)' }}>{b}</span>}</span>
          </button>
        ))}
        <div className="no-print mt-1 flex gap-2"><Btn disabled={i === 0} onClick={() => set(i - 1)}>Back</Btn><Btn on disabled={i === steps.length - 1} onClick={() => set(i + 1)}>Next step</Btn></div>
      </div>
      <div className="flex min-w-0 flex-col justify-center">{view(i)}</div>
    </Split>
  )
}

type Dom = [number, number]
/** Axes for a small chart. `log` puts a logarithmic scale on that axis. */
export function Plot({ w = 640, h = 380, x, y, logX, logY, xt, yt, xl, yl, fx = String, fy = String, children }: {
  w?: number; h?: number; x: Dom; y: Dom; logX?: boolean; logY?: boolean; xt: number[]; yt: number[]; xl: string; yl: string; fx?: (v: number) => string; fy?: (v: number) => string
  children: (X: (v: number) => number, Y: (v: number) => number) => ReactNode
}) {
  const L = 74, R = 28, B = 56, top = 32
  const f = (v: number, [a, b]: Dom, log?: boolean) => (log ? Math.log(v / a) / Math.log(b / a) : (v - a) / (b - a))
  const X = (v: number) => L + f(v, x, logX) * (w - L - R), Y = (v: number) => h - B - f(v, y, logY) * (h - B - top)
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`${yl} against ${xl}`}>
      {yt.map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="var(--d-line)" /><text x={L - 9} y={Y(v) + 5} textAnchor="end" fontSize="15" fill="var(--d-mut)">{fy(v)}</text></g>)}
      {xt.map((v) => <text key={v} x={X(v)} y={h - B + 21} textAnchor="middle" fontSize="15" fill="var(--d-mut)">{fx(v)}</text>)}
      <line x1={L} x2={w - R} y1={h - B} y2={h - B} stroke="var(--d-mut)" />
      <text x={(L + w - R) / 2} y={h - 9} textAnchor="middle" fontSize="16" fill="var(--d-text)">{xl}</text>
      <text x={4} y={16} fontSize="16" fill="var(--d-text)">{yl}</text>
      {children(X, Y)}
    </svg>
  )
}
export const line = (pts: [number, number][]) => pts.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join('')
export const curve = (f: (x: number) => number, a: number, b: number, X: (v: number) => number, Y: (v: number) => number, log = false, n = 120) => line(Array.from({ length: n + 1 }, (_, i) => { const x = log ? a * (b / a) ** (i / n) : a + ((b - a) * i) / n; return [X(x), Y(f(x))] }))
export const Txt = ({ x, y, children, size = 16, c = 'var(--d-text)', a = 'middle', b }: { x: number; y: number; children: ReactNode; size?: number; c?: string; a?: 'start' | 'middle' | 'end'; b?: boolean }) => <text x={x} y={y} fontSize={size} fill={c} textAnchor={a} fontWeight={b ? 700 : 400}>{children}</text>

export interface Case { q: ReactNode; options: string[]; answer: number; why: string }
/** Closing questions: read a situation, decide, then see the reason. */
export function Cases({ cases }: { cases: Case[] }) {
  const [i, set] = useState(0)
  const [picks, setPicks] = useState<Record<number, number>>({})
  if (useContext(OnPaper)) return <ol className="flex flex-col gap-3">{cases.map((x, j) => <li key={j} style={{ fontSize: 16, lineHeight: 1.35 }}><b>{j + 1}. {x.q}</b><br /><T t="green">{x.options[x.answer]}.</T> {x.why}</li>)}</ol>
  const c = cases[i], pick = picks[i], done = pick !== undefined, right = Object.entries(picks).filter(([k, v]) => cases[+k].answer === v).length
  return (
    <Stack gap={18}>
      <div className="flex items-center gap-2">{cases.map((x, j) => <button key={j} onClick={() => set(j)} aria-label={`Question ${j + 1}`} className="grid h-10 w-10 place-items-center rounded-full border font-bold" style={{ fontSize: 17, borderColor: j === i ? tone('hue') : 'var(--d-line)', background: picks[j] === undefined ? 'var(--d-card)' : tint(picks[j] === x.answer ? 'green' : 'red', 35) }}>{j + 1}</button>)}
        <span className="ml-3" style={{ fontSize: 17, color: 'var(--d-mut)' }}>{Object.keys(picks).length ? `${right} right of ${Object.keys(picks).length} answered` : `${cases.length} situations`}</span></div>
      <p style={{ fontSize: 23, lineHeight: 1.4 }}>{c.q}</p>
      <div className="grid grid-cols-2 gap-3">{c.options.map((o, j) => <button key={o} disabled={done} onClick={() => setPicks({ ...picks, [i]: j })} className="rounded-xl border px-5 py-3.5 text-left" style={{ fontSize: 19, lineHeight: 1.35, borderColor: done && j === c.answer ? tone('green') : done && j === pick ? tone('red') : 'var(--d-line)', background: done && j === c.answer ? tint('green', 18) : done && j === pick ? tint('red', 18) : 'var(--d-card)' }}>{o}</button>)}</div>
      {done && <div aria-live="polite"><P><T t={pick === c.answer ? 'green' : 'red'}>{pick === c.answer ? 'Right.' : 'Not this one.'}</T> {c.why}</P>{i < cases.length - 1 && <div className="mt-4"><Btn on onClick={() => set(i + 1)}>Next situation</Btn></div>}</div>}
    </Stack>
  )
}
export const big = (v: number) => (v < 1e4 ? Math.round(v).toLocaleString('en') : v < 1e6 ? `${Math.round(v / 1e3)}k` : v < 1e9 ? `${(v / 1e6).toPrecision(2)}M` : <>10<sup>{Math.floor(Math.log10(v))}</sup></>)

export type Msg = [from: number, to: number, label: ReactNode, t?: Tone]
/** A protocol: one lane for each party, one arrow for each message. Messages after `upto` are not drawn yet. */
export function Lanes({ actors, msgs, upto = msgs.length, w = 760, gap = 58 }: { actors: [name: string, t: Tone][]; msgs: Msg[]; upto?: number; w?: number; gap?: number }) {
  const n = actors.length, X = (i: number) => (n === 1 ? w / 2 : 95 + (i * (w - 190)) / (n - 1)), h = 66 + msgs.length * gap
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`Messages between ${actors.map((a) => a[0]).join(', ')}`}>
      {actors.map(([name, t], i) => <g key={name}><line x1={X(i)} x2={X(i)} y1={44} y2={h} stroke="var(--d-line)" strokeWidth={2} /><rect x={X(i) - 90} y={4} width={180} height={40} rx={9} fill={tint(t, 24)} stroke={tone(t)} /><Txt x={X(i)} y={30} size={17} b>{name}</Txt></g>)}
      {msgs.slice(0, upto).map(([a, b, label, t = 'hue'], i) => {
        const y = 92 + i * gap, d = Math.sign(b - a), end = X(b) - d * 4
        if (!d) return <g key={i}><circle cx={X(a)} cy={y - 6} r={7} fill={tone(t)} /><Txt x={X(a) + (a === n - 1 ? -16 : 16)} y={y} a={a === n - 1 ? 'end' : 'start'} c={tone(t)} b>{label}</Txt></g>
        return <g key={i}><line x1={X(a)} x2={end - d * 8} y1={y} y2={y} stroke={tone(t)} strokeWidth={2.5} /><path d={`M${end} ${y}l${-d * 12} -6v12z`} fill={tone(t)} /><Txt x={(X(a) + X(b)) / 2} y={y - 9} c={tone(t)} b>{label}</Txt></g>
      })}
    </svg>
  )
}

/** Rows against columns: 2 = yes, 1 = partly, 0 = no. A click explains the cell. */
export function Matrix({ rows, cols, cells, words = ['no', 'partly', 'yes'], why, corner = '', first = 210, start = [0, 0] }: { rows: string[]; cols: string[]; cells: number[][]; words?: [string, string, string]; why: Record<string, string>; corner?: string; first?: number; start?: [number, number] }) {
  const [[r, c], set] = useState<[number, number]>(start)
  const v = cells[r][c], t: Tone = v === 2 ? 'green' : v === 1 ? 'gold' : 'red'
  return (
    <Stack gap={14}>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `${first}px repeat(${cols.length}, minmax(0, 1fr))` }}>
        <span className="self-end" style={{ fontSize: 15, color: 'var(--d-mut)' }}>{corner}</span>{cols.map((x) => <span key={x} className="self-end pb-1 text-center font-semibold" style={{ fontSize: 16, lineHeight: 1.2 }}>{x}</span>)}
        {rows.map((x, i) => [<span key={x} className="flex items-center font-semibold" style={{ fontSize: 17, lineHeight: 1.2 }}>{x}</span>, ...cols.map((y, j) => { const f = cells[i][j], on = i === r && j === c; return <button key={x + y} onClick={() => set([i, j])} aria-pressed={on} aria-label={`${x}, ${y}: ${words[f]}`} className="h-11 rounded-lg border-2 font-semibold" style={{ fontSize: 16, borderColor: on ? 'var(--d-text)' : 'transparent', background: f === 2 ? tint('green', 42) : f === 1 ? tint('gold', 28) : tint('red', 16) }}>{words[f]}</button> })])}
      </div>
      <div className="rounded-xl px-5 py-3" style={{ background: tint(t, 14) }} aria-live="polite"><P size={19}><b>{rows[r]}, {cols[c].toLowerCase()}:</b> {why[`${r}.${c}`] ?? why[`${r}`]}</P></div>
    </Stack>
  )
}

/** Boxes in a row, each opening its fact sheet. */
export function Chain({ items, start = 0 }: { items: { name: string; note: string; t: Tone; facts: [string, ReactNode][] }[]; start?: number }) {
  const [i, set] = useState(start)
  return (
    <Stack center gap={26}>
      <div className="flex items-stretch gap-2">{items.map((x, j) => (
        <button key={x.name} onClick={() => set(j)} aria-pressed={i === j} className="min-w-0 flex-1 rounded-xl border-2 px-2 py-5 text-center" style={{ borderColor: i === j ? tone(x.t) : 'transparent', background: tint(x.t, i === j ? 30 : 15) }}><b className="block" style={{ fontSize: 18, lineHeight: 1.2 }}>{x.name}</b><span className="mt-1.5 block" style={{ fontSize: 15, lineHeight: 1.25, color: 'var(--d-mut)' }}>{x.note}</span></button>))}</div>
      <div className="rounded-2xl px-7 py-5" style={{ background: 'var(--d-card)' }} aria-live="polite"><h3 className="font-display font-bold" style={{ fontSize: 24, color: tone(items[i].t) }}>{items[i].name}</h3><dl className="mt-3 grid gap-x-8 gap-y-3" style={{ gridTemplateColumns: `repeat(${items[i].facts.length}, minmax(0, 1fr))` }}>{items[i].facts.map(([k, v]) => <div key={k}><dt style={{ fontSize: 15, color: 'var(--d-mut)' }}>{k}</dt><dd style={{ fontSize: 18, lineHeight: 1.4 }}>{v}</dd></div>)}</dl></div>
    </Stack>
  )
}
/** The last content slide: what to remember on the left, formulas on the right. */
export const Summary = ({ points, formulas }: { points: ReactNode[]; formulas: [string, ReactNode][] }) => (
  <Split cols="minmax(0, 1fr) 520px" gap={44}>
    <Stack center><Points size={21} gap={16} items={points} /></Stack>
    <Stack center gap={14}><Dim>Formulas to keep</Dim>{formulas.map(([a, b]) => <div key={a} className="flex items-baseline justify-between gap-4 border-b pb-2" style={{ borderColor: 'var(--d-line)' }}><span style={{ fontSize: 17, color: 'var(--d-mut)' }}>{a}</span><Eq size={21}>{b}</Eq></div>)}</Stack>
  </Split>
)
