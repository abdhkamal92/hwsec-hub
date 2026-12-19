import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Chart, LabShell, Mono, Segmented, Slider, Stat } from '../components/ui'
import { histogram, rng, wilson } from '../lib/hw'

/* Arbiter PUF additive delay model: Δ = w · Φ(c), Φ_i = ∏_{j≥i} (1 − 2c_j), Φ_n = 1 */
export function phi(c: number[]) {
  const n = c.length
  const f = new Float64Array(n + 1)
  f[n] = 1
  let p = 1
  for (let i = n - 1; i >= 0; i--) { p *= 1 - 2 * c[i]; f[i] = p }
  return f
}
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s }

/* ------------------------------------------------------------------ A9: the race */
export function ArbiterRace() {
  const n = 8
  const [chal, setChal] = useState<number[]>([1, 0, 1, 1, 0, 0, 1, 0])
  const [device, setDevice] = useState(1)
  const [sigma, setSigma] = useState(1)
  const D = useMemo(() => { const R = rng(device * 97); return Array.from({ length: n }, () => [0, 1, 2, 3].map(() => 100 + R.gauss() * sigma)) }, [device, sigma])
  // propagate: D[i] = [straight-top, straight-bottom, cross top→bottom, cross bottom→top]
  const path = useMemo(() => {
    let tt = 0, tb = 0
    const pts: { top: number; bot: number; topIsOrigTop: boolean }[] = [{ top: 0, bot: 0, topIsOrigTop: true }]
    let topOrig = true
    for (let i = 0; i < n; i++) {
      if (chal[i] === 0) { tt += D[i][0]; tb += D[i][1] }
      else { const nt = tb + D[i][3], nb = tt + D[i][2]; tt = nt; tb = nb; topOrig = !topOrig }
      pts.push({ top: tt, bot: tb, topIsOrigTop: topOrig })
    }
    return pts
  }, [chal, D])
  const delta = path[n].top - path[n].bot
  // additive model check
  const w = useMemo(() => {
    const d0 = D.map((d) => d[0] - d[1]), d1 = D.map((d) => d[3] - d[2])
    const a = d0.map((v, i) => (v + d1[i]) / 2), b = d0.map((v, i) => (v - d1[i]) / 2)
    const ww = new Float64Array(n + 1)
    ww[0] = b[0]
    for (let i = 1; i < n; i++) ww[i] = a[i - 1] + b[i]
    ww[n] = a[n - 1]
    return ww
  }, [D])
  const model = dot(w, phi(chal))
  const W = 560, X = (i: number) => 30 + (i / n) * (W - 90)
  return (
    <LabShell title="The arbiter PUF: a race decided by manufacturing variation" tag="Animation A9 · Lab 5.1" book="§3.9 · §5.2"
      intro={<>Two edges race through {n} switch stages. Each challenge bit sets a stage straight (0) or crossed (1). Tiny random delay differences (σ ≈ 1 ps on 100 ps) decide which edge reaches the arbiter first. Click the stages to flip challenge bits, or fabricate a new chip.</>}
      takeaway={<>The race reduces exactly to a linear function: Δ = w·Φ(c), with only n+1 hidden weights. That is why a plain arbiter PUF has 2ⁿ challenges but only ~n bits of “secret”, and why machine learning models it from a few hundred CRPs (next lab). The book’s first lab version had α and β swapped and agreed on only 50 % of signs — the check below is how you catch that.</>}>
      <svg viewBox={`0 0 ${W} 170`} className="lab-stage w-full">
        {Array.from({ length: n }, (_, i) => (
          <g key={i} onClick={() => setChal(chal.map((c, j) => (j === i ? 1 - c : c)))} className="cursor-pointer">
            <rect x={X(i) + 4} y={30} width={X(1) - X(0) - 8} height={90} rx={8} fill={chal[i] ? '#a855f722' : '#3b82f622'} stroke={chal[i] ? '#a855f7' : '#3b82f6'} />
            {chal[i] === 0 ? (<>
              <line x1={X(i) + 8} y1={50} x2={X(i + 1) - 8} y2={50} stroke="#93c5fd" strokeWidth={2} />
              <line x1={X(i) + 8} y1={100} x2={X(i + 1) - 8} y2={100} stroke="#fda4af" strokeWidth={2} />
            </>) : (<>
              <line x1={X(i) + 8} y1={50} x2={X(i + 1) - 8} y2={100} stroke="#93c5fd" strokeWidth={2} />
              <line x1={X(i) + 8} y1={100} x2={X(i + 1) - 8} y2={50} stroke="#fda4af" strokeWidth={2} />
            </>)}
            <text x={(X(i) + X(i + 1)) / 2} y={140} textAnchor="middle" fontSize="13" fontFamily="monospace" fill={chal[i] ? '#d8b4fe' : '#93c5fd'}>c{i}={chal[i]}</text>
          </g>
        ))}
        <rect x={X(n) + 6} y={35} width={44} height={80} rx={8} fill="#fbbf2422" stroke="#fbbf24" />
        <text x={X(n) + 28} y={80} textAnchor="middle" fontSize="11" fill="#fbbf24">arbiter</text>
        <text x={X(n) + 28} y={160} textAnchor="middle" fontSize="16" fontWeight="bold" fill={delta < 0 ? '#22c55e' : '#ef4444'}>r = {delta < 0 ? 1 : 0}</text>
        {/* racing edges */}
        <motion.circle key={'t' + chal.join('') + device} r={6} fill="#60a5fa" initial={{ cx: X(0), cy: 50 }} animate={{ cx: path.map((_, i) => X(i)), cy: path.map((p, i) => (i === 0 ? 50 : p.topIsOrigTop ? 50 : 100)) }} transition={{ duration: (path[n].topIsOrigTop ? path[n].top : path[n].bot) / 400, ease: 'linear' }} />
        <motion.circle key={'b' + chal.join('') + device} r={6} fill="#f472b6" initial={{ cx: X(0), cy: 100 }} animate={{ cx: path.map((_, i) => X(i)), cy: path.map((p, i) => (i === 0 ? 100 : p.topIsOrigTop ? 100 : 50)) }} transition={{ duration: (path[n].topIsOrigTop ? path[n].bot : path[n].top) / 400, ease: 'linear' }} />
      </svg>
      <div className="mt-3 grid gap-3 md:grid-cols-[1fr_1fr_1fr]">
        <div className="space-y-2">
          <Slider label="Process variation σ (ps)" value={sigma} min={0.1} max={5} step={0.1} onChange={setSigma} />
          <button className="btn-ghost w-full" onClick={() => setDevice(device + 1)}>Fabricate another chip</button>
        </div>
        <Stat label="Race: t_top − t_bottom" value={`${delta.toFixed(3)} ps`} sub={`chip #${device}`} />
        <Stat label="Model: w · Φ(c)" value={`${model.toFixed(3)} ps`} tone={Math.sign(model) === Math.sign(delta) ? 'good' : 'bad'} sub={Math.abs(model - delta) < 1e-9 ? 'identical (exact derivation)' : 'mismatch!'} />
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ PUF quality metrics with error bars */
export function PufMetrics() {
  const [chips, setChips] = useState(20)
  const [nch, setNch] = useState(64) // challenges = response bits
  const [noise, setNoise] = useState(0.08) // evaluation noise relative to weight σ
  const [xor, setXor] = useState(1)
  const [evals, setEvals] = useState(11)
  const res = useMemo(() => {
    const R = rng(11)
    const n = 32
    const W = Array.from({ length: chips }, () => Array.from({ length: xor }, () => Float64Array.from({ length: n + 1 }, () => R.gauss())))
    const C = Array.from({ length: nch }, () => phi(Array.from({ length: n }, () => R.int(2))))
    const resp = (chip: number, c: Float64Array, nz: boolean) => W[chip].reduce((acc, w) => acc ^ (dot(w, c) + (nz ? R.gauss() * noise * Math.sqrt(n + 1) : 0) > 0 ? 1 : 0), 0)
    const ref = W.map((_, i) => C.map((c) => resp(i, c, false)))
    // uniqueness: pairwise inter-chip HD
    const inter: number[] = []
    for (let i = 0; i < chips; i++) for (let j = i + 1; j < chips; j++) inter.push(ref[i].reduce((a, b, k) => a + (b !== ref[j][k] ? 1 : 0), 0) / nch)
    // reliability: intra-chip HD over repeated noisy evaluations
    const intra: number[] = []
    let flips = 0, total = 0
    for (let i = 0; i < chips; i++) for (let e = 0; e < evals; e++) {
      const hd = C.reduce((a, c, k) => a + (resp(i, c, true) !== ref[i][k] ? 1 : 0), 0)
      intra.push(hd / nch); flips += hd; total += nch
    }
    const ones = ref.flat().reduce((a, b) => a + b, 0)
    return { inter, intra, flips, total, ones, bits: chips * nch }
  }, [chips, nch, noise, xor, evals])
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
  const uq = mean(res.inter), rel = 1 - res.flips / res.total
  const [ul, uh] = wilson(res.ones, res.bits)
  const [fl, fh] = wilson(res.flips, res.total)
  return (
    <LabShell title="Evaluating a PUF with error bars: uniformity, uniqueness, reliability" tag="Lab 5.5" book="§5.5"
      intro={<>Simulate a batch of arbiter (or XOR-arbiter) PUF chips. The classic plot: the intra-chip distance histogram (same chip, repeated noisy reads) must sit far from the inter-chip histogram (different chips, same challenges). Every number gets a 95 % Wilson interval.</>}
      takeaway={<>“Uniqueness = 49.8 %” on 5 chips is not a result. Report intervals, number of chips and conditions (temperature, voltage). XOR-ing k chains improves resistance to modelling but multiplies the flip rate by about k — the reliability/security trade-off in one slider. And none of these metrics measures unpredictability: min-entropy does (§5.1).</>}>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Chips" value={chips} min={3} max={60} onChange={setChips} />
          <Slider label="Challenges (bits per chip)" value={nch} min={16} max={256} step={16} onChange={setNch} />
          <Slider label="Evaluation noise" value={noise} min={0} max={0.4} step={0.01} onChange={setNoise} />
          <Slider label="Repeated reads per chip" value={evals} min={2} max={50} onChange={setEvals} />
          <Slider label="XOR of k chains" value={xor} min={1} max={8} onChange={setXor} />
        </div>
        <div className="lab-stage space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Uniformity" value={`${((res.ones / res.bits) * 100).toFixed(1)} %`} sub={`95% CI ${(ul * 100).toFixed(1)}–${(uh * 100).toFixed(1)} %`} tone={Math.abs(res.ones / res.bits - 0.5) < 0.05 ? 'good' : 'warn'} />
            <Stat label="Uniqueness (inter-HD)" value={`${(uq * 100).toFixed(1)} %`} sub={`${res.inter.length} pairs, ideal 50 %`} tone={Math.abs(uq - 0.5) < 0.05 ? 'good' : 'warn'} />
            <Stat label="Reliability" value={`${(rel * 100).toFixed(2)} %`} sub={`flip rate CI ${(fl * 100).toFixed(2)}–${(fh * 100).toFixed(2)} %`} tone={rel > 0.95 ? 'good' : rel > 0.85 ? 'warn' : 'bad'} />
          </div>
          <div className="label">Fractional Hamming distance: intra-chip (green) vs inter-chip (indigo)</div>
          <Chart height={200} series={[]} bars={{ data: histogram(res.intra, 50, 0, 1).map((v, i) => v / res.intra.length - histogram(res.inter, 50, 0, 1)[i] / res.inter.length), color: (i) => (i < 25 ? '#22c55e' : '#6366f1') }} xLabel="HD 0 … 1" />
          <div className="flex gap-4 text-xs text-ink-400"><span className="text-emerald-300">▲ intra (noise)</span><span className="text-indigo-300">▼ inter (uniqueness), drawn negative</span></div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Modelling attack: logistic regression on CRPs */
function trainLR(X: Float64Array[], y: number[], epochs: number, lr = 0.5) {
  const d = X[0].length
  const w = new Float64Array(d)
  // Adam
  const m = new Float64Array(d), v = new Float64Array(d)
  const b1 = 0.9, b2 = 0.999
  for (let ep = 1; ep <= epochs; ep++) {
    const g = new Float64Array(d)
    for (let i = 0; i < X.length; i++) {
      const p = 1 / (1 + Math.exp(-dot(w, X[i])))
      const e = p - y[i]
      for (let j = 0; j < d; j++) g[j] += e * X[i][j]
    }
    for (let j = 0; j < d; j++) {
      g[j] /= X.length
      m[j] = b1 * m[j] + (1 - b1) * g[j]
      v[j] = b2 * v[j] + (1 - b2) * g[j] * g[j]
      w[j] -= (lr * 0.1 * (m[j] / (1 - b1 ** ep))) / (Math.sqrt(v[j] / (1 - b2 ** ep)) + 1e-8)
    }
  }
  return w
}
export function PufModeling() {
  const [n, setN] = useState(32)
  const [k, setK] = useState(1)
  const [noise, setNoise] = useState(0.02)
  const [result, setResult] = useState<{ sizes: number[]; acc: number[] } | null>(null)
  const [busy, setBusy] = useState(false)
  const run = () => {
    setBusy(true)
    setTimeout(() => {
      const R = rng(5 + n + k)
      const W = Array.from({ length: k }, () => Float64Array.from({ length: n + 1 }, () => R.gauss()))
      const gen = (m: number) => {
        const X: Float64Array[] = [], y: number[] = []
        for (let i = 0; i < m; i++) {
          const f = phi(Array.from({ length: n }, () => R.int(2)))
          X.push(f)
          y.push(W.reduce((acc, w) => acc ^ (dot(w, f) + R.gauss() * noise * Math.sqrt(n + 1) > 0 ? 1 : 0), 0))
        }
        return { X, y }
      }
      const test = gen(2000)
      const sizes = [25, 50, 100, 200, 400, 800, 1600, 3200]
      const acc = sizes.map((s) => {
        const tr = gen(s)
        const w = trainLR(tr.X, tr.y, 150)
        return test.X.reduce((a, x, i) => a + ((dot(w, x) > 0 ? 1 : 0) === test.y[i] ? 1 : 0), 0) / test.X.length
      })
      setResult({ sizes, acc })
      setBusy(false)
    }, 30)
  }
  return (
    <LabShell title="Strong PUFs and why they keep falling: a modelling attack in your browser" tag="Lab 5.2 · 5.3" book="§5.3"
      intro={<>The attacker records challenge–response pairs and trains logistic regression on the public feature vector Φ(c). Because a plain arbiter PUF <i>is</i> a linear classifier on Φ, a few hundred CRPs predict unseen responses with high accuracy. XOR several chains and the single linear model fails — until a better model (product of linear terms, neural nets) is used.</>}
      takeaway={<>Arbiter, XOR and interpose PUFs have all been modelled in the literature, so a strong PUF should never expose raw CRPs. Practical designs use the PUF as a weak PUF (key generation behind a fuzzy extractor) or wrap CRPs in a protocol with hashing, limited CRP use, and the ledger/identity binding of Chapter 6.</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Stages n" value={n} min={8} max={64} step={8} onChange={setN} />
          <Slider label="XOR chains k" value={k} min={1} max={5} onChange={setK} />
          <Slider label="Response noise" value={noise} min={0} max={0.3} step={0.01} onChange={setNoise} />
          <button className="btn-primary w-full" onClick={run} disabled={busy}>{busy ? 'Training…' : 'Collect CRPs and train'}</button>
          {result && <Stat label="Accuracy at 3200 CRPs" value={`${(result.acc.at(-1)! * 100).toFixed(1)} %`} tone={result.acc.at(-1)! > 0.9 ? 'bad' : 'good'} sub={result.acc.at(-1)! > 0.9 ? 'PUF is modelled (broken)' : 'linear model fails'} />}
        </div>
        <div className="lab-stage">
          <div className="label">Prediction accuracy on 2000 unseen challenges vs training CRPs</div>
          {result ? (
            <>
              <Chart height={220} yMin={0.4} yMax={1} series={[{ data: result.acc, color: k === 1 ? '#ef4444' : '#f59e0b', width: 2.5 }]} hLines={[{ y: 0.5, color: '#a89078', label: 'random guessing' }]} xLabel={`CRPs: ${result.sizes.join(', ')}`} />
              <div className="mt-2 flex flex-wrap gap-2">{result.sizes.map((s, i) => <span key={s} className="chip">{s}: {(result.acc[i] * 100).toFixed(1)}%</span>)}</div>
            </>
          ) : <div className="grid h-48 place-items-center rounded-xl border border-dashed border-white/10 text-sm text-ink-400">Run the attack to see the learning curve.</div>}
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A15: fuzzy extractor (code-offset, repetition code) */
const binom = (n: number, k: number) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r }
export function FuzzyExtractor() {
  const [rep, setRep] = useState(7)
  const [ber, setBer] = useState(0.08)
  const [keyBits, setKeyBits] = useState(128)
  const [seed, setSeed] = useState(1)
  const [bias, setBias] = useState(0.5)
  const shown = 16
  const sim = useMemo(() => {
    const R = rng(seed)
    const key = Array.from({ length: shown }, () => R.int(2))
    const ref = Array.from({ length: shown * rep }, () => (R.next() < bias ? 1 : 0))
    const helper = ref.map((r, i) => r ^ key[Math.floor(i / rep)])
    const noisy = ref.map((r) => (R.next() < ber ? 1 - r : r))
    const dec = key.map((_, b) => { let s = 0; for (let j = 0; j < rep; j++) s += noisy[b * rep + j] ^ helper[b * rep + j]; return s > rep / 2 ? 1 : 0 })
    return { key, ref, helper, noisy, dec }
  }, [rep, ber, seed, bias])
  const pBit = Array.from({ length: rep - Math.floor(rep / 2) }, (_, i) => i + Math.ceil(rep / 2 + 0.01)).reduce((a, i) => a + binom(rep, i) * ber ** i * (1 - ber) ** (rep - i), 0)
  const pKey = 1 - (1 - pBit) ** keyBits
  const curve = Array.from({ length: 30 }, (_, i) => { const p = i / 100; const pb = Array.from({ length: rep - Math.floor(rep / 2) }, (_, j) => j + Math.ceil(rep / 2 + 0.01)).reduce((a, j) => a + binom(rep, j) * p ** j * (1 - p) ** (rep - j), 0); return Math.log10(Math.max(1e-12, 1 - (1 - pb) ** keyBits)) })
  const hBit = -Math.log2(Math.max(bias, 1 - bias))
  const nBits = keyBits * rep
  const remaining = Math.max(0, nBits * hBit - (nBits - keyBits))
  return (
    <LabShell title="The fuzzy extractor: from a noisy fingerprint to a stable key" tag="Animation A15 · Lab 5.6" book="§5.6"
      intro={<>Enrolment: pick a random key, encode it with a repetition code, and publish helper = R ⊕ C(k). Reconstruction: read a noisy R′, compute R′ ⊕ helper = C(k) ⊕ noise, and majority-decode. Raise the bit error rate and watch decoding fail.</>}
      takeaway={<>Helper data is public and leaks up to n − k bits of min-entropy. With biased PUF bits that leak can exceed what the response contains, leaving <b>zero</b> secret key bits — debias first. Real designs use BCH/Reed–Muller/polar codes (much better rate than repetition) and must integrity-protect the helper data against manipulation attacks.</>}>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Repetition length r" value={rep} min={3} max={15} step={2} onChange={setRep} />
          <Slider label="PUF bit error rate" value={ber} min={0} max={0.3} step={0.005} onChange={setBer} fmt={(v) => `${(v * 100).toFixed(1)} %`} />
          <Slider label="Key length" value={keyBits} min={64} max={256} step={64} onChange={setKeyBits} />
          <Slider label="PUF bit bias P(1)" value={bias} min={0.5} max={0.8} step={0.01} onChange={setBias} />
          <button className="btn-ghost w-full" onClick={() => setSeed(seed + 1)}>New noisy read</button>
        </div>
        <div className="lab-stage space-y-3">
          <div className="overflow-x-auto">
            <table className="font-mono text-[11px]">
              <tbody>
                {(['key', 'ref', 'helper', 'noisy', 'dec'] as const).map((row) => (
                  <tr key={row}>
                    <td className="pr-3 text-ink-400">{{ key: 'k (16 shown)', ref: 'R (enrol)', helper: 'helper (public)', noisy: 'R′ (noisy)', dec: 'decoded k′' }[row]}</td>
                    <td className="flex gap-[2px] py-[2px]">
                      {sim[row].slice(0, row === 'key' || row === 'dec' ? shown : shown * rep).map((b, i) => {
                        const err = row === 'noisy' && b !== sim.ref[i]
                        const bad = row === 'dec' && b !== sim.key[i]
                        const w = row === 'key' || row === 'dec' ? `${rep * 8 + (rep - 1) * 2}px` : '8px'
                        return <span key={i} style={{ width: w }} className={`inline-block h-3 rounded-[2px] ${bad ? 'bg-rose-500' : err ? 'bg-amber-400' : b ? 'bg-indigo-400' : 'bg-ink-700'}`} />
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Bit errors decoded wrong" value={sim.dec.filter((b, i) => b !== sim.key[i]).length + ' / 16'} tone={sim.dec.every((b, i) => b === sim.key[i]) ? 'good' : 'bad'} />
            <Stat label={`P(key fails), ${keyBits}-bit`} value={pKey < 1e-4 ? pKey.toExponential(1) : `${(pKey * 100).toFixed(2)} %`} tone={pKey < 1e-6 ? 'good' : pKey < 1e-3 ? 'warn' : 'bad'} />
            <Stat label="PUF bits needed" value={nBits} />
            <Stat label="Secret bits left (min-entropy)" value={remaining.toFixed(0)} tone={remaining >= keyBits ? 'good' : remaining > 0 ? 'warn' : 'bad'} sub={`${(nBits * hBit).toFixed(0)} − ${nBits - keyBits} leaked`} />
          </div>
          <div className="label">log₁₀ P(key failure) vs bit error rate 0 … 29 %</div>
          <Chart height={150} series={[{ data: curve, color: '#a855f7', width: 2.2 }]} hLines={[{ y: -6, color: '#22c55e', label: '10⁻⁶ target' }]} markers={[{ x: Math.round(ber * 100), color: '#fbbf24' }]} />
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Min-entropy vs Shannon entropy */
export function MinEntropy() {
  const [p, setP] = useState(0.6)
  const [mode, setMode] = useState<'bit' | 'perm'>('bit')
  const [nEl, setNEl] = useState(32)
  const sh = (q: number) => (q <= 0 || q >= 1 ? 0 : -q * Math.log2(q) - (1 - q) * Math.log2(1 - q))
  const mn = (q: number) => -Math.log2(Math.max(q, 1 - q))
  const xs = Array.from({ length: 51 }, (_, i) => 0.5 + i / 100)
  let lf = 0
  for (let i = 2; i <= nEl; i++) lf += Math.log2(i)
  return (
    <LabShell title="Counting what an attacker cannot guess: min-entropy" book="§5.1 · CYU 5.4"
      intro={<>Shannon entropy measures the average surprise; an attacker makes their <i>best</i> guess. Min-entropy H∞ = −log₂ max P(x) is the security-relevant measure, and it is always ≤ Shannon entropy.</>}
      takeaway={<>A PUF bit with P(1) = 0.6 has 0.971 bits of Shannon entropy but only 0.737 bits of min-entropy. Count min-entropy; Shannon entropy and uniqueness both flatter a PUF (the chapter’s first “sentence to keep”).</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Segmented value={mode} onChange={setMode} options={[{ value: 'bit', label: 'Biased bit' }, { value: 'perm', label: 'RO ordering' }]} />
          {mode === 'bit' ? (<>
            <Slider label="P(1)" value={p} min={0.5} max={1} step={0.01} onChange={setP} />
            <Stat label="Shannon H" value={sh(p).toFixed(3) + ' bit'} />
            <Stat label="Min-entropy H∞" value={mn(p).toFixed(3) + ' bit'} tone="warn" />
            <Stat label="Bits for 128-bit key (no correlation)" value={Math.ceil(128 / Math.max(1e-9, mn(p)))} />
          </>) : (<>
            <Slider label="Ring oscillators compared" value={nEl} min={2} max={128} onChange={setNEl} />
            <Stat label="Max entropy log₂(n!)" value={lf.toFixed(1) + ' bits'} sub={`n = ${nEl}`} />
            <Stat label="Independent disjoint-pair bits" value={Math.floor(nEl / 2)} sub="safe to use without correlation" />
          </>)}
        </div>
        <div className="lab-stage">
          <div className="label">Entropy of a biased bit vs P(1) = 0.5 … 1 — Shannon (indigo) vs min-entropy (amber)</div>
          <Chart height={220} yMin={0} yMax={1} series={[{ data: xs.map(sh), color: '#818cf8', width: 2.4 }, { data: xs.map(mn), color: '#fbbf24', width: 2.4 }]} markers={mode === 'bit' ? [{ x: Math.round((p - 0.5) * 100), color: '#ef4444', label: `P=${p}` }] : []} />
          <p className="mt-2 text-sm text-ink-400">Reading the curve: at <Mono>P(1)=0.9</Mono> Shannon still claims 0.47 bit, but an attacker guessing “1” is right 90 % of the time: H∞ = 0.15 bit.</p>
        </div>
      </div>
    </LabShell>
  )
}

