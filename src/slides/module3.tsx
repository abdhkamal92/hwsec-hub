import { useMemo, useState } from 'react'
import { gcd, powmod } from '../lib/labmath'
import { hw8, humanTime } from '../lib/hw'
import { Cover, RefList } from './frame'
import { big, type Branch, Btn, Cases, Code, curve, Dim, Eq, Key, line, Num, P, Plot, Points, Range, Sheet, Split, Stack, Steps, T, Table, Taxonomy, tint, type Tone, tone, Txt, V } from './parts'
import { cpa, CPA_LEAK, CPA_SAMPLES, delayAt, hitChance, rhoOf, traces, tracesFor } from './sim'
import type { Deck, Slide } from './types'

/* ---------------------------------------------------------------- overview */
const FAMILIES: Branch[] = [
  { name: 'Listen', note: 'the chip works correctly, the attacker measures', t: 'blue', leaves: [
    { name: 'Timing', facts: [['What leaks', 'Running time depends on a secret'], ['Access needed', 'Often remote: a network is enough'], ['Classic work', 'Kocher, 1996'], ['Main defence', 'Constant-time code and data-oblivious hardware']] },
    { name: 'Cache', facts: [['What leaks', 'Which memory line the victim touched'], ['Access needed', 'Code running on the same machine'], ['Classic work', 'Prime+Probe (2006), Flush+Reload (2014)'], ['Main defence', 'No secret-dependent address, cache partitioning']] },
    { name: 'Power', facts: [['What leaks', 'Supply current follows the bits that toggle'], ['Access needed', 'Probe on the supply, sometimes an on-chip sensor'], ['Classic work', 'Kocher, Jaffe and Jun, 1999'], ['Main defence', 'Masking, with hiding as support']] },
    { name: 'EM', facts: [['What leaks', 'The field of local current loops'], ['Access needed', 'Small coil above the die, millimetres away'], ['Why it differs', 'It is local, so it sees past a filter at the supply pin'], ['Main defence', 'Masking, shields, small current loops']] },
    { name: 'Transient', facts: [['What leaks', 'Traces in the cache of work that was rolled back'], ['Access needed', 'Code running on the same core or machine'], ['Classic work', 'Spectre and Meltdown, 2018'], ['Main defence', 'Barriers, index masking, isolation, new silicon']] }] },
  { name: 'Disturb', note: 'the attacker makes the chip compute something wrong', t: 'red', leaves: [
    { name: 'Voltage glitch', facts: [['Physics', 'Lower supply, slower gates, setup time violated'], ['Precision', 'Nanoseconds in time, whole supply domain in space'], ['Equipment', 'A transistor and an FPGA'], ['Main defence', 'Voltage monitor, redundancy, encoded decisions']] },
    { name: 'Clock glitch', facts: [['Physics', 'One clock period shorter than the critical path'], ['Precision', 'A single cycle'], ['Equipment', 'Works only with an external clock'], ['Main defence', 'Internal oscillator, frequency monitor']] },
    { name: 'EM pulse', facts: [['Physics', 'A pulse induces current in the power grid and nets'], ['Precision', 'Nanoseconds, about a millimetre'], ['Equipment', 'Pulse generator and coil, package may stay closed'], ['Main defence', 'Local detectors, redundancy']] },
    { name: 'Laser', facts: [['Physics', 'Photocurrent in a junction flips a node'], ['Precision', 'Nanoseconds, about a micrometre'], ['Equipment', 'Open package and an optical bench'], ['Main defence', 'Light sensors, shields, error detection']] },
    { name: 'Rowhammer', facts: [['Physics', 'Repeated activation drains charge from neighbour rows'], ['Access needed', 'Software only'], ['Classic work', 'Kim et al., 2014'], ['Main defence', 'Activation counting for each row (PRAC)']] }] },
  { name: 'Walk in', note: 'the attacker uses access that somebody left or built', t: 'gold', leaves: [
    { name: 'Trojan', facts: [['What it is', 'Logic added by somebody in the supply chain'], ['Access needed', 'One stage between RTL and package'], ['Why tests miss it', 'The trigger is chosen so that tests do not reach it'], ['Main defence', 'Information-flow checks, filled layout, imaging of samples']] },
    { name: 'Debug and scan', facts: [['What it is', 'A test port that is still open in the field'], ['Access needed', 'The pins'], ['Why it is severe', 'A scan chain shifts out every flip-flop'], ['Main defence', 'Clear secrets on test entry, then authenticate or fuse off']] },
    { name: 'Bus probing', facts: [['What it is', 'Reading or replaying traffic between two chips'], ['Access needed', 'The board, a probe or an interposer'], ['Classic victims', 'External memory, discrete TPMs'], ['Main defence', 'Encryption with integrity and freshness']] }] },
]
const Map3 = () => <Taxonomy root="Attacks on a chip" branches={FAMILIES} />

const Axes = () => <Table size={18} pad={8} cols="15% 28% 30% 27%" head={['Axis', 'One end', 'Other end', 'Why you ask']} rows={[
  ['Activity', <><T t="blue">Passive</T>: only measures, for example a power trace</>, <><T t="red">Active</T>: changes the conditions, for example a glitch</>, 'Sensors can notice an active attack, never a passive one'],
  ['Invasiveness', <><T t="blue">Non-invasive</T>: package closed, pins and air</>, <><T t="red">Semi-invasive</T>: die exposed, no contact. <T t="red">Invasive</T>: probes and FIB on metal</>, 'Sets the cost and leaves evidence'],
  ['Distance', <><T t="blue">Remote</T>: packets or a shared machine</>, <><T t="red">Physical</T>: the device is in the attacker’s hands</>, 'Decides whether one attacker reaches one victim or a million'],
  ['Preparation', <><T t="blue">Non-profiled</T>: only the target device</>, <><T t="red">Profiled</T>: a twin chip is measured first</>, 'Profiling can cut the traces from the target to a handful'],
  ['Observation', <><T t="blue">First order</T>: one point in time</>, <><T t="red">Higher order</T>: several points combined</>, 'Masking stops the first and only raises the price of the second'],
]} />

const Terms3 = () => <Table size={18} pad={9} cols="25% 37.5% 37.5%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Side channel / covert channel', 'The victim leaks without wanting to', 'Sender and receiver cooperate to get around a rule'],
  ['Leakage / exploitability', 'A test finds that the data matter (TVLA)', 'An attack recovers the key with a stated number of traces'],
  ['Fault / glitch', 'The wrong value inside the chip', 'The disturbance that caused it. In masking, “glitch” also means a short false transition of a gate'],
  ['Hiding / masking', 'Makes the signal smaller or the noise larger', 'Splits the secret into random shares, so that one share says nothing'],
  ['Error detection / fault resistance', 'Catches random errors, for example CRC', 'Holds against an attacker who chooses the error and repeats it'],
  ['Bug / Trojan', 'A mistake, usually visible if you look for it', 'Built on purpose, and built to stay unseen'],
  ['Architecture / microarchitecture', 'What the manual promises: registers and memory', 'How it is done: caches, predictors, buffers. Spectre lives here'],
]} />

function Divide() {
  const [n, set] = useState(16)
  const bar = (v: number) => `${Math.max(1.2, (v / (32 * 8)) * 100)}%`
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={40}>
      <Stack center gap={26}>
        <Range label="Secret length in bytes" value={n} min={1} max={32} onChange={set} />
        <div><P><b>Guess everything at once:</b> 256<sup>{n}</sup> = 2<sup>{8 * n}</sup> tries</P><div className="mt-2 h-9 rounded-md" style={{ width: bar(8 * n), background: tone('red') }} /></div>
        <div><P><b>Confirm one byte at a time:</b> {n} × 256 = {(n * 256).toLocaleString('en')} tries, about 2<sup>{Math.log2(n * 256).toFixed(0)}</sup></P><div className="mt-2 h-9 rounded-md" style={{ width: bar(Math.log2(n * 256)), background: tone('blue') }} /></div>
        <Dim>Bars show the exponent. Each extra byte multiplies the first number by 256 and adds 256 to the second.</Dim>
      </Stack>
      <Stack center><Points items={[<><b>Timing:</b> was the first byte right?</>, <><b>Power:</b> does this key byte predict the current?</>, <><b>Faults:</b> which key bytes explain this wrong output?</>, <><b>Cache:</b> which line did this index touch?</>]} /><Key>A leak does not need to show the key. It only has to confirm a partial guess.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 3.1 */
const PIN = [7, 2, 9, 4]
function EarlyExit() {
  const [g, set] = useState([0, 0, 0, 0])
  const [ct, setCt] = useState(false)
  const [log, setLog] = useState<{ g: number[]; ok: number }[]>([])
  const right = (() => { let i = 0; while (i < 4 && g[i] === PIN[i]) i++; return i })(), steps = ct ? 4 : Math.min(4, right + 1)
  const change = (i: number) => { const x = g.map((v, j) => (j === i ? (v + 1) % 10 : v)); set(x); let k = 0; while (k < 4 && x[k] === PIN[k]) k++; setLog([{ g: x, ok: ct ? 4 : Math.min(4, k + 1) }, ...log].slice(0, 9)) }
  return (
    <Split cols="500px minmax(0, 1fr)" gap={44}>
      <Stack center gap={20}>
        <P>Find the four-digit code. Click a digit to raise it, and watch only the time.</P>
        <div className="flex gap-3">{g.map((v, i) => <button key={i} onClick={() => change(i)} aria-label={`Digit ${i + 1}: ${v}`} className="grid h-24 w-24 place-items-center rounded-2xl border-2 font-mono font-bold" style={{ fontSize: 48, borderColor: 'var(--d-line)', background: 'var(--d-card)' }}>{v}</button>)}</div>
        <div className="flex gap-3"><Btn on={!ct} onClick={() => { setCt(false); setLog([]) }}>Stops at first error</Btn><Btn on={ct} onClick={() => { setCt(true); setLog([]) }}>Constant time</Btn></div>
        <Num label="Comparison time" value={`${steps * 2} µs`} t={ct ? 'green' : 'red'} sub={right === 4 ? 'The lock opens.' : ct ? 'Always the same. Only 10,000 blind tries are left.' : `${steps} of 4 digits were compared.`} />
      </Stack>
      <Stack center gap={9}><Dim>Your last tries, newest first</Dim>{log.length === 0 ? <P>No tries yet. With the leak, 40 tries are always enough.</P> : log.map((x, i) => <div key={i} className="flex items-center gap-4"><span className="w-20 font-mono" style={{ fontSize: 20 }}>{x.g.join('')}</span><span className="h-7 rounded" style={{ width: x.ok * 105, background: tone(ct ? 'green' : 'red') }} /><span style={{ fontSize: 16 }}>{x.ok * 2} µs</span></div>)}</Stack>
    </Split>
  )
}
const TimeSources = () => <Stack gap={18}><Table cols="21% 31% 26% 22%" head={['Source', 'Example', 'What it reveals', 'Rule that removes it']} rows={[
  ['Branch', <code>if (bit) multiply()</code>, 'The bit itself', 'No branch on a secret'],
  ['Memory address', <code>T[x ^ k]</code>, 'The cache line: with 64-byte lines and 4-byte entries, the upper 4 bits of the index', 'No secret in an address'],
  ['Variable-time instruction', 'Division, some multipliers', 'The size of an operand', 'Only instructions listed as data-independent (Zkt, DIT)'],
  ['Prefetcher', 'Data that look like a pointer (GoFetch, 2024)', 'Whether a secret value looks like an address', 'Turn it off, or blind the data'],
  ['Clock frequency', 'Power-dependent boost (Hertzbleed, 2022)', 'Hamming weight, through the speed', 'Masking, or a fixed frequency'],
]} /></Stack>

const CacheTypes = () => <Table cols="17% 28% 15% 17% 23%" head={['Technique', 'What the attacker does', 'Shared memory', 'Resolution', 'Signal']} rows={[
  ['Evict+Time', 'Evicts a set, then times the whole victim call', 'Not needed', 'One cache set', 'The victim is slower if it used that set'],
  ['Prime+Probe', 'Fills a set with own data, waits, reads it again', 'Not needed', 'One cache set', 'Own data are slow: the victim pushed them out'],
  ['Flush+Reload', 'Flushes a shared line, waits, reads it', 'Needed', 'One line, 64 bytes', 'Fast read: the victim loaded it'],
  ['Flush+Flush', 'Flushes a shared line twice, times the second flush', 'Needed', 'One line, 64 bytes', 'Slower flush: the line was in the cache. The attacker itself makes almost no cache misses'],
]} />

function FlushReload() {
  const [secret, set] = useState(11)
  const p = 6, hot = secret ^ p
  return <Steps steps={[
    ['Flush', 'The attacker removes all 16 lines of the shared table from the cache.'],
    ['Victim runs', 'It reads T[p ⊕ k]. One line comes back into the cache. The program’s result is correct.'],
    ['Reload', 'The attacker reads every line and measures the time. One of them is fast.'],
    ['Solve', 'The fast line number is the upper half of p ⊕ k. The attacker knows p, so XOR gives the upper half of k.'],
  ]} view={(i) => (
    <Stack center gap={16}>
      <svg viewBox="0 0 720 330" className="w-full" role="img" aria-label="Sixteen cache lines and their reload times">
        {Array.from({ length: 16 }, (_, j) => {
          const cached = i >= 1 && j === hot, x = 14 + j * 44, ns = i >= 2 ? (j === hot ? 40 : 200 + ((j * 37) % 30)) : 0
          return <g key={j}><rect x={x} y={250} width={36} height={36} rx={5} fill={cached ? tone('red') : 'var(--d-card)'} stroke="var(--d-line)" /><Txt x={x + 18} y={274} c={cached ? 'var(--d-bg)' : 'var(--d-text)'} b>{j}</Txt>
            {i >= 2 && <><rect x={x + 5} y={240 - ns * 0.85} width={26} height={ns * 0.85} rx={3} fill={j === hot ? tone('red') : tone('blue')} /><Txt x={x + 18} y={233 - ns * 0.85} size={15}>{ns}</Txt></>}</g>
        })}
        <Txt x={360} y={314} c="var(--d-mut)">{i >= 2 ? 'Reload time in cycles (illustrative) for each line of the table' : 'Lines of the table: filled = in the cache'}</Txt>
      </svg>
      <div className="grid grid-cols-3 gap-4" style={{ visibility: i === 3 ? 'visible' : 'hidden' }}><Num label="Fast line" value={hot} t="red" /><Num label="Known p, upper half" value={p} t="blue" /><Num label={`k = ${hot} ⊕ ${p}`} value={hot ^ p} t="gold" sub="4 of 8 key bits, from one measurement" /></div>
      <div className="no-print"><Btn onClick={() => set((secret * 5 + 3) % 16)}>Try another key</Btn></div>
    </Stack>
  )} />
}
function ConstantTime() {
  const [ratio, set] = useState(200)
  const n = 32 * ratio * ratio
  return (
    <Split gap={36}>
      <Stack gap={14}>
        <Dim>Leaks the position of the first difference</Dim>
        <Code size={16}>{'for (i = 0; i < n; i++)\n  if (a[i] != b[i]) return 0;   // early exit\nreturn 1;'}</Code>
        <Dim>Reads every byte, takes no decision on the way</Dim>
        <Code size={16}>{'diff = 0;\nfor (i = 0; i < n; i++) diff |= a[i] ^ b[i];\nreturn ((diff - 1) >> 8) & 1;'}</Code>
        <Points size={17} gap={7} items={['No secret decides a branch, an address, or the operand of a variable-time instruction.', 'Check the binary: a compiler may turn a mask back into a branch.', 'Constant time means independent of the secret, not always equal.']} />
      </Stack>
      <Stack gap={20}>
        <P>Is random delay enough? It only raises the noise.</P>
        <Eq><V>N</V> ≈ 32 · (<V>σ</V> / Δ)<sup>2</sup></Eq>
        <Range label="Noise compared with the leak, σ / Δ" value={ratio} min={1} max={1000} onChange={set} />
        <div className="grid grid-cols-2 gap-4"><Num label="Measurements for each guess" value={big(n)} t="red" /><Num label="At 10,000 requests per second" value={humanTime(n / 1e4)} t="blue" /></div>
        <Dim>Two averages are separated by four standard deviations. The delay buys a square, never a wall.</Dim>
        <Key>Random delay is a price for the attacker. Constant time removes the product.</Key>
      </Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 3.2 */
const bits8 = (v: number) => Array.from({ length: 8 }, (_, i) => (v >> (7 - i)) & 1)
function Toggle8() {
  const [old, setOld] = useState(0b10110010), [now, setNow] = useState(0b01100111)
  const row = (label: string, v: number, set: (v: number) => void) => (
    <div className="flex items-center gap-4"><span className="w-24" style={{ fontSize: 18 }}>{label}</span>{bits8(v).map((b, i) => <button key={i} onClick={() => set(v ^ (1 << (7 - i)))} aria-label={`${label} bit ${7 - i}: ${b}`} className="grid h-12 w-12 place-items-center rounded-lg border font-mono font-bold" style={{ fontSize: 22, borderColor: 'var(--d-line)', background: b ? tint('gold', 35) : 'var(--d-card)' }}>{b}</button>)}</div>
  )
  const hd = hw8(old ^ now), pulse = (x: number) => Math.exp(-(((x - 0.3) / 0.05) ** 2)) + 0.45 * Math.exp(-(((x - 0.42) / 0.07) ** 2))
  return (
    <Split cols="600px minmax(0, 1fr)" gap={36}>
      <Stack center gap={16}>
        <P>Click the bits of a register before and after the clock edge.</P>
        {row('Old value', old, setOld)}{row('New value', now, setNow)}
        <div className="flex items-center gap-4"><span className="w-24" style={{ fontSize: 18 }}>Toggles</span>{bits8(old ^ now).map((b, i) => <span key={i} className="grid h-12 w-12 place-items-center font-bold" style={{ fontSize: 24, color: tone('red') }}>{b ? '↕' : ''}</span>)}</div>
        <div className="grid grid-cols-2 gap-4"><Num label="Hamming weight of new" value={hw8(now)} t="gold" sub="Model for a precharged bus" /><Num label="Hamming distance" value={hd} t="red" sub="Model for an overwritten register" /></div>
      </Stack>
      <Stack center gap={14}>
        <Plot w={500} h={300} x={[0, 1]} y={[0, 9]} xt={[]} yt={[0, 4, 8]} xl="time within one clock cycle" yl="supply current">{(X, Y) => <path d={curve((x) => 0.4 + hd * pulse(x), 0, 1, X, Y)} fill="none" stroke={tone('red')} strokeWidth={3} />}</Plot>
        <Eq size={21}><V>Q</V> ≈ <V>toggles</V> · <V>C</V> · <V>V</V><sub>DD</sub></Eq>
        <P size={18}>A gate that does not switch draws almost nothing. So the current counts the bits that changed. For a random byte both models have mean 4 and variance 2.</P>
      </Stack>
    </Split>
  )
}
const PowerTypes = () => <Table size={18} pad={9} cols="17% 27% 16% 18% 22%" head={['Method', 'Idea', 'Twin device', 'Typical traces', 'Stopped by']} rows={[
  ['SPA', 'Read operations directly from one trace, for example square or multiply', 'No', '1 to a few', 'Regular execution'],
  ['DPA', 'Split traces by one predicted bit, compare the two means', 'No', 'Hundreds to millions', 'Masking, hiding'],
  ['CPA', 'Correlate a predicted Hamming weight or distance with each sample', 'No', 'Fewer than DPA if the model fits', 'Masking, hiding'],
  ['Template', 'Learn mean and covariance for each value, then classify', 'Yes', 'Few from the target', 'Masking, and few uses for each key'],
  ['Deep learning', 'A network learns the classification, tolerates jitter and works on raw traces', 'Yes', 'Few from the target', 'Masking of sufficient order'],
  ['Higher order', 'Combine several samples to remove the mask', 'Either', 'Grows exponentially with the order', 'More shares, more noise'],
]} />

function CpaLive() {
  const [n, setN] = useState(1000), [sigma, setS] = useState(6), [key, setKey] = useState(0x3c)
  const tr = useMemo(() => traces(1000, sigma, key), [sigma, key])
  const r = useMemo(() => cpa(tr, n), [tr, n])
  const peaks = r.map((a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0))
  const best = peaks.indexOf(Math.max(...peaks)), rank = peaks.filter((v) => v > peaks[key]).length + 1
  const hex = (v: number) => '0x' + v.toString(16).padStart(2, '0')
  return (
    <Split cols="350px minmax(0, 1fr)" gap={32}>
      <Stack center gap={20}>
        <Range label="Traces" value={n} min={10} max={1000} step={10} onChange={setN} />
        <Range label="Noise σ, in units of one bit" value={sigma} min={0.5} max={15} step={0.5} onChange={setS} />
        <div className="grid grid-cols-2 gap-3"><Num label="Best guess" value={hex(best)} t={best === key ? 'green' : 'red'} sub={best === key ? 'Correct' : 'Wrong'} /><Num label="Rank of right key" value={rank} t="gold" sub={`key is ${hex(key)}`} /></div>
        <Num label="Expected traces for certainty" value={big(tracesFor(rhoOf(2 / sigma ** 2)))} t="blue" sub={`from ρ = ${rhoOf(2 / sigma ** 2).toFixed(2)}`} />
        <div className="no-print"><Btn onClick={() => setKey((key * 73 + 41) % 256)}>New secret key</Btn></div>
      </Stack>
      <Stack center gap={8}>
        <Plot w={760} h={440} x={[0, CPA_SAMPLES - 1]} y={[-1, 1]} xt={[0, 10, 20, 30, 40]} yt={[-1, -0.5, 0, 0.5, 1]} xl="time sample" yl="correlation ρ of each key guess">{(X, Y) => <>
          <path d={r.map((a, k) => (k === key ? '' : line(Array.from(a, (v, t) => [X(t), Y(v)])))).join('')} fill="none" stroke="var(--d-mut)" strokeWidth={0.7} opacity={0.3} />
          <path d={line(Array.from(r[key], (v, t) => [X(t), Y(v)]))} fill="none" stroke={tone('red')} strokeWidth={3} />
          <Txt x={X(CPA_LEAK)} y={Y(Math.max(r[key][CPA_LEAK], 0.1)) - 12} c={tone('red')} b>right key</Txt>
        </>}</Plot>
        <Dim>256 guesses for one byte, computed now from simulated traces of an AES S-box output.</Dim>
      </Stack>
    </Split>
  )
}
function HowMany() {
  const [db, set] = useState(-1)
  const snr = 10 ** db, rho = rhoOf(snr), N = tracesFor(rho)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={32}>
      <Plot w={690} h={500} x={[1e-4, 1]} y={[10, 1e12]} logX logY xt={[1e-4, 1e-3, 1e-2, 1e-1, 1]} yt={[1e2, 1e4, 1e6, 1e8, 1e10]} fx={(v) => String(v)} fy={(v) => `10${[...String(Math.log10(v))].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}`} xl="signal-to-noise ratio of the unprotected signal" yl="traces needed">{(X, Y) => <>
        <clipPath id="hm"><rect x={X(1e-4)} y={Y(1e12)} width={X(1) - X(1e-4)} height={Y(10) - Y(1e12)} /></clipPath>
        <g clipPath="url(#hm)">{[1, 2, 3].map((d) => <path key={d} d={curve((s) => tracesFor(rhoOf(s)) * (1 / rhoOf(s) ** 2) ** (d - 1), 1e-4, 1, X, Y, true)} fill="none" stroke={tone((['red', 'gold', 'green'] as Tone[])[d - 1])} strokeWidth={3} />)}</g>
        <Txt x={X(0.0015)} y={Y(9e4)} c={tone('red')} a="start" b>no mask</Txt><Txt x={X(0.0006)} y={Y(4e8)} c={tone('gold')} a="start" b>2 shares</Txt><Txt x={X(0.0013)} y={Y(6e10)} c={tone('green')} a="start" b>3 shares</Txt>
        <line x1={X(snr)} x2={X(snr)} y1={Y(10)} y2={Y(1e12)} stroke="var(--d-text)" strokeDasharray="5 5" /><circle cx={X(snr)} cy={Y(N)} r={7} fill={tone('red')} />
      </>}</Plot>
      <Stack center gap={18}>
        <Range label="SNR" value={db} min={-4} max={0} step={0.1} onChange={set} show={snr.toPrecision(2)} />
        <Eq size={22}><V>ρ</V> = 1 / √(1 + 1/SNR), <V>N</V> ≈ 28 / <V>ρ</V><sup>2</sup></Eq>
        <div className="grid grid-cols-2 gap-3"><Num label="Correlation ρ" value={rho.toFixed(3)} t="blue" /><Num label="Traces, no mask" value={big(N)} t="red" /></div>
        <Points size={18} gap={9} items={[<><T t="red">Hiding</T> moves you left on the same line: half the ρ costs four times the traces.</>, <><T t="green">Masking</T> changes the slope: each share multiplies the effort by about 1/ρ<sup>2</sup>.</>]} />
        <Dim size={15}>The masked lines are an idealised scaling law. A glitch or a coupling between shares brings a real design back towards the red line.</Dim>
      </Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 3.3 */
const TOOLS: { name: string; time: number; space: number; t: Tone; facts: [string, string][] }[] = [
  { name: 'Clock', time: 5, space: 10000, t: 'blue', facts: [['Reaches', 'The whole clock domain'], ['Needs', 'An external clock input'], ['Good for', 'Skipping one instruction in an older microcontroller']] },
  { name: 'Voltage', time: 25, space: 10000, t: 'green', facts: [['Reaches', 'The whole supply domain'], ['Needs', 'A transistor, an FPGA, a cut supply line'], ['Good for', 'Secure-boot checks and read protection']] },
  { name: 'EM pulse', time: 10, space: 1000, t: 'gold', facts: [['Reaches', 'About a millimetre'], ['Needs', 'Pulse generator and coil, package often closed'], ['Good for', 'One block of an SoC without touching the board']] },
  { name: 'Laser', time: 3, space: 1.5, t: 'red', facts: [['Reaches', 'About a micrometre, single cells'], ['Needs', 'Open package, thinned die, optical bench'], ['Good for', 'Flipping a chosen bit in a register or SRAM']] },
]
function FaultTools() {
  const [i, set] = useState(3), s = TOOLS[i]
  return (
    <Split cols="minmax(0, 1fr) 380px" gap={32}>
      <Plot w={720} h={490} x={[1, 100]} y={[0.5, 30000]} logX logY xt={[1, 10, 100]} yt={[1, 10, 100, 1000, 10000]} fx={(v) => `${v} ns`} fy={(v) => (v < 1000 ? `${v} µm` : `${v / 1000} mm`)} xl="precision in time" yl="size of the area that is disturbed">{(X, Y) => TOOLS.map((k, j) => <g key={k.name} onClick={() => set(j)} className="cursor-pointer"><circle cx={X(k.time)} cy={Y(k.space)} r={i === j ? 26 : 19} fill={tone(k.t)} opacity={i === j ? 1 : 0.6} /><Txt x={X(k.time) + 34} y={Y(k.space) + 6} a="start" size={19} b>{k.name}</Txt></g>)}</Plot>
      <Stack center gap={16}><div className="flex flex-wrap gap-2">{TOOLS.map((k, j) => <Btn key={k.name} on={i === j} t={k.t} onClick={() => set(j)}>{k.name}</Btn>)}</div><Sheet title={s.name} t={s.t} facts={s.facts} /><Dim size={15}>Positions are orders of magnitude, not data-sheet values.</Dim></Stack>
    </Split>
  )
}
const PATHS: [string, number][] = [['Branch decision', 0.8], ['Adder carry', 0.68], ['S-box output', 0.55], ['Shift register', 0.3]]
function Glitch() {
  const [v, set] = useState(0.9)
  const k = delayAt(v)
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={36}>
      <Stack center gap={14}>
        <svg viewBox="0 0 720 360" className="w-full" role="img" aria-label="Delay of four paths against the clock period">
          <line x1={560} x2={560} y1={14} y2={318} stroke={tone('gold')} strokeWidth={3} strokeDasharray="7 6" /><Txt x={560} y={344} c={tone('gold')} b>clock edge</Txt>
          {PATHS.map(([name, d], i) => { const len = d * k, bad = len > 1, y = 40 + i * 72; return <g key={name}><Txt x={170} y={y + 24} a="end" size={18}>{name}</Txt><rect x={184} y={y} width={Math.min(520, len * 376)} height={36} rx={6} fill={tone(bad ? 'red' : 'blue')} style={{ transition: 'width .15s' }} />{bad && <Txt x={Math.min(690, 184 + len * 376 - 10)} y={y + 24} a="end" c="var(--d-bg)" b>too late</Txt>}</g> })}
        </svg>
        <Key>Slow paths fail, short paths still pass. That selectivity makes a fault useful to the attacker.</Key>
      </Stack>
      <Stack center gap={20}>
        <Range label="Supply during the glitch" value={v} min={0.55} max={0.9} step={0.01} onChange={set} show={`${v.toFixed(2)} V`} />
        <Num label="Every gate is slower by" value={`× ${k.toFixed(2)}`} t={k * 0.8 > 1 ? 'red' : 'blue'} sub="alpha-power model, Vth 0.35 V, α = 1.3" />
        <Eq size={22}><V>T</V><sub>clk</sub> ≥ <V>t</V><sub>clk-q</sub> + <V>t</V><sub>logic</sub> + <V>t</V><sub>setup</sub></Eq>
        <P size={18}>Sign-off checks this at the corners you chose. The attacker leaves those corners for a few nanoseconds.</P>
      </Stack>
    </Split>
  )
}
const FaultModels = () => <Table size={18} pad={9} cols="20% 24% 32% 24%" head={['Analysis', 'Fault it needs', 'How the key appears', 'Beaten by']} rows={[
  ['Check bypass', 'One skipped or changed instruction', 'It does not need to: “signature valid” becomes true', 'Encoded decisions, repeated checks, random delay'],
  ['Bellcore, RSA-CRT', 'Any error in one of the two halves', <>gcd(<V>s′</V><sup>e</sup> − <V>m</V>, <V>n</V>) is a prime factor</>, 'Verify the signature before output'],
  ['Differential (DFA)', 'A random byte near the last rounds', 'Right and wrong ciphertext leave few candidates for each key byte', 'Compute twice in a different form, release nothing wrong'],
  ['Safe error', 'A fault that may have no effect', 'Whether the result changed tells which path was used', 'No dummy operations that depend on the key'],
  ['Statistical, ineffective (SIFA)', 'A biased fault, only correct outputs are kept', 'The bias of the unharmed cases', 'Error correction instead of detection alone, combined with masking'],
]} />
function OneFault() {
  const n = 143, e = 7, m = 5, s = 125, bad = 37, c = powmod(bad, e, n)
  return <Steps steps={[
    ['Normal signature', 'The device computes one half modulo 11 and one half modulo 13, then joins them. It is about four times faster than without the split.'],
    ['Glitch in one half', 'Only the half modulo 13 is disturbed. The other half stays right.'],
    ['Attacker undoes the signature', 'Raising the faulty signature to the public exponent should give m. It gives something else.'],
    ['Subtract and take the gcd', 'The difference is a multiple of 11 but not of 13. One division algorithm gives the secret prime.'],
  ]} view={(i) => (
    <Stack center gap={20}>
      <div className="grid grid-cols-2 gap-4">{([['mod 11', 4, 4], ['mod 13', 8, 11]] as const).map(([h, a, b], j) => <div key={h} className="rounded-2xl px-6 py-5" style={{ background: i >= 1 && j === 1 ? tint('red', 20) : 'var(--d-card)' }}><Dim>Half {h}</Dim><div className="font-display font-bold" style={{ fontSize: 44, color: tone(i >= 1 && j === 1 ? 'red' : 'blue') }}>{i >= 1 ? b : a}</div><Dim>{i >= 1 && j === 1 ? `should be ${a}` : 'correct'}</Dim></div>)}</div>
      <Eq>signature <V>s</V>{i ? '′' : ''} = {i ? bad : s}<span style={{ marginLeft: 28, color: 'var(--d-mut)' }}>n = 143, e = 7, m = 5</span></Eq>
      <div style={{ visibility: i >= 2 ? 'visible' : 'hidden' }}><Eq><V>s′</V><sup>7</sup> mod 143 = <T t="red">{c}</T>, not {m}</Eq></div>
      <div style={{ visibility: i >= 3 ? 'visible' : 'hidden' }}><Eq>gcd({c} − {m}, 143) = gcd({c - m}, 143) = <T t="gold">{gcd(c - m, n)}</T></Eq><P>143 / 11 = 13. Both primes are known, so the private key is known.</P></div>
    </Stack>
  )} />
}

/* ---------------------------------------------------------------- 3.4 */
// lowest hammer count to the first bit flip (each of the two neighbours is activated that many times): Kim et al., ISCA 2020
const HC: [string, number][] = [['DDR3, older', 69200], ['DDR3, newer', 22400], ['DDR4, older', 17500], ['DDR4, newer', 10000], ['LPDDR4 1x', 16800], ['LPDDR4 1y', 4800]]
function Hammer() {
  const [n, setN] = useState(8000), [both, setBoth] = useState(true), [g, setG] = useState(3)
  const need = HC[g][1] * (both ? 1 : 2), charge = Math.max(0, 1 - (n / need) * 0.5), flip = n >= need, acts = n * (both ? 2 : 1), ms = acts * 46e-6
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={12}>
        <svg viewBox="0 0 700 400" className="w-full" role="img" aria-label="Five memory rows with the victim in the middle">
          {[0, 1, 2, 3, 4].map((r) => { const y = 14 + r * 72, ag = r === 1 || (both && r === 3), vic = r === 2; return <g key={r}>
            <rect x={150} y={y} width={540} height={54} rx={8} fill={ag ? tint('red', 26) : 'var(--d-card)'} stroke={ag ? tone('red') : 'var(--d-line)'} strokeWidth={ag ? 2.5 : 1} />
            <Txt x={138} y={y + 33} a="end" c={ag ? tone('red') : vic ? tone('gold') : 'var(--d-mut)'} b={ag || vic}>{ag ? 'aggressor row' : vic ? 'victim row' : 'row'}</Txt>
            {Array.from({ length: 12 }, (_, c) => { const weak = vic && c === 7, q = weak ? charge : vic ? 1 - (1 - charge) * 0.45 : 1; return <g key={c}><rect x={164 + c * 43} y={y + 9} width={30} height={36} rx={4} fill="none" stroke={weak && flip ? tone('red') : 'var(--d-mut)'} strokeWidth={weak && flip ? 3 : 1} /><rect x={166 + c * 43} y={y + 11 + 32 * (1 - q)} width={26} height={32 * q} rx={2} fill={weak && flip ? tone('red') : tone('blue')} opacity={0.8} /></g> })}
          </g> })}
          <Txt x={420} y={392} c="var(--d-mut)">Fill level = charge left. The weakest cell flips when it falls below one half.</Txt>
        </svg>
        <div className="flex gap-3"><Btn on={both} onClick={() => setBoth(true)}>Both neighbours</Btn><Btn on={!both} onClick={() => setBoth(false)}>One neighbour</Btn></div>
      </Stack>
      <Stack center gap={18}>
        <Range label="Activations of each aggressor" value={n} min={0} max={80000} step={400} onChange={setN} show={n.toLocaleString('en')} />
        <Num label="Weakest cell" value={flip ? 'Bit flipped' : 'Still correct'} t={flip ? 'red' : 'green'} sub={`${ms.toFixed(2)} ms of a 64 ms refresh window used`} />
        <div><Dim>Lowest count to the first flip, by memory type. Click one.</Dim><div className="mt-2 flex flex-col gap-1.5">{HC.map(([name, v], i) => <button key={name} onClick={() => setG(i)} aria-pressed={i === g} className="flex items-center gap-3 rounded-md px-2 py-1 text-left" style={{ background: i === g ? tint('hue', 18) : undefined, fontSize: 16 }}><span className="w-28 shrink-0">{name}</span><span className="h-4 rounded-sm" style={{ width: (v / 69200) * 170, background: tone(i === g ? 'red' : 'mut') }} /><span className="tabular-nums">{(v / 1000).toFixed(1)}k</span></button>)}</div></div>
        <Dim size={15}>One-sided hammering is drawn as half as effective, a simplification.</Dim>
      </Stack>
    </Split>
  )
}
const RACE: { year: string; name: string; side: Tone; text: string }[] = [
  { year: '2014', name: 'Rowhammer', side: 'red', text: 'Kim et al. flip bits with plain reads. Most of the tested DDR3 modules are affected.' },
  { year: '2015 on', name: 'Faster refresh, ECC', side: 'green', text: 'The window shrinks, single flips are corrected. Several flips in one word still pass.' },
  { year: 'DDR4', name: 'Target row refresh', side: 'green', text: 'A small tracker refreshes neighbours of rows that look busy. Its rules are secret.' },
  { year: '2020', name: 'TRRespass', side: 'red', text: 'Many aggressor rows at once overflow the tracker. The secret rules were measured.' },
  { year: '2024', name: 'PRAC in the DDR5 standard', side: 'green', text: 'A counter for every row and an alert to the controller. Costs time: a study reports under 13 % slowdown at today’s thresholds.' },
  { year: '2025', name: 'Phoenix', side: 'red', text: 'Follows the refresh pattern of DDR5 without PRAC. All 15 tested modules of one maker flipped, root in under two minutes.' },
]
function Arms() {
  const [i, set] = useState(5), s = RACE[i]
  return (
    <Stack center gap={26}>
      <svg viewBox="0 0 1168 210" className="w-full" role="img" aria-label="Timeline of attacks and defences">
        <line x1={20} x2={1148} y1={105} y2={105} stroke="var(--d-line)" strokeWidth={4} />
        {RACE.map((r, j) => { const x = 100 + j * 193, up = r.side === 'red'; return <g key={r.name} onClick={() => set(j)} className="cursor-pointer"><line x1={x} x2={x} y1={105} y2={up ? 66 : 144} stroke={tone(r.side)} strokeWidth={3} /><circle cx={x} cy={105} r={i === j ? 15 : 10} fill={tone(r.side)} /><Txt x={x} y={up ? 54 : 168} size={18} b>{r.name.replace(' in the DDR5 standard', '')}</Txt><Txt x={x} y={up ? 30 : 190} c="var(--d-mut)">{r.year}</Txt></g> })}
        <Txt x={4} y={16} a="start" c={tone('red')} b>attack</Txt><Txt x={4} y={204} a="start" c={tone('green')} b>defence</Txt>
      </svg>
      <div className="rounded-2xl px-7 py-5" style={{ background: tint(s.side, 15) }}><P size={22}><T t={s.side}>{s.name}, {s.year}.</T> {s.text}</P></div>
      <Split cols="1fr 1fr 1fr" style={{ height: 'auto' }}>
        <P size={18}><b>What a flip buys.</b> A changed page-table entry can point to another page table. From then on all memory is open.</P>
        <P size={18}><b>Why the first defences fell.</b> The tracker was approximate and its rules were secret. Attackers measured the rules.</P>
        <P size={18}><b>Why counting is different.</b> An exact counter for each row gives a bound that can be argued about.</P>
      </Split>
    </Stack>
  )
}

/* ---------------------------------------------------------------- 3.5 */
function Spectre() {
  const s = 5
  return <Steps cols="430px minmax(0, 1fr)" steps={[
    ['Train', 'Call the function with valid x several times. The predictor learns that the check passes.'],
    ['Prepare', 'Flush len and the probe array. Now the check will be slow.'],
    ['Guess', 'Call with x outside the array. While len is loading, the processor goes on, reads the secret, and loads probe[secret].'],
    ['Roll back', 'len arrives, the check fails. Registers are restored. The cache is not.'],
    ['Measure', 'Time every probe position. The fast one is the secret.'],
  ]} view={(i) => (
    <Stack center gap={16}>
      <Code size={18}>{'if (x < len)\n    y = probe[ array[x] * 4096 ];'}</Code>
      <svg viewBox="0 0 690 300" className="w-full" role="img" aria-label="Predictor, registers and cache during the attack">
        {([['Predictor', i >= 0 ? 'says: taken' : '', 'blue'], ['len', i === 1 || i === 2 ? 'on its way…' : 'in the cache', i === 1 || i === 2 ? 'gold' : 'mut'], ['Register y', i === 2 ? 'secret used' : i >= 3 ? 'restored' : 'normal', i === 2 ? 'red' : 'mut']] as [string, string, Tone][]).map(([a, b, t], j) => <g key={a}><rect x={j * 235} y={6} width={215} height={78} rx={12} fill={tint(t, 18)} stroke={tone(t)} /><Txt x={j * 235 + 107} y={36} c="var(--d-mut)">{a}</Txt><Txt x={j * 235 + 107} y={64} size={20} b>{b}</Txt></g>)}
        <Txt x={0} y={124} a="start">Probe array in the cache, one page for each possible value</Txt>
        {Array.from({ length: 16 }, (_, j) => { const hot = i >= 2 && j === s; return <g key={j}><rect x={j * 43} y={140} width={36} height={44} rx={5} fill={hot ? tone('red') : 'var(--d-card)'} stroke="var(--d-line)" /><Txt x={j * 43 + 18} y={168} c={hot ? 'var(--d-bg)' : 'var(--d-text)'} b>{j}</Txt>{i === 4 && <rect x={j * 43 + 6} y={hot ? 262 : 200} width={24} height={hot ? 12 : 74} rx={3} fill={hot ? tone('red') : tone('blue')} />}</g> })}
        {i === 4 && <Txt x={345} y={296} c="var(--d-mut)">reload time: position {s} is fast, so the secret is {s}</Txt>}
      </svg>
      <div style={{ visibility: i >= 3 ? 'visible' : 'hidden' }}><Key>The program is correct. No sequential run ever reads outside the array, so tests do not see it.</Key></div>
    </Stack>
  )} />
}
const Transient = () => <Table cols="18% 41% 41%" head={['', 'Spectre type', 'Meltdown type']} rows={[
  ['Cause', 'A wrong prediction: branch direction, jump target, return address, store order', 'Data are passed on before a permission fault takes effect'],
  ['Whose data', 'What the victim itself may read. The victim is tricked into reading it', 'What the attacker may not read, taken directly'],
  ['Members', 'v1 (branch direction), v2 (jump target), return-stack and store-bypass variants', 'Meltdown (kernel memory), Foreshadow (L1 cache), MDS (internal buffers)'],
  ['Repair in software', 'Barrier or index mask after the check, retpolines, predictor flush, separate processes', 'Separate page tables for the kernel, clear buffers on each switch'],
  ['Repair in silicon', <><T t="red">Remains</T>: prediction is the feature</>, <><T t="green">Repairable</T>: do not forward data that the program may not see</>],
  ['Question for a reviewer', 'Can a speculatively loaded value form an address?', 'Can a value be used before its permission check ends?'],
]} />

/* ---------------------------------------------------------------- 3.6 */
const TROJAN: Branch[] = [
  { name: 'Inserted at', note: 'who had access', t: 'blue', leaves: [
    { name: 'Bought IP', facts: [['Who', 'The supplier, with full knowledge of the function'], ['What can change', 'RTL or netlist'], ['The problem', 'There is no golden model to compare with']] },
    { name: 'Design and tools', facts: [['Who', 'An insider, or whoever controls the scripts'], ['What can change', 'The netlist after your last look'], ['What helps', 'Reviews, equivalence check of the final database, signed flows']] },
    { name: 'Foundry', facts: [['Who', 'Mask shop or fab'], ['What can change', 'Cells in empty space, dopant levels'], ['What helps', 'No empty space, imaging of sample dies']] },
    { name: 'Package and test', facts: [['Who', 'The assembly house'], ['What can change', 'Extra die, replaced or overproduced parts'], ['What helps', 'Enrolment of every chip under your own control']] }] },
  { name: 'Triggered by', note: 'when it wakes up', t: 'gold', leaves: [
    { name: 'Always on', facts: [['Example', 'A slow leak through power or radio'], ['Tests', 'No wrong output, but the side channel changes']] },
    { name: 'Rare value', facts: [['Example', 'A 64-bit number on the bus'], ['Tests', 'A random vector hits it with probability 2⁻⁶⁴'], ['Cost', 'About a hundred gates']] },
    { name: 'Sequence', facts: [['Example', 'Two rare packets in a row'], ['Tests', 'State makes the trigger cheap and the search hopeless']] },
    { name: 'Analog', facts: [['Example', 'A2 (2016): a capacitor charged by a rare toggle pattern'], ['Tests', 'Digital simulation does not contain it at all'], ['See also', 'Lesson 11.2']] }] },
  { name: 'Does', note: 'the payload', t: 'red', leaves: [
    { name: 'Leak', facts: [['Example', 'The key goes to a radio or into the power trace'], ['What finds it', 'Information-flow checks: the key never reaches an output except through the cipher']] },
    { name: 'Change', facts: [['Example', 'One gate forces the privilege bit'], ['What finds it', 'Run-time rules such as “no key write in user mode”']] },
    { name: 'Stop or wear out', facts: [['Example', 'The chip halts, or ages early'], ['What finds it', 'Monitors and redundancy, usually only after the fact']] }] },
]
const TrojanTree = () => <Taxonomy root="Hardware Trojan" branches={TROJAN} start={[1, 1]} />
function Trigger() {
  const [bits, setB] = useState(40), [rate, setR] = useState(7)
  const mean = 2 ** bits / 10 ** rate, week = hitChance(bits, 604800 * 10 ** rate)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Plot w={690} h={490} x={[16, 80]} y={[0, 1]} xt={[16, 32, 48, 64, 80]} yt={[0, 0.25, 0.5, 0.75, 1]} fy={(v) => `${v * 100} %`} xl="width of the trigger in bits" yl="chance that one week of random tests hits it">{(X, Y) => <>
        <path d={curve((b) => hitChance(b, 604800 * 10 ** rate), 16, 80, X, Y, false, 260)} fill="none" stroke={tone('blue')} strokeWidth={3.5} />
        <line x1={X(bits)} x2={X(bits)} y1={Y(0)} y2={Y(1)} stroke="var(--d-text)" strokeDasharray="5 5" /><circle cx={X(bits)} cy={Y(week)} r={8} fill={tone('red')} />
      </>}</Plot>
      <Stack center gap={18}>
        <Range label="Trigger width" value={bits} min={16} max={80} onChange={setB} show={`${bits} bits`} />
        <Range label="Test vectors per second" value={rate} min={4} max={12} onChange={setR} show={<>10<sup>{rate}</sup></>} />
        <Num label="Mean time until the trigger is hit" value={humanTime(mean).replace(/×10\^(\d+)/, ' × 10^$1')} t={week < 0.01 ? 'red' : 'blue'} />
        <Num label="Chance within one week" value={week > 0.9995 ? 'almost 100 %' : week < 1e-4 ? 'below 0.01 %' : `${(week * 100).toFixed(week < 0.1 ? 2 : 1)} %`} t={week < 0.01 ? 'red' : 'green'} />
        <Key>Eight more bits cost the attacker a few gates and cost you 256 times the tests. Look at the structure, not at the outputs.</Key>
      </Stack>
    </Split>
  )
}
const Detect = () => <Table size={18} pad={9} cols="21% 27% 26% 26%" head={['Method', 'What it looks at', 'Strong when', 'Blind when']} rows={[
  ['Unused-logic analysis', 'Signals that never move in simulation', 'You have the RTL or netlist', 'Error handlers look the same: false alarms'],
  ['Information-flow proof', 'Paths from secrets to outputs', 'The payload leaks; the trigger need not be known', 'The leak is a side channel or a denial of service'],
  ['Side-channel fingerprint', 'Power, delay or EM against a model', 'Measured region by region, with many chips', 'The Trojan is smaller than process variation'],
  ['Imaging after delayering', 'The real layout against your GDS', 'Cells were added or changed', 'Only that die was checked, and it is destroyed. Dopant changes are hard to see'],
  ['Run-time monitor', 'Rules during operation', 'The harmful action is known in advance', 'The rule for it was never written'],
]} />

/* ---------------------------------------------------------------- closing */
const DEF = ['Constant time', 'Masking', 'Fault detection', 'Memory protection', 'Isolation', 'Supply-chain control'], ATK = ['Timing, cache', 'Power, EM', 'Glitch, laser', 'Rowhammer', 'Spectre', 'Trojan, debug']
// 2 = main defence, 1 = helps, 0 = does not address it
const FIT = [[2, 0, 0, 0, 1, 0], [0, 2, 0, 0, 0, 0], [0, 0, 2, 0, 0, 0], [0, 0, 1, 2, 1, 0], [1, 0, 0, 0, 2, 0], [0, 0, 0, 0, 1, 2]]
const WHY: Record<string, string> = {
  '0.0': 'Removes the cause: time, branches and addresses no longer depend on the secret.', '0.4': 'Partitioned caches and separate cores take the observation point away. The leak in the code stays.',
  '1.1': 'Each share alone is random, so first-order statistics find nothing. Noise raises the price of combining shares.', '1.0': 'Constant-time code still toggles data-dependent bits. Power analysis does not care about time.',
  '2.2': 'Compute in a second form, encode decisions, release nothing wrong. Sensors add an early alarm.', '2.1': 'Masking protects against listening. A fault can still skip the check or corrupt a share.',
  '3.3': 'Counting activations of each row (PRAC) bounds the disturbance. Error correction and refresh help.', '3.2': 'Integrity codes notice the flip, after it happened.', '3.4': 'Distance between memory of different owners limits what a flip can reach.',
  '4.4': 'Keep secrets out of the address space in which untrusted code can steer speculation.', '4.0': 'The rules help, but classic constant-time code reasons about sequential runs. Speculative runs need their own rule.',
  '5.5': 'Decide whom you trust at each stage, close test access in the field, enrol every chip yourself.', '5.4': 'A small trusted block limits what a bad block can reach.',
}
function Matrix() {
  const [[a, d], set] = useState<[number, number]>([0, 0])
  const v = FIT[a][d], t: Tone = v === 2 ? 'green' : v === 1 ? 'gold' : 'mut'
  return (
    <Stack gap={18}>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: '160px repeat(6, minmax(0, 1fr))' }}>
        <span />{DEF.map((x) => <span key={x} className="flex items-end justify-center pb-1 text-center font-semibold" style={{ fontSize: 16, lineHeight: 1.2 }}>{x}</span>)}
        {ATK.map((x, i) => [<span key={x} className="flex items-center font-semibold" style={{ fontSize: 17 }}>{x}</span>, ...DEF.map((y, j) => { const f = FIT[i][j], on = i === a && j === d; return <button key={x + y} onClick={() => set([i, j])} aria-pressed={on} aria-label={`${x} against ${y}`} className="h-12 rounded-lg border-2 font-semibold" style={{ fontSize: 16, borderColor: on ? 'var(--d-text)' : 'transparent', background: f === 2 ? tint('green', 45) : f === 1 ? tint('gold', 28) : 'var(--d-card)' }}>{f === 2 ? 'main' : f === 1 ? 'helps' : ''}</button> })])}
      </div>
      <div className="rounded-2xl px-6 py-4" style={{ background: tint(t, 14) }}><P><b>{ATK[a]} and {DEF[d].toLowerCase()}:</b> {WHY[`${a}.${d}`] ?? 'This defence does not address this attack. It works on a different cause.'}</P></div>
      <Dim>A summary judgement for teaching, not a certification table. Read the columns: no single defence has more than one “main”.</Dim>
    </Stack>
  )
}
const Quiz3 = () => <Cases cases={[
  { q: 'A smart lock compares the MAC of a command. Wrong commands are rejected after 80 to 96 µs, and the time grows in steps. What do you fix first?', options: ['Add a random delay to every answer', 'Make the comparison read all bytes every time', 'Use a longer MAC of 256 bits', 'Encrypt the command before the check'], answer: 1, why: 'The steps show an early exit. A random delay is averaged away, and a longer MAC only adds a few more steps to climb.' },
  { q: 'Your masked AES passes simulation, yet the lab finds a first-order leak on silicon. Which cause do you check first?', options: ['Glitches or coupling that combine two shares', 'A key that is too short for the application', 'A trace length that is too small in the lab', 'A clock that is too slow for the S-box'], answer: 0, why: 'Zero-delay models do not contain glitches or coupling. Shares that meet in one gate, or on two neighbouring wires, remove the mask.' },
  { q: 'A signing device uses RSA-CRT and returns a wrong signature once in a million operations at low battery. How serious is that?', options: ['Harmless, because the receiver rejects it', 'A quality problem for the battery team', 'Critical, because one wrong signature reveals the key', 'Serious only if the attacker owns a laser'], answer: 2, why: 'If the error is in one half, gcd(s′^e − m, n) gives a prime factor. The device must verify the signature before it leaves.' },
  { q: 'A server encrypts its DRAM but keeps no counters or integrity tags. What can an attacker on the memory bus still do?', options: ['Nothing, because all data are encrypted', 'Read the plaintext by averaging the bus traffic', 'Recover the AES key from the ciphertext', 'Write back an old ciphertext, which decrypts correctly'], answer: 3, why: 'Encryption hides content. Without freshness, an old value at the same address is accepted.' },
  { q: 'Bought IP passes all functional tests with 100 % code coverage. What does that say about a Trojan?', options: ['It is excluded, since all lines were executed', 'Little: executing a line is not the same as hitting a rare condition', 'It is excluded, if the tests ran for a week', 'It must be in the analog part of the IP'], answer: 1, why: 'Coverage counts lines. A 64-bit comparison is executed in each cycle and still almost never true. Information-flow checks ask the better question.' },
]} />
const Sum3 = () => (
  <Split cols="minmax(0, 1fr) 500px" gap={44}>
    <Stack center gap={20}><Points size={21} gap={16} items={[
      <><b>Divide and conquer.</b> A leak that confirms a partial guess is enough.</>, <><b>Correct is not secure.</b> Time, power, cache and faulty results are outputs too.</>, <><b>Hiding is a price, masking changes the slope.</b> Ask what a defence does to the number of traces.</>, <><b>Out of corner is in scope.</b> Sign-off corners protect against nature, not against a person.</>, <><b>Rolled back is not undone.</b> The microarchitecture remembers.</>, <><b>Tests show presence, not absence.</b> A Trojan is a statement about what the chip does besides.</>]} /></Stack>
    <Stack center gap={14}><Dim>Formulas to keep</Dim>{([['Samples to separate two times', <><V>N</V> ≈ 32 (<V>σ</V>/Δ)<sup>2</sup></>], ['Correlation from SNR', <><V>ρ</V> = 1/√(1 + 1/SNR)</>], ['Traces for CPA', <><V>N</V> ≈ 28/<V>ρ</V><sup>2</sup></>], ['Faulty RSA-CRT signature', <><V>p</V> = gcd(<V>s′</V><sup>e</sup> − <V>m</V>, <V>n</V>)</>], ['Activations in a refresh window', <><V>t</V><sub>REFW</sub>/<V>t</V><sub>RC</sub> ≈ 1.4 million</>], ['Mean tests to hit a trigger', <>2<sup><V>bits</V></sup></>]] as const).map(([a, b]) => <div key={a} className="flex items-baseline justify-between gap-4 border-b pb-2" style={{ borderColor: 'var(--d-line)' }}><span style={{ fontSize: 17, color: 'var(--d-mut)' }}>{a}</span><Eq size={21}>{b}</Eq></div>)}</Stack>
  </Split>
)
const refs: Deck['refs'] = {
  kocher96: { short: 'Kocher 1996', text: 'P. Kocher. Timing Attacks on Implementations of Diffie-Hellman, RSA, DSS, and Other Systems. CRYPTO 1996.', url: 'https://doi.org/10.1007/3-540-68697-5_9' },
  kocher99: { short: 'Kocher et al. 1999', text: 'P. Kocher, J. Jaffe, B. Jun. Differential Power Analysis. CRYPTO 1999.', url: 'https://doi.org/10.1007/3-540-48405-1_25' },
  brier: { short: 'Brier et al. 2004', text: 'E. Brier, C. Clavier, F. Olivier. Correlation Power Analysis with a Leakage Model. CHES 2004.', url: 'https://doi.org/10.1007/978-3-540-28632-5_2' },
  chari: { short: 'Chari et al. 2002', text: 'S. Chari, J. Rao, P. Rohatgi. Template Attacks. CHES 2002.', url: 'https://doi.org/10.1007/3-540-36400-5_3' },
  gruss: { short: 'Gruss 2017', text: 'D. Gruss. Software-based Microarchitectural Attacks. PhD thesis, 2017.', url: 'https://arxiv.org/abs/1706.05973' },
  boneh: { short: 'Boneh et al. 2001', text: 'D. Boneh, R. DeMillo, R. Lipton. On the Importance of Eliminating Errors in Cryptographic Computations. Journal of Cryptology.', url: 'https://doi.org/10.1007/s001450010016' },
  biham: { short: 'Biham and Shamir 1997', text: 'E. Biham, A. Shamir. Differential Fault Analysis of Secret Key Cryptosystems. CRYPTO 1997.', url: 'https://doi.org/10.1007/BFb0052259' },
  barenghi: { short: 'Barenghi et al. 2012', text: 'A. Barenghi et al. Fault Injection Attacks on Cryptographic Devices: Theory, Practice, and Countermeasures. Proc. IEEE.', url: 'https://doi.org/10.1109/JPROC.2012.2188769' },
  kim14: { short: 'Kim et al. 2014', text: 'Y. Kim et al. Flipping Bits in Memory Without Accessing Them. ISCA 2014.', url: 'https://doi.org/10.1145/2678373.2665726' },
  kim20: { short: 'Kim et al. 2020', text: 'J. Kim et al. Revisiting RowHammer: An Experimental Analysis of Modern DRAM Devices and Mitigation Techniques. ISCA 2020.', url: 'https://arxiv.org/abs/2005.13121' },
  trr: { short: 'TRRespass 2020', text: 'P. Frigo et al. TRRespass: Exploiting the Many Sides of Target Row Refresh. IEEE S&P 2020.', url: 'https://doi.org/10.1109/SP40000.2020.00090' },
  prac: { short: 'PRAC study 2024', text: 'O. Canpolat et al. Understanding the Security Benefits and Overheads of Emerging Industry Solutions to DRAM Read Disturbance. 2024.', url: 'https://arxiv.org/abs/2406.19094' },
  phoenix: { short: 'Phoenix 2025', text: 'Phoenix: Rowhammer Attacks on DDR5 with Self-Correcting Synchronization. 2025 (CVE-2025-6202).', url: 'https://research.google/pubs/phoenix-rowhammer-attacks-on-ddr5-with-self-correcting-synchronization/' },
  spectre: { short: 'Kocher et al. 2019', text: 'P. Kocher et al. Spectre Attacks: Exploiting Speculative Execution. IEEE S&P 2019.', url: 'https://doi.org/10.1109/SP.2019.00002' },
  canella: { short: 'Canella et al. 2019', text: 'C. Canella et al. A Systematic Evaluation of Transient Execution Attacks and Defenses. USENIX Security 2019.', url: 'https://arxiv.org/abs/1811.05441' },
  tehran: { short: 'Tehranipoor and Koushanfar 2010', text: 'M. Tehranipoor, F. Koushanfar. A Survey of Hardware Trojan Taxonomy and Detection. IEEE Design & Test.', url: 'https://doi.org/10.1109/MDT.2010.7' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'How chips are attacked', notes: 'Six lessons, one question: what does a correct chip tell, or do, that its specification does not mention? Click a topic to jump to it. Arrow keys turn the pages, F is full screen, N shows or hides these notes.', Body: () => <Cover num={5} title="How chips are attacked" line="A cipher that nobody can break still runs on a circuit that takes time, draws current and makes mistakes." able={['classify an attack by its cause, access and cost', 'explain why a partial guess is enough', 'estimate the traces, tests or activations it needs', 'choose the defence that removes the cause']} topics={[['3.1', 'Timing and cache', 'The clock and the memory give the secret away'], ['3.2', 'Power analysis', 'The supply current counts the bits'], ['3.3', 'Fault injection', 'One wrong result at the right moment'], ['3.4', 'Rowhammer', 'Reading a row changes its neighbour'], ['3.5', 'Transient execution', 'Work that was rolled back leaves a trace'], ['3.6', 'Trojans and supply chain', 'Logic that somebody else put there']]} /> },
  { id: 'map', title: 'Attackers listen, disturb, or walk in through a door you left', notes: 'Use this as the map of the module. The three branches differ in what the chip does: it works correctly while somebody listens, it is made to compute something wrong, or it contains or exposes something that should not be there. Click a leaf for its cause, the access it needs, and its main defence. Real attacks combine branches: a fault can switch a countermeasure off, and then a power attack reads the key.', refs: ['kocher96', 'kocher99', 'kim14', 'spectre'], Body: Map3 },
  { id: 'axes', title: 'Five axes place any attack, also one that is published tomorrow', notes: 'When you read a new paper, fill in these five rows first. They tell you quickly whether your product is concerned. Example: a Hertzbleed-style attack is passive, non-invasive and remote; a laser fault is active, semi-invasive and physical. Cover the answers and place each attack of the map yourself.', refs: ['barenghi', 'chari'], Body: Axes },
  { id: 'terms', title: 'Seven pairs of terms that change the meaning of a sentence', notes: 'These pairs decide whether a claim is right. “The design leaks” and “the key can be recovered” are different claims with different evidence. “Glitch” has two meanings in one field: a disturbance by the attacker, and a short false transition inside a combinational circuit. Use the button to cover the definitions.', Body: Terms3 },
  { id: 'divide', title: 'Every attack here turns one impossible search into many easy ones', notes: 'This is the common pattern. The strength of a 128-bit key is the size of the whole space. A side channel lets the attacker confirm a small part, so the parts add up and do not multiply. For AES-128: 16 × 256 = 4,096 guesses. The measurements are the real cost, not the guesses.', refs: ['kocher96'], Body: Divide },
  { id: 'early', lesson: '3.1', title: 'A comparison that stops early tells you how far you got', notes: 'Raise the first digit until the time goes up, then keep it and move to the next. At most 10 tries for each of 4 digits: 40 instead of 10,000. Then switch to constant time and see that there is nothing left to climb. The times are illustrative; real steps are nanoseconds and need many repetitions.', refs: ['kocher96'], Body: EarlyExit },
  { id: 'sources', lesson: '3.1', title: 'Time depends on branches, addresses, instructions, and even power', notes: 'Most people remember the branch. The address is the more common mistake, because the table look-up is written by people who already removed the branches. The last two rows show why the contract between hardware and software matters: the code was correct, and a new processor feature broke it.', Body: TimeSources },
  { id: 'cachetypes', lesson: '3.1', title: 'Four cache attacks differ in what they share and how finely they see', notes: 'The practical question is shared memory. Flush+Reload is the cleanest signal but needs the same physical page, for example a shared library. Prime+Probe works without sharing, also between virtual machines, but sees only a cache set and is noisier. Turning off page sharing therefore stops half of this table.', refs: ['gruss'], Body: CacheTypes },
  { id: 'flushreload', lesson: '3.1', title: 'Flush+Reload reads the upper half of a key byte from one fast line', notes: 'Walk through the steps, then change the key. A line of 64 bytes holds 16 entries of 4 bytes, so the line number gives 4 of the 8 index bits. The rest comes from later rounds or from tables that are not aligned to a line. The victim never did anything wrong from its own point of view.', refs: ['gruss'], Body: FlushReload },
  { id: 'constant', lesson: '3.1', title: 'Constant-time code removes the leak, random delay only charges for it', notes: 'Move the slider: noise 200 times larger than the leak needs 1.28 million measurements for each guess, which a script does in about two minutes at 10,000 requests per second. The formula asks for two averages to lie four standard deviations apart. In hardware the same rule is called data-oblivious latency: the number of cycles depends only on public parameters.', refs: ['kocher96'], Body: ConstantTime },
  { id: 'toggle', lesson: '3.2', title: 'The supply current counts the bits that change', notes: 'Click bits and watch the pulse. Hamming weight is right for a precharged bus that starts each cycle from a known state; Hamming distance is right for a register that is overwritten. Choosing the wrong model does not make a chip safe, it only makes the attacker need more traces. The pulse shape is illustrative.', refs: ['kocher99', 'brier'], Body: Toggle8 },
  { id: 'powertypes', lesson: '3.2', title: 'Power attacks form a ladder, from reading one trace to learning a device', notes: 'Going down the table, the attacker invests more in preparation and needs less from the target. Evaluation labs assume a twin device, since an attacker can usually buy one. Trace counts depend on the noise, so treat this column as an order, not as data.', refs: ['kocher99', 'brier', 'chari'], Body: PowerTypes },
  { id: 'cpa', lesson: '3.2', title: 'With enough traces the right key stands out of 256 guesses', notes: 'This is a real computation in your browser, on simulated traces. Move the slider far to the left: some wrong key wins by chance. Add traces and the grey band narrows as 1/√N while the red peak stays at its ρ. The attack uses the S-box output because it is non-linear: a guess that is wrong in one bit predicts something entirely different.', refs: ['brier'], Body: CpaLive },
  { id: 'howmany', lesson: '3.2', title: 'Hiding moves you along the line, masking changes its slope', notes: 'Both axes are logarithmic. Hiding, for example a noise generator, lowers the SNR and moves you to the left on the same line. With d shares the effort grows with about the d-th power of 1/ρ². The lines for masking are the ideal case. In layout, coupling between two share wires can cost a whole order, which is why share separation is a floorplan rule.', refs: ['brier'], Body: HowMany },
  { id: 'faulttools', lesson: '3.3', title: 'Fault tools trade price for precision', notes: 'The further down, the more precise and the more expensive. A cheap voltage glitch opens many microcontrollers because the target, one branch, does not need spatial precision. A laser matters when the attacker has to hit one share or one register bit.', refs: ['barenghi'], Body: FaultTools },
  { id: 'glitch', lesson: '3.3', title: 'A glitch is a setup violation that somebody else timed', notes: 'Lower the supply and see which paths miss the edge. At 0.65 V the gates are about 1.59 times slower, so a path that used 80 % of the period now needs 127 %. The path with 30 % still passes. You know this from timing closure: the attacker only moves the chip to a corner that nobody signed off.', refs: ['barenghi'], Body: Glitch },
  { id: 'faultmodels', lesson: '3.3', title: 'Each fault analysis needs a different fault, and a different answer', notes: 'The first row is the most common in practice and needs no cryptography. The last row is a warning for designers: if the device simply stays silent after a detected fault, the silence itself is information. The cases without effect are biased, and the bias depends on the key.', refs: ['boneh', 'biham', 'barenghi'], Body: FaultModels },
  { id: 'onefault', lesson: '3.3', title: 'One wrong RSA signature gives away the private key', notes: 'Small numbers so that everyone can check by hand. 125⁷ mod 143 = 5 is the correct signature. The glitch changes the half modulo 13. The attacker needs the message and one faulty signature, and does not need to know what the fault did. The defence is one line: verify before output.', refs: ['boneh'], Body: OneFault },
  { id: 'hammer', lesson: '3.4', title: 'Reading a row often enough changes its neighbour', notes: 'The bars are measured values: the lowest number of activations of each neighbour that flipped a bit, from a study of 1,580 chips. The trend goes down as cells shrink. About 1.39 million activations fit into a refresh window of 64 ms at 46 ns each, far above every threshold here. The picture of the charge is a sketch.', refs: ['kim14', 'kim20'], Body: Hammer },
  { id: 'arms', lesson: '3.4', title: 'Ten years of Rowhammer: secret trackers fell, counters are the next answer', notes: 'Red is attack, green is defence. The lesson for your own designs is the second column below: a defence that depends on nobody finding its rules lasts until somebody measures them. PRAC counts exactly. Its cost grows as cells get weaker, and the study cited here expects much larger overheads for future chips.', refs: ['kim14', 'trr', 'prac', 'phoenix'], Body: Arms },
  { id: 'spectre', lesson: '3.5', title: 'Spectre: the wrong guess is taken back, its footprint is not', notes: 'Read the two lines of code first. They are correct. Then step through. The factor 4096 puts each candidate on its own page, so that the prefetcher does not blur the result. The picture shows 16 values; the real attack uses 256, one for each value of a byte.', refs: ['spectre'], Body: Spectre },
  { id: 'transient', lesson: '3.5', title: 'Spectre misleads the victim, Meltdown breaks the wall', notes: 'The distinction decides what can be repaired. Meltdown-type leaks are design errors in how faults are handled and disappear in new silicon. Spectre-type leaks follow from prediction itself. The last row gives two properties that can be checked on RTL.', refs: ['canella', 'spectre'], Body: Transient },
  { id: 'trojantree', lesson: '3.6', title: 'A Trojan is described by who put it in, what wakes it, and what it does', notes: 'Combine one leaf of each row and you have a complete Trojan. Then ask which of your checks would see it. An always-on leak through the power trace, inserted in bought IP, never produces a wrong output. The analog trigger is the topic of lesson 11.2.', refs: ['tehran'], Body: TrojanTree },
  { id: 'trigger', lesson: '3.6', title: 'Random tests find a 40-bit trigger and never find a 64-bit one', notes: 'With 10 million vectors per second a 40-bit trigger falls in about 30 hours on average. Move to 64 bits: tens of thousands of years. The curve is a cliff, and the attacker chooses which side to stand on. A trigger with memory, two events in a row, squares the effort.', refs: ['tehran'], Body: Trigger },
  { id: 'detect', lesson: '3.6', title: 'Every detection method has a blind side', notes: 'Read the last column first. The methods cover each other’s blind sides only partly, so the honest plan is to decide which supply-chain stages you trust, and to spend the effort on the others. Imaging says something about that one die.', refs: ['tehran'], Body: Detect },
  { id: 'matrix', title: 'No single defence covers more than one family', notes: 'Click a cell to see the reasoning. The matrix is a teaching summary based on the lessons of modules 5 and 6, so discuss it rather than copy it into a report. The diagonal is the message: a budget spent on masking alone leaves the glitch, the cache and the debug port open.', Body: Matrix },
  { id: 'cases', title: 'Decide: five situations from a design review', notes: 'Answer first, then read the reason. Each question is one that comes up in reviews. If you miss one, go back to its lesson through the contents list.', Body: Quiz3 },
  { id: 'summary', title: 'What to take from this module', notes: 'Six sentences and six formulas. If you can derive the formulas and give one example for each sentence, you are ready for the module review in the Academy.', Body: Sum3 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the paper. Simulated and illustrative parts are named as such on their slide or in its notes.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 3, refs, slides }
