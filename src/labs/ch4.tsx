import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Actor, Chart, LabShell, Segmented, Slider, Stat, Toggle } from '../components/ui'
import { gcd, histogram, modinv, modpow, rng } from '../lib/hw'

/* ------------------------------------------------------------------ A12: Paillier additive HE */
const randCoprime = (n: bigint) => {
  for (;;) {
    const r = BigInt(Math.floor(Math.random() * Number(n - 2n))) + 1n
    if (gcd(r, n) === 1n) return r
  }
}
export function Paillier() {
  const [p, setP] = useState(293), [q, setQ] = useState(433)
  const [m1, setM1] = useState(24), [m2, setM2] = useState(17), [k, setK] = useState(3)
  const [nonce, setNonce] = useState(0)
  const n = BigInt(p) * BigInt(q), n2 = n * n, g = n + 1n
  const lambda = ((BigInt(p) - 1n) * (BigInt(q) - 1n)) / gcd(BigInt(p) - 1n, BigInt(q) - 1n)
  const L = (x: bigint) => (x - 1n) / n
  const mu = modinv(L(modpow(g, lambda, n2)), n)
  const E = (m: bigint, r: bigint) => (modpow(g, m, n2) * modpow(r, n, n2)) % n2
  const D = (c: bigint) => (L(modpow(c, lambda, n2)) * mu) % n
  const { c1, c2 } = useMemo(() => ({ c1: E(BigInt(m1), randCoprime(n)), c2: E(BigInt(m2), randCoprime(n)) }), [m1, m2, p, q, nonce])
  const cSum = (c1 * c2) % n2
  const cScaled = modpow(c1, BigInt(k), n2)
  const short = (x: bigint) => { const s = x.toString(); return s.length > 18 ? s.slice(0, 8) + '…' + s.slice(-6) : s }
  return (
    <LabShell title="Computing on encrypted data: Paillier, an additive homomorphism" tag="Animation A12 · Lab 4.1" book="§4.2"
      intro={<>The server never sees m₁ or m₂, yet multiplying the two ciphertexts adds the plaintexts, and raising a ciphertext to k multiplies its plaintext by k. Encryption is randomised: press “re-encrypt” and the ciphertexts change while their sum still decrypts correctly.</>}
      takeaway={<>Paillier is <i>partially</i> homomorphic (additions only) — enough for private aggregation of sensor readings or votes. FHE (BFV/CKKS/TFHE) supports both + and ×, at 10³–10⁶× the cost; that cost is why FHE accelerators are an active hardware research area (§4.2).</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <div className="flex gap-2"><input className="input font-mono" type="number" value={p} onChange={(e) => setP(+e.target.value)} /><input className="input font-mono" type="number" value={q} onChange={(e) => setQ(+e.target.value)} /></div>
          <Slider label="m₁ (Alice’s reading)" value={m1} min={0} max={500} onChange={setM1} />
          <Slider label="m₂ (Bob’s reading)" value={m2} min={0} max={500} onChange={setM2} />
          <Slider label="scalar k" value={k} min={0} max={20} onChange={setK} />
          <button className="btn-ghost w-full" onClick={() => setNonce(nonce + 1)}>Re-encrypt with fresh randomness</button>
        </div>
        <div className="lab-stage space-y-2 font-mono text-sm">
          <div className="text-ink-400">n = p·q = {n.toString()}, g = n+1</div>
          <motion.div key={'c1' + c1} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }}>E(m₁) = <span className="text-conf">{short(c1)}</span></motion.div>
          <motion.div key={'c2' + c2} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }}>E(m₂) = <span className="text-conf">{short(c2)}</span></motion.div>
          <div className="rounded-xl border border-white/[.06] p-3">
            <div className="text-xs uppercase tracking-wider text-ink-400">Server (no key) computes</div>
            <div>E(m₁)·E(m₂) mod n² = <span className="text-priv">{short(cSum)}</span></div>
            <div>E(m₁)^k mod n² = <span className="text-priv">{short(cScaled)}</span></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="D(E(m₁)·E(m₂))" value={D(cSum).toString()} sub={`m₁+m₂ = ${m1 + m2}`} tone={D(cSum) === BigInt(m1 + m2) ? 'good' : 'bad'} />
            <Stat label="D(E(m₁)^k)" value={D(cScaled).toString()} sub={`k·m₁ = ${k * m1}`} tone={D(cScaled) === BigInt(k * m1) ? 'good' : 'bad'} />
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A13: Schnorr identification (ZK) and how to cheat it */
// group: p = 2q+1 safe prime, g generates the order-q subgroup
const ZP = 2039n, ZQ = 1019n, ZG = 4n
export function SchnorrZk() {
  const [x, setX] = useState(777) // prover's secret
  const y = modpow(ZG, BigInt(x), ZP)
  const [cheat, setCheat] = useState(false)
  const [cBits, setCBits] = useState(1)
  const [rounds, setRounds] = useState(10)
  const [log, setLog] = useState<{ t: bigint; c: bigint; s: bigint; ok: boolean }[]>([])
  const [reuse, setReuse] = useState(false)
  const R = useMemo(() => rng(Date.now() % 100000), [])
  const C = 2 ** cBits
  const runRound = (fixedR?: bigint) => {
    const c = BigInt(R.int(C))
    if (!cheat) {
      const r = fixedR ?? BigInt(1 + R.int(Number(ZQ) - 1))
      const t = modpow(ZG, r, ZP)
      const s = (r + c * BigInt(x)) % ZQ
      return { t, c, s, ok: modpow(ZG, s, ZP) === (t * modpow(y, c, ZP)) % ZP }
    }
    // cheater guesses c' in advance and picks s at random, t = g^s · y^(−c')
    const cg = BigInt(R.int(C))
    const s = BigInt(R.int(Number(ZQ)))
    const t = (modpow(ZG, s, ZP) * modinv(modpow(y, cg, ZP), ZP)) % ZP
    return { t, c, s, ok: modpow(ZG, s, ZP) === (t * modpow(y, c, ZP)) % ZP }
  }
  const go = () => setLog(Array.from({ length: rounds }, () => runRound()))
  const allOk = log.length > 0 && log.every((l) => l.ok)
  // extractor: same r used with two different challenges
  const ext = useMemo(() => {
    if (!reuse) return null
    const r = 321n
    const c1 = 3n, c2 = 7n
    const s1 = (r + c1 * BigInt(x)) % ZQ, s2 = (r + c2 * BigInt(x)) % ZQ
    const xr = (((s1 - s2) % ZQ + ZQ) * modinv(((c1 - c2) % ZQ + ZQ) % ZQ, ZQ)) % ZQ
    return { c1, c2, s1, s2, xr }
  }, [reuse, x])
  return (
    <LabShell title="Proving without revealing: Schnorr identification" tag="Animation A13 · Lab 4.3 / 4.6" book="§4.4"
      intro={<>Alice proves she knows x with y = gˣ mod p, without revealing x. Commit t = gʳ, Bob challenges c, Alice answers s = r + c·x mod q, Bob checks gˢ = t·yᶜ. A cheater without x must guess c in advance; each round catches her with probability 1 − 1/|C|.</>}
      takeaway={<>Completeness, soundness (cheating succeeds with (1/|C|)^rounds), zero knowledge (transcripts can be simulated without x). Reusing r is fatal: two answers to two challenges give x = (s₁−s₂)/(c₁−c₂) — the same bug that broke the PS3’s ECDSA. In hardware, r must come from a healthy TRNG.</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Alice’s secret x" value={x} min={1} max={1018} onChange={setX} />
          <div className="font-mono text-xs text-ink-400">p = {ZP.toString()}, q = {ZQ.toString()}, g = {ZG.toString()}, y = gˣ = {y.toString()}</div>
          <Slider label="Challenge bits (|C| = 2^b)" value={cBits} min={1} max={10} onChange={setCBits} />
          <Slider label="Rounds" value={rounds} min={1} max={40} onChange={setRounds} />
          <Toggle label="Prover does NOT know x (cheater)" checked={cheat} onChange={setCheat} color="#ef4444" />
          <button className="btn-primary w-full" onClick={go}>Run protocol</button>
          <Stat label="Cheater success probability" value={`(1/${C})^${rounds} = ${(C ** -rounds).toExponential(2)}`} />
        </div>
        <div className="lab-stage">
          <div className="flex items-center justify-around rounded-2xl border border-white/[.06] bg-ink-950/60 py-4">
            <Actor id={cheat ? 'mallory' : 'alice'} label={cheat ? 'claims to be Alice' : 'prover'} />
            <div className="text-center font-mono text-xs text-ink-400">t →<br />← c<br />s →</div>
            <Actor id="bob" label="verifier" />
          </div>
          <div className="mt-3 max-h-56 overflow-auto rounded-xl border border-white/[.06]">
            <table className="w-full text-left font-mono text-xs">
              <thead className="sticky top-0 bg-ink-900 text-ink-400"><tr><th className="p-2">#</th><th>t</th><th>c</th><th>s</th><th>check</th></tr></thead>
              <tbody>{log.map((l, i) => <tr key={i} className="border-t border-white/[.04]"><td className="p-2">{i + 1}</td><td>{l.t.toString()}</td><td>{l.c.toString()}</td><td>{l.s.toString()}</td><td className={l.ok ? 'text-emerald-300' : 'text-rose-300'}>{l.ok ? '✓' : '✗ caught'}</td></tr>)}</tbody>
            </table>
          </div>
          {log.length > 0 && <div className={`mt-2 text-sm font-semibold ${allOk ? (cheat ? 'text-rose-300' : 'text-emerald-300') : 'text-emerald-300'}`}>{allOk ? (cheat ? 'Cheater got lucky in every round — increase rounds or challenge size.' : 'Bob accepts: Alice knows x.') : 'Bob rejects: the prover was caught.'}</div>}
          <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-sm">
            <Toggle label="Nonce reuse: Alice answers two challenges with the same r" checked={reuse} onChange={setReuse} color="#ef4444" />
            {ext && <div className="mt-2 font-mono text-xs">s₁={ext.s1.toString()} (c₁=3), s₂={ext.s2.toString()} (c₂=7) ⇒ x = (s₁−s₂)/(c₁−c₂) mod q = <span className="text-rose-300">{ext.xr.toString()}</span> {ext.xr === BigInt(x) ? '— secret extracted!' : ''}</div>}
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ MPC: additive secret sharing */
export function SecretSharingMpc() {
  const [vals, setVals] = useState([5200, 6100, 4800])
  const [seed, setSeed] = useState(1)
  const [collude, setCollude] = useState(1)
  const M = 1_000_000
  const shares = useMemo(() => {
    const R = rng(seed)
    return vals.map((v) => { const a = R.int(M), b = R.int(M); return [a, b, (((v - a - b) % M) + M) % M] })
  }, [vals, seed])
  const partySums = [0, 1, 2].map((j) => shares.reduce((a, s) => (a + s[j]) % M, 0))
  const total = partySums.reduce((a, b) => (a + b) % M, 0)
  const names = ['Alice', 'Bob', 'Carol']
  return (
    <LabShell title="Multiparty computation: the average salary nobody reveals" tag="Lab 4.2" book="§4.3"
      intro={<>Each party splits its private value into three random shares modulo M that sum to the value, keeping one and sending one to each other party. Each party adds the shares it holds; publishing only those sums reveals the total, and nothing else.</>}
      takeaway={<>Any single share (or any n−1 shares) is uniformly random: perfect privacy against up to n−1 colluding parties for addition. Multiplication needs interaction (Beaver triples, Lab 4.2). In hardware, threshold implementations use the same idea against side channels — masking is MPC between wires.</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          {vals.map((v, i) => <Slider key={i} label={`${names[i]}’s salary (private)`} value={v} min={1000} max={20000} step={100} onChange={(x) => setVals(vals.map((y, j) => (j === i ? x : y)))} />)}
          <button className="btn-ghost w-full" onClick={() => setSeed(seed + 1)}>Fresh random shares</button>
          <Slider label="Colluding parties" value={collude} min={1} max={3} onChange={setCollude} />
        </div>
        <div className="lab-stage">
          <table className="w-full text-center font-mono text-xs">
            <thead className="text-ink-400"><tr><th className="p-2 text-left">value owner \ share held by</th>{names.map((n, j) => <th key={n} className={j < collude ? 'text-rose-300' : ''}>{n}</th>)}</tr></thead>
            <tbody>
              {shares.map((s, i) => (
                <tr key={i} className="border-t border-white/[.05]">
                  <td className="p-2 text-left">{names[i]} <span className="text-ink-500">({i < collude ? vals[i] : '???'})</span></td>
                  {s.map((x, j) => <td key={j} className={j < collude ? 'bg-rose-500/10' : ''}>{x}</td>)}
                </tr>
              ))}
              <tr className="border-t border-white/20 font-semibold"><td className="p-2 text-left">published partial sums</td>{partySums.map((x, j) => <td key={j} className="text-priv">{x}</td>)}</tr>
            </tbody>
          </table>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Stat label="Reconstructed total" value={total} tone="good" sub={`true total ${vals.reduce((a, b) => a + b, 0)}`} />
            <Stat label="Average" value={(total / 3).toFixed(0)} tone="good" />
          </div>
          <div className={`mt-3 rounded-xl border p-3 text-sm ${collude >= 3 ? 'border-rose-400/30 bg-rose-500/10' : collude === 2 ? 'border-amber-400/30 bg-amber-400/5' : 'border-white/10'}`}>
            {collude === 1 && 'One curious party sees only uniformly random shares of the others: it learns nothing beyond the total.'}
            {collude === 2 && 'Two colluders know their own salaries and the total, so they learn the third one — but that follows from the output itself, not from the protocol.'}
            {collude === 3 && 'Everyone colludes: there is nothing left to protect.'}
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Differential privacy: differencing attack + Laplace */
const laplace = (R: ReturnType<typeof rng>, b: number) => { const u = R.next() - 0.5; return -b * Math.sign(u) * Math.log(1 - 2 * Math.abs(u)) }
export function DiffPrivacy() {
  const [eps, setEps] = useState(0.5)
  const [queries, setQueries] = useState(1)
  const [mode, setMode] = useState<'raw' | 'dp'>('raw')
  // dataset: smart-meter households, count of "home during the day"; target is Alice (1)
  const N = 100, others = 37, alice = 1
  const samples = useMemo(() => {
    const R = rng(Math.round(eps * 1000) + queries)
    const withA: number[] = [], without: number[] = []
    for (let i = 0; i < 4000; i++) {
      const b = (1 / eps) * queries // sequential composition: each of q queries spends eps/q -> noise scale q/eps
      withA.push(others + alice + laplace(R, b))
      without.push(others + laplace(R, b))
    }
    return { withA, without }
  }, [eps, queries])
  const lo = others - 15, hi = others + 16
  const h1 = histogram(samples.withA, 31, lo, hi), h0 = histogram(samples.without, 31, lo, hi)
  const guessAcc = samples.withA.filter((v, i) => v - samples.without[i] > 0).length / samples.withA.length
  const bound = Math.exp(eps / queries) / (1 + Math.exp(eps / queries))
  return (
    <LabShell title="Differential privacy: the differencing attack and the Laplace mechanism" tag="Lab 4.4" book="§4.5"
      intro={<>A utility publishes “how many of {N} households were home today”. Querying the count with and without Alice reveals her exactly — even though no record is published. Adding Laplace noise of scale Δ/ε makes the two worlds statistically close.</>}
      takeaway={<>ε bounds how much any one person changes the output distribution: e^ε. Every query spends budget (sequential composition), so a fixed total ε means more noise per answer. Local DP on the device (e.g. a smart meter) avoids trusting the server but costs much more noise.</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Segmented value={mode} onChange={setMode} options={[{ value: 'raw', label: 'Exact answers' }, { value: 'dp', label: 'Laplace noise' }]} />
          {mode === 'dp' && (<>
            <Slider label="Total privacy budget ε" value={eps} min={0.05} max={5} step={0.05} onChange={setEps} />
            <Slider label="Queries sharing the budget" value={queries} min={1} max={10} onChange={setQueries} />
          </>)}
        </div>
        <div className="lab-stage">
          {mode === 'raw' ? (
            <div className="space-y-2 font-mono text-sm">
              <div>count(all {N} households) = {others + alice}</div>
              <div>count(all except Alice) = {others}</div>
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 font-sans">Difference = 1 ⇒ <b>Alice was home.</b> Aggregation alone is not privacy.</div>
            </div>
          ) : (
            <>
              <div className="label">Output distribution: world with Alice (blue) vs without (amber)</div>
              <Chart height={180} series={[{ data: h1, color: '#3b82f6', width: 2 }, { data: h0, color: '#f59e0b', width: 2 }]} xLabel={`noisy count ${lo} … ${hi}`} />
              <div className="mt-2 grid grid-cols-3 gap-2">
                <Stat label="Noise scale b" value={(queries / eps).toFixed(2)} />
                <Stat label="Attacker accuracy" value={`${(guessAcc * 100).toFixed(1)} %`} tone={guessAcc < 0.65 ? 'good' : 'bad'} sub="guess from 1 differencing pair" />
                <Stat label="DP bound" value={`≤ ${(bound * 100).toFixed(1)} %`} sub="e^ε/(1+e^ε) per query" />
              </div>
            </>
          )}
        </div>
      </div>
    </LabShell>
  )
}
