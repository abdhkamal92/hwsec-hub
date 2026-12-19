import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { LabShell, Mono, Segmented, Slider, Stat, Toggle } from '../components/ui'
import { PowerCPA } from './ch2'

/* ------------------------------------------------------------------ A19: gate-level information-flow tracking (GLIFT) */
type V = { v: number; t: number }
const AND = (a: V, b: V, precise: boolean): V => ({ v: a.v & b.v, t: precise ? (a.t & b.t) | (a.t & b.v) | (b.t & a.v) : a.t | b.t })
const NOT = (a: V): V => ({ v: 1 - a.v, t: a.t })
const MUX = (s: V, a: V, b: V, precise: boolean): V => ({ v: s.v ? b.v : a.v, t: precise ? (s.t & (a.t | b.t | (a.v ^ b.v))) | (s.v ? b.t : a.t) : s.t | a.t | b.t })
export function Glift() {
  const [key, setKey] = useState(1)
  const [dbg, setDbg] = useState(1)
  const [lock, setLock] = useState(0)
  const [mask, setMask] = useState(0)
  const [precise, setPrecise] = useState(true)
  const [lockTainted, setLockTainted] = useState(false)
  const K: V = { v: key, t: 1 }, D: V = { v: dbg, t: 0 }, L: V = { v: lock, t: lockTainted ? 1 : 0 }, M: V = { v: mask, t: 0 }, BUS: V = { v: 0, t: 0 }
  const nl = NOT(L)
  const sel = AND(D, nl, precise)
  const masked = AND(K, M, precise)
  const out = MUX(sel, BUS, K, precise)
  const status = AND(masked, { v: 1, t: 0 }, precise)
  const col = (x: V) => (x.t ? '#ef4444' : '#60a5fa')
  const Wire = ({ d, x }: { d: string; x: V }) => <path d={d} fill="none" stroke={col(x)} strokeWidth={x.t ? 3 : 2} className={x.t ? 'animate-dash' : ''} strokeDasharray={x.t ? '6 4' : undefined} />
  const Lbl = ({ x, y, s, w }: { x: number; y: number; s: string; w: V }) => <text x={x} y={y} fontSize="11" fontFamily="monospace" fill={col(w)}>{s}={w.v}{w.t ? ' ●' : ''}</text>
  return (
    <LabShell title="Watching taint flow through gates (GLIFT)" tag="Animation A19 · Lab 7.4" book="§7.6"
      intro={<>Every wire carries a value and a <b>taint bit</b> (“depends on the secret key”). GLIFT propagates taint precisely: an AND with a constant 0 output does not depend on the key, so it is untainted. The security property: <i>no tainted value may reach the debug port</i>.</>}
      takeaway={<>Conservative tracking (taint = OR of input taints) flags the masked status bit as a leak although it cannot leak — false positives. Precise GLIFT shows the real flow: the debug MUX leaks the key whenever <Mono>debug_en ∧ ¬lock</Mono>, and if <Mono>lock</Mono> itself depends on the secret, even the select leaks. Formal tools prove “no flow” for all inputs (§7.5).</>}>
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <svg viewBox="0 0 560 250" className="lab-stage w-full rounded-2xl border border-white/[.06] bg-ink-950/60">
          {/* inputs */}
          <Lbl x={8} y={34} s="key" w={K} /><Lbl x={8} y={94} s="debug_en" w={D} /><Lbl x={8} y={144} s="lock" w={L} /><Lbl x={8} y={214} s="mask" w={M} />
          <Wire d="M90 30 H200 V60 H330" x={K} />
          <Wire d="M90 30 H120 V190 H200" x={K} />
          <Wire d="M100 90 H170" x={D} />
          <Wire d="M70 140 H110" x={L} />
          <circle cx={118} cy={140} r={8} fill="none" stroke={col(nl)} /><Wire d="M126 140 H150 V110 H170" x={nl} />
          <path d="M170 82 h20 a18 18 0 0 1 0 36 h-20 z" fill="#ffffff08" stroke="#a3acd0" /><text x={174} y={104} fontSize="9" fill="#a3acd0">AND</text>
          <Wire d="M208 100 H300 V80 H330" x={sel} /><Lbl x={222} y={96} s="sel" w={sel} />
          <Wire d="M90 214 H200" x={M} />
          <path d="M200 180 h20 a18 18 0 0 1 0 36 h-20 z" fill="#ffffff08" stroke="#a3acd0" /><text x={204} y={202} fontSize="9" fill="#a3acd0">AND</text>
          <Wire d="M238 198 H420" x={masked} /><Lbl x={300} y={192} s="status" w={status} />
          <text x={250} y={36} fontSize="10" fill="#a89078">bus=0 →</text><Wire d="M300 40 H330" x={BUS} />
          <path d="M330 30 L370 45 L370 95 L330 110 Z" fill="#ffffff08" stroke="#a3acd0" /><text x={336} y={74} fontSize="9" fill="#a3acd0">MUX</text>
          <Wire d="M370 70 H440" x={out} />
          <rect x={440} y={50} width={110} height={40} rx={8} fill={out.t ? '#ef444422' : '#22c55e15'} stroke={out.t ? '#ef4444' : '#22c55e'} />
          <text x={450} y={74} fontSize="11" fill={out.t ? '#fca5a5' : '#86efac'}>debug port {out.t ? 'LEAK' : 'clean'}</text>
          <rect x={420} y={180} width={130} height={36} rx={8} fill={status.t ? '#f59e0b22' : '#ffffff05'} stroke={status.t ? '#f59e0b' : '#6b5642'} />
          <text x={428} y={202} fontSize="11" fill={status.t ? '#fcd34d' : '#a3acd0'}>status reg {status.t ? 'tainted' : 'clean'}</text>
        </svg>
        <div className="space-y-2">
          <Segmented value={precise ? 'p' : 'c'} onChange={(v) => setPrecise(v === 'p')} options={[{ value: 'p', label: 'Precise GLIFT' }, { value: 'c', label: 'Conservative' }]} />
          <Toggle label={`key = ${key} (secret, tainted)`} checked={!!key} onChange={(v) => setKey(+v)} color="#ef4444" />
          <Toggle label={`debug_en = ${dbg}`} checked={!!dbg} onChange={(v) => setDbg(+v)} />
          <Toggle label={`lock = ${lock}`} checked={!!lock} onChange={(v) => setLock(+v)} color="#22c55e" />
          <Toggle label={`mask = ${mask}`} checked={!!mask} onChange={(v) => setMask(+v)} />
          <Toggle label="lock derived from a secret" checked={lockTainted} onChange={setLockTainted} color="#ef4444" />
          <Stat label="Property: no flow key → debug" value={out.t ? 'VIOLATED' : 'holds (this input)'} tone={out.t ? 'bad' : 'good'} />
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A20: bounded model checking, unrolled */
const ST = ['LOCKED', 'CHECK', 'UNLOCKED', 'DEBUG'] as const
type In = 'idle' | 'try_wrong' | 'dbg_req' | 'dbg_exit'
const INPUTS: In[] = ['idle', 'try_wrong', 'dbg_req', 'dbg_exit']
function nextState(s: number, i: In, bug: boolean): number {
  switch (ST[s]) {
    case 'LOCKED': return i === 'try_wrong' ? 1 : i === 'dbg_req' ? 3 : 0
    case 'CHECK': return 0 // the attacker never supplies the right password
    case 'UNLOCKED': return 2
    case 'DEBUG': return i === 'dbg_exit' ? (bug ? 2 : 0) : 3 // BUG: leaving debug restores the wrong saved state
  }
}
export function Bmc() {
  const [k, setK] = useState(3)
  const [bug, setBug] = useState(true)
  const result = useMemo(() => {
    // breadth-first unrolling: frames[d] = set of reachable states with a witness input sequence
    const frames: Map<number, In[]>[] = [new Map([[0, []]])]
    let cex: In[] | null = null, depth = -1
    for (let d = 1; d <= k && !cex; d++) {
      const f = new Map<number, In[]>()
      for (const [s, path] of frames[d - 1]) for (const i of INPUTS) {
        const ns = nextState(s, i, bug)
        if (!f.has(ns)) f.set(ns, [...path, i])
        if (ns === 2 && !cex) { cex = [...path, i]; depth = d }
      }
      frames.push(f)
    }
    return { frames, cex, depth, explored: frames.reduce((a, f) => a + f.size * INPUTS.length, 0) }
  }, [k, bug])
  return (
    <LabShell title="Bounded model checking, unrolled" tag="Animation A20" book="§7.5"
      intro={<>A lock FSM must never reach <Mono>UNLOCKED</Mono> unless the correct password was entered. BMC unrolls the transition relation k times and asks a solver: is there any input sequence of length ≤ k that reaches a bad state? Here we enumerate it exactly. The design has a bug in the debug-exit path.</>}
      takeaway={<>BMC finds the shortest counterexample, which is gold for debugging — but “no counterexample up to k” is not a proof. Unbounded proof needs induction or IC3/PDR (what SymbiYosys/JasperGold do). Security properties like this (“no unlock without password”) are exactly what pre-silicon formal sign-off targets (§7.8).</>}>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Bound k (unrolled cycles)" value={k} min={1} max={8} onChange={setK} />
          <Toggle label="Debug-exit bug present" checked={bug} onChange={setBug} color="#ef4444" />
          <Stat label="Result" value={result.cex ? `CEX at depth ${result.depth}` : `no CEX ≤ ${k}`} tone={result.cex ? 'bad' : 'good'} sub={result.cex ? 'property violated' : bug ? 'increase k…' : 'holds up to k (not a proof)'} />
          <Stat label="Transitions explored" value={result.explored} />
        </div>
        <div className="lab-stage">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {result.frames.map((f, d) => (
              <motion.div key={d} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d * 0.05 }} className="min-w-[96px] rounded-xl border border-white/[.07] p-2">
                <div className="mb-1 text-center font-mono text-[10px] text-ink-400">frame {d}</div>
                {ST.map((s, si) => (
                  <div key={s} className={`mb-1 rounded-md px-1.5 py-1 text-center font-mono text-[10px] ${f.has(si) ? (si === 2 ? 'bg-rose-500/30 text-rose-100' : 'bg-indigo-500/20 text-indigo-100') : 'bg-white/[.02] text-ink-600'}`}>{s}</div>
                ))}
              </motion.div>
            ))}
          </div>
          {result.cex && (
            <div className="mt-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm">
              Counterexample: {result.cex.map((i, j) => <span key={j}><Mono>{i}</Mono>{j < result.cex!.length - 1 ? ' → ' : ''}</span>)} ⇒ UNLOCKED without the password.
            </div>
          )}
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Lab 7.5: masked AND, exact probing check (with glitches) */
type Sig = (a0: number, a1: number, b0: number, b1: number, r: number) => number
const SIGS: Record<string, Sig> = {
  a0: (a0) => a0, a1: (_a0, a1) => a1, b0: (_a, _b, b0) => b0, b1: (_a, _b, _c, b1) => b1, r: (_a, _b, _c, _d, r) => r,
  'a0·b0': (a0, _a1, b0) => a0 & b0,
  'a0·b1': (a0, _a1, _b0, b1) => a0 & b1,
  'a0·b1⊕r': (a0, _a1, _b0, b1, r) => (a0 & b1) ^ r,
  c0: (a0, _a1, b0, b1, r) => (a0 & b0) ^ (a0 & b1) ^ r,
  c1: (_a0, a1, b0, b1, r) => (a1 & b1) ^ (a1 & b0) ^ r,
}
// what a probe on each wire observes in the glitch-extended model, depending on whether the cross term is registered
const GLITCH: Record<string, (reg: boolean) => string[]> = {
  c0: (reg) => (reg ? ['a0', 'b0', 'a0·b1⊕r'] : ['a0', 'b0', 'b1', 'r']),
  c1: (reg) => (reg ? ['a1', 'b1', 'a0·b1⊕r'] : ['a1', 'b0', 'b1', 'r']),
  'a0·b1⊕r': () => ['a0', 'b1', 'r'],
}
export function MaskedAndProbe() {
  const [probe, setProbe] = useState<string[]>(['c0'])
  const [glitch, setGlitch] = useState(false)
  const [reg, setReg] = useState(false)
  const observed = probe.flatMap((p) => (glitch && GLITCH[p] ? GLITCH[p](reg) : [p]))
  const uniq = [...new Set(observed)]
  // exact distribution of the observed tuple for every secret (a, b): enumerate all shares and randomness
  const dists = useMemo(() => [0, 1, 2, 3].map((sec) => {
    const a = sec >> 1, b = sec & 1
    const d = new Map<string, number>()
    for (let a0 = 0; a0 < 2; a0++) for (let b0 = 0; b0 < 2; b0++) for (let r = 0; r < 2; r++) {
      const key = uniq.map((s) => SIGS[s](a0, a ^ a0, b0, b ^ b0, r)).join('')
      d.set(key, (d.get(key) ?? 0) + 1)
    }
    return d
  }), [uniq.join()])
  const keys = [...new Set(dists.flatMap((d) => [...d.keys()]))].sort()
  const leak = dists.some((d) => keys.some((k) => (d.get(k) ?? 0) !== (dists[0].get(k) ?? 0)))
  const toggle = (s: string) => setProbe((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s].slice(-2)))
  return (
    <LabShell title="Masked AND in hardware: an exact probing check, with glitches" tag="Lab 7.5" book="§7.7"
      intro={<>A first-order masked AND (DOM style): c₀ = a₀b₀ ⊕ (a₀b₁ ⊕ r), c₁ = a₁b₁ ⊕ (a₁b₀ ⊕ r). Pick a probe; the tool enumerates every share and random value and checks whether the observation’s distribution depends on the secret (a, b). Then turn on glitches.</>}
      takeaway={<>In the ideal probing model one probe never leaks. With glitches, a probe on c₀ sees everything feeding its combinational cloud — including b₀ and b₁ together, which reveals b. Registering the cross term (a₀b₁ ⊕ r) before it meets the rest stops the glitch from propagating: this is why DOM/TI insert registers, and why masking in RTL needs a glitch-aware verifier (SILVER, PROLEAD, maskVerif).</>}>
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="lab-stage">
          <div className="label">Wires (click to probe, max 2)</div>
          <div className="flex flex-wrap gap-1.5">{Object.keys(SIGS).map((s) => <button key={s} onClick={() => toggle(s)} className={`chip font-mono ${probe.includes(s) ? 'border-rose-400 bg-rose-500/15 text-rose-100' : ''}`}>{s}</button>)}</div>
          <div className="mt-3 text-sm">Observed signals: {uniq.map((s) => <Mono key={s} className="mr-1">{s}</Mono>)}</div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-center font-mono text-xs">
              <thead className="text-ink-400"><tr><th className="p-2 text-left">secret (a,b)</th>{keys.map((k) => <th key={k}>{k}</th>)}</tr></thead>
              <tbody>{dists.map((d, sec) => <tr key={sec} className="border-t border-white/[.05]"><td className="p-2 text-left">({sec >> 1},{sec & 1})</td>{keys.map((k) => <td key={k} className={(d.get(k) ?? 0) !== (dists[0].get(k) ?? 0) ? 'text-rose-300' : ''}>{d.get(k) ?? 0}/8</td>)}</tr>)}</tbody>
            </table>
          </div>
        </div>
        <div className="space-y-2">
          <Toggle label="Glitch-extended probes" checked={glitch} onChange={setGlitch} color="#f59e0b" />
          <Toggle label="Register the cross term" checked={reg} onChange={setReg} color="#22c55e" />
          <Stat label="Verdict" value={leak ? 'LEAKS' : 'secure'} tone={leak ? 'bad' : 'good'} sub={probe.length > 1 ? '2 probes > first-order security' : 'first-order check'} />
        </div>
      </div>
    </LabShell>
  )
}

export function PreSiliconCPA() { return <PowerCPA defaultModel="hd" /> }
