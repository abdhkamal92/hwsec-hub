import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Chart, LabShell, Mono, Segmented, Slider, Stat } from '../components/ui'
import { rng } from '../lib/hw'

import { mod, mpow, nttMulNegacyclic, nttStages, schoolbookNegacyclic } from '../lib/pqc'

/* ------------------------------------------------------------------ A21: NTT as a cascade of butterflies */
export function NttButterfly() {
  const q = 17, psi = 3, w = 9 // ψ has order 16 mod 17, ω = ψ²
  const [a, setA] = useState([1, 2, 3, 4, 0, 0, 0, 0])
  const [b, setB] = useState([5, 6, 0, 0, 0, 0, 0, 1])
  const [stage, setStage] = useState(3)
  const [big, setBig] = useState<{ ok: boolean; msNtt: number; msSb: number } | null>(null)
  const pa = a.map((v, i) => (v * mpow(psi, i, q)) % q)
  const stages = useMemo(() => nttStages(pa, w, q), [a])
  const prod = useMemo(() => nttMulNegacyclic(a, b, psi, q), [a, b])
  const sb = useMemo(() => schoolbookNegacyclic(a, b, q), [a, b])
  const agree = prod.c.every((v, i) => v === sb[i])
  const runBig = () => {
    // full-size check with Kyber round-1 parameters: q = 7681 ≡ 1 (mod 512), n = 256 (complete negacyclic NTT)
    const Q = 7681, N = 256
    let g = 2
    for (; g < Q; g++) if ([2, 3, 5].every((f) => mpow(g, (Q - 1) / f, Q) !== 1)) break
    const PSI = mpow(g, (Q - 1) / (2 * N), Q)
    const R = rng(9)
    const A = Array.from({ length: N }, () => R.int(Q)), B = Array.from({ length: N }, () => R.int(Q))
    let t = performance.now(); const c1 = nttMulNegacyclic(A, B, PSI, Q).c; const msNtt = performance.now() - t
    t = performance.now(); const c2 = schoolbookNegacyclic(A, B, Q); const msSb = performance.now() - t
    setBig({ ok: c1.every((v, i) => v === c2[i]), msNtt, msSb })
  }
  const W = 560, H = 260, colX = (s: number) => 40 + s * ((W - 80) / 3), rowY = (i: number) => 20 + i * ((H - 40) / 7)
  return (
    <LabShell title="The NTT as a cascade of butterflies" tag="Animation A21 · Lab 8.1" book="§8.4"
      intro={<>Polynomial multiplication in ℤ_q[x]/(xⁿ+1) is the inner loop of ML-KEM and ML-DSA. The number-theoretic transform turns it into pointwise products: O(n log n) instead of O(n²). Here: n = 8, q = 17, ψ = 3 (a primitive 16th root of unity), ω = ψ² = 9. Edit the coefficients and step through the butterfly stages.</>}
      takeaway={<>Each butterfly is one modular multiply and one add/subtract — the datapath of every PQC accelerator. ML-KEM uses q = 3329, which supports only a 128-point “incomplete” NTT (pairs of coefficients stay as degree-1 polynomials); the full-size check below uses q = 7681, where a complete 256-point negacyclic NTT exists. The twiddle factors and memory access pattern are also what side-channel attacks on NTTs target (§8.6).</>}>
      <div className="grid gap-4 lg:grid-cols-[250px_1fr]">
        <div className="space-y-3">
          {[['a(x)', a, setA], ['b(x)', b, setB]].map(([lbl, arr, set]) => (
            <div key={lbl as string}>
              <div className="label">{lbl as string} coefficients (mod 17)</div>
              <div className="grid grid-cols-8 gap-1">{(arr as number[]).map((v, i) => <input key={i} className="input px-0 text-center font-mono" value={v} onChange={(e) => (set as (x: number[]) => void)((arr as number[]).map((y, j) => (j === i ? mod(Number(e.target.value) || 0, q) : y)))} />)}</div>
            </div>
          ))}
          <Slider label="Show up to stage" value={stage} min={0} max={3} onChange={setStage} />
          <Stat label="NTT product = schoolbook?" value={agree ? 'identical ✓' : 'mismatch'} tone={agree ? 'good' : 'bad'} />
          <button className="btn-ghost w-full" onClick={runBig}>Full-size check: n = 256, q = 7681</button>
          {big && <div className="text-xs text-ink-300">{big.ok ? '✓ all 256 coefficients agree' : '✗ mismatch'} · NTT {big.msNtt.toFixed(1)} ms vs schoolbook {big.msSb.toFixed(1)} ms</div>}
        </div>
        <div className="lab-stage">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-2xl border border-white/[.06] bg-ink-950/60">
            {stages.slice(1, stage + 1).map((st, s) => st.pairs.map(([i, j, tw], k) => (
              <g key={s + '-' + k}>
                <motion.line initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} x1={colX(s)} y1={rowY(i)} x2={colX(s + 1)} y2={rowY(i)} stroke="#6366f1" strokeWidth={1.4} />
                <motion.line initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} x1={colX(s)} y1={rowY(j)} x2={colX(s + 1)} y2={rowY(i)} stroke="#6366f188" strokeWidth={1.2} />
                <motion.line initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} x1={colX(s)} y1={rowY(i)} x2={colX(s + 1)} y2={rowY(j)} stroke="#14b8a688" strokeWidth={1.2} />
                <motion.line initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} x1={colX(s)} y1={rowY(j)} x2={colX(s + 1)} y2={rowY(j)} stroke="#14b8a6" strokeWidth={1.4} />
                {tw !== 1 && <text x={(colX(s) + colX(s + 1)) / 2} y={rowY(j) - 3} fontSize="9" fill="#fbbf24" textAnchor="middle">×{tw}</text>}
              </g>
            )))}
            {stages.slice(0, stage + 1).map((st, s) => st.vals.map((v, i) => (
              <g key={s + 'n' + i}>
                <circle cx={colX(s)} cy={rowY(i)} r={11} fill="#241b14" stroke={s === stage ? '#fbbf24' : '#6b5642'} />
                <text x={colX(s)} y={rowY(i) + 4} fontSize="10" textAnchor="middle" fill="#eef0fa" fontFamily="monospace">{v}</text>
              </g>
            )))}
          </svg>
          <div className="mt-3 grid gap-1 font-mono text-xs">
            <div><span className="text-ink-400">NTT(a·ψⁱ) =</span> [{prod.A.join(', ')}]</div>
            <div><span className="text-ink-400">NTT(b·ψⁱ) =</span> [{prod.B.join(', ')}]</div>
            <div><span className="text-ink-400">pointwise  =</span> [{prod.C.join(', ')}]</div>
            <div><span className="text-ink-400">a·b mod (x⁸+1) =</span> <span className="text-emerald-300">[{prod.c.join(', ')}]</span></div>
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Lab 8.2: Barrett and Montgomery, tested on every input */
export function BarrettMontgomery() {
  const q = 3329
  const [a, setA] = useState(1234567)
  const [mode, setMode] = useState<'barrett' | 'mont'>('barrett')
  const [test, setTest] = useState<string | null>(null)
  const k = 24, m = Math.floor(2 ** k / q)
  const R = 65536, qinv = (() => { let x = 1; for (let i = 0; i < 5; i++) x = mod(x * (2 - q * x), R); return x })(), qneg = mod(-qinv, R)
  const barrett = (x: number) => { const t = Math.floor((x * m) / 2 ** k); let r = x - t * q, c = 0; while (r >= q) { r -= q; c++ } return { t, r, c } }
  const mont = (x: number) => { const mm = mod((x % R) * qneg, R); let t = (x + mm * q) / R, c = 0; if (t >= q) { t -= q; c++ } return { mm, t, c } }
  const B = barrett(a), M = mont(a)
  const Rinv = mpow(R % q, q - 2, q)
  const runTest = () => {
    const t0 = performance.now()
    let bad = 0, maxC = 0
    for (let x = 0; x < q * q; x++) {
      if (mode === 'barrett') { const r = barrett(x); if (r.r !== x % q) bad++; if (r.c > maxC) maxC = r.c }
      else { const r = mont(x); if (r.t !== (x % q) * Rinv % q) bad++; if (r.c > maxC) maxC = r.c }
    }
    setTest(`${(q * q).toLocaleString()} inputs in ${(performance.now() - t0).toFixed(0)} ms: ${bad} errors, at most ${maxC} final subtraction${maxC === 1 ? '' : 's'}.`)
  }
  return (
    <LabShell title="Reduction without division: Barrett and Montgomery" tag="Lab 8.2" book="§8.5"
      intro={<>Hardware avoids dividers. Barrett replaces “mod q” by a multiply with a precomputed m = ⌊2ᵏ/q⌋ and a shift; Montgomery works in a scaled domain where reduction is a multiply, an add and a shift by R = 2¹⁶. Both are checked exhaustively for every product of two residues mod q = 3329.</>}
      takeaway={<>Exhaustive testing is feasible here (11 million inputs) and is the right standard for arithmetic blocks: the book’s lab does the same. The final conditional subtraction must be constant-time in hardware and software — a data-dependent branch there is a timing leak.</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Segmented value={mode} onChange={(v) => { setMode(v); setTest(null) }} options={[{ value: 'barrett', label: 'Barrett' }, { value: 'mont', label: 'Montgomery' }]} />
          <Slider label="Input a (< q²)" value={a} min={0} max={q * q - 1} onChange={setA} />
          <button className="btn-primary w-full" onClick={runTest}>Test on all {(q * q).toLocaleString()} inputs</button>
          {test && <div className="text-sm text-emerald-300">{test}</div>}
        </div>
        <div className="lab-stage space-y-1.5 font-mono text-sm">
          {mode === 'barrett' ? (<>
            <div className="text-ink-400">q = 3329, k = {k}, m = ⌊2^{k}/q⌋ = {m}</div>
            <div>t = ⌊a·m / 2^{k}⌋ = ⌊{a}·{m} / {2 ** k}⌋ = <span className="text-indigo-300">{B.t}</span></div>
            <div>r = a − t·q = {a} − {B.t}·{q} = <span className="text-indigo-300">{B.r + B.c * q}</span></div>
            <div>{B.c ? `r ≥ q → subtract q (${B.c}×)` : 'r < q, no correction'} ⇒ <span className="text-emerald-300">{B.r}</span></div>
            <div className="text-ink-400">check: a mod q = {a % q} {B.r === a % q ? '✓' : '✗'}</div>
          </>) : (<>
            <div className="text-ink-400">R = 2¹⁶, q′ = −q⁻¹ mod R = {qneg}</div>
            <div>m = (a mod R)·q′ mod R = <span className="text-indigo-300">{M.mm}</span></div>
            <div>t = (a + m·q) / R = <span className="text-indigo-300">{M.t + M.c * q}</span> (exact division)</div>
            <div>{M.c ? 't ≥ q → subtract q' : 't < q'} ⇒ <span className="text-emerald-300">{M.t}</span> = a·R⁻¹ mod q</div>
            <div className="text-ink-400">check: a·R⁻¹ mod q = {(a % q) * Rinv % q} {M.t === (a % q) * Rinv % q ? '✓' : '✗'}</div>
          </>)}
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ LWE by hand (Lab 4.5) */
export function LweToy() {
  const [sigma, setSigma] = useState(1.5)
  const [rows, setRows] = useState(32)
  const [bit, setBit] = useState(1)
  const n = 16, q = 257
  const sim = useMemo(() => {
    const R = rng(77)
    const s = Array.from({ length: n }, () => R.int(q))
    const A = Array.from({ length: rows }, () => Array.from({ length: n }, () => R.int(q)))
    const e = A.map(() => Math.round(R.gauss() * sigma))
    const b = A.map((row, i) => mod(row.reduce((acc, v, j) => acc + v * s[j], 0) + e[i], q))
    const enc = (m: number, R2: ReturnType<typeof rng>) => {
      const sub = A.map(() => R2.int(2))
      const u = Array.from({ length: n }, (_, j) => mod(A.reduce((acc, row, i) => acc + sub[i] * row[j], 0), q))
      const v = mod(b.reduce((acc, bi, i) => acc + sub[i] * bi, 0) + m * Math.floor(q / 2), q)
      return { u, v }
    }
    const dec = (c: { u: number[]; v: number }) => { const d = mod(c.v - c.u.reduce((acc, x, j) => acc + x * s[j], 0), q); return { d, m: d > q / 4 && d < (3 * q) / 4 ? 1 : 0 } }
    const R2 = rng(5)
    const one = enc(bit, R2), od = dec(one)
    let fails = 0
    for (let t = 0; t < 1000; t++) { const m = t & 1; if (dec(enc(m, R2)).m !== m) fails++ }
    return { one, od, fails }
  }, [sigma, rows, bit])
  const curve = useMemo(() => Array.from({ length: 20 }, (_, i) => {
    const sg = 0.5 + i * 0.5, R = rng(i)
    // failure when |Σ e_i over random subset| > q/4; estimate by sampling the error sum
    let f = 0
    for (let t = 0; t < 600; t++) { let s = 0; for (let r = 0; r < rows; r++) if (R.int(2)) s += Math.round(R.gauss() * sg); if (Math.abs(s) > q / 4) f++ }
    return f / 600
  }), [rows])
  return (
    <LabShell title="LWE by hand: hiding a bit in noise" tag="Lab 4.5" book="§8.3"
      intro={<>Regev encryption, the ancestor of ML-KEM. Public key: a random matrix A and b = A·s + e with small noise e. To encrypt a bit, sum a random subset of rows and add ⌊q/2⌋ for a 1. Decryption removes ⟨u, s⟩ and checks whether the remainder is near 0 or near q/2. More noise = more security, but also more decryption failures.</>}
      takeaway={<>The noise is the security and the failure mode at once. ML-KEM picks q = 3329, small centred-binomial noise and compression so the failure probability is below 2⁻¹³⁸, and uses module structure (k×k blocks of polynomials) so keys stay around a kilobyte instead of megabytes.</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Noise σ" value={sigma} min={0} max={10} step={0.25} onChange={setSigma} />
          <Slider label="Rows m in public key" value={rows} min={8} max={128} step={8} onChange={setRows} />
          <Segmented value={String(bit) as '0' | '1'} onChange={(v) => setBit(Number(v))} options={[{ value: '0', label: 'encrypt 0' }, { value: '1', label: 'encrypt 1' }]} />
          <Stat label="Decryption failures" value={`${sim.fails} / 1000`} tone={sim.fails === 0 ? 'good' : sim.fails < 20 ? 'warn' : 'bad'} />
        </div>
        <div className="lab-stage">
          <div className="font-mono text-xs text-ink-400">n = {n}, q = {q} · ciphertext v = {sim.one.v}, u = [{sim.one.u.slice(0, 6).join(', ')}, …]</div>
          <div className="relative mt-3 h-10 rounded-full bg-gradient-to-r from-indigo-500/30 via-rose-500/30 to-indigo-500/30">
            <div className="absolute inset-y-0 left-1/4 w-px bg-white/30" /><div className="absolute inset-y-0 left-3/4 w-px bg-white/30" />
            <motion.div animate={{ left: `${(sim.od.d / q) * 100}%` }} className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber-400" />
            <span className="absolute -bottom-5 left-0 text-[10px] text-ink-400">0 → “0”</span><span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-ink-400">q/2 → “1”</span><span className="absolute -bottom-5 right-0 text-[10px] text-ink-400">q</span>
          </div>
          <div className="mt-7 text-sm">v − ⟨u,s⟩ mod q = <Mono>{sim.od.d}</Mono> → decrypts to <b className={sim.od.m === bit ? 'text-emerald-300' : 'text-rose-300'}>{sim.od.m}</b></div>
          <div className="label mt-4">Failure rate vs σ = 0.5 … 10</div>
          <Chart height={140} yMin={0} yMax={0.5} series={[{ data: curve, color: '#ef4444', width: 2 }]} markers={[{ x: Math.round((sigma - 0.5) / 0.5), color: '#fbbf24' }]} />
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Key and signature sizes, classical vs PQC */
// Sizes in bytes from FIPS 203/204/205 and common encodings (RSA modulus, raw P-256 point/signature).
const SIZES = [
  { name: 'RSA-2048', kind: 'both', pk: 256, out: 256, pq: false, note: 'pk = modulus; out = ciphertext or signature' },
  { name: 'ECDH/ECDSA P-256', kind: 'both', pk: 64, out: 64, pq: false, note: 'raw uncompressed point / (r,s)' },
  { name: 'X25519', kind: 'kem', pk: 32, out: 32, pq: false, note: 'share' },
  { name: 'ML-KEM-512', kind: 'kem', pk: 800, out: 768, pq: true, note: 'FIPS 203, cat. 1' },
  { name: 'ML-KEM-768', kind: 'kem', pk: 1184, out: 1088, pq: true, note: 'FIPS 203, cat. 3' },
  { name: 'ML-KEM-1024', kind: 'kem', pk: 1568, out: 1568, pq: true, note: 'FIPS 203, cat. 5' },
  { name: 'ML-DSA-44', kind: 'sig', pk: 1312, out: 2420, pq: true, note: 'FIPS 204, cat. 2' },
  { name: 'ML-DSA-65', kind: 'sig', pk: 1952, out: 3309, pq: true, note: 'FIPS 204, cat. 3' },
  { name: 'ML-DSA-87', kind: 'sig', pk: 2592, out: 4627, pq: true, note: 'FIPS 204, cat. 5' },
  { name: 'SLH-DSA-128s', kind: 'sig', pk: 32, out: 7856, pq: true, note: 'FIPS 205, small/slow' },
  { name: 'SLH-DSA-128f', kind: 'sig', pk: 32, out: 17088, pq: true, note: 'FIPS 205, fast' },
]
export function PqcSizes() {
  const [kind, setKind] = useState<'kem' | 'sig'>('kem')
  const rowsF = SIZES.filter((s) => s.kind === kind || s.kind === 'both')
  const max = Math.max(...rowsF.flatMap((r) => [r.pk, r.out]))
  const L = (v: number) => `${(Math.log10(v) / Math.log10(max)) * 100}%`
  return (
    <LabShell title="What post-quantum costs in bytes" book="§8.2 · §4.7"
      intro={<>Public-key and ciphertext/signature sizes on a log scale. For a constrained IoT link (LoRaWAN payloads are tens to a couple of hundred bytes) these numbers decide the protocol, the RAM and the flash budget.</>}
      takeaway={<>ML-KEM keys are ~1 KB, ML-DSA signatures 2.4–4.6 KB, SLH-DSA signatures 8–17 KB with tiny keys. Hash-based stateful schemes (LMS/XMSS) suit secure boot, where the verifier is fixed and signing is rare. Hybrid (classical + PQ) deployments add both sizes.</>}>
      <Segmented value={kind} onChange={setKind} options={[{ value: 'kem', label: 'Key exchange / KEM' }, { value: 'sig', label: 'Signatures' }]} />
      <div className="mt-4 space-y-2">
        {rowsF.map((r) => (
          <div key={r.name} className="grid grid-cols-[140px_1fr] items-center gap-3 text-sm">
            <div><div className={`font-semibold ${r.pq ? 'text-teal-300' : 'text-ink-200'}`}>{r.name}</div><div className="text-[10px] text-ink-500">{r.note}</div></div>
            <div className="space-y-1">
              <div className="flex items-center gap-2"><motion.div layout className="h-3 rounded-full bg-indigo-400/80" style={{ width: L(r.pk) }} /><span className="font-mono text-xs">{r.pk} B pk</span></div>
              <div className="flex items-center gap-2"><motion.div layout className="h-3 rounded-full bg-amber-400/80" style={{ width: L(r.out) }} /><span className="font-mono text-xs">{r.out} B {kind === 'kem' ? 'ct' : 'sig'}</span></div>
            </div>
          </div>
        ))}
      </div>
    </LabShell>
  )
}
