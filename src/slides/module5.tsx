import { useMemo, useState } from 'react'
import { rng } from '../lib/hw'
import { normalCdf } from '../lib/labmath'
import { Cover, RefList } from './frame'
import { big, type Branch, Btn, Cases, curve, Dim, Eq, Key, line, Num, P, Plot, Points, Range, Sheet, Split, Stack, Steps, T, Table, Taxonomy, tint, type Tone, tone, Txt, V } from './parts'
import { aptCutoff, attackArbiter, binomPmf, CODES, falseAcceptRate, falseRejectRate, keyDesign, log2Factorial, makeChip, minEntropy, phaseGuess, phi, race, rctCutoff, shannon, uniquenessAt, weightsOf, xorError } from './sim'
import type { Deck, Slide } from './types'

const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)} %`
/** A probability in words that stay readable when it is tiny. */
const prob = (v: number) => (v >= 0.001 ? pct(v, v < 0.1 ? 2 : 1) : v < 1e-15 ? <>below 10<sup>−15</sup></> : <>{(v / 10 ** Math.floor(Math.log10(v))).toFixed(1)} × 10<sup>{Math.floor(Math.log10(v)).toString().replace('-', '−')}</sup></>)

/* ---------------------------------------------------------------- overview */
const KINDS: Branch[] = [
  { name: 'Strong PUF', note: 'very many challenges, answers used in a protocol', t: 'red', leaves: [
    { name: 'Arbiter', facts: [['Physical source', 'Delay mismatch of two racing paths'], ['Challenges', '2ⁿ for n stages'], ['Unknowns', 'n + 1 numbers'], ['State', 'Broken by linear models with a few hundred pairs']] },
    { name: 'XOR arbiter', facts: [['Idea', 'XOR the answers of k chains'], ['Price', 'Error rate grows with k'], ['State', 'Broken with reliability information (2015) and neural networks']] },
    { name: 'Interpose', facts: [['Idea', 'The answer of one layer becomes a challenge bit of the next'], ['Year', '2019'], ['State', 'Resisted at first, then split and learned layer by layer']] },
    { name: 'Optical', facts: [['Physical source', 'Laser speckle from a scattering token'], ['Work', 'Pappu et al., 2002, the first physical one-way function'], ['State', 'Hard to model, but needs an external optical reader']] }] },
  { name: 'Weak PUF', note: 'one or few answers that never leave the chip', t: 'green', leaves: [
    { name: 'SRAM', facts: [['Physical source', 'Threshold mismatch in a 6T cell at power-up'], ['Use', 'Key generation with a fuzzy extractor'], ['State', 'In volume products'], ['Watch', 'Anything that reads the array before you do']] },
    { name: 'Ring oscillator', facts: [['Physical source', 'Frequency mismatch of identical rings'], ['Use', 'Keys, identification, FPGA work'], ['Watch', 'Dependent pairs, and rings that lock to each other']] },
    { name: 'Latch, flip-flop', facts: [['Physical source', 'Mismatch of a bistable pair'], ['Use', 'Where no free SRAM exists'], ['Watch', 'Spread over the die, so systematic gradients matter']] },
    { name: 'Coating', facts: [['Physical source', 'Random particles in a layer over the chip, read by capacitance'], ['Extra benefit', 'Opening the chip destroys the key'], ['Price', 'An additional process step']] }] },
  { name: 'Random source', note: 'a new value each time, not a fingerprint', t: 'blue', leaves: [
    { name: 'Jitter TRNG', facts: [['Physical source', 'Thermal noise in the period of a ring'], ['Use', 'Seeds, nonces, masks'], ['Watch', 'Flicker noise, injection locking']] },
    { name: 'Metastable TRNG', facts: [['Physical source', 'A balanced latch decided by noise'], ['Watch', 'Mismatch gives bias, so it needs calibration. The mismatch a PUF wants is an enemy here']] },
    { name: 'DRBG', facts: [['Physical source', 'None: it stretches a seed'], ['Use', 'High rate after a good seed'], ['Watch', 'A guessable seed makes every output guessable']] }] },
]
const Map5 = () => <Taxonomy root="Silicon as a source" branches={KINDS} />

const SameSilicon = () => <Table cols="18% 27% 28% 27%" head={['', 'Matched analog pair', 'PUF', 'TRNG']} rows={[
  ['Random mismatch', <><T t="red">Enemy.</T> Use area: <V>σ</V> = <V>A</V><sub>VT</sub>/√(<V>WL</V>)</>, <><T t="green">The signal.</T> Use small devices</>, <><T t="red">Enemy.</T> It becomes bias</>],
  ['Systematic mismatch', <T t="red">Enemy</T>, <><T t="red">Enemy.</T> The same on each chip, so it destroys uniqueness</>, <><T t="red">Enemy.</T> Bias again</>],
  ['Thermal noise', <T t="red">Enemy</T>, <><T t="red">Enemy.</T> Bits flip between readings</>, <T t="green">The signal</T>],
  ['Changes in time', 'Never, please', 'Fixed at fabrication, should not change for years', 'New for every bit'],
  ['Layout goal', 'Symmetry, dummies, common centroid', 'Symmetry between the two paths, minimum size', 'Isolation from supply, substrate and clocks'],
  ['Good result', 'All chips are equal', 'Chips differ, and each repeats itself', 'Nothing repeats'],
]} />

const Terms5 = () => <Table size={18} pad={9} cols="25% 37.5% 37.5%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Unclonable / unpredictable', 'Nobody can build a second chip that behaves the same', 'Nobody can compute the next answer. An arbiter PUF has the first and not the second'],
  ['Strong / weak PUF', 'Many challenges, answers leave the chip', 'Few answers, kept inside. “Weak” is not a judgement'],
  ['Uniqueness / uniformity', 'Distance between different chips, ideal 50 %', 'Share of ones within one chip, ideal 50 %'],
  ['Intra / inter distance', 'Same chip, read again: errors, want 0', 'Two chips, same challenge: want 50 %'],
  ['Min-entropy / Shannon entropy', 'Counts the attacker’s best guess', 'Counts the average surprise. Always larger or equal, so too optimistic for keys'],
  ['Helper data / key', 'Public, needed to rebuild the key, must be authenticated', 'Secret, exists only after reconstruction'],
  ['Entropy source / DRBG', 'Physics produces entropy', 'An algorithm stretches it and creates none'],
]} />

function Threshold() {
  const [noise, set] = useState(0.12), [run, again] = useState(0)
  const cells = useMemo(() => { const r = rng(31); return Array.from({ length: 60 }, () => r.gauss()) }, [])
  const read = useMemo(() => { const r = rng(1000 + run); return cells.map((m) => (m + noise * r.gauss() > 0 ? 1 : 0)) }, [cells, noise, run])
  const wrong = read.filter((b, i) => b !== (cells[i] > 0 ? 1 : 0)).length, X = (v: number) => 370 + v * 125
  return (
    <Stack center gap={16}>
      <svg viewBox="0 0 1168 330" className="w-full" role="img" aria-label="Sixty cells placed by their mismatch">
        <g transform="translate(214 0)">
          <rect x={X(-2 * noise)} y={20} width={X(2 * noise) - X(-2 * noise)} height={250} fill={tint('gold', 22)} /><line x1={X(0)} x2={X(0)} y1={14} y2={276} stroke="var(--d-text)" strokeWidth={2} />
          {cells.map((m, i) => { const err = read[i] !== (m > 0 ? 1 : 0); return <circle key={i} cx={X(Math.max(-2.8, Math.min(2.8, m)))} cy={34 + ((i * 47) % 225)} r={err ? 11 : 8} fill={err ? tone('red') : read[i] ? tone('green') : tone('blue')} /> })}
          <Txt x={X(-1.7)} y={300} c={tone('blue')} b>reads 0</Txt><Txt x={X(1.7)} y={300} c={tone('green')} b>reads 1</Txt><Txt x={X(0)} y={300}>noise zone</Txt><Txt x={X(0)} y={322} c="var(--d-mut)">mismatch of each cell, fixed at fabrication</Txt>
        </g>
      </svg>
      <Split cols="340px 330px minmax(0, 1fr)" gap={36} style={{ height: 'auto' }}>
        <div><Range label="Noise compared with mismatch" value={noise} min={0.02} max={0.6} step={0.01} onChange={set} show={noise.toFixed(2)} /><div className="no-print mt-3"><Btn onClick={() => again(run + 1)}>Read all cells again</Btn></div></div>
        <Num label="Wrong in this reading" value={`${wrong} of 60`} t={wrong ? 'red' : 'green'} sub={`on average ${pct(Math.atan(noise) / Math.PI)}`} />
        <P size={18}>A cell far from zero answers the same for years. A cell near zero is a coin. Reliability is a question of <b>distance from the decision point</b>, for SRAM, rings and arbiters alike.</P>
      </Split>
    </Stack>
  )
}

const MetricDefs = () => <Table cols="17% 33% 10% 40%" head={['Metric', 'Definition', 'Ideal', 'What it does not tell']} rows={[
  ['Uniqueness', <>Mean distance HD(<V>R</V><sub>i</sub>, <V>R</V><sub>j</sub>)/<V>n</V> over all pairs of chips</>, '50 %', 'Whether an attacker can predict the bits from other bits'],
  ['Reliability', <>1 − mean HD(<V>R</V><sub>i</sub>, <V>R′</V><sub>i</sub>)/<V>n</V> over repeated readings</>, '100 %', 'The worst cell and the worst corner. State temperature, supply and ageing'],
  ['Uniformity', <>Share of ones within one chip</>, '50 %', 'Whether all chips have their ones in the same place'],
  ['Bit aliasing', <>Share of ones at one position, over all chips</>, '50 %', 'Shows systematic layout effects that the average hides'],
  ['Min-entropy', <>−log<sub>2</sub> of the best guess</>, '1 per bit', 'Only as good as the model behind it. Correlations lower it'],
  ['Modelling accuracy', 'Prediction on unseen challenges, against pairs used', '50 %', 'Only says that this attack, with this number of pairs, failed'],
]} />

function Verify() {
  const [e, setE] = useState(0.06), [apart, setA] = useState(0.5), [lim, setL] = useState(28)
  const n = 128, frr = falseRejectRate(n, e, lim), far = falseAcceptRate(n, lim, apart)
  const top = Math.max(binomPmf(n, e, Math.round(n * e)), 0.08) * 1.1
  const bars = (p: number, t: Tone, X: (v: number) => number, Y: (v: number) => number) => Array.from({ length: 101 }, (_, k) => <rect key={k} x={X(k) - 2.6} width={5.2} y={Y(binomPmf(n, p, k))} height={Y(0) - Y(binomPmf(n, p, k))} fill={tone(t)} opacity={0.85} />)
  return (
    <Split cols="minmax(0, 1fr) 370px" gap={32}>
      <Stack center gap={10}><Plot w={740} h={460} x={[0, 100]} y={[0, top]} xt={[0, 20, 40, 60, 80, 100]} yt={[]} xl="number of different bits out of 128" yl="probability">{(X, Y) => <>
        {bars(e, 'green', X, Y)}{bars(apart, 'blue', X, Y)}
        <line x1={X(lim + 0.5)} x2={X(lim + 0.5)} y1={Y(top)} y2={Y(0)} stroke={tone('red')} strokeWidth={3} strokeDasharray="7 5" /><Txt x={X(lim + 0.5) + 8} y={Y(top) + 14} a="start" c={tone('red')} b>limit</Txt>
      </>}</Plot><div className="flex justify-center gap-8" style={{ fontSize: 17 }}><T t="green">Same chip, read again</T><T t="blue">Another chip</T></div></Stack>
      <Stack center gap={20}>
        <Range label="Bit error rate" value={e} min={0.01} max={0.25} step={0.01} onChange={setE} show={pct(e, 0)} />
        <Range label="Distance between chips" value={apart} min={0.25} max={0.5} step={0.01} onChange={setA} show={pct(apart, 0)} />
        <Range label="Accept up to this many errors" value={lim} min={0} max={64} onChange={setL} />
        <Num label="Right chip is refused" value={prob(frr)} t="green" sub="false rejection rate" />
        <Num label="Wrong chip is accepted" value={prob(far)} t="blue" sub="false acceptance rate" />
      </Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 5.1 */
const START = [1, 0, 1, 1, 0, 0, 1, 0]
function Race() {
  const [c, set] = useState(START), [chip, setChip] = useState(1)
  const d = useMemo(() => makeChip(8, chip * 97), [chip]), pts = race(d, c), D = pts[8].top - pts[8].bot, X = (i: number) => 20 + i * 122
  return (
    <Stack center gap={14}>
      <svg viewBox="0 0 1168 210" className="w-full" role="img" aria-label="Eight switch stages and an arbiter">
        {c.map((b, i) => <g key={i} onClick={() => set(c.map((v, j) => (j === i ? 1 - v : v)))} className="cursor-pointer">
          <rect x={X(i) + 8} y={20} width={106} height={120} rx={12} fill={tint(b ? 'violet' : 'blue', 14)} stroke={tone(b ? 'violet' : 'blue')} />
          {[[48, b ? 112 : 48], [112, b ? 48 : 112]].map(([y0, y1], k) => <path key={k} d={`M${X(i)} ${y0}H${X(i) + 24}L${X(i) + 98} ${y1}H${X(i) + 122}`} fill="none" stroke={k ? tone('gold') : tone('green')} strokeWidth={3} />)}
          <Txt x={X(i) + 61} y={168} size={18} b c={tone(b ? 'violet' : 'blue')}>{b ? 'cross, 1' : 'straight, 0'}</Txt></g>)}
        <rect x={X(8)} y={28} width={120} height={104} rx={12} fill={tint('red', 18)} stroke={tone('red')} /><Txt x={X(8) + 60} y={74} size={18} b>arbiter</Txt><Txt x={X(8) + 60} y={106} size={22} b c={tone('red')}>{D < 0 ? 'top first: 1' : 'bottom: 0'}</Txt>
        <Txt x={20} y={200} a="start" c="var(--d-mut)">Click a stage to change its challenge bit.</Txt>
      </svg>
      <Split cols="minmax(0, 1fr) 400px" gap={36} style={{ height: 'auto' }}>
        <Plot w={730} h={290} x={[0, 8]} y={[-8, 8]} xt={[0, 1, 2, 3, 4, 5, 6, 7, 8]} yt={[-5, 0, 5]} xl="after stage" yl="arrival time, top minus bottom (ps)">{(X2, Y) => <>
          <path d={line(pts.map((p, i) => [X2(i), Y(p.top - p.bot)]))} fill="none" stroke={tone('gold')} strokeWidth={3} />{pts.map((p, i) => <circle key={i} cx={X2(i)} cy={Y(p.top - p.bot)} r={5} fill={tone('gold')} />)}</>}</Plot>
        <Stack center gap={14}>
          <Num label="Difference at the arbiter" value={`${D.toFixed(2)} ps`} t="gold" sub={Math.abs(D) < 0.5 ? 'Close to zero: noise will decide this one' : 'of about 800 ps total delay'} />
          <div className="flex gap-3"><Btn onClick={() => setChip(chip + 1)}>Fabricate another chip</Btn><Btn onClick={() => set(c.map(() => (Math.random() < 0.5 ? 0 : 1)))}>Random challenge</Btn></div>
          <P size={18}>A crossed stage swaps the two edges, so it <b>flips the sign</b> of everything collected before it.</P>
        </Stack>
      </Split>
    </Stack>
  )
}
function Linear() {
  const [c, set] = useState(START)
  const d = useMemo(() => makeChip(8, 97), []), w = weightsOf(d), x = phi(c), p = race(d, c)[8], sum = w.reduce((s, v, i) => s + v * x[i], 0)
  return (
    <Split cols="minmax(0, 1fr) 450px" gap={36}>
      <Stack center gap={12}>
        <svg viewBox="0 0 680 440" className="w-full" role="img" aria-label="Weights, features and their products">
          {Array.from(w, (v, i) => { const X = 92 + i * 65, prod = v * x[i], bar = (val: number, y0: number, t: Tone) => <rect x={X - 17} y={val > 0 ? y0 - val * 24 : y0} width={34} height={Math.max(1, Math.abs(val) * 24)} rx={3} fill={tone(t)} />; return <g key={i}>
            {bar(v, 90, 'mut')}<Txt x={X} y={226} size={24} b c={tone(x[i] > 0 ? 'green' : 'red')}>{x[i] > 0 ? '+1' : '−1'}</Txt>{bar(prod, 340, prod > 0 ? 'green' : 'red')}<Txt x={X} y={434} c="var(--d-mut)">{i + 1}</Txt></g> })}
          {([['weight', 'w', 90], ['sign', 'x', 218], ['product', '', 340]] as const).map(([a, b, y]) => <g key={a}><Txt x={0} y={y + 5} a="start" size={17} b>{a}</Txt><Txt x={0} y={y + 25} a="start" c="var(--d-mut)">{b}</Txt></g>)}
          <line x1={64} x2={670} y1={90} y2={90} stroke="var(--d-line)" /><line x1={64} x2={670} y1={340} y2={340} stroke="var(--d-line)" />
        </svg>
        <div className="flex items-center gap-2"><span style={{ fontSize: 17 }}>Challenge</span>{c.map((b, i) => <button key={i} onClick={() => set(c.map((v, j) => (j === i ? 1 - v : v)))} aria-label={`Bit ${i + 1}: ${b}`} className="grid h-11 w-11 place-items-center rounded-lg border font-mono font-bold" style={{ fontSize: 20, borderColor: 'var(--d-line)', background: b ? tint('violet', 30) : 'var(--d-card)' }}>{b}</button>)}</div>
      </Stack>
      <Stack center gap={18}>
        <Eq><V>D</V> = <V>w</V><sub>1</sub><V>x</V><sub>1</sub> + … + <V>w</V><sub>n+1</sub><V>x</V><sub>n+1</sub></Eq>
        <Eq size={20}><V>x</V><sub>i</sub> = (−1)<sup>c<sub>i</sub> + … + c<sub>n</sub></sup>,  answer = sign of <V>D</V></Eq>
        <div className="grid grid-cols-2 gap-3"><Num label="From the race" value={`${(p.top - p.bot).toFixed(2)} ps`} t="gold" /><Num label="From the sum" value={`${sum.toFixed(2)} ps`} t="green" /></div>
        <Points size={18} gap={9} items={['The weights are fixed at fabrication. The challenge sets only the signs.', <>64 stages: 2<sup>64</sup> challenges, but <b>65 numbers</b>.</>, 'The answer says on which side of a flat plane the challenge lies. Finding a plane from examples is the oldest task in machine learning.']} />
        <Key>The size of the challenge space is not the security. The number of unknowns is.</Key>
      </Stack>
    </Split>
  )
}
const PUBLISHED: [number, number][] = [[640, 0.95], [2555, 0.99], [18050, 0.999]] // Rührmair et al., CCS 2010, table for 64 stages
function Learn() {
  const [n, set] = useState(300), [runs, setRuns] = useState<[number, number][]>([]), [busy, setBusy] = useState(false)
  const run = () => { setBusy(true); setTimeout(() => { setRuns((r) => [...r.filter(([a]) => a !== n), [n, attackArbiter(64, n)]]); setBusy(false) }, 30) }
  const last = runs.at(-1)
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={32}>
      <Plot w={720} h={500} x={[50, 20000]} y={[0.5, 1]} logX xt={[100, 1000, 10000]} yt={[0.5, 0.6, 0.7, 0.8, 0.9, 1]} fx={(v) => v.toLocaleString('en')} fy={(v) => `${Math.round(v * 100)} %`} xl="challenge-response pairs used for training" yl="right predictions on new challenges">{(X, Y) => <>
        <path d={curve((v) => Math.max(0.5, 1 - 32.5 / v), 66, 20000, X, Y, true)} fill="none" stroke="var(--d-mut)" strokeWidth={2} strokeDasharray="6 6" />
        {PUBLISHED.map(([a, b]) => <rect key={a} x={X(a) - 7} y={Y(b) - 7} width={14} height={14} fill={tone('blue')} />)}
        {runs.map(([a, b]) => <circle key={a} cx={X(a)} cy={Y(b)} r={8} fill={tone('red')} />)}
        <Txt x={X(1500)} y={Y(0.66)} a="start" c={tone('blue')} b>■ published, 2010</Txt><Txt x={X(1500)} y={Y(0.62)} a="start" c={tone('red')} b>● your runs</Txt><Txt x={X(1500)} y={Y(0.58)} a="start" c="var(--d-mut)">- - rule 0.5 (n + 1)/N</Txt>
      </>}</Plot>
      <Stack center gap={18}>
        <P>Train logistic regression on a new 64-stage arbiter PUF, now, in your browser.</P>
        <Range label="Training pairs" value={n} min={100} max={5000} step={100} onChange={set} show={n.toLocaleString('en')} />
        <div className="no-print"><Btn on disabled={busy} onClick={run}>{busy ? 'Learning…' : 'Attack'}</Btn></div>
        <Num label="Right predictions on 2,000 new challenges" value={last ? pct(last[1]) : 'not run yet'} t={last ? 'red' : 'mut'} sub={last ? `after ${last[0].toLocaleString('en')} pairs` : 'Try 300, then 1,000, then 5,000'} />
        <Key>Pairs needed grow linearly with the stages. Doubling the length doubles the work and squares the marketing number.</Key>
      </Stack>
    </Split>
  )
}
function Skew() {
  const [s, set] = useState(1)
  const p = normalCdf(s)
  return (
    <Split cols="minmax(0, 1fr) 520px" gap={36}>
      <Stack center gap={14}>
        <Plot w={600} h={330} x={[-4, 4]} y={[0, 0.45]} xt={[-4, -2, 0, 2, 4]} yt={[]} xl="delay difference of one challenge over many chips, in σ" yl="how many chips">{(X, Y) => { const f = (v: number) => Math.exp(-((v - s) ** 2) / 2) / 2.5066; return <><path d={`${curve(f, 0, 4, X, Y)}L${X(4)} ${Y(0)}L${X(0)} ${Y(0)}Z`} fill={tint('green', 40)} /><path d={`${curve(f, -4, 0, X, Y)}L${X(0)} ${Y(0)}L${X(-4)} ${Y(0)}Z`} fill={tint('blue', 40)} /><path d={curve(f, -4, 4, X, Y)} fill="none" stroke="var(--d-text)" strokeWidth={2} /><line x1={X(0)} x2={X(0)} y1={Y(0)} y2={Y(0.45)} stroke="var(--d-text)" strokeDasharray="5 5" /></> }}</Plot>
        <Range label="Systematic skew from routing, in σ of the random part" value={s} min={0} max={3} step={0.05} onChange={set} show={s.toFixed(2)} />
        <div className="grid grid-cols-2 gap-4"><Num label="Chips that answer 1" value={pct(p)} t="green" /><Num label="Uniqueness" value={pct(uniquenessAt(s))} t={uniquenessAt(s) < 0.4 ? 'red' : 'blue'} sub="ideal 50 %" /></div>
      </Stack>
      <Stack center gap={10}><Table test={false} size={16} pad={8} cols="42% 58%" head={['Layout rule', 'Skew it removes']} rows={[['Same wire, same vias, same metal above', 'Fixed difference of the two paths'], ['Dummies at both ends', 'Edge devices with different etch and stress'], ['Same orientation, common centroid', 'Gradients and implant angle'], ['Symmetrical latch with equal loads', 'Offset at the arbiter, which hits every challenge'], ['Hand layout or a hard macro', 'Automatic routing, which matches nothing. On an FPGA this is why arbiter PUFs are poor']]} /><Key>Random mismatch is the signal, so keep devices small. Systematic mismatch is still the enemy.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 5.2 */
function XorTrade() {
  const [k, set] = useState(4), [e, setE] = useState(0.015)
  return (
    <Split cols="minmax(0, 1fr) 460px" gap={36}>
      <Stack center gap={12}>
        <Plot w={650} h={400} x={[1, 16]} y={[0, 0.5]} xt={[1, 4, 8, 12, 16]} yt={[0, 0.1, 0.2, 0.3, 0.4, 0.5]} fy={(v) => `${Math.round(v * 100)} %`} xl="number of chains k" yl="error rate of the XOR">{(X, Y) => <>
          <line x1={X(1)} x2={X(16)} y1={Y(0.5)} y2={Y(0.5)} stroke={tone('mut')} strokeDasharray="5 5" /><Txt x={X(1.2)} y={Y(0.5) + 20} a="start" c="var(--d-mut)">50 %: no information left</Txt>
          <path d={curve((v) => xorError(e, v), 1, 16, X, Y)} fill="none" stroke={tone('red')} strokeWidth={3.5} /><circle cx={X(k)} cy={Y(xorError(e, k))} r={8} fill={tone('red')} /></>}</Plot>
        <Split gap={28} style={{ height: 'auto' }}><Range label="Chains k" value={k} min={1} max={16} onChange={set} /><Range label="Error of one chain" value={e} min={0.005} max={0.05} step={0.005} onChange={setE} show={pct(e)} /></Split>
        <div className="flex items-end gap-8"><Num label="Error of the XOR" value={pct(xorError(e, k))} t="red" /><Eq size={21}><V>P</V> = (1 − (1 − 2<V>e</V>)<sup><V>k</V></sup>)/2</Eq></div>
      </Stack>
      <Stack center gap={16}>
        <Table test={false} size={17} pad={7} cols="30% 35% 35%" head={['64 stages', 'Pairs for 99 %', 'Time, 2010']} rows={[['1 chain', '2,555', '0.13 s'], ['4 chains', '12,000', '3:42 min'], ['5 chains', '80,000', '2:08 h'], ['6 chains', '200,000', '31 h']]} />
        <P size={18}>Logistic regression with noise-free pairs. The effort grows fast with <V>k</V>, which made XOR look like the solution.</P>
        <Points size={18} gap={9} items={[<><b>Security</b> wants many chains.</>, <><b>Reliability</b> allows only a few, since every chain adds its errors.</>, 'The next slide shows why even many chains did not help.']} />
      </Stack>
    </Split>
  )
}
function Reliability() {
  const [d, set] = useState(0.6)
  const p = normalCdf(-Math.abs(d))
  return (
    <Split cols="minmax(0, 1fr) 470px" gap={36}>
      <Stack center gap={14}>
        <Plot w={640} h={360} x={[-4, 4]} y={[0, 0.5]} xt={[-4, -2, 0, 2, 4]} yt={[0, 0.25, 0.5]} fy={(v) => `${v * 100} %`} xl="delay difference D of one chain, in units of noise" yl="chance that this chain flips">{(X, Y) => <><path d={curve((v) => normalCdf(-Math.abs(v)), -4, 4, X, Y)} fill="none" stroke={tone('gold')} strokeWidth={3.5} /><line x1={X(d)} x2={X(d)} y1={Y(0)} y2={Y(p)} stroke={tone('red')} strokeWidth={2} /><circle cx={X(d)} cy={Y(p)} r={8} fill={tone('red')} /></>}</Plot>
        <Range label="D for this challenge" value={d} min={-4} max={4} step={0.1} onChange={set} show={d.toFixed(1)} />
        <Num label="Different answers expected in 11 readings" value={(11 * p).toFixed(1)} t="red" sub={Math.abs(d) < 1 ? 'Unstable: this chain is near its decision point' : 'Stable: this challenge says little'} />
      </Stack>
      <Stack center gap={14}>
        <P><b>Reliability is a side channel of the PUF itself.</b></P>
        <Points size={18} gap={10} items={['Ask each challenge several times and note how often the answer changes.', 'If the XOR flips, one chain had a small |D|. That is a statement about a single chain.', 'Search for the n + 1 weights that explain when the answers are unstable. An evolutionary search finds one chain, then the next.']} />
        <Table test={false} size={16} pad={6} cols="45% 55%" head={['128 stages, simulated', 'Pairs used in 2015']} rows={[['4 chains', '150,000'], ['8 chains', '300,000'], ['16 chains', '500,000'], ['32 chains', '2,000,000']]} />
        <Key>The effort grows roughly with <V>k</V>, no longer with a power of it.</Key>
      </Stack>
    </Split>
  )
}
const StrongFamily = () => <Table size={18} pad={9} cols="17% 31% 27% 25%" head={['Design', 'Where the non-linearity comes from', 'What happened', 'What remains']} rows={[
  ['XOR arbiter', 'Product of k signs', 'Reliability (2015), neural networks (2021), chosen challenges (2023)', 'A benchmark for attacks'],
  ['Feed-forward', 'An inner arbiter sets a later stage', 'Modelled with evolutionary and neural methods', 'Little'],
  ['Lightweight secure', 'Each chain gets a transformed challenge', 'Modelled by machine learning (2010)', 'Little'],
  ['Interpose (iPUF)', 'One layer’s answer enters the next layer’s challenge', 'Split and learned layer by layer', 'Variants with more chains, at a reliability price'],
  ['Controlled PUF', 'A hash in front of and behind the PUF', 'Raw answers stay inside, but helper data can reveal reliability (2015)', 'Needs error correction. Then compare it with a weak PUF and a stored key'],
]} />
const CLAIMS: [string, string, string][] = [
  ['Pairs', 'Were up to millions of pairs used for training?', 'Accuracy near 50 % with 10,000 pairs says that 10,000 were too few, nothing more.'],
  ['Attacks', 'Several attacks, including one with reliability information?', 'A single weak network shows the limit of that network. Regression with the right features often does better.'],
  ['Features', 'Did the attacker get the best representation of the challenge?', 'Raw challenge bits hide the structure. The products x make an arbiter PUF linear. Skipping this step makes a weak PUF look strong.'],
  ['Data', 'Measured silicon, several chips, several corners?', 'Simulated chips have no routing skew, no coupling and no ageing.'],
  ['Trade-off', 'Is reliability reported for the same design point?', 'Resistance and reliability pull against each other. One number alone hides the price.'],
  ['Baseline', 'Compared with SRAM PUF plus a standard cipher?', 'If the design needs a hash and error correction, the baseline already does the job.'],
  ['Release', 'Are pairs and code public?', 'Designs that lasted were attacked by others and survived.'],
]
function Claim() {
  const [i, set] = useState(2)
  return (
    <Split cols="minmax(0, 1fr) 440px" gap={36}>
      <Stack center gap={9}>{CLAIMS.map(([a, b], j) => <button key={a} onClick={() => set(j)} aria-pressed={i === j} className="flex items-baseline gap-5 rounded-xl border px-5 py-3 text-left" style={{ borderColor: i === j ? tone('hue') : 'var(--d-line)', background: i === j ? tint('hue', 14) : 'var(--d-card)' }}><b className="w-24 shrink-0" style={{ fontSize: 18 }}>{a}</b><span style={{ fontSize: 18 }}>{b}</span></button>)}</Stack>
      <Stack center gap={16}><Dim>A paper says: “our PUF resists machine learning, a neural network reaches only 55 %”.</Dim><Sheet title={CLAIMS[i][0]} t="gold" facts={[['Why you ask', CLAIMS[i][2]]]} /><P size={18}>The same seven questions are the outline of the evaluation chapter of a thesis.</P></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 5.3 */
const RINGS = [[200.9, -0.115], [199.6, -0.078], [201.6, -0.112], [198.4, -0.098]] // MHz at 25 °C, MHz per kelvin
const freq = (i: number, t: number) => RINGS[i][0] + RINGS[i][1] * (t - 25)
function Rings() {
  const [t, set] = useState(25), [pair, setP] = useState<[number, number]>([0, 1])
  const [a, b] = pair, diff = freq(a, t) - freq(b, t), was = freq(a, 25) - freq(b, 25), names = 'ABCD', cols: Tone[] = ['red', 'gold', 'green', 'blue']
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Plot w={690} h={500} x={[-40, 125]} y={[186, 210]} xt={[-40, 0, 25, 85, 125]} yt={[190, 195, 200, 205, 210]} xl="temperature (°C)" yl="frequency (MHz)">{(X, Y) => <>
        {RINGS.map((_, i) => <g key={i} opacity={pair.includes(i) ? 1 : 0.3}><path d={line([[X(-40), Y(freq(i, -40))], [X(125), Y(freq(i, 125))]])} stroke={tone(cols[i])} strokeWidth={3} /><Txt x={X(125) + 8} y={Y(freq(i, 125)) + 5} a="start" c={tone(cols[i])} b>{names[i]}</Txt></g>)}
        <line x1={X(t)} x2={X(t)} y1={Y(186)} y2={Y(210)} stroke="var(--d-text)" strokeDasharray="5 5" /></>}</Plot>
      <Stack center gap={18}>
        <div className="flex flex-wrap gap-2">{([[0, 1], [0, 2], [2, 3]] as [number, number][]).map((p) => <Btn key={p.join()} on={p.join() === pair.join()} onClick={() => setP(p)}>{names[p[0]]} against {names[p[1]]}</Btn>)}</div>
        <Range label="Temperature" value={t} min={-40} max={125} step={5} onChange={set} show={`${t} °C`} />
        <div className="grid grid-cols-2 gap-3"><Num label="Difference" value={`${diff.toFixed(2)} MHz`} t={Math.abs(diff) < 0.3 ? 'red' : 'blue'} /><Num label="Bit" value={diff > 0 ? 1 : 0} t={diff * was > 0 ? 'green' : 'red'} sub={diff * was > 0 ? 'as enrolled at 25 °C' : 'flipped since enrolment'} /></div>
        <Points size={18} gap={8} items={['Both rings slow down together, so the comparison cancels most of the temperature.', 'What is left is the difference in slope. Close pairs cross over.', 'Choose pairs that are far apart, for example fastest and slowest of eight. Compare neighbours, and stop all rings that are not measured.']} />
        <Dim size={15}>Frequencies are illustrative.</Dim>
      </Stack>
    </Split>
  )
}
function Orders() {
  const [n, set] = useState(128)
  const all = (n * (n - 1)) / 2, order = log2Factorial(n), rows: [string, number, Tone, string][] = [['All pairs, N(N − 1)/2', all, 'red', 'What a careless paper claims'], ['Possible orders, log₂ N!', order, 'gold', 'What the frequencies can contain at most'], ['Disjoint pairs, N/2', n / 2, 'green', 'Independent, simple, honest']]
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={40}>
      <Stack center gap={26}>
        <Range label="Ring oscillators N" value={n} min={8} max={512} step={8} onChange={set} />
        {rows.map(([a, v, t, s]) => <div key={a}><div className="flex justify-between"><span style={{ fontSize: 19 }}><b>{a}</b> <span style={{ color: 'var(--d-mut)', fontSize: 16 }}>{s}</span></span><b className="tabular-nums" style={{ fontSize: 22, color: tone(t) }}>{Math.floor(v).toLocaleString('en')} bits</b></div><div className="mt-1.5 h-8 rounded-md" style={{ width: `${Math.max(0.4, (v / all) * 100)}%`, background: tone(t) }} /></div>)}
      </Stack>
      <Stack center gap={18}>
        <P><b>If A is faster than B, and B faster than C, you already know A against C.</b> That third bit is free for the attacker.</P>
        <Num label="Claimed too much by a factor of" value={(all / order).toFixed(1)} t="red" />
        <P size={18}>Even log<sub>2</sub> <V>N</V>! is a ceiling. To use all of it you would have to separate rings that are neighbours in frequency, and noise does not allow that.</P>
        <Key>Count the orders, not the pairs.</Key>
      </Stack>
    </Split>
  )
}
function Sram() {
  const [noise, set] = useState(0.12), [chip, setChip] = useState(1), [run, again] = useState(1), [mode, setMode] = useState<'bits' | 'errors'>('bits')
  const R = 16, C = 32
  const mis = useMemo(() => { const r = rng(chip * 501); return Array.from({ length: R * C }, () => r.gauss()) }, [chip])
  const other = useMemo(() => { const r = rng((chip + 1) * 501); return Array.from({ length: R * C }, () => r.gauss()) }, [chip])
  const bit = useMemo(() => { const r = rng(run * 7919 + chip); return mis.map((m) => (m + noise * r.gauss() > 0 ? 1 : 0)) }, [mis, noise, run, chip])
  const err = bit.filter((b, i) => b !== (mis[i] > 0 ? 1 : 0)).length, inter = mis.filter((m, i) => m > 0 !== other[i] > 0).length
  return (
    <Split cols="minmax(0, 1fr) 380px" gap={36}>
      <Stack center gap={12}>
        <svg viewBox={`0 0 ${C * 22} ${R * 22}`} className="w-full" role="img" aria-label="Start-up values of 512 memory cells">{bit.map((b, i) => { const e = b !== (mis[i] > 0 ? 1 : 0); return <rect key={i} x={(i % C) * 22 + 1} y={Math.floor(i / C) * 22 + 1} width={20} height={20} rx={3} fill={mode === 'errors' ? (e ? tone('red') : 'var(--d-card)') : b ? tone('gold') : 'var(--d-line)'} /> })}</svg>
        <div className="flex flex-wrap gap-3"><Btn onClick={() => again(run + 1)}>Power up again</Btn><Btn onClick={() => setChip(chip + 1)}>Another chip</Btn><Btn on={mode === 'errors'} onClick={() => setMode(mode === 'bits' ? 'errors' : 'bits')}>Show only the errors</Btn></div>
      </Stack>
      <Stack center gap={18}>
        <Range label="Noise compared with mismatch" value={noise} min={0.02} max={0.6} step={0.01} onChange={set} show={noise.toFixed(2)} />
        <div className="grid grid-cols-2 gap-3"><Num label="Errors now" value={pct(err / 512)} t="red" sub={`${err} of 512 cells`} /><Num label="Next chip differs" value={pct(inter / 512)} t="blue" sub="ideal 50 %" /></div>
        <Points size={18} gap={9} items={[<>Typical: 3 to 6 % errors at one temperature, up to about 15 % over the full range.</>, <>The errors are mostly the <b>same few cells</b>. Power up again and watch them.</>, 'Ageing pushes a cell that holds its own start-up value towards balance. Storing the inverse reinforces it.', 'Read the array first after reset, derive the key, then overwrite it.']} />
      </Stack>
    </Split>
  )
}
const Compare5 = () => <Table size={18} pad={9} cols="19% 27% 27% 27%" head={['', 'SRAM PUF', 'Ring oscillator PUF', 'Arbiter PUF']} rows={[
  ['Compared quantity', 'Two inverters in a cell', 'Two frequencies', 'Two arrival times'],
  ['When you can read it', 'Only at power-up', 'At any time', 'At any time'],
  ['Bits for the area', 'Very high, a cell for each bit', 'Low, two or more rings for each bit', 'High for raw answers, low in real unknowns'],
  ['Layout effort', 'None, use a standard array that is not initialised', 'Moderate, a hard macro repeated', 'High, full symmetry by hand'],
  ['On an FPGA', 'Only if start-up values are not cleared', 'Works well', 'Poor'],
  ['Main weakness', 'Remanence, readout by other software', 'EM probing of frequencies, locking, few bits', 'Modelling attacks'],
  ['Right use', 'Device key', 'Device key, identification, research', 'Teaching, research, or inside a controlled PUF'],
]} />

/* ---------------------------------------------------------------- 5.4 */
function Entropy() {
  const [p, set] = useState(0.586)
  const need = 128 / minEntropy(p)
  return (
    <Split cols="minmax(0, 1fr) 430px" gap={36}>
      <Plot w={680} h={500} x={[0, 1]} y={[0, 1]} xt={[0, 0.25, 0.5, 0.75, 1]} yt={[0, 0.25, 0.5, 0.75, 1]} fx={(v) => `${v * 100} %`} xl="share of cells that start at 1" yl="entropy for each bit">{(X, Y) => <>
        <path d={curve(shannon, 0.0001, 0.9999, X, Y)} fill="none" stroke={tone('blue')} strokeWidth={3} /><path d={curve(minEntropy, 0, 1, X, Y, false, 200)} fill="none" stroke={tone('red')} strokeWidth={3} />
        <line x1={X(p)} x2={X(p)} y1={Y(0)} y2={Y(1)} stroke="var(--d-text)" strokeDasharray="5 5" /><circle cx={X(p)} cy={Y(shannon(p))} r={7} fill={tone('blue')} /><circle cx={X(p)} cy={Y(minEntropy(p))} r={7} fill={tone('red')} />
        <Txt x={X(0.09)} y={Y(0.72)} c={tone('blue')} b>Shannon</Txt><Txt x={X(0.33)} y={Y(0.36)} c={tone('red')} b>min-entropy</Txt></>}</Plot>
      <Stack center gap={18}>
        <Range label="Bias of the cells" value={p} min={0.5} max={0.95} step={0.002} onChange={set} show={pct(p)} />
        <div className="grid grid-cols-2 gap-3"><Num label="Shannon" value={shannon(p).toFixed(3)} t="blue" /><Num label="Min-entropy" value={minEntropy(p).toFixed(3)} t="red" /></div>
        <Num label="Cells that contain 128 bits, before error correction" value={Math.ceil(need)} t="gold" />
        <P size={18}>The attacker starts with the best guess, here “all ones”. Shannon entropy averages over all outcomes and forgives that guess.</P>
        <Eq size={21}><V>H</V><sub>min</sub> = −log<sub>2</sub> max(<V>p</V>, 1 − <V>p</V>)</Eq>
      </Stack>
    </Split>
  )
}
const KEYBITS = [1, 0, 1, 1], WREF = [0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1]
function Fuzzy() {
  const [errs, set] = useState<number[]>([2, 8, 9])
  const cw = KEYBITS.flatMap((b) => [b, b, b, b, b]), h = WREF.map((w, i) => w ^ cw[i]), w2 = WREF.map((w, i) => w ^ (errs.includes(i) ? 1 : 0)), c2 = w2.map((w, i) => w ^ h[i])
  const out = KEYBITS.map((_, g) => (c2.slice(g * 5, g * 5 + 5).reduce((s, v) => s + v, 0) > 2 ? 1 : 0)), ok = out.every((b, i) => b === KEYBITS[i])
  const row = (y: number, name: string, bits: number[], t: Tone, vis: boolean, click = false) => vis && <g><Txt x={132} y={y + 25} a="end" size={17} b>{name}</Txt>{bits.map((b, i) => { const x = 146 + i * 27 + Math.floor(i / 5) * 12, bad = click && errs.includes(i); return <g key={i} className={click ? 'cursor-pointer' : ''} onClick={click ? () => set(bad ? errs.filter((e) => e !== i) : [...errs, i]) : undefined}><rect x={x} y={y} width={24} height={36} rx={4} fill={bad ? tone('red') : tint(t, b ? 45 : 12)} stroke={tone(t)} strokeWidth={0.7} /><Txt x={x + 12} y={y + 24} c={bad ? 'var(--d-bg)' : 'var(--d-text)'} b>{b}</Txt></g> })}</g>
  return <Steps cols="400px minmax(0, 1fr)" steps={[
    ['Enrol: read the PUF', 'Once, in the factory, the reference w is read.'],
    ['Choose a codeword', 'A random secret 1011 is encoded. Here each bit is repeated five times.'],
    ['Publish the helper data', 'h = w ⊕ c. It may lie in ordinary flash. The PUF hides the codeword like a one-time pad.'],
    ['In the field: read again', 'w′ has errors, shown in red. Click a bit of w′ to add or remove an error.'],
    ['Remove the pad and vote', 'w′ ⊕ h gives the codeword with the same errors. The majority of each group gives the bit.'],
  ]} view={(i) => (
    <Stack center gap={14}>
      <svg viewBox="0 0 730 400" className="w-full" role="img" aria-label="Bits of the code-offset construction">
        {row(6, 'PUF w', WREF, 'gold', true)}{row(66, 'codeword c', cw, 'green', i === 1 || i === 2)}{row(126, 'helper h', h, 'blue', i >= 2)}{row(206, 'PUF w′', w2, 'gold', i >= 3, true)}{row(266, 'w′ ⊕ h', c2, 'violet', i >= 4)}
        {i >= 4 && out.map((b, g) => <g key={g}><Txt x={146 + g * 147 + 66} y={350} size={26} b c={tone(b === KEYBITS[g] ? 'green' : 'red')}>{b}</Txt></g>)}{i >= 4 && <Txt x={132} y={348} a="end" size={17} b>secret</Txt>}
        {i >= 4 && <Txt x={420} y={390} size={18} c={tone(ok ? 'green' : 'red')} b>{ok ? 'Same secret as in the factory: 1011' : 'Three errors in one group: the secret is wrong'}</Txt>}
      </svg>
      <div style={{ visibility: i >= 2 ? 'visible' : 'hidden' }}><Key>Who reads h learns up to 4 bits about each group of 5. Only what is left may count as key.</Key></div>
    </Stack>
  )} />
}
function KeyCalc() {
  const [ber, setB] = useState(0.06), [rep, setR] = useState(3), [c, setC] = useState(1), [ones, setO] = useState(0.5)
  const d = keyDesign(ber, rep, CODES[c], ones), good = d.fail < 1e-6, enough = d.left >= 127.99
  return (
    <Split cols="420px minmax(0, 1fr)" gap={44}>
      <Stack center gap={18}>
        <Range label="Bit error rate in the worst corner" value={ber} min={0.01} max={0.2} step={0.01} onChange={setB} show={pct(ber, 0)} />
        <Range label="Repeat each bit, then vote" value={rep} min={1} max={11} step={2} onChange={setR} show={rep === 1 ? 'no' : `${rep} cells`} />
        <div><span style={{ fontSize: 17 }}>Outer code</span><div className="mt-2 grid grid-cols-2 gap-2">{CODES.map((x, i) => <Btn key={x.name} on={i === c} onClick={() => setC(i)}><span style={{ fontSize: 15 }}>{x.name}</span></Btn>)}</div></div>
        <Range label="Cells that start at 1" value={ones} min={0.5} max={0.65} step={0.005} onChange={setO} show={pct(ones)} />
      </Stack>
      <Stack center gap={20}>
        <div className="grid grid-cols-2 gap-x-8 gap-y-5">
          <Num label="Error rate after the vote" value={prob(d.inner)} t="blue" />
          <Num label="PUF cells for a 128-bit key" value={d.cells.toLocaleString('en')} t="blue" sub={`${d.blocks} block${d.blocks > 1 ? 's' : ''}, ${(d.cells / 8192).toFixed(2)} KB of SRAM`} />
          <Num label="Key is wrong at a power-up" value={prob(d.fail)} t={good ? 'green' : 'red'} sub={good ? 'below one in a million' : 'too often for a product'} />
          <Num label="Entropy that is guaranteed" value={d.left < 0 ? 'none' : `${Math.floor(d.left + 1e-6)} bits`} t={enough ? 'green' : 'red'} sub={enough ? 'enough for 128 bits' : 'the bound does not support the key'} />
        </div>
        <Eq size={21}>left ≥ <V>H</V><sub>min</sub>(<V>w</V>) − (<V>n</V> − <V>k</V>)</Eq>
        <Key>{enough ? 'Now move the bias to 52 %. The failure rate stays the same and the guaranteed entropy falls.' : 'The key works at every start, and an attacker may know part of it. This is the repetition-code pitfall: remove the bias before the code, or use codes that reveal less.'}</Key>
      </Stack>
    </Split>
  )
}
const Extractor = () => <Table cols="19% 31% 27% 23%" head={['Attack', 'How it works', 'What it gives', 'Defence']} rows={[
  ['Change the helper data', 'Flip bits until the decoder is at its limit. Then one more flip fails or not, depending on a PUF bit', 'PUF bits, one by one, up to the whole key', 'Authenticate the helper data, limit failures'],
  ['Read the helper data', 'Biased PUF and low-rate code: h itself is informative', 'Part of the key, without touching the chip', 'Remove bias first, do the entropy account'],
  ['Listen to the decoder', 'Power and timing of simple decoders depend on the errors', 'The codeword, so the key', 'Masked or constant-time decoder'],
  ['Read the start-up values', 'Debug port or earlier software reads the array', 'The complete fingerprint', 'Read first, then overwrite. Lock the port'],
  ['Move the corner', 'Extreme temperature or supply', 'Failures, and so refusal of service or error patterns', 'Sensors, margin in the code'],
]} />

/* ---------------------------------------------------------------- 5.5 */
const BLOCKS: { name: string; t: Tone; job: string; facts: [string, string][] }[] = [
  { name: 'Noise source', t: 'gold', job: 'makes entropy', facts: [['Job', 'Turn thermal noise into raw bits'], ['Cannot', 'Be free of bias'], ['Evidence', 'A physical model that says how much entropy each bit has'], ['Typical mistake', 'Showing that the output passes statistical tests']] },
  { name: 'Health tests', t: 'red', job: 'watch the source', facts: [['Job', 'Notice when the source dies or is attacked'], ['Cannot', 'Prove quality'], ['Evidence', 'Run on raw bits, all the time (SP 800-90B)'], ['Typical mistake', 'Testing after the conditioner, where even a dead source looks perfect']] },
  { name: 'Conditioner', t: 'violet', job: 'compresses', facts: [['Job', 'Many weak bits in, few nearly perfect bits out'], ['Cannot', 'Create entropy'], ['Evidence', 'Entropy in at least as large as entropy out, with margin'], ['Typical mistake', 'Counting output bits as entropy']] },
  { name: 'DRBG', t: 'blue', job: 'stretches', facts: [['Job', 'High rate from one seed, reseeded from time to time'], ['Cannot', 'Help if the seed was guessable'], ['Evidence', 'A standard construction (SP 800-90A)'], ['Typical mistake', 'Using it at first boot before it was seeded']] },
]
function Chain() {
  const [i, set] = useState(0), b = BLOCKS[i]
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={40}>
      <Stack center gap={26}>
        <div className="flex items-stretch gap-2">{BLOCKS.map((x, j) => <button key={x.name} onClick={() => set(j)} aria-pressed={i === j} className="relative flex-1 rounded-2xl border-2 px-2 py-8 text-center" style={{ borderColor: tone(x.t), background: tint(x.t, i === j ? 34 : 10) }}><b style={{ fontSize: 19 }}>{x.name}</b><span className="mt-1 block" style={{ fontSize: 16, color: 'var(--d-mut)' }}>{x.job}</span></button>)}</div>
        <Table test={false} size={17} cols="22% 39% 39%" head={['', 'Looks random', 'Is unpredictable']} rows={[['Counter through AES, fixed key', 'Yes, passes every statistical test', <T key="n" t="red">No: who knows the key knows every bit</T>], ['Raw ring oscillator bits', 'Not quite, a little biased', <T key="y" t="green">Yes, with the entropy that the model gives</T>], ['Both in a chain', 'Yes', <T key="b" t="green">Yes, as long as the source lives</T>]]} />
        <Key>Entropy is a property of the source, argued from physics. It cannot be measured on the finished sequence.</Key>
      </Stack>
      <Sheet title={b.name} t={b.t} facts={b.facts} />
    </Split>
  )
}
function Jitter() {
  const [lg, set] = useState(4), [j, setJ] = useState(2)
  const k = 10 ** lg, period = 1000, s = (j * Math.sqrt(k)) / period, g = phaseGuess(s), h = -Math.log2(g)
  const dens = (x: number) => { let v = 0; for (let n = -10; n <= 10; n++) v += Math.exp(-((x - n) ** 2) / (2 * s * s)) / (s * 2.5066); return v }
  const top = Math.max(1.2, dens(0)) * 1.22
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={10}>
        <Plot w={690} h={420} x={[-0.5, 0.5]} y={[0, top]} xt={[-0.5, -0.25, 0, 0.25, 0.5]} yt={[]} xl="phase of the fast ring at the sampling moment, in periods" yl="probability">{(X, Y) => <>
          <rect x={X(-0.25)} y={Y(top)} width={X(0.25) - X(-0.25)} height={Y(0) - Y(top)} fill={tint('green', 14)} />
          <path d={`${curve(dens, -0.5, 0.5, X, Y, false, 240)}L${X(0.5)} ${Y(0)}L${X(-0.5)} ${Y(0)}Z`} fill={tint('gold', 35)} stroke={tone('gold')} strokeWidth={3} />
          <Txt x={X(0)} y={Y(top) + 22} c={tone('green')} b>samples 1</Txt><Txt x={X(-0.375)} y={Y(top) + 22} c="var(--d-mut)" b>samples 0</Txt><Txt x={X(0.375)} y={Y(top) + 22} c="var(--d-mut)" b>samples 0</Txt></>}</Plot>
        <Dim>Ring period 1 ns. The worst case for us: the attacker knows where the phase started.</Dim>
      </Stack>
      <Stack center gap={18}>
        <Range label="Cycles between two samples" value={lg} min={2} max={6} step={0.05} onChange={set} show={big(k)} />
        <Range label="Thermal jitter in one cycle" value={j} min={0.5} max={5} step={0.1} onChange={setJ} show={`${j.toFixed(1)} ps`} />
        <div className="grid grid-cols-2 gap-x-3 gap-y-4"><Num label="Accumulated jitter" value={`${(s * 1000).toFixed(0)} ps`} t="gold" sub={<><V>σ</V><sub>1</sub>√<V>k</V></>} /><Num label="Best guess" value={pct(g)} t={g > 0.6 ? 'red' : 'green'} /><Num label="Min-entropy" value={h.toFixed(3)} t={h < 0.7 ? 'red' : 'green'} sub="for each raw bit" /><Num label="Raw rate" value={1e6 / k >= 1000 ? `${Number((1e3 / k).toPrecision(2))} Mbit/s` : `${Number((1e6 / k).toPrecision(2))} kbit/s`} t="blue" /></div>
        <P size={18}>Uncertainty grows with the square root of time. Ten times more jitter costs a hundred times more waiting. Count only the thermal part: flicker noise looks random but remembers.</P>
      </Stack>
    </Split>
  )
}
type Src = 'good' | 'biased' | 'stuck'
function Health() {
  const [src, set] = useState<Src>('good')
  const W = 1024, bits = useMemo(() => { const r = rng(77), p = src === 'biased' ? 0.8 : 0.52; return Array.from({ length: W }, (_, i) => (src === 'stuck' && i > 420 ? 1 : r.next() < p ? 1 : 0)) }, [src])
  let run = 0, best = 0
  bits.forEach((b, i) => { run = i && b === bits[i - 1] ? run + 1 : 1; best = Math.max(best, run) })
  const first = bits.filter((b) => b === bits[0]).length, vn: number[] = []
  for (let i = 0; i < W; i += 2) if (bits[i] !== bits[i + 1]) vn.push(bits[i])
  const C = rctCutoff(0.5), A = aptCutoff(0.5), one = vn.reduce((s, v) => s + v, 0) / vn.length
  const test = (name: string, v: number, lim: number, what: string) => <div className="rounded-xl px-5 py-3" style={{ background: tint(v >= lim ? 'red' : 'green', 18) }}><div className="flex justify-between" style={{ fontSize: 18 }}><b>{name}</b><T t={v >= lim ? 'red' : 'green'}>{v >= lim ? 'ALARM' : 'quiet'}</T></div><div style={{ fontSize: 16, color: 'var(--d-mut)' }}>{what}: {v}, alarm at {lim}</div></div>
  return (
    <Split cols="minmax(0, 1fr) 470px" gap={36}>
      <Stack center gap={14}>
        <div className="flex gap-3">{([['good', 'Healthy source'], ['biased', 'Strong bias, 80 %'], ['stuck', 'Source dies']] as [Src, string][]).map(([a, b]) => <Btn key={a} on={src === a} onClick={() => set(a)}>{b}</Btn>)}</div>
        <svg viewBox="0 0 640 320" className="w-full" role="img" aria-label="1024 raw bits">{bits.map((b, i) => <rect key={i} x={(i % 64) * 10} y={Math.floor(i / 64) * 20} width={9} height={18} fill={b ? tone('gold') : 'var(--d-line)'} />)}</svg>
        <Dim>1,024 raw bits. Yellow is 1.</Dim>
      </Stack>
      <Stack center gap={13}>
        {test('Repetition count', best, C, 'Longest run of one value')}
        {test('Adaptive proportion', first, A, 'First value in the window')}
        <Dim size={15}>Limits for an assumed 0.5 bit of min-entropy per sample and a false-alarm rate of 2<sup>−30</sup>, calculated with the formulas of SP 800-90B.</Dim>
        <div className="grid grid-cols-2 gap-4"><Num label="Von Neumann output" value={`${vn.length} bits`} t="blue" sub="01 gives 0, 10 gives 1, equal pairs are dropped" /><Num label="Ones after it" value={pct(one, 0)} t="green" sub="balanced, if the bits are independent" /></div>
        <Key>{src === 'biased' ? 'The biased source is caught by the proportion test long before a run becomes suspicious.' : src === 'stuck' ? 'After a hash this dead source would still look perfect. That is why the tests sit before the conditioner.' : 'Quiet does not mean good. It means that the source is not obviously dead.'}</Key>
      </Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- closing */
const NEEDS: { q: string; pick: string; t: Tone; facts: [string, string][] }[] = [
  { q: 'A device key that is not in flash', pick: 'SRAM PUF with a fuzzy extractor', t: 'green', facts: [['Why', 'High density, standard cells, one answer that stays inside'], ['Add', 'Debiasing, authenticated helper data, protected decoder'], ['Alternative', 'One-time programmable memory, if invasive readout is out of scope'], ['Lessons', '7.3 and 7.4']] },
  { q: 'The same on an FPGA', pick: 'Ring oscillator PUF', t: 'green', facts: [['Why', 'Block RAM is often cleared at start-up; a hard macro of rings can be repeated exactly'], ['Add', 'Selection of distant pairs, one group active at a time'], ['Watch', 'Count the orders, not the pairs'], ['Lesson', '7.3']] },
  { q: 'A server must recognise a cheap tag', pick: 'Weak PUF for a key, then a standard cipher', t: 'gold', facts: [['Why', 'A challenge-response protocol with a cipher has a proof. Raw strong-PUF answers can be modelled'], ['When a strong PUF is arguable', 'No room for a cipher, few authentications in a lifetime, and pairs used only once by hardware'], ['Lessons', '7.2 and 8.3']] },
  { q: 'Seeds, nonces and masks', pick: 'TRNG with health tests, then a DRBG', t: 'blue', facts: [['Why', 'The value must be new each time. A PUF repeats itself on purpose'], ['Add', 'A supply filter against injection, and a wait until the DRBG is seeded'], ['Lesson', '7.5']] },
  { q: 'Find overproduced or fake chips', pick: 'PUF fingerprint enrolled under your control', t: 'violet', facts: [['Why', 'A chip that is missing from your list is recognised at first contact'], ['Limit', 'It proves identity, not age. Recycled chips need an ageing sensor'], ['Lessons', '5.6 and 15.3']] },
]
function Choose() {
  const [i, set] = useState(0), n = NEEDS[i]
  return (
    <Split cols="460px minmax(0, 1fr)" gap={40}>
      <Stack center gap={12}><Dim>What do you need?</Dim>{NEEDS.map((x, j) => <Btn key={x.q} on={i === j} t={x.t} onClick={() => set(j)}><span style={{ fontSize: 19 }}>{x.q}</span></Btn>)}</Stack>
      <Stack center gap={16}><Sheet title={n.pick} t={n.t} facts={n.facts} /><Dim>A recommendation for a first design review. Cost, volume and the attacker you named in module 3 can change it.</Dim></Stack>
    </Split>
  )
}
const Quiz5 = () => <Cases cases={[
  { q: 'A data sheet says: “our PUF has 2¹²⁸ challenges and therefore cannot be cloned or predicted.” What is wrong?', options: ['Nothing, the space is too large to record', 'The number should be larger than 2²⁵⁶', 'Large spaces are always less reliable', 'Prediction depends on the unknowns inside, not on the space'], answer: 3, why: 'An arbiter PUF with 128 stages has 129 unknown numbers. Some thousand pairs are enough to predict the rest.' },
  { q: 'Your test chips show 38 % uniqueness and 99 % reliability. Where do you look first?', options: ['At systematic skew in the layout', 'At thermal noise in the arbiter', 'At the error-correcting code', 'At the number of challenges tested'], answer: 0, why: 'High reliability means a large, stable difference. If it is the same on all chips, it comes from routing and symmetry, not from random mismatch.' },
  { q: 'A team extracts 2,016 bits from 64 ring oscillators by comparing all pairs. How much entropy is there at most?', options: ['2,016 bits, since every comparison is a bit', 'About 1,008 bits, half of the comparisons', 'About 296 bits, the logarithm of all orders', '64 bits, one for each oscillator'], answer: 2, why: 'log₂ 64! is about 296. The other comparisons follow from the order.' },
  { q: 'An SRAM PUF starts with 58.6 % ones. The designer uses a 5-fold repetition code. What does the entropy bound say?', options: ['Four of five bits remain secret', 'Nothing is guaranteed: 5 × 0.77 − 4 is below zero', 'The full bit remains, because the code hides it', 'The bound applies only to BCH codes'], answer: 1, why: 'Five cells hold at most 3.85 bits of min-entropy, and the helper data may reveal 4. Remove the bias before the code.' },
  { q: 'A TRNG passes all statistical tests at the output of its SHA-256 conditioner. What have you shown?', options: ['That the source has full entropy', 'That the source is free of bias', 'That SHA-256 works, and nothing about the source', 'That the seed can be used for ten years'], answer: 2, why: 'A constant input with a counter would pass as well. Entropy is argued from the physical model and watched on raw bits.' },
]} />
const Sum5 = () => (
  <Split cols="minmax(0, 1fr) 520px" gap={44}>
    <Stack center gap={20}><Points size={21} gap={16} items={[
      <><b>Same silicon, different wish.</b> A PUF wants mismatch, a TRNG wants noise, a matched pair wants neither.</>, <><b>Unclonable is not unpredictable.</b> Count the unknowns, not the challenges.</>, <><b>Non-linearity costs reliability,</b> and unreliability is information.</>, <><b>Systematic skew kills uniqueness.</b> The layout decides whether it is a PUF.</>, <><b>Errors corrected are entropy lost.</b> Do the account with min-entropy.</>, <><b>Random-looking proves nothing.</b> Argue from physics, test raw.</>]} /></Stack>
    <Stack center gap={14}><Dim>Formulas to keep</Dim>{([['Arbiter model', <><V>D</V> = Σ <V>w</V><sub>i</sub><V>x</V><sub>i</sub>, answer = sign <V>D</V></>], ['Error of a learned model', <><V>ε</V> ≈ 0.5 (<V>n</V> + 1)/<V>N</V></>], ['Error of a k-XOR', <>(1 − (1 − 2<V>e</V>)<sup><V>k</V></sup>)/2</>], ['Bits in N rings', <>at most log<sub>2</sub> <V>N</V>!</>], ['Min-entropy', <>−log<sub>2</sub> max(<V>p</V>, 1 − <V>p</V>)</>], ['After helper data', <>≥ <V>H</V><sub>min</sub> − (<V>n</V> − <V>k</V>)</>], ['Accumulated jitter', <><V>σ</V><sub>1</sub>√<V>k</V></>]] as const).map(([a, b]) => <div key={a} className="flex items-baseline justify-between gap-4 border-b pb-2" style={{ borderColor: 'var(--d-line)' }}><span style={{ fontSize: 17, color: 'var(--d-mut)' }}>{a}</span><Eq size={21}>{b}</Eq></div>)}</Stack>
  </Split>
)

const refs: Deck['refs'] = {
  pappu: { short: 'Pappu et al. 2002', text: 'R. Pappu et al. Physical One-Way Functions. Science, 2002.', url: 'https://doi.org/10.1126/science.1074376' },
  gassend: { short: 'Gassend et al. 2002', text: 'B. Gassend et al. Silicon Physical Random Functions. ACM CCS 2002.', url: 'https://doi.org/10.1145/586110.586132' },
  suh: { short: 'Suh and Devadas 2007', text: 'G. E. Suh, S. Devadas. Physical Unclonable Functions for Device Authentication and Secret Key Generation. DAC 2007.', url: 'https://doi.org/10.1145/1278480.1278484' },
  guajardo: { short: 'Guajardo et al. 2007', text: 'J. Guajardo et al. FPGA Intrinsic PUFs and Their Use for IP Protection. CHES 2007.', url: 'https://doi.org/10.1007/978-3-540-74735-2_5' },
  herder: { short: 'Herder et al. 2014', text: 'C. Herder et al. Physical Unclonable Functions and Applications: A Tutorial. Proc. IEEE, 2014.', url: 'https://doi.org/10.1109/JPROC.2014.2320516' },
  ruehrmair: { short: 'Rührmair et al. 2010', text: 'U. Rührmair et al. Modeling Attacks on Physical Unclonable Functions. ACM CCS 2010.', url: 'https://eprint.iacr.org/2010/251' },
  chosen: { short: 'Chosen challenges 2023', text: 'Breaking XOR Arbiter PUFs With Chosen Challenge Attack. arXiv 2312.01256, IEEE TIFS 2025.', url: 'https://arxiv.org/abs/2312.01256' },
  becker: { short: 'Becker 2015', text: 'G. T. Becker. The Gap Between Promise and Reality: On the Insecurity of XOR Arbiter PUFs. CHES 2015.', url: 'https://doi.org/10.1007/978-3-662-48324-4_27' },
  wisiol: { short: 'Wisiol et al. 2021', text: 'N. Wisiol et al. Neural Network Modeling Attacks on Arbiter-PUF-Based Designs. IEEE TIFS, 2022 (ePrint 2021/555).', url: 'https://eprint.iacr.org/2021/555' },
  dodis: { short: 'Dodis et al. 2008', text: 'Y. Dodis et al. Fuzzy Extractors: How to Generate Strong Keys from Biometrics and Other Noisy Data. SIAM J. Computing, 2008.', url: 'https://doi.org/10.1137/060651380' },
  maes: { short: 'Maes et al. 2009', text: 'R. Maes, P. Tuyls, I. Verbauwhede. Low-Overhead Implementation of a Soft Decision Helper Data Algorithm for SRAM PUFs. CHES 2009.', url: 'https://doi.org/10.1007/978-3-642-04138-9_24' },
  delvaux: { short: 'Delvaux et al. 2015', text: 'J. Delvaux et al. Helper Data Algorithms for PUF-Based Key Generation: Overview and Analysis. IEEE TCAD, 2015.', url: 'https://eprint.iacr.org/2013/566' },
  sp90b: { short: 'NIST SP 800-90B', text: 'M. S. Turan et al. Recommendation for the Entropy Sources Used for Random Bit Generation. NIST SP 800-90B, 2018.', url: 'https://doi.org/10.6028/NIST.SP.800-90B' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'PUFs and random numbers', notes: 'This module sits where analog layout meets cryptography. The same transistor pair can be a matched pair, a fingerprint or a random source, depending on what you do with its mismatch and its noise. Click a topic to jump to it. Arrow keys turn the pages, F is full screen, N shows or hides these notes.', Body: () => <Cover num={7} title="PUFs and random numbers" line="Turn mismatch into a fingerprint and jitter into a secret, and count honestly how much of each you have." able={['tell a strong PUF, a weak PUF and a TRNG apart, and pick one', 'derive the model that breaks the arbiter PUF', 'size error correction for a key and do the entropy account', 'judge a paper that claims resistance to machine learning']} topics={[['5.1', 'Arbiter PUF', 'A race, a linear model, and a layout problem'], ['5.2', 'Modelling attacks', 'Why more chains did not save strong PUFs'], ['5.3', 'Ring oscillator and SRAM PUFs', 'What reached products, with honest counting'], ['5.4', 'Fuzzy extractor', 'From a noisy reading to an exact key'], ['5.5', 'True random numbers', 'Jitter, bias, health tests']]} /> },
  { id: 'map', title: 'Silicon gives fingerprints that repeat and noise that never does', notes: 'Three branches. Strong PUFs answer many challenges and show the answers. Weak PUFs have one answer and keep it. Random sources must never repeat. Click each leaf for its physical source and its present state. In the first branch, notice that the last lines are mostly the same sentence.', refs: ['pappu', 'gassend', 'suh', 'guajardo'], Body: Map5 },
  { id: 'silicon', title: 'What the matched pair fights is the signal of a PUF or a TRNG', notes: 'For an analog engineer this is the key table. Pelgrom’s law says mismatch falls with the square root of area. A matched pair spends area to get rid of it, a PUF saves area to keep it. Systematic mismatch is the enemy in all three columns, so the usual layout rules for symmetry stay valid.', Body: SameSilicon },
  { id: 'terms', title: 'Seven pairs of terms to keep apart', notes: 'The first pair explains most of the history of this field: the arbiter PUF is unclonable and predictable at the same time. The Shannon and min-entropy pair decides how long your key really is. Cover the answers and explain each pair to somebody else.', refs: ['herder'], Body: Terms5 },
  { id: 'threshold', title: 'A cell near its decision point is a coin, far from it a fingerprint', notes: 'Each dot is a cell at its fixed mismatch. Noise is added at each reading. Read again several times: the red dots are always in the noise zone, though not always the same ones. The average error for Gaussian mismatch and noise is arctan(ratio)/π. This one picture explains reliability for every PUF in the module.', Body: Threshold },
  { id: 'metrics', title: 'Six metrics, and what each of them does not say', notes: 'The last column is the important one. Uniqueness of 50 % does not mean unpredictable: an arbiter PUF can have it. When you report a metric, give the number of chips, the number of readings, the corners, and a confidence interval.', refs: ['herder'], Body: MetricDefs },
  { id: 'verify', title: 'Authentication works while the two distributions stay apart', notes: 'Raise the error rate and the green distribution moves right. Lower the distance between chips and the blue one moves left. The limit trades false rejection against false acceptance. The model assumes independent bits; correlated bits make both tails heavier.', refs: ['suh'], Body: Verify },
  { id: 'race', lesson: '5.1', title: 'The arbiter PUF is a race whose track the challenge sets', notes: 'Click stages and watch the curve. Then fabricate another chip with the same challenge: the curve is completely different, and that is the fingerprint. The delays here are 100 ps with 1 ps of mismatch, so the race is decided by about one thousandth of the total delay.', refs: ['gassend'], Body: Race },
  { id: 'linear', lesson: '5.1', title: 'Sixty-four stages are only sixty-five numbers', notes: 'The top bars are fixed at fabrication. The challenge only sets the row of signs. The two results on the right are computed in different ways, stage by stage and as a sum, and always agree: the model is exact, not an approximation. Change one late bit: all signs before it flip.', refs: ['ruehrmair'], Body: Linear },
  { id: 'learn', lesson: '5.1', title: 'A thousand answers predict nearly all the others', notes: 'Press Attack for several sizes and see your points fall near the published ones. The dashed line is the rule of thumb. An eavesdropper who hears 100 pairs in each authentication has 1,000 after ten of them. The training here uses noise-free pairs.', refs: ['ruehrmair'], Body: Learn },
  { id: 'skew', lesson: '5.1', title: 'Routing skew makes all chips alike', notes: 'With a skew of one σ, 84 % of all chips give the same answer and uniqueness drops to about 27 %. This is the calculation to make before tape-out: extract the systematic difference of the two paths and compare it with the random σ. Each rule on the right removes one source of skew.', Body: Skew },
  { id: 'xor', lesson: '5.2', title: 'XOR makes the model harder and the answer noisier', notes: 'An XOR is wrong when an odd number of chains is wrong. At 1.5 % for each chain and ten chains, 13 % of the answers are wrong. The table shows published numbers for logistic regression from 2010. Computers are faster now, but the growth is the point.', refs: ['ruehrmair'], Body: XorTrade },
  { id: 'reliability', lesson: '5.2', title: 'An answer that wavers gives a single chain away', notes: 'This is the attack that ended the idea of simply adding chains. The XOR hides the sign of each chain but not its hesitation. Allowing each challenge only once stops this version, if hardware enforces it. It does not stop the 2023 attack, which uses related but never repeated challenges and works even on perfectly reliable XOR PUFs. The pair counts are from simulated PUFs in the paper.', refs: ['becker', 'chosen'], Body: Reliability },
  { id: 'family', lesson: '5.2', title: 'Two decades of strong PUFs follow one pattern', notes: 'New structure, some years of hope, a better attack. The last row differs in kind: the raw answers never leave the chip. But a hash needs exact bits, so error correction comes in. Becker showed that its public helper data can reveal reliability, so the attack applies here too. Then you should ask what the design offers over a weak PUF with a standard cipher.', refs: ['wisiol', 'becker', 'ruehrmair', 'chosen'], Body: StrongFamily },
  { id: 'claim', lesson: '5.2', title: 'Seven questions for a paper that claims resistance to learning', notes: 'Click each question. The one about features is often missed: a network that gets raw challenge bits has to discover the products of signs by itself, and its failure says little. For your own research, answer all seven before a reviewer asks.', refs: ['wisiol'], Body: Claim },
  { id: 'rings', lesson: '5.3', title: 'Two rings compared cancel temperature, except where they cross', notes: 'Choose A against B and heat the chip: the two lines cross at about 60 °C and the bit flips. C against D never crosses. So enrol at more than one temperature or keep a margin. The choice of the pair is public, so make it in a way that does not tell which ring is faster.', refs: ['suh'], Body: Rings },
  { id: 'orders', lesson: '5.3', title: 'All pairs of rings give many bits and little information', notes: 'For 128 rings: 8,128 comparisons but only 716 bits of order. The excess is a factor of eleven. This error still appears in papers. The green line is what you can use without further thought.', refs: ['suh'], Body: Orders },
  { id: 'sram', lesson: '5.3', title: 'A memory without data wakes up with a fingerprint', notes: 'Power up several times with “Show only the errors”: a small set of cells is responsible for most of them. That is why selecting or voting works. Then look at another chip: about half of the cells differ. The simulation assumes Gaussian mismatch and noise and no correlation between cells.', refs: ['guajardo'], Body: Sram },
  { id: 'compare', lesson: '5.3', title: 'SRAM, rings and arbiter side by side', notes: 'Read the last row first, then find the rows that justify it. The SRAM PUF wins in products because it needs no special layout and gives a bit for each cell. The arbiter PUF stays important because it teaches the modelling attack.', refs: ['herder', 'guajardo'], Body: Compare5 },
  { id: 'entropy', lesson: '5.4', title: 'A small bias costs little Shannon entropy and a lot of min-entropy', notes: 'At 58.6 % ones, Shannon says 0.979 and min-entropy says 0.771. For a key, use the second. The number of cells is before error correction; the next slides show how the helper data multiplies it. Correlation between neighbours lowers both and is not in this curve.', refs: ['sp90b'], Body: Entropy },
  { id: 'fuzzy', lesson: '5.4', title: 'The fuzzy extractor stores a difference, never the key', notes: 'Walk through the five steps. In step 4 click bits to add errors: two in one group are corrected, three are not. The construction is called code offset. The secret goes through a hash before it is used as a key.', refs: ['dodis', 'maes'], Body: Fuzzy },
  { id: 'keycalc', lesson: '5.4', title: 'Design a 128-bit key: failures and entropy are one account', notes: 'Set the outer code to none first, then add it back and watch the failure rate drop. Then move the bias to 52 % and see that the guaranteed entropy falls below 128 bits while the key still works at every start. The bound is a worst case; tighter ones exist, but a design has to argue for them.', refs: ['maes', 'delvaux'], Body: KeyCalc },
  { id: 'extractor', lesson: '5.4', title: 'The extractor adds its own attack surface', notes: 'Helper data lie in ordinary flash, so treat them as input from the enemy. The first row has recovered whole keys in published work. The third row links back to lesson 5.2: a key that never exists in memory can still be read from the decoder.', refs: ['delvaux'], Body: Extractor },
  { id: 'chain', lesson: '5.5', title: 'A random generator is four blocks with four different jobs', notes: 'Click the blocks. The small table is the most frequent exam question: a counter encrypted with AES passes every statistical test and has no entropy at all for whoever knows the key. So evidence for the source has to come from a physical model.', refs: ['sp90b'], Body: Chain },
  { id: 'jitter', lesson: '5.5', title: 'Randomness from jitter takes patience: it grows with √time', notes: 'The curve shows where the edge can be when you sample. When it is narrow, the attacker guesses the bit. When it covers a whole period, the bit is nearly fair. With 2 ps for each cycle you need about 62,500 cycles for an accumulated 500 ps, so about 16 kbit/s from one ring. Only thermal noise is counted.', refs: ['sp90b'], Body: Jitter },
  { id: 'health', lesson: '5.5', title: 'Health tests catch a dead source, not a weak one', notes: 'Switch between the three sources. For 0.5 bit of min-entropy the repetition test alarms at 61 equal bits. The von Neumann method balances independent bits exactly and yields at most a quarter of the input. If the bits are correlated its guarantee is gone, and a cryptographic conditioner is the safer choice.', refs: ['sp90b'], Body: Health },
  { id: 'choose', title: 'Start from the need, then choose the source', notes: 'Five common needs. The third one is the most debated: many papers use a strong PUF where a weak PUF with a standard cipher would have a proof. If your thesis argues for a strong PUF, this is the comparison the reviewers will ask for.', Body: Choose },
  { id: 'cases', title: 'Decide: five claims from data sheets and papers', notes: 'Answer first, then read the reason. Each claim or result is one you will meet in reviews. If you miss one, return to its lesson through the contents list.', Body: Quiz5 },
  { id: 'summary', title: 'What to take from this module', notes: 'Six sentences and seven formulas. If you can derive the formulas and give one example for each sentence, you are ready for the module review in the Academy.', Body: Sum5 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the paper or its free version. Simulated and illustrative parts are named as such on their slide or in its notes.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 5, refs, slides }
