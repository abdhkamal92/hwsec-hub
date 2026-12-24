import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Chart, LabShell, Mono, Slider, Stat, Toggle } from '../components/ui'
import { SBOX, hw8, pearson, rng } from '../lib/hw'

/* ------------------------------------------------------------------ A23: A2 analog Trojan */
export function A2Trojan() {
  // Defaults are the book's parameters (§9.4): a = 1 %, τ = 2000 cycles, Vth = 60 % → critical rate 7.5 %.
  const [dv, setDv] = useState(1) // % of the remaining headroom per toggle
  const [tau, setTau] = useState(2000) // leakage time constant, in cycles
  const [vth, setVth] = useState(60) // % of Vdd
  const [normalRate, setNormalRate] = useState(5) // % of cycles the victim wire toggles in normal software
  const T = 10000, STEP = 10 // cycles simulated, cycles per plotted point
  const sim = (ratePct: number) => {
    const v: number[] = []
    let V = 0, trig = -1
    for (let t = 1; t <= T; t++) {
      V += (ratePct / 100) * (dv / 100) * (1 - V) - V / tau // mean charge in, minus leakage
      if (t % STEP === 0) v.push(V * 100)
      if (trig < 0 && V * 100 >= vth) trig = t
    }
    return { v, trig }
  }
  const normal = useMemo(() => sim(normalRate), [dv, tau, vth, normalRate])
  const attack = useMemo(() => sim(100), [dv, tau, vth])
  const crit = vth / (100 - vth) / ((dv / 100) * tau) * 100
  const vMaxNormal = Math.max(...normal.v), vMaxAttack = Math.max(...attack.v)
  return (
    <LabShell title="A2: an analog Trojan the size of a gate" tag="Animation A23 · Lab 9.2" book="§9.4"
      intro={<>A2 (Yang et al., IEEE S&amp;P 2016) hides a capacitor next to a rarely-toggling wire. Each toggle pumps a little charge onto the capacitor; leakage drains it. Normal software never toggles the wire fast enough to cross the threshold, but a specific attacker program does — and the comparator flips a privilege bit.</>}
      takeaway={<>The trigger is a charge-pump/leakage balance: a few transistors, invisible to digital functional verification and to most side-channel fingerprinting. Defences sit at the analog/layout level: split manufacturing, layout-vs-schematic checks against golden layouts, imaging, and run-time monitoring of unusual toggle rates. This is where an analog designer’s eye matters.</>}>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Charge per toggle" value={dv} min={0.2} max={5} step={0.1} onChange={setDv} fmt={(v) => `${v}% headroom`} />
          <Slider label="Leakage τ" value={tau} min={200} max={10000} step={100} onChange={setTau} fmt={(v) => `${v} cycles`} />
          <Slider label="Comparator threshold" value={vth} min={20} max={95} onChange={setVth} fmt={(v) => `${v}% Vdd`} />
          <Slider label="Normal software toggle rate" value={normalRate} min={0} max={40} step={0.5} onChange={setNormalRate} fmt={(v) => `${v}%`} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Normal: peak" value={`${vMaxNormal.toFixed(0)}%`} tone={normal.trig < 0 ? 'good' : 'bad'} sub={normal.trig < 0 ? 'never triggers' : `triggers at cycle ${normal.trig}`} />
            <Stat label="Attack: trigger" value={attack.trig >= 0 ? `${attack.trig} cycles` : 'never'} tone={attack.trig >= 0 ? 'bad' : 'good'} sub={`peak ${vMaxAttack.toFixed(0)}%`} />
            <Stat label="Critical toggle rate" value={crit > 100 ? 'none' : `${crit.toFixed(1)}%`} sub="below it, never triggers" />
          </div>
        </div>
        <div className="lab-stage">
          <div className="label">Capacitor voltage (% Vdd) over 10,000 cycles: attacker program (red) vs normal workload (blue)</div>
          <Chart height={240} yMin={0} yMax={100} series={[{ data: attack.v, color: '#ef4444', width: 2.2 }, { data: normal.v, color: '#60a5fa', width: 1.6 }]} hLines={[{ y: vth, color: '#fbbf24', label: 'trigger threshold' }]} markers={attack.trig >= 0 ? [{ x: attack.trig / STEP, color: '#ef4444', label: 'privilege bit flips' }] : []} xLabel="0 … 400 µs" />
          <svg viewBox="0 0 420 90" className="mt-2 w-full">
            <g fontSize="10" fill="#a3acd0">
              <line x1={10} y1={30} x2={110} y2={30} stroke="#60a5fa" strokeWidth={2} /><text x={10} y={22}>victim wire</text>
              <rect x={110} y={18} width={40} height={24} rx={4} fill="#ffffff08" stroke="#a3acd0" /><text x={114} y={34}>pump</text>
              <line x1={150} y1={30} x2={200} y2={30} stroke="#a3acd0" />
              <line x1={200} y1={20} x2={200} y2={40} stroke="#fbbf24" strokeWidth={2} /><line x1={206} y1={20} x2={206} y2={40} stroke="#fbbf24" strokeWidth={2} /><text x={188} y={56}>C</text>
              <line x1={206} y1={30} x2={250} y2={30} stroke="#a3acd0" />
              <path d="M250 15 L290 30 L250 45 Z" fill="#ffffff08" stroke="#a3acd0" /><text x={254} y={34}>cmp</text>
              <line x1={290} y1={30} x2={330} y2={30} stroke="#ef4444" />
              <rect x={330} y={18} width={80} height={24} rx={4} fill="#ef444422" stroke="#ef4444" /><text x={336} y={34}>priv bit := 1</text>
            </g>
          </svg>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Lab 9.1: the PDN is a filter, not a fence */
export function PdnFilter() {
  const [tauRatio, setTauRatio] = useState(1) // τ / T_clk
  const [noise, setNoise] = useState(1)
  const [integrate, setIntegrate] = useState(false)
  const N = 1500, key = 0x5a, SPC = 8 // samples per clock
  const res = useMemo(() => {
    const R = rng(21)
    const a = Math.exp(-1 / (tauRatio * SPC)) // first-order low-pass per sample
    const pts = new Uint8Array(N)
    const traces: Float64Array[] = []
    for (let n = 0; n < N; n++) {
      const p = R.int(256); pts[n] = p
      const cycles = 6, target = 3
      const tr = new Float64Array(cycles * SPC)
      let y = 0
      for (let c = 0; c < cycles; c++) {
        const leak = c === target ? hw8(SBOX[p ^ key]) : hw8(R.int(256)) // other cycles: algorithmic noise
        for (let s = 0; s < SPC; s++) {
          const i = s < 2 ? leak : 0 // current pulse at the clock edge
          y = a * y + (1 - a) * i * SPC * 0.5
          tr[c * SPC + s] = y + R.gauss() * noise
        }
      }
      traces.push(tr)
    }
    const hyp = Float64Array.from(pts, (p) => hw8(SBOX[p ^ key]))
    const L = traces[0].length
    const rho: number[] = []
    for (let s = 0; s < L; s++) rho.push(Math.abs(pearson(hyp, traces.map((t) => t[s]))))
    let rhoInt = 0
    if (integrate) {
      const win = traces.map((t) => { let s = 0; for (let k = 3 * SPC; k < 5 * SPC; k++) s += t[k]; return s })
      rhoInt = Math.abs(pearson(hyp, win))
    }
    return { rho, mean: Array.from({ length: L }, (_, s) => traces.slice(0, 200).reduce((acc, t) => acc + t[s], 0) / 200), example: Array.from(traces[0]), rhoInt }
  }, [tauRatio, noise, integrate])
  const peak = Math.max(...res.rho)
  const best = integrate ? Math.max(peak, res.rhoInt) : peak
  const need = 3 + 8 * (3.719 / Math.log((1 + best) / (1 - best))) ** 2
  const H = Array.from({ length: 40 }, (_, i) => { const f = 10 ** (i / 13 - 1); return 20 * Math.log10(1 / Math.sqrt(1 + (2 * Math.PI * f * tauRatio) ** 2)) })
  return (
    <LabShell title="The power-delivery network: a filter, not a fence" tag="Lab 9.1" book="§9.3"
      intro={<>The on-die decap and package inductance form a low-pass filter between the switching current and the pin the attacker probes. A slower PDN (larger τ relative to the clock) smears each cycle’s current into the next, mixing the target cycle with unrelated activity. Does that stop CPA?</>}
      takeaway={<>Filtering divides ρ, so traces needed grow as 1/ρ² — but the information is still there. The book’s lab: even at τ = 10 T the attack needs about 900 traces instead of 93. Integrating over the right window recovers much of the loss. Real protection needs on-chip regulation with isolation (e.g. integrated voltage regulators, current-flattening) or masking, not just a heavier filter.</>}>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="PDN time constant τ / T_clk" value={tauRatio} min={0.1} max={10} step={0.1} onChange={setTauRatio} />
          <Slider label="Measurement noise" value={noise} min={0.1} max={4} step={0.1} onChange={setNoise} />
          <Toggle label="Attacker integrates a 2-cycle window" checked={integrate} onChange={setIntegrate} color="#ef4444" />
          <Stat label="Peak |ρ| (single sample)" value={peak.toFixed(3)} />
          {integrate && <Stat label="|ρ| integrated window" value={res.rhoInt.toFixed(3)} tone="bad" />}
          <Stat label="Traces needed (α = 10⁻⁴)" value={isFinite(need) ? Math.ceil(need).toLocaleString() : '∞'} tone={need > 5000 ? 'good' : 'bad'} />
        </div>
        <div className="lab-stage space-y-3">
          <div>
            <div className="label">One trace (grey) and the mean of 200 (teal) — 6 clock cycles, target in cycle 3</div>
            <Chart height={130} series={[{ data: res.example, color: '#a89078', width: 1 }, { data: res.mean, color: '#14b8a6', width: 2 }]} markers={[{ x: 24, color: '#fbbf24', label: 'target cycle' }]} />
          </div>
          <div>
            <div className="label">|ρ| per sample for the correct key</div>
            <Chart height={120} yMin={0} series={[{ data: res.rho, color: '#ef4444', width: 2 }]} />
          </div>
          <div>
            <div className="label">PDN magnitude response |H(f)| in dB, f = 0.1 … 100 × f_clk</div>
            <Chart height={110} series={[{ data: H, color: '#a855f7', width: 2 }]} hLines={[{ y: -3, color: '#fbbf24', label: '−3 dB' }]} />
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ §9.5: timing canary against clock glitches */
export function TimingCanary() {
  const [T, setT] = useState(10) // ns
  const [crit, setCrit] = useState(8.5)
  const [margin, setMargin] = useState(5) // % longer than critical path
  const [glitch, setGlitch] = useState(8)
  const [mis, setMis] = useState(2) // mismatch σ in %
  const [droop, setDroop] = useState(0) // % slow-down from supply droop / temperature
  const k = 1 + droop / 100
  const dCrit = crit * k, dCan = crit * (1 + margin / 100) * k
  const mainFails = glitch < dCrit, detected = glitch < dCan
  const falseAlarm = dCan > T
  const mc = useMemo(() => {
    const R = rng(3)
    const margins = Array.from({ length: 21 }, (_, i) => i)
    const miss: number[] = [], fa: number[] = []
    for (const m of margins) {
      let ms = 0, f = 0, att = 0
      for (let t = 0; t < 3000; t++) {
        const dc = crit * (1 + R.gauss() * 0.02) // PVT spread of the critical path itself
        const dk = dc * (1 + m / 100) * (1 + R.gauss() * mis / 100) // canary tracks it, with local mismatch
        const g = dc * (0.7 + R.next() * 0.3) // attacker's glitch periods around the critical path
        if (g < dc) { att++; if (g >= dk) ms++ }
        if (dk > T) f++
      }
      miss.push(att ? ms / att : 0); fa.push(f / 3000)
    }
    return { miss, fa }
  }, [crit, mis, T])
  const sc = (v: number) => `${(v / (T * 1.2)) * 100}%`
  return (
    <LabShell title="Detecting clock glitches with a timing canary" book="§9.5"
      intro={<>A canary is a replica path designed slightly <i>longer</i> than the real critical path. If a glitch shortens the cycle enough to break the real logic, the canary fails first and raises an alarm. The design question is the margin: too small and mismatch lets attacks slip through; too large and the canary fires under normal PVT variation.</>}
      takeaway={<>This is an analog sizing problem in disguise: the canary must track the critical path across process, voltage and temperature, and local mismatch sets the minimum safe margin — the trade-off curve on the right is the one to put in a paper. Pair canaries with voltage-glitch sensors; neither alone covers EM or laser faults.</>}>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Clock period T" value={T} min={5} max={20} step={0.5} onChange={setT} fmt={(v) => `${v} ns`} />
          <Slider label="Critical path" value={crit} min={3} max={T} step={0.1} onChange={setCrit} fmt={(v) => `${v} ns`} />
          <Slider label="Canary margin" value={margin} min={0} max={20} onChange={setMargin} fmt={(v) => `+${v}%`} />
          <Slider label="Glitched period" value={glitch} min={1} max={T} step={0.1} onChange={setGlitch} fmt={(v) => `${v} ns`} />
          <Slider label="Supply droop / temp slow-down" value={droop} min={0} max={25} onChange={setDroop} fmt={(v) => `+${v}%`} />
          <Slider label="Canary mismatch σ" value={mis} min={0} max={8} step={0.5} onChange={setMis} fmt={(v) => `${v}%`} />
        </div>
        <div className="lab-stage space-y-3">
          {[['Clock period (glitched)', glitch, '#ef4444'], ['Critical path', dCrit, '#60a5fa'], ['Canary path', dCan, '#22c55e'], ['Nominal period', T, '#a89078']].map(([l, v, c]) => (
            <div key={l as string}>
              <div className="mb-1 flex justify-between text-xs text-ink-400"><span>{l as string}</span><span className="font-mono">{(v as number).toFixed(2)} ns</span></div>
              <div className="h-4 rounded-full bg-white/[.04]"><motion.div layout className="h-full rounded-full" style={{ width: sc(v as number), background: c as string }} /></div>
            </div>
          ))}
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Main logic" value={mainFails ? 'FAULT' : 'ok'} tone={mainFails ? 'bad' : 'good'} />
            <Stat label="Canary" value={detected ? 'ALARM' : 'quiet'} tone={detected ? (mainFails ? 'good' : 'warn') : mainFails ? 'bad' : 'info'} sub={mainFails && !detected ? 'missed attack!' : falseAlarm ? 'fires at nominal T' : ''} />
            <Stat label="False alarm at nominal" value={falseAlarm ? 'yes' : 'no'} tone={falseAlarm ? 'bad' : 'good'} />
          </div>
          <div className="label">Monte Carlo vs margin 0…20 %: P(missed attack) red, P(false alarm) amber</div>
          <Chart height={150} yMin={0} yMax={1} series={[{ data: mc.miss, color: '#ef4444', width: 2 }, { data: mc.fa, color: '#fbbf24', width: 2 }]} markers={[{ x: margin, color: '#22c55e', label: 'your margin' }]} />
          <p className="text-xs text-ink-400">Model: critical path ±2 % PVT, canary = path·(1+margin)·(1+N(0, σ<sub>mismatch</sub>)), glitch periods uniform in 0.7–1.0 × critical path. <Mono>ILLUSTRATIVE</Mono></p>
        </div>
      </div>
    </LabShell>
  )
}
