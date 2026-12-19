import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Lock, ShieldAlert, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Actor, Chart, LabShell, Mono, Segmented, Slider, Stat, Toggle } from '../components/ui'
import { histogram, rng, sha256Hex } from '../lib/hw'

/* ------------------------------------------------------------------ Masking and the probing model */
export function MaskingProbe() {
  const [order, setOrder] = useState<0 | 1 | 2>(1)
  const [probes, setProbes] = useState<number[]>([1])
  const [runs, setRuns] = useState(2000)
  const nShares = order + 1
  const wires = order === 0 ? ['x'] : Array.from({ length: nShares }, (_, i) => `x${i}`)
  const dist = useMemo(() => {
    // distribution of the XOR of probed wires, for secret bit x = 0 and x = 1
    const res = [0, 1].map((x) => {
      const R = rng(42 + x)
      let ones = 0
      for (let t = 0; t < runs; t++) {
        const sh: number[] = []
        if (order === 0) sh.push(x)
        else {
          let acc = x
          for (let i = 0; i < nShares - 1; i++) { const r = R.int(2); sh.push(r); acc ^= r }
          sh.push(acc)
        }
        const seen = probes.filter((p) => p < sh.length).reduce((a, p) => a ^ sh[p], 0)
        ones += seen
      }
      return ones / runs
    })
    return res
  }, [order, probes, runs, nShares])
  const leaks = Math.abs(dist[0] - dist[1]) > 0.1
  const toggle = (i: number) => setProbes((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i].slice(-3)))
  return (
    <LabShell title="Why masking works: shares, probes and the probing model" tag="Animation A16" book="§3.13 · §7.7"
      intro={<>A secret bit x is split into d+1 random shares whose XOR is x. An attacker with <b>t probes</b> sees t wires. Click wires to place probes. Each panel shows how often the probed value is 1 when x = 0 versus x = 1 — if the two differ, the probes leak.</>}
      takeaway={<>With d+1 shares, any d probes see uniformly random values independent of x: d-th order security in the probing model. The cost: area grows ~(d+1)², fresh randomness every cycle, and in real hardware <b>glitches</b> can combine shares inside combinational logic, so a single physical probe may act like several (Lab 7.5: glitch-extended probes).</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Segmented value={String(order) as '0' | '1' | '2'} onChange={(v) => { setOrder(Number(v) as 0 | 1 | 2); setProbes([0]) }} options={[{ value: '0', label: 'Unmasked' }, { value: '1', label: '1st order' }, { value: '2', label: '2nd order' }]} />
          <Slider label="Executions observed" value={runs} min={100} max={20000} step={100} onChange={setRuns} />
          <Stat label="Probes placed" value={probes.filter((p) => p < nShares).length} sub={`security order d = ${order}`} />
          <Stat label="Verdict" value={leaks ? 'LEAKS x' : 'independent of x'} tone={leaks ? 'bad' : 'good'} />
        </div>
        <div className="lab-stage">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[.06] bg-ink-950/60 p-4">
            <div className="grid h-16 w-16 place-items-center rounded-xl border-2 border-secret bg-secret/10 font-mono font-bold text-secret">x</div>
            <span className="text-ink-500">→ split →</span>
            {wires.map((w, i) => (
              <button key={w} onClick={() => toggle(i)} className={`relative rounded-xl border-2 px-4 py-3 font-mono text-sm transition ${probes.includes(i) ? 'border-rose-400 bg-rose-500/15 text-rose-100' : 'border-indigo-400/40 bg-indigo-500/10'}`}>
                {w}{order > 0 && <span className="ml-1 text-[10px] text-ink-400">{i < nShares - 1 ? '= r' + i : '= x⊕r…'}</span>}
                {probes.includes(i) && <motion.span layoutId={'probe' + i} className="absolute -top-3 left-1/2 -translate-x-1/2 text-lg">🔎</motion.span>}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            {[0, 1].map((x) => (
              <div key={x} className="rounded-xl border border-white/[.06] p-3">
                <div className="mb-2 text-sm">secret x = <b>{x}</b>: P(probed value = 1)</div>
                <div className="h-3 overflow-hidden rounded-full bg-white/[.06]">
                  <motion.div animate={{ width: `${dist[x] * 100}%` }} className="h-full rounded-full" style={{ background: leaks ? '#ef4444' : '#22c55e' }} />
                </div>
                <div className="mt-1 font-mono text-xs text-ink-400">{(dist[x] * 100).toFixed(1)} %</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A8 + measured boot: real ECDSA P-256 signatures */
interface Stage { name: string; image: string; version: number }
const DEFAULT_STAGES: Stage[] = [
  { name: 'Boot ROM (immutable)', image: 'rom: verify(bl1, vendor_pubkey_hash in OTP)', version: 1 },
  { name: 'BL1 / first-stage loader', image: 'bl1 v3: init DRAM, verify bl2', version: 3 },
  { name: 'BL2 / U-Boot', image: 'bl2 v7: load kernel, verify', version: 7 },
  { name: 'OS kernel', image: 'linux 6.12 signed', version: 12 },
  { name: 'Application', image: 'puf-auth-agent v2.1', version: 21 },
]
async function ecKeys() {
  return crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
}
const enc = (s: string) => new TextEncoder().encode(s)
export function SecureBoot() {
  const [vendor, setVendor] = useState<CryptoKeyPair | null>(null)
  const [mallory, setMallory] = useState<CryptoKeyPair | null>(null)
  const [stages, setStages] = useState(DEFAULT_STAGES)
  const [sigs, setSigs] = useState<(ArrayBuffer | null)[]>([])
  const [rollback, setRollback] = useState<number[]>(DEFAULT_STAGES.map((s) => s.version))
  const [result, setResult] = useState<{ ok: boolean; why: string; hash: string; pcr: string }[] | null>(null)
  const [measuredOnly, setMeasuredOnly] = useState(false)
  useEffect(() => {
    (async () => {
      const v = await ecKeys()
      setVendor(v)
      setMallory(await ecKeys())
      setSigs(await Promise.all(DEFAULT_STAGES.map((s) => crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, v.privateKey, enc(s.image + '|v' + s.version)))))
    })()
  }, [])
  const boot = async () => {
    if (!vendor) return
    const out: { ok: boolean; why: string; hash: string; pcr: string }[] = []
    let pcr = '0'.repeat(64)
    for (let i = 0; i < stages.length; i++) {
      const s = stages[i]
      const h = await sha256Hex(s.image + '|v' + s.version)
      pcr = await sha256Hex(pcr + h) // PCR_extend
      if (i === 0) { out.push({ ok: true, why: 'ROM is the root of trust (immutable)', hash: h, pcr }); continue }
      const sig = sigs[i]
      const valid = sig ? await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, vendor.publicKey, sig, enc(s.image + '|v' + s.version)) : false
      const rb = s.version < rollback[i]
      const ok = measuredOnly || (valid && !rb)
      out.push({ ok, why: measuredOnly ? 'measured only (not enforced): boot continues, PCR records it' : !valid ? 'signature does not verify under the vendor key' : rb ? `anti-rollback: v${s.version} < fused minimum v${rollback[i]}` : 'signature valid (ECDSA P-256)', hash: h, pcr })
      if (!ok) break
    }
    setResult(out)
  }
  const tamper = (i: number) => { setStages((st) => st.map((s, j) => (j === i ? { ...s, image: s.image + ' +backdoor' } : s))); setResult(null) }
  const resign = async (i: number) => {
    if (!mallory) return
    const s = stages[i]
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, mallory.privateKey, enc(s.image + '|v' + s.version))
    setSigs((x) => x.map((v, j) => (j === i ? sig : v)))
    setResult(null)
  }
  const downgrade = (i: number) => { setStages((st) => st.map((s, j) => (j === i ? { ...s, version: s.version - 1, image: s.image.replace(/v(\d+)/, (_, n) => 'v' + (Number(n) - 1)) } : s))); setResult(null) }
  const legitUpdate = async (i: number) => {
    if (!vendor) return
    const s = stages[i]
    const ns = { ...s, version: s.version + 1, image: s.image.replace(' +backdoor', '') }
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, vendor.privateKey, enc(ns.image + '|v' + ns.version))
    setStages((st) => st.map((x, j) => (j === i ? ns : x)))
    setSigs((x) => x.map((v, j) => (j === i ? sig : v)))
    setRollback((r) => r.map((v, j) => (j === i ? ns.version : v)))
    setResult(null)
  }
  const reset = async () => {
    if (!vendor) return
    setStages(DEFAULT_STAGES); setRollback(DEFAULT_STAGES.map((s) => s.version)); setResult(null)
    setSigs(await Promise.all(DEFAULT_STAGES.map((s) => crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, vendor.privateKey, enc(s.image + '|v' + s.version)))))
  }
  return (
    <LabShell title="Secure boot: a chain of signatures from ROM to application" tag="Animation A8" book="§3.5–3.6"
      intro={<>Each stage verifies the next with a real ECDSA P-256 signature (WebCrypto) before jumping to it, and checks a fused anti-rollback counter. In parallel, every image is <b>measured</b> into a PCR: PCR ← SHA-256(PCR ‖ H(image)). Try to boot a backdoored, re-signed or downgraded image.</>}
      takeaway={<>Secure boot <i>enforces</i> (halt on failure); measured boot <i>records</i> (and attestation reports the record, next lab). The root is only as good as the ROM and the OTP-fused key hash; the anti-rollback counter stops signed-but-vulnerable old images. Post-quantum: OpenTitan and Caliptra move boot signatures to hash-based or ML-DSA schemes (§4.7).</>}>
      <div className="lab-stage mb-3 flex flex-wrap items-center gap-2">
        <button className="btn-primary" onClick={boot} disabled={!vendor}><Lock size={16} /> Power on</button>
        <button className="btn-ghost" onClick={reset}>Reset images</button>
        <div className="w-72"><Toggle label="Measured boot only (no enforcement)" checked={measuredOnly} onChange={(v) => { setMeasuredOnly(v); setResult(null) }} /></div>
        {result && <span className={`text-sm font-semibold ${result.length === stages.length && result.every((r) => r.ok) ? 'text-emerald-300' : 'text-rose-300'}`}>{result.length === stages.length && result.every((r) => r.ok) ? 'Booted to application.' : `Boot halted at stage ${result.length - 1}.`}</span>}
      </div>
      <div className="space-y-2">
        {stages.map((s, i) => {
          const r = result?.[i]
          return (
            <motion.div key={i} layout className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${r ? (r.ok ? 'border-emerald-400/30 bg-emerald-400/[.06]' : 'border-rose-400/40 bg-rose-500/10') : 'border-white/[.07]'}`}>
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-white/5 font-mono text-xs">{i}</div>
              <div className="min-w-[180px] flex-1">
                <div className="text-sm font-semibold">{s.name} <span className="font-mono text-xs text-ink-400">v{s.version} (min v{rollback[i]})</span></div>
                <div className="font-mono text-xs text-ink-400">{s.image}</div>
                {r && <div className={`mt-1 text-xs ${r.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{r.ok ? '✓' : '✗'} {r.why} · PCR={r.pcr.slice(0, 16)}…</div>}
              </div>
              {i > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <button className="chip hover:border-rose-400" onClick={() => tamper(i)}>Inject backdoor</button>
                  <button className="chip hover:border-rose-400" onClick={() => resign(i)}>Re-sign with Mallory’s key</button>
                  <button className="chip hover:border-rose-400" onClick={() => downgrade(i)}>Downgrade</button>
                  <button className="chip hover:border-emerald-400" onClick={() => legitUpdate(i)}>Vendor update</button>
                </div>
              )}
            </motion.div>
          )
        })}
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A11: remote attestation */
export function Attestation() {
  const [devKey, setDevKey] = useState<CryptoKeyPair | null>(null)
  const [fw, setFw] = useState('firmware v2.1 (golden)')
  const [nonce, setNonce] = useState('')
  const [quote, setQuote] = useState<{ pcr: string; nonce: string; sig: ArrayBuffer } | null>(null)
  const [saved, setSaved] = useState<{ pcr: string; nonce: string; sig: ArrayBuffer } | null>(null)
  const [verdict, setVerdict] = useState<{ ok: boolean; why: string } | null>(null)
  const [golden, setGolden] = useState('')
  useEffect(() => {
    crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']).then(setDevKey)
    sha256Hex('0'.repeat(64) + 'firmware v2.1 (golden)').then(setGolden)
  }, [])
  const challenge = () => { setNonce([...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('')); setQuote(null); setVerdict(null) }
  const respond = async () => {
    if (!devKey || !nonce) return
    const pcr = await sha256Hex('0'.repeat(64) + fw)
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, devKey.privateKey, enc(pcr + '|' + nonce))
    const q = { pcr, nonce, sig }
    setQuote(q)
    if (!saved) setSaved(q)
  }
  const replay = () => { if (saved) setQuote(saved) }
  const verify = async () => {
    if (!devKey || !quote) return
    const sigOk = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, devKey.publicKey, quote.sig, enc(quote.pcr + '|' + quote.nonce))
    if (!sigOk) return setVerdict({ ok: false, why: 'Signature invalid: not from the device’s attestation key.' })
    if (quote.nonce !== nonce) return setVerdict({ ok: false, why: 'Stale nonce: this is a replay of an old quote.' })
    if (quote.pcr !== golden) return setVerdict({ ok: false, why: 'PCR does not match any known-good measurement: firmware was modified.' })
    setVerdict({ ok: true, why: 'Fresh, signed by the device, and the measurement matches the golden value.' })
  }
  return (
    <LabShell title="Remote attestation: proving what software is running" tag="Animation A11" book="§3.7"
      intro={<>The verifier (Bob) sends a fresh nonce. The device’s root of trust signs <Mono>(PCR ‖ nonce)</Mono> with a key the software cannot read. Bob checks the signature, the nonce, and the PCR against a known-good value.</>}
      takeaway={<>Attestation proves what was <i>measured at load time</i>, not that the software is bug-free or still uncompromised at runtime. The nonce gives freshness, the hardware key gives authenticity — and for privacy, real systems use pseudonymous keys (DAA, §4.6) so attestation does not become a tracking identifier.</>}>
      <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
        <div className="space-y-3 rounded-2xl border border-white/[.06] p-4">
          <div className="flex items-center gap-3"><Actor id="alice" size={44} label="device + RoT" /><div className="text-sm">Firmware running:</div></div>
          <Segmented value={fw} onChange={(v) => { setFw(v); setQuote(null); setVerdict(null) }} options={[{ value: 'firmware v2.1 (golden)', label: 'Golden v2.1' }, { value: 'firmware v2.1 + rootkit', label: 'With rootkit' }]} />
          <button className="btn-ghost w-full" onClick={respond} disabled={!nonce}>Device: sign quote over (PCR ‖ nonce)</button>
          <button className="btn-ghost w-full" onClick={replay} disabled={!saved}>Mallory: replay the first quote ever recorded</button>
          {quote && <div className="break-all rounded-lg bg-ink-950/60 p-2 font-mono text-[11px] text-ink-300">PCR = {quote.pcr.slice(0, 32)}…<br />nonce = {quote.nonce}<br />σ = {new Uint8Array(quote.sig).slice(0, 12).join('.')}…</div>}
        </div>
        <div className="space-y-3 rounded-2xl border border-white/[.06] p-4">
          <div className="flex items-center gap-3"><Actor id="bob" size={44} label="verifier" /><div className="font-mono text-xs text-ink-400">golden PCR {golden.slice(0, 16)}…</div></div>
          <button className="btn-ghost w-full" onClick={challenge}>Bob: send fresh nonce</button>
          {nonce && <div className="font-mono text-xs">nonce = <span className="text-fresh">{nonce}</span></div>}
          <button className="btn-primary w-full" onClick={verify} disabled={!quote}>Verify quote</button>
          <AnimatePresence>
            {verdict && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-2 rounded-xl border p-3 text-sm ${verdict.ok ? 'border-emerald-400/30 bg-emerald-400/10' : 'border-rose-400/30 bg-rose-500/10'}`}>
                {verdict.ok ? <CheckCircle2 className="shrink-0 text-emerald-300" size={18} /> : <XCircle className="shrink-0 text-rose-300" size={18} />}{verdict.why}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A10: ring-oscillator TRNG */
export function RoTrng() {
  const [jitter, setJitter] = useState(1.5) // % of RO period, per sqrt(period)
  const [div, setDiv] = useState(40) // sampling period in RO periods
  const [bias, setBias] = useState(0) // duty-cycle skew
  const [vn, setVn] = useState(false)
  const [seed, setSeed] = useState(3)
  const N = 4096
  const { bits, phases } = useMemo(() => {
    const R = rng(seed)
    let phase = 0
    const raw: number[] = [], ph: number[] = []
    for (let i = 0; i < N * (vn ? 4 : 1); i++) {
      // accumulated phase after `div` periods: deterministic part + jitter random walk (σ grows with √div)
      phase += div * (1 + 0.001) + R.gauss() * (jitter / 100) * Math.sqrt(div)
      const frac = phase - Math.floor(phase)
      ph.push(frac)
      raw.push(frac < 0.5 + bias / 100 ? 1 : 0)
    }
    let out = raw
    if (vn) {
      out = []
      for (let i = 0; i + 1 < raw.length && out.length < N; i += 2) if (raw[i] !== raw[i + 1]) out.push(raw[i])
    }
    return { bits: out.slice(0, N), phases: ph.slice(0, 2000) }
  }, [jitter, div, bias, vn, seed])
  const ones = bits.reduce((a, b) => a + b, 0)
  const p1 = ones / bits.length
  const hmin = -Math.log2(Math.max(p1, 1 - p1))
  let ac = 0
  for (let i = 1; i < bits.length; i++) ac += (2 * bits[i] - 1) * (2 * bits[i - 1] - 1)
  ac /= bits.length - 1
  // NIST SP 800-90B repetition count test (cutoff for H=hmin-ish, alpha=2^-20): C = 1 + ceil(20 / H)
  let maxRun = 1, run = 1
  for (let i = 1; i < bits.length; i++) { run = bits[i] === bits[i - 1] ? run + 1 : 1; maxRun = Math.max(maxRun, run) }
  const cutoff = 1 + Math.ceil(20 / Math.max(hmin, 0.05))
  const sigmaAcc = (jitter / 100) * Math.sqrt(div)
  return (
    <LabShell title="From jitter to random bits: inside a ring-oscillator TRNG" tag="Animation A10" book="§3.10 · §5.7"
      intro={<>A fast ring oscillator is sampled by a slow clock. Thermal jitter accumulates as a random walk: after k periods its standard deviation is σ·√k. If the accumulated jitter is small compared with one period, the sampled bits are <b>predictable</b>, whatever statistical tests say.</>}
      takeaway={<>Entropy comes from the physics model (accumulated jitter vs period), not from passing statistical tests. Debiasing (von Neumann) fixes bias but not correlation, and it costs throughput. SP 800-90B requires continuous health tests like the repetition-count test shown, so a failing source is caught in the field.</>}>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Jitter per period σ" value={jitter} min={0.05} max={5} step={0.05} onChange={setJitter} fmt={(v) => `${v}% T`} />
          <Slider label="Sampling divider k (RO periods/bit)" value={div} min={1} max={2000} onChange={setDiv} />
          <Slider label="Duty-cycle bias" value={bias} min={-20} max={20} onChange={setBias} fmt={(v) => `${v > 0 ? '+' : ''}${v}%`} />
          <Toggle label="Von Neumann debiasing" checked={vn} onChange={setVn} color="#22c55e" />
          <button className="btn-ghost w-full" onClick={() => setSeed(seed + 1)}>Resample</button>
        </div>
        <div className="lab-stage space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Accumulated σ" value={`${(sigmaAcc * 100).toFixed(1)}% T`} tone={sigmaAcc > 0.3 ? 'good' : sigmaAcc > 0.1 ? 'warn' : 'bad'} sub={sigmaAcc > 0.3 ? 'phase ≈ uniform' : 'phase predictable'} />
            <Stat label="P(1)" value={p1.toFixed(3)} tone={Math.abs(p1 - 0.5) < 0.02 ? 'good' : 'bad'} />
            <Stat label="Min-entropy/bit (from bias)" value={hmin.toFixed(3)} sub="upper bound only" />
            <Stat label="Lag-1 autocorr." value={ac.toFixed(3)} tone={Math.abs(ac) < 0.05 ? 'good' : 'bad'} />
          </div>
          <div>
            <div className="label">First 512 output bits</div>
            <div className="grid gap-[1px]" style={{ gridTemplateColumns: 'repeat(64, minmax(0,1fr))' }}>
              {bits.slice(0, 512).map((b, i) => <div key={i} className="aspect-square" style={{ background: b ? '#f1cf9f' : '#241b14' }} />)}
            </div>
          </div>
          <div>
            <div className="label">Distribution of the sampled phase (uniform ⇒ good entropy)</div>
            <Chart height={120} series={[]} bars={{ data: histogram(phases, 40, 0, 1), color: '#14b8a6' }} />
          </div>
          <div className={`rounded-xl border p-3 text-sm ${maxRun >= cutoff ? 'border-rose-400/30 bg-rose-500/10' : 'border-emerald-400/20 bg-emerald-400/5'}`}>
            Repetition-count health test: longest run {maxRun}, cutoff {cutoff} → {maxRun >= cutoff ? 'ALARM: source failure' : 'pass'}
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Choosing defences for an IoT node (§3.12) */
const THREAT_LIST = [
  { id: 'remote', label: 'Remote network attacker', defs: ['tls', 'boot'] },
  { id: 'clone', label: 'Device cloning / counterfeit', defs: ['puf', 'se'] },
  { id: 'fw', label: 'Malicious firmware update', defs: ['boot', 'rollback'] },
  { id: 'sca', label: 'Power/EM side channels (attacker holds device)', defs: ['mask', 'se'] },
  { id: 'fault', label: 'Voltage/clock glitching', defs: ['sensors', 'dup'] },
  { id: 'debug', label: 'Open JTAG/SWD port', defs: ['debuglock'] },
  { id: 'rng', label: 'Weak randomness', defs: ['trng'] },
  { id: 'pq', label: 'Must stay secure past ~2035', defs: ['pqc'] },
]
const DEFS: Record<string, { label: string; cost: number; note: string }> = {
  tls: { label: 'Mutual TLS / EDHOC with device certs', cost: 1, note: 'software + crypto accelerator' },
  boot: { label: 'Secure + measured boot', cost: 2, note: 'ROM, OTP key hash' },
  rollback: { label: 'Anti-rollback counter', cost: 1, note: 'OTP / monotonic counter' },
  puf: { label: 'PUF-derived identity key', cost: 2, note: 'fuzzy extractor + helper data' },
  se: { label: 'Secure element / TPM', cost: 3, note: '+$0.5–2 BOM, certified (CC EAL5+)' },
  mask: { label: 'Masked crypto implementation', cost: 3, note: '2–5× area, needs RNG' },
  sensors: { label: 'Voltage/clock/light sensors', cost: 2, note: 'analog IP, false-alarm tuning' },
  dup: { label: 'Duplicated critical checks', cost: 1, note: 'code/RTL discipline' },
  debuglock: { label: 'Debug lock + authenticated unlock', cost: 1, note: 'lifecycle state in OTP' },
  trng: { label: 'TRNG with health tests + DRBG', cost: 2, note: 'SP 800-90A/B/C' },
  pqc: { label: 'Crypto agility + PQC (ML-KEM/ML-DSA, LMS boot)', cost: 2, note: 'larger keys/signatures, §8' },
}
export function IotDefencePlanner() {
  const [sel, setSel] = useState<string[]>(['remote', 'clone', 'fw', 'debug'])
  const [budget, setBudget] = useState(8)
  const needed = [...new Set(THREAT_LIST.filter((t) => sel.includes(t.id)).flatMap((t) => t.defs))]
  const cost = needed.reduce((a, d) => a + DEFS[d].cost, 0)
  return (
    <LabShell title="Choosing defences for an IoT node" book="§3.12"
      intro={<>Start from the threat model, not from the product catalogue. Tick the threats that apply to your device; the planner lists the defences each one requires and their relative cost.</>}
      takeaway={<>Defences are only justified by a threat. A smart-home sensor rarely needs masking; a payment terminal or a car key does. Over budget? Revisit the assumptions (does the attacker really hold the device?) before cutting the cheap essentials: secure boot, debug lock, good randomness.</>}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          {THREAT_LIST.map((t) => <Toggle key={t.id} label={t.label} checked={sel.includes(t.id)} onChange={(v) => setSel(v ? [...sel, t.id] : sel.filter((x) => x !== t.id))} color="#ef4444" />)}
        </div>
        <div className="space-y-2">
          <Slider label="Cost budget (relative units)" value={budget} min={2} max={20} onChange={setBudget} />
          <Stat label="Required cost" value={cost} tone={cost <= budget ? 'good' : 'bad'} sub={cost <= budget ? 'within budget' : 'over budget: revisit threat model'} />
          <AnimatePresence>
            {needed.map((d) => (
              <motion.div key={d} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex items-start justify-between gap-2 rounded-xl border border-white/[.07] p-2.5 text-sm">
                <div><div className="font-medium">{DEFS[d].label}</div><div className="text-xs text-ink-400">{DEFS[d].note}</div></div>
                <span className="chip">{'●'.repeat(DEFS[d].cost)}</span>
              </motion.div>
            ))}
          </AnimatePresence>
          {needed.length === 0 && <div className="flex items-center gap-2 text-sm text-ink-400"><ShieldAlert size={16} /> No threats selected: no defence is justified.</div>}
        </div>
      </div>
    </LabShell>
  )
}
