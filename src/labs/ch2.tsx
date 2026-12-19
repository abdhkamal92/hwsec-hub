import { motion } from 'framer-motion'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Chart, LabShell, Mono, Segmented, Slider, Stat, Toggle } from '../components/ui'
import { SBOX, fmtSci, hw8, pearson, rng } from '../lib/hw'

/* ------------------------------------------------------------------ A4: timing attack on an early-exit comparison */
const HEX = '0123456789ABCDEF'
export function TimingAttack() {
  const [secret, setSecret] = useState('7C3A9F')
  const [ct, setCt] = useState(false)
  const [noise, setNoise] = useState(2)
  const [reps, setReps] = useState(20)
  const [state, setState] = useState<{ known: string; queries: number; last: number[]; log: string[] }>({ known: '', queries: 0, last: [], log: [] })
  const [running, setRunning] = useState(false)
  const r = useRef(rng(7))
  // cycles taken by the device to compare guess with secret
  const measure = (g: string) => {
    let cycles = 4
    if (ct) { for (let i = 0; i < secret.length; i++) cycles += 3 } // always compares everything
    else for (let i = 0; i < secret.length; i++) { cycles += 3; if (g[i] !== secret[i]) break }
    return cycles + r.current.gauss() * noise
  }
  const step = () => {
    setState((s) => {
      if (s.known.length >= secret.length) return s
      const scores = HEX.split('').map((c) => {
        const g = (s.known + c).padEnd(secret.length, '0')
        let t = 0
        for (let k = 0; k < reps; k++) t += measure(g)
        return t / reps
      })
      const best = scores.indexOf(Math.max(...scores))
      const known = s.known + HEX[best]
      const ok = HEX[best] === secret[s.known.length]
      return { known, queries: s.queries + 16 * reps, last: scores, log: [...s.log, `digit ${s.known.length + 1}: picked ${HEX[best]} ${ok ? '✓' : '✗ (wrong!)'}`] }
    })
  }
  useEffect(() => {
    if (!running) return
    if (state.known.length >= secret.length) { setRunning(false); return }
    const id = setTimeout(step, 450)
    return () => clearTimeout(id)
  })
  const reset = () => { setState({ known: '', queries: 0, last: [], log: [] }); setRunning(false) }
  useEffect(reset, [secret, ct, noise, reps])
  const correct = state.known === secret
  return (
    <LabShell title="A secret in the timing: the early-exit comparison" tag="Animation A4" book="§2.2 · Lab 1.4"
      intro={<>The device checks a PIN with a loop that returns at the first wrong digit. Each extra correct digit costs 3 more cycles. The attacker averages several noisy measurements per candidate and keeps the slowest — recovering the PIN digit by digit in 16·n·reps queries instead of 16ⁿ.</>}
      takeaway={<>The fix is constant-time code: compare every byte and accumulate differences with OR, then branch once. In RTL the same principle applies to any data-dependent latency: early-out multipliers, cache hits, variable-time division (KyberSlash, §8.6).</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <label className="label">Secret PIN (hex)</label>
          <input className="input font-mono uppercase" maxLength={8} value={secret} onChange={(e) => setSecret(e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '') || '0')} />
          <Slider label="Measurement noise σ (cycles)" value={noise} min={0} max={15} step={0.5} onChange={setNoise} />
          <Slider label="Repetitions per candidate" value={reps} min={1} max={200} onChange={setReps} />
          <Toggle label="Constant-time comparison" hint="countermeasure" checked={ct} onChange={setCt} color="#22c55e" />
          <div className="flex gap-2">
            <button className="btn-primary" onClick={() => setRunning(!running)}>{running ? <Pause size={16} /> : <Play size={16} />} {running ? 'Pause' : 'Attack'}</button>
            <button className="btn-ghost" onClick={step}>Step</button>
            <button className="btn-ghost" onClick={reset}><RotateCcw size={16} /></button>
          </div>
        </div>
        <div className="lab-stage">
          <div className="flex gap-2">
            {secret.split('').map((c, i) => {
              const k = state.known[i]
              return (
                <motion.div key={i + (k ?? '')} initial={{ rotateX: 90 }} animate={{ rotateX: 0 }}
                  className={`grid h-14 w-11 place-items-center rounded-xl border-2 font-mono text-2xl font-bold ${k ? (k === c ? 'border-emerald-400 text-emerald-300' : 'border-rose-400 text-rose-300') : 'border-white/10 text-ink-600'}`}>
                  {k ?? '?'}
                </motion.div>
              )
            })}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat label="Queries used" value={state.queries.toLocaleString()} />
            <Stat label="Brute force" value={fmtSci(16 ** secret.length / 2)} sub="expected queries" />
            <Stat label="Status" value={state.known.length === secret.length ? (correct ? 'PIN recovered' : 'failed') : running ? 'attacking…' : 'idle'} tone={correct ? 'bad' : 'info'} />
          </div>
          {state.last.length > 0 && (
            <div className="mt-3">
              <div className="label">Mean time per candidate for digit {state.known.length}</div>
              <Chart height={150} series={[]} bars={{ data: state.last.map((v) => v - Math.min(...state.last) + 0.2), color: (i) => (HEX[i] === state.known.at(-1) ? '#ef4444' : '#6b5642') }} />
              <div className="flex justify-between px-10 font-mono text-[10px] text-ink-500">{HEX.split('').map((c) => <span key={c}>{c}</span>)}</div>
            </div>
          )}
          <div className="mt-2 max-h-24 overflow-auto font-mono text-xs text-ink-400">{state.log.map((l, i) => <div key={i}>{l}</div>)}</div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A5: correlation power analysis */
const SAMPLES = 40, LEAK_AT = 22
function makeTraces(n: number, key: number, sigma: number, masked: boolean, model: 'hw' | 'hd', seed: number) {
  const R = rng(seed)
  const pts = new Uint8Array(n)
  const tr: Float32Array[] = []
  for (let i = 0; i < n; i++) {
    const p = R.int(256)
    pts[i] = p
    const v = SBOX[p ^ key]
    const m = masked ? R.int(256) : 0
    const leakVal = model === 'hw' ? hw8(v ^ m) : hw8((v ^ m) ^ (p ^ m)) // HD: register goes p → S(p⊕k)
    const t = new Float32Array(SAMPLES)
    for (let s = 0; s < SAMPLES; s++) {
      const base = 3 * Math.sin(s / 3) + (s === LEAK_AT - 6 ? hw8(p) * 0.6 : 0)
      t[s] = base + (s === LEAK_AT ? leakVal : s === LEAK_AT + 1 ? leakVal * 0.5 : 0) + R.gauss() * sigma
    }
    tr.push(t)
  }
  return { pts, tr }
}
function cpa(pts: Uint8Array, tr: Float32Array[], n: number, model: 'hw' | 'hd') {
  const col = new Float64Array(n), hyp = new Float64Array(n)
  for (let i = 0; i < n; i++) col[i] = tr[i][LEAK_AT]
  const corr = new Array(256)
  for (let k = 0; k < 256; k++) {
    for (let i = 0; i < n; i++) { const v = SBOX[pts[i] ^ k]; hyp[i] = model === 'hw' ? hw8(v) : hw8(v ^ pts[i]) }
    corr[k] = pearson(hyp, col)
  }
  return corr as number[]
}
export function PowerCPA({ defaultModel = 'hw' }: { defaultModel?: 'hw' | 'hd' }) {
  const [key, setKey] = useState(0x2b)
  const [n, setN] = useState(300)
  const [sigma, setSigma] = useState(2)
  const [masked, setMasked] = useState(false)
  const [model, setModel] = useState<'hw' | 'hd'>(defaultModel)
  const [seed, setSeed] = useState(1)
  const NMAX = 3000
  const data = useMemo(() => makeTraces(NMAX, key, sigma, masked, model, seed), [key, sigma, masked, model, seed])
  const corr = useMemo(() => cpa(data.pts, data.tr, n, model), [data, n, model])
  const ranked = corr.map((c, k) => [Math.abs(c), k]).sort((a, b) => b[0] - a[0])
  const best = ranked[0][1]
  const rank = ranked.findIndex((x) => x[1] === key)
  // evolution of |rho| vs number of traces: correct key vs best wrong key
  const evo = useMemo(() => {
    const steps = [10, 20, 40, 60, 80, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000, 3000]
    const good: number[] = [], bad: number[] = []
    for (const s of steps) {
      const c = cpa(data.pts, data.tr, s, model)
      good.push(Math.abs(c[key]))
      bad.push(Math.max(...c.map((v, k) => (k === key ? 0 : Math.abs(v)))))
    }
    return { steps, good, bad }
  }, [data, key, model])
  const rho = Math.abs(corr[key])
  const z = 3.719 // z_{1-α} for α = 1e-4
  const need = rho > 0.001 ? 3 + 8 * (z / Math.log((1 + rho) / (1 - rho))) ** 2 : Infinity
  return (
    <LabShell title="Reading a key from a power trace: correlation power analysis" tag="Animation A5" book="§2.3 · §2.12 · §7.4"
      intro={<>Simulated traces of an AES first round: at sample {LEAK_AT} the chip’s power follows the {model === 'hw' ? 'Hamming weight of S(p ⊕ k)' : 'Hamming distance of the state register (p → S(p ⊕ k))'} plus Gaussian noise. For each of the 256 key guesses the attacker predicts that leakage and correlates it with the measurements. This is real CPA on {n.toLocaleString()} traces, computed in your browser.</>}
      takeaway={<>Traces needed grow as 1/ρ²: doubling the noise quadruples the cost; a first-order mask drives ρ to zero, so a first-order CPA fails and the attacker must go to second order (roughly the square of the traces). The leakage model matters: registers leak Hamming distance, which is what pre-silicon toggle-count CPA (§7.4) uses.</>}>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Secret key byte" value={key} min={0} max={255} onChange={setKey} fmt={(v) => '0x' + v.toString(16).padStart(2, '0')} />
          <Slider label="Traces used" value={n} min={10} max={NMAX} step={10} onChange={setN} />
          <Slider label="Noise σ" value={sigma} min={0.2} max={10} step={0.2} onChange={setSigma} />
          <div><div className="label">Leakage model</div><Segmented value={model} onChange={setModel} options={[{ value: 'hw', label: 'Hamming weight' }, { value: 'hd', label: 'Hamming distance' }]} /></div>
          <Toggle label="Boolean masking" hint="random mask per encryption" checked={masked} onChange={setMasked} color="#22c55e" />
          <button className="btn-ghost w-full" onClick={() => setSeed(seed + 1)}>New measurement campaign</button>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Best guess" value={'0x' + best.toString(16).padStart(2, '0')} tone={best === key ? 'bad' : 'good'} sub={best === key ? 'key recovered' : 'not yet'} />
            <Stat label="Rank of true key" value={rank + 1} tone={rank === 0 ? 'bad' : 'good'} />
            <Stat label="|ρ| true key" value={rho.toFixed(3)} />
            <Stat label="Traces predicted" value={isFinite(need) ? Math.ceil(need).toLocaleString() : '∞'} sub="n ≈ 3 + 8(z/ln((1+ρ)/(1−ρ)))², α=10⁻⁴" />
          </div>
        </div>
        <div className="lab-stage space-y-4">
          <div>
            <div className="label">Example traces (first 6)</div>
            <Chart height={140} series={data.tr.slice(0, 6).map((t, i) => ({ data: Array.from(t), color: ['#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#22d3ee'][i], width: 1, opacity: 0.8 }))} markers={[{ x: LEAK_AT, color: '#ef4444', label: 'leaky sample' }]} xLabel="sample" />
          </div>
          <div>
            <div className="label">Correlation for each of the 256 key guesses</div>
            <Chart height={160} series={[]} bars={{ data: corr.map(Math.abs), color: (i) => (i === key ? '#ef4444' : i === best ? '#fbbf24' : '#6b5642') }} xLabel="key guess 0x00 … 0xFF" />
          </div>
          <div>
            <div className="label">|ρ| vs number of traces — true key (red) vs best wrong guess (grey)</div>
            <Chart height={150} series={[{ data: evo.good, color: '#ef4444', width: 2.2 }, { data: evo.bad, color: '#a89078', dash: '4 3' }]} xLabel={`traces: ${evo.steps[0]} … ${evo.steps.at(-1)} (log-spaced)`} />
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A6: clock-glitch fault injection */
const PROG = [
  { op: 'LOAD  r1, [pin_in]', crit: 0.55 },
  { op: 'LOAD  r2, [pin_ref]', crit: 0.55 },
  { op: 'CMP   r1, r2', crit: 0.7 },
  { op: 'BNE   deny', crit: 0.82 },
  { op: 'CALL  grant_access', crit: 0.5 },
  { op: 'HALT', crit: 0.3 },
]
export function ClockGlitch() {
  const [offset, setOffset] = useState(3)
  const [width, setWidth] = useState(0.6) // fraction of the nominal period
  const [dup, setDup] = useState(false)
  const [canary, setCanary] = useState(false)
  const [scan, setScan] = useState<number[][] | null>(null)
  const run = (off: number, w: number) => {
    // if the glitched cycle period is shorter than the instruction's critical path, its result is wrong (skipped)
    const skipped = off < PROG.length && w < PROG[off].crit
    if (canary && w < 0.9) return 'detected'
    if (!skipped) return 'denied'
    if (off === 3) return dup ? 'denied' : 'granted' // skipped branch → falls through to grant
    if (off === 2) return dup ? 'denied' : Math.random() < 0.5 ? 'granted' : 'denied' // corrupted flags
    return 'crash'
  }
  const res = run(offset, width)
  const doScan = () => {
    const g: number[][] = []
    for (let o = 0; o < PROG.length; o++) {
      const row: number[] = []
      for (let wi = 0; wi < 20; wi++) {
        const w = 0.2 + wi * 0.04
        let ok = 0
        for (let t = 0; t < 10; t++) ok += run(o, w) === 'granted' ? 1 : 0
        row.push(ok / 10)
      }
      g.push(row)
    }
    setScan(g)
  }
  const T = 60
  return (
    <LabShell title="One glitch, one skipped check: clock-glitch fault injection" tag="Animation A6" book="§2.4 · §9.5"
      intro={<>The attacker shortens one clock cycle. If that cycle is shorter than the critical path of the instruction executing in it, the result is not latched in time and the instruction is effectively skipped. Hit the <Mono>BNE deny</Mono> and the CPU falls through to <Mono>grant_access</Mono>.</>}
      takeaway={<>Attackers do exactly the parameter scan on the right with a ChipWhisperer. Countermeasures: duplicate and complement critical checks (fault needs to hit twice), glitch/timing canaries (§9.5) that detect a shortened cycle, and secure-by-default flow (deny unless every check passed).</>}>
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="lab-stage">
          <svg viewBox={`0 0 ${PROG.length * T + 20} 90`} className="w-full">
            {PROG.map((_, i) => {
              const w = i === offset ? width * T : T
              const x0 = 10 + i * T
              return (
                <g key={i}>
                  <path d={`M${x0} 60 V20 H${x0 + w / 2} V60 H${x0 + (i === offset ? w : T)}`} fill="none" stroke={i === offset ? '#ef4444' : '#60a5fa'} strokeWidth="2" />
                  {i === offset && <text x={x0 + 4} y={14} fontSize="10" fill="#ef4444">glitch</text>}
                  <text x={x0 + T / 2} y={80} fontSize="9" textAnchor="middle" fill="#a89078">cycle {i}</text>
                </g>
              )
            })}
          </svg>
          <div className="mt-2 space-y-1 font-mono text-sm">
            {PROG.map((p, i) => (
              <motion.div key={i} animate={{ backgroundColor: i === offset ? (width < p.crit ? '#ef444433' : '#6366f122') : '#00000000' }} className="flex justify-between rounded-lg px-3 py-1">
                <span>{p.op}{dup && i === 3 ? '   ; + duplicated, complemented check' : ''}</span>
                <span className="text-xs text-ink-500">crit. path {Math.round(p.crit * 100)}% T</span>
              </motion.div>
            ))}
          </div>
          {scan && (
            <div className="mt-4">
              <div className="label">Parameter scan: success rate per (cycle, glitch width)</div>
              <div className="grid gap-[2px]" style={{ gridTemplateColumns: 'repeat(20, minmax(0,1fr))' }}>
                {scan.flatMap((row, o) => row.map((v, w) => <div key={o + '-' + w} title={`cycle ${o}, width ${(0.2 + w * 0.04).toFixed(2)}T: ${v * 100}%`} className="aspect-[2/1] rounded-[2px]" style={{ background: v ? `rgba(239,68,68,${0.25 + v * 0.75})` : '#33261c' }} />))}
              </div>
              <div className="mt-1 flex justify-between text-[10px] text-ink-500"><span>width 0.2T</span><span>rows = cycles 0…5</span><span>1.0T</span></div>
            </div>
          )}
        </div>
        <div className="space-y-3">
          <Slider label="Glitch at cycle" value={offset} min={0} max={PROG.length - 1} onChange={setOffset} />
          <Slider label="Glitched period" value={width} min={0.2} max={1} step={0.02} onChange={setWidth} fmt={(v) => `${Math.round(v * 100)} % of T`} />
          <Toggle label="Duplicate + complement the check" checked={dup} onChange={setDup} color="#22c55e" />
          <Toggle label="Timing canary (glitch detector)" checked={canary} onChange={setCanary} color="#22c55e" />
          <motion.div key={res + offset + width} initial={{ scale: 0.95 }} animate={{ scale: 1 }}
            className={`rounded-xl border p-3 text-center text-lg font-bold ${res === 'granted' ? 'border-rose-400/40 bg-rose-500/15 text-rose-200' : res === 'detected' ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200' : res === 'crash' ? 'border-amber-400/40 bg-amber-500/10 text-amber-200' : 'border-white/10 text-ink-200'}`}>
            {res === 'granted' ? 'ACCESS GRANTED (wrong PIN!)' : res === 'detected' ? 'Glitch detected → reset' : res === 'crash' ? 'Corrupted state / crash' : 'Access denied'}
          </motion.div>
          <button className="btn-ghost w-full" onClick={doScan}>Run attacker’s parameter scan</button>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A7: Spectre v1 with flush+reload */
const STEPS = [
  { t: 'Train', d: 'Call victim(x) many times with in-bounds x. The branch predictor learns “if (x < len) is taken”.' },
  { t: 'Flush', d: 'Attacker flushes probe[0..255·4096] and array1_len from the cache (clflush).' },
  { t: 'Speculate', d: 'Call victim(x_malicious). len is not cached, so the CPU predicts “taken” and runs ahead: reads secret = array1[x] out of bounds…' },
  { t: 'Footprint', d: '…and loads probe[secret·4096], pulling exactly one line into the cache. The branch resolves, results are squashed — but the cache state stays.' },
  { t: 'Reload', d: 'Attacker times a read of each probe line. One is fast (cache hit): its index is the secret byte.' },
]
export function Spectre() {
  const [step, setStep] = useState(0)
  const [secret, setSecret] = useState(83) // 'S'
  const [fence, setFence] = useState(false)
  const R = useMemo(() => rng(secret + (fence ? 1000 : 0)), [secret, fence])
  const times = useMemo(() => Array.from({ length: 256 }, (_, i) => (step >= 4 ? (i === secret && !fence ? 40 + R.gauss() * 6 : 220 + R.gauss() * 18) : 0)), [step, secret, fence, R])
  const leaked = step >= 4 && !fence
  return (
    <LabShell title="Spectre in two minutes: speculation leaves footprints in the cache" tag="Animation A7" book="§2.6"
      intro={<><Mono>if (x &lt; array1_len) y = probe[array1[x] * 4096];</Mono> — architecturally safe, microarchitecturally leaky. Step through the five phases of Spectre v1 with a flush+reload covert channel.</>}
      takeaway={<>The ISA promises that squashed instructions have no effect, but the cache, TLB and predictors are state too. Mitigations: speculation barriers (lfence) or index masking on bounds checks, and in hardware: don’t let speculative loads change shared microarchitectural state (e.g. invisible speculation research, partitioned caches).</>}>
      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <div className="space-y-2">
          {STEPS.map((s, i) => (
            <button key={i} onClick={() => setStep(i)} className={`w-full rounded-xl border p-3 text-left text-sm transition ${i === step ? 'border-indigo-400/50 bg-indigo-500/10' : i < step ? 'border-white/10 opacity-80' : 'border-white/[.05] opacity-50'}`}>
              <div className="font-semibold">{i + 1}. {s.t}</div>
              {i === step && <div className="mt-1 text-ink-300">{s.d}{fence && i === 2 ? ' — but an lfence stops speculation past the bounds check.' : ''}</div>}
            </button>
          ))}
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(Math.max(0, step - 1))}>Back</button>
            <button className="btn-primary" onClick={() => setStep(Math.min(4, step + 1))}>Next</button>
          </div>
          <Slider label="Secret byte in victim memory" value={secret} min={32} max={126} onChange={setSecret} fmt={(v) => `${v} ‘${String.fromCharCode(v)}’`} />
          <Toggle label="Speculation barrier (lfence)" checked={fence} onChange={setFence} color="#22c55e" />
        </div>
        <div className="lab-stage">
          <div className="label">Probe array: 256 cache lines (one per possible byte value)</div>
          <div className="grid gap-[2px]" style={{ gridTemplateColumns: 'repeat(32, minmax(0,1fr))' }}>
            {Array.from({ length: 256 }, (_, i) => {
              const cached = (step === 3 || step === 4) && i === secret && !fence
              return <motion.div key={i} animate={{ backgroundColor: cached ? '#fbbf24' : step >= 1 ? '#33261c' : '#4a3829' }} className="aspect-square rounded-[2px]" title={`line ${i}`} />
            })}
          </div>
          {step >= 4 && (
            <div className="mt-4">
              <div className="label">Reload time per line (cycles)</div>
              <Chart height={150} series={[]} bars={{ data: times, color: (i) => (times[i] < 100 ? '#fbbf24' : '#6b5642') }} hLines={[{ y: 100, color: '#22c55e', label: 'hit threshold' }]} />
            </div>
          )}
          <div className={`mt-3 rounded-xl border p-3 text-sm ${leaked ? 'border-rose-400/30 bg-rose-500/10' : 'border-white/10'}`}>
            {leaked ? <>Leaked byte: <Mono>{secret}</Mono> = ‘{String.fromCharCode(secret)}’. Repeat for x+1, x+2… to dump memory.</> : step >= 4 ? 'No fast line: nothing leaked.' : 'Step through the attack.'}
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Hardware Trojans: trigger rarity vs testing */
export function TrojanTrigger() {
  const [k, setK] = useState(24)
  const [logT, setLogT] = useState(7)
  const [kind, setKind] = useState<'comb' | 'seq'>('comb')
  const [cnt, setCnt] = useState(20)
  const T = 10 ** logT
  const pTrig = kind === 'comb' ? 2 ** -k : 2 ** -(k + cnt) // sequential: rare event must also occur 2^cnt times (ILLUSTRATIVE)
  const pDetect = -Math.expm1(T * Math.log1p(-pTrig))
  const curve = Array.from({ length: 30 }, (_, i) => -Math.expm1(10 ** (i / 2) * Math.log1p(-pTrig)))
  return (
    <LabShell title="Hardware Trojans: why random testing does not find them" book="§2.8"
      intro={<>A Trojan fires only when a rare condition holds: a specific pattern on k internal nets (combinational) or a rare event counted many times (sequential). Functional testing must <i>activate</i> it to see it. How likely is that?</>}
      takeaway={<>With k ≈ 30 rare nets, even 10⁹ random vectors almost never trigger the payload. That is why Trojan detection uses side-channel fingerprints (extra power/delay), rare-net analysis (MERO-style N-detect tests), formal checks of information flow (§7.5–7.6) and, after fabrication, imaging (§2.9).</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Segmented value={kind} onChange={setKind} options={[{ value: 'comb', label: 'Combinational' }, { value: 'seq', label: 'Sequential' }]} />
          <Slider label="Rare trigger bits k" value={k} min={4} max={64} onChange={setK} />
          {kind === 'seq' && <Slider label="Counter bits (event must repeat 2^c times)" value={cnt} min={1} max={32} onChange={setCnt} />}
          <Slider label="Random test vectors" value={logT} min={3} max={15} onChange={setLogT} fmt={(v) => `10^${v}`} />
          <Stat label="P(trigger per vector)" value={fmtSci(pTrig)} />
          <Stat label="P(detected by testing)" value={pDetect < 1e-4 ? fmtSci(pDetect) : `${(pDetect * 100).toFixed(2)} %`} tone={pDetect > 0.5 ? 'good' : 'bad'} />
        </div>
        <div className="lab-stage">
          <div className="label">Probability of activating the Trojan vs number of random test vectors (10^0 … 10^14.5)</div>
          <Chart height={200} yMin={0} yMax={1} series={[{ data: curve, color: '#ef4444', width: 2.2 }]} markers={[{ x: logT * 2, color: '#fbbf24', label: 'your test budget' }]} xLabel="log₁₀(vectors) × 2" />
          <svg viewBox="0 0 420 120" className="mt-3 w-full">
            <g fontSize="10" fill="#a3acd0">
              {Array.from({ length: 4 }, (_, i) => <g key={i}><line x1={10} y1={20 + i * 22} x2={120} y2={20 + i * 22} stroke="#60a5fa" /><text x={10} y={16 + i * 22}>rare net {i + 1}</text></g>)}
              <path d="M120 10 h30 a40 40 0 0 1 0 90 h-30 z" fill="#ef444422" stroke="#ef4444" />
              <text x={128} y={58}>AND{kind === 'seq' ? '+cnt' : ''}</text>
              <line x1={190} y1={55} x2={260} y2={55} stroke="#ef4444" strokeDasharray="4 3" className="animate-dash" />
              <text x={200} y={48}>trigger</text>
              <rect x={260} y={35} width={90} height={40} rx={6} fill="#ef444422" stroke="#ef4444" />
              <text x={270} y={58}>payload: leak key</text>
            </g>
          </svg>
        </div>
      </div>
    </LabShell>
  )
}
