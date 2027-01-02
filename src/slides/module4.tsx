import { useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, curve, Dim, Eq, Key, Lanes, Matrix, type Msg, Num, P, Plot, Points, Range, Split, Stack, Steps, Summary, T, Table, Taxonomy, tint, type Tone, tone, Txt, V } from './parts'
import { bytes, hex, sha256 } from './sim'
import type { Deck, Slide } from './types'

/* ---------------------------------------------------------------- overview */
const DEF: Branch[] = [
  { name: 'Against listening', note: 'power, field, time', t: 'blue', leaves: [
    { name: 'Hiding', facts: [['Idea', 'Make the signal small or the noise large'], ['Examples', 'Dual-rail logic, shuffling, random delays'], ['Effect', 'More traces, by a factor']] },
    { name: 'Masking', facts: [['Idea', 'Split the secret into random shares'], ['Examples', 'Boolean or arithmetic shares, DOM gadgets'], ['Effect', 'Effort grows with the order']] },
    { name: 'Re-keying', facts: [['Idea', 'Change the key before enough traces exist'], ['Examples', 'Key derived per message'], ['Limit', 'The derivation itself must be protected']] }] },
  { name: 'Against forcing', note: 'glitch, light, field', t: 'red', leaves: [
    { name: 'Detect', facts: [['Examples', 'Voltage, clock, light sensors, canary path'], ['Limit', 'Each has a threshold and a place']] },
    { name: 'Tolerate', facts: [['Examples', 'Checks twice, coded states, safe default'], ['Limit', 'Copies must not fail together']] },
    { name: 'React', facts: [['Examples', 'Count, lock, erase keys'], ['Limit', 'The count must be stored before the reset']] }] },
  { name: 'Against replacing', note: 'other code on the device', t: 'green', leaves: [
    { name: 'Secure boot', facts: [['Question', 'May this code run?'], ['Who decides', 'The device itself']] },
    { name: 'Rollback counter', facts: [['Question', 'Is this version still allowed?'], ['Who decides', 'The device itself']] },
    { name: 'Attestation', facts: [['Question', 'What did the device start?'], ['Who decides', 'A remote verifier']] }] },
]
const Map4 = () => <Taxonomy root="Three attacks, three families" branches={DEF} start={[0, 1]} />
const Terms4 = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Hiding / masking', 'The same secret value, harder to see', 'The value on the wire is independent of the secret'],
  ['Order / number of shares', 'Order d: how many probes it survives', 'Needs at least d + 1 shares'],
  ['Probing proof / silicon', 'Each wire is observed alone', 'Glitches and coupling combine wires'],
  ['Detection / reaction', 'Notices the event', 'Decides what an attempt costs'],
  ['Secure boot / measured boot', 'Refuses unsigned code', 'Records what ran, and lets it run'],
  ['Signature / freshness', 'Says who made the image', 'Says whether it may still run'],
  ['Attestation / authentication', 'What software a device runs', 'Which device it is'],
  ['TPM / TEE', 'A separate chip or firmware block for keys and measurements', 'A protected mode of the main processor'],
]} />

/* ---------------------------------------------------------------- 4.1 */
const HIDE: [string, string][] = [['Value', 'The secret x is on one wire. Its transitions draw current that follows x.'], ['Balance', 'Dual-rail: a true and a false wire, one of them always rises. Now the current should not depend on x. It works as far as the two loads match, which layout decides.'], ['Blur', 'Add noise, random delays or a random order of the S-boxes. The signal is still there, spread over more samples.']]
function Hiding() {
  const [k, set] = useState(1), n = (s: number) => Math.round(1000 * s)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={14}>{HIDE.map(([a, b]) => <div key={a} className="rounded-xl px-5 py-4" style={{ background: 'var(--d-card)' }}><b style={{ fontSize: 20, color: tone('hue') }}>{a}</b><P size={18}>{b}</P></div>)}</Stack>
      <Stack center gap={20}>
        <Range label="Noise variance, times" value={k} min={1} max={20} onChange={set} show={`× ${k}`} />
        <Num label="Traces an unprotected design now needs" value={n(k).toLocaleString('en')} t="gold" sub="starting from an illustrative 1,000" />
        <Key>Hiding buys a factor. The attacker pays it with more traces or a better probe, and layout imbalance gives some of it back.</Key>
      </Stack>
    </Split>
  )
}
function Shares() {
  const [x, setX] = useState(1), [r, setR] = useState(0)
  const x0 = x ^ r
  return (
    <Split cols="minmax(0, 1fr) 430px" gap={36}>
      <Stack center gap={22}>
        <div className="flex items-center justify-center gap-6">{([['secret x', x, 'gold'], ['share x₀ = x ⊕ r', x0, 'blue'], ['share x₁ = r', r, 'violet']] as [string, number, Tone][]).map(([a, v, t]) => <div key={a} className="w-44 rounded-2xl py-5 text-center" style={{ background: tint(t, 24) }}><div className="font-display font-bold" style={{ fontSize: 54, color: tone(t) }}>{v}</div><div style={{ fontSize: 16 }}>{a}</div></div>)}</div>
        <div className="flex justify-center gap-3"><Btn on={x === 1} onClick={() => setX(1 - x)}>Flip the secret</Btn><Btn on={r === 1} onClick={() => setR(1 - r)}>Flip the random bit</Btn></div>
        <Table size={18} pad={6} test={false} cols="25% 25% 25% 25%" head={['x', 'r = 0: x₀', 'r = 1: x₀', 'x₀ on average']} rows={[['0', '0', '1', '½'], ['1', '1', '0', '½']]} />
      </Stack>
      <Stack center gap={20}>
        <P>A probe on <b>one</b> share sees 1 with probability one half, whatever the secret is. To learn x, both shares are needed at the same time.</P>
        <Key>With d + 1 shares, the attacker must combine d + 1 observations. Each extra observation multiplies the effect of noise.</Key>
        <Dim>Linear operations work share by share. The trouble starts at the AND gate.</Dim>
      </Stack>
    </Split>
  )
}
const DOM: [string, string][] = [
  ['The product has four terms', 'a·b = a₀b₀ ⊕ a₀b₁ ⊕ a₁b₀ ⊕ a₁b₁. Two terms mix the share domains.'],
  ['Refresh the mixed terms', 'XOR the same fresh random bit r into a₀b₁ and into a₁b₀.'],
  ['Register them', 'The refreshed terms are stored before they meet anything else.'],
  ['Compress', 'z₀ = a₀b₀ ⊕ Reg(a₀b₁ ⊕ r) and z₁ = a₁b₁ ⊕ Reg(a₁b₀ ⊕ r). r cancels only in z₀ ⊕ z₁.'],
]
const Dom = () => <Steps cols="460px minmax(0, 1fr)" steps={DOM} view={(i) => (
  <Stack center gap={14}>
    {[['z₀', 'a₀b₀', 'a₀b₁ ⊕ r'], ['z₁', 'a₁b₁', 'a₁b₀ ⊕ r']].map(([z, inner, cross]) => <div key={z} className="flex items-center gap-3 rounded-xl px-4 py-4" style={{ background: 'var(--d-card)' }}>
      <span className="rounded-lg px-4 py-3 font-mono" style={{ background: tint('blue', 24), fontSize: 20 }}>{inner}</span><span style={{ fontSize: 22 }}>⊕</span>
      <span className="rounded-lg px-4 py-3 font-mono" style={{ background: tint('red', i >= 1 ? 24 : 10), fontSize: 20 }}>{i >= 1 ? cross : cross.replace(' ⊕ r', '')}</span>
      {i >= 2 && <span className="rounded-lg border-2 px-3 py-3 font-bold" style={{ borderColor: tone('green'), color: tone('green'), fontSize: 18 }}>FF</span>}
      <span className="ml-auto font-display font-bold" style={{ fontSize: 28, color: tone('hue'), opacity: i >= 3 ? 1 : 0.2 }}>= {z}</span></div>)}
    <Key>Price of one AND, first order: 4 ANDs, 4 XORs, 2 registers, 1 random bit, 1 cycle of latency.</Key>
  </Stack>)} />
function Glitch() {
  const [reg, set] = useState(false)
  return (
    <Split cols="minmax(0, 1fr) 430px" gap={36}>
      <Stack center gap={12}>
        <Btn on={reg} onClick={() => set(!reg)}>{reg ? 'Register present' : 'Register removed: click to add it'}</Btn>
        {([['t₁', 'a₀b₀ and a₀b₁ reach the output XOR', reg ? 'a₀b₀ only' : 'a₀b₀ ⊕ a₀b₁ = a₀·b', !reg], ['t₂', 'the random bit r arrives', reg ? 'a₀b₀, the other input is still in the register' : 'a₀b₀ ⊕ a₀b₁ ⊕ r', false], ['clock', 'the register releases the refreshed term', 'a₀b₀ ⊕ a₀b₁ ⊕ r', false]] as [string, string, string, boolean][]).map(([t, what, v, bad]) => <div key={t} className="flex items-center gap-4 rounded-xl px-5 py-3" style={{ background: tint(bad ? 'red' : 'green', 14) }}><b className="w-14" style={{ fontSize: 19 }}>{t}</b><span className="flex-1" style={{ fontSize: 17 }}>{what}</span><span className="font-mono" style={{ fontSize: 18, color: tone(bad ? 'red' : 'green') }}>{v}</span></div>)}
      </Stack>
      <Stack center gap={20}>
        <Num label="Does the output ever toggle with the unmasked b?" value={reg ? 'No' : 'Yes'} t={reg ? 'green' : 'red'} />
        <P size={18}>Without the register the function is still correct, so simulation of logic values passes. The leak lives in the order of arrival, a few picoseconds long.</P>
        <Key>The register is a security element, not a pipeline convenience.</Key>
      </Stack>
    </Split>
  )
}
const Cost4 = () => <Table size={20} pad={12} cols="14% 18% 28% 40%" head={['Order d', 'Shares', 'Products per AND (d+1)²', 'Random bits per AND d(d+1)/2']} rows={[['0', '1', '1', '0'], ['1', '2', '4', '1'], ['2', '3', '9', '3'], ['3', '4', '16', '6']]} />
function NoiseOrder() {
  const [s, set] = useState(10)
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Plot w={740} h={460} x={[1, 30]} y={[1, 3e4]} logY xt={[1, 10, 20, 30]} yt={[1, 10, 100, 1000, 10000]} fy={(v) => (v < 1000 ? String(v) : `${v / 1000}k`)} xl="noise variance, times the starting value" yl="traces, times the starting value">{(X, Y) => <>
        {([[1, 'red', 'unprotected'], [2, 'blue', 'order 1'], [3, 'green', 'order 2']] as [number, Tone, string][]).map(([d, t, name]) => <g key={d}><path d={curve((v) => v ** d, 1, 30, X, Y)} fill="none" stroke={tone(t)} strokeWidth={3} /><Txt x={X(30) - 4} y={Y(30 ** d) - 8} a="end" c={tone(t)} b>{name}</Txt><circle cx={X(s)} cy={Y(s ** d)} r={6} fill={tone(t)} /></g>)}</>}</Plot>
      <Stack center gap={18}>
        <Range label="More noise" value={s} min={1} max={30} onChange={set} show={`× ${s}`} />
        <Num label="Unprotected" value={`× ${s}`} t="red" /><Num label="First order" value={`× ${(s * s).toLocaleString('en')}`} t="blue" /><Num label="Second order" value={`× ${(s ** 3).toLocaleString('en')}`} t="green" />
        <Key>Masking without noise is weak. The two belong together.</Key><Dim size={14}>Asymptotic rule N ∝ (σ²)^(d+1) for independent shares.</Dim>
      </Stack>
    </Split>
  )
}
const Silicon = () => <Table size={19} pad={12} cols="24% 42% 34%" head={['What breaks independence', 'How', 'What you do']} rows={[
  [<T t="red">Synthesis</T>, 'The optimiser sees that r cancels and restructures the logic', 'Keep hierarchy, “don’t touch”, check the final netlist'],
  [<T t="red">Glitches</T>, 'Shares meet for picoseconds before the refresh', 'Registers in the right place'],
  [<T t="red">Transitions</T>, 'One register holds a share, then its partner: the flip count depends on both', 'Separate registers, precharge'],
  [<T t="red">Coupling</T>, 'Parallel wires of two shares exchange charge', 'Separate regions, spacing, grounded shields'],
  [<T t="red">Shared supply</T>, 'Both domains draw from one local branch', 'Decoupling, separate branches'],
]} />
function Coupling() {
  const [n, set] = useState(30)
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={34}>
      <Stack center gap={20}>
        <svg viewBox="0 0 640 300" className="w-full" role="img" aria-label="Two coupled share wires">
          {([[80, 'blue', 'share x₀'], [190, 'violet', 'share x₁']] as [number, Tone, string][]).map(([y, t, l]) => <g key={l}><rect x={40} y={y} width={560} height={36} rx={8} fill={tint(t, 30)} stroke={tone(t)} /><Txt x={60} y={y + 24} a="start" b>{l}</Txt></g>)}
          {Array.from({ length: 9 }, (_, i) => <g key={i} stroke={tone('red')} strokeWidth={2.5}><path d={`M${110 + i * 56} 116v30M${96 + i * 56} 146h28M${96 + i * 56} 160h28M${110 + i * 56} 160v30`} fill="none" /></g>)}
          <Txt x={320} y={270} c={tone('red')} b>energy depends on whether the two switch the same way: x₀ ⊕ x₁ = x</Txt>
        </svg>
      </Stack>
      <Stack center gap={20}>
        <Range label="Wires in a bundle" value={n} min={2} max={100} onChange={set} />
        <Num label="Pairs that can couple" value={((n * (n - 1)) / 2).toLocaleString('en')} t="red" sub="n (n − 1) / 2" />
        <Key>Extraction does not report this as an error. It has to be a layout rule, then a measurement.</Key>
      </Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 4.2 */
const LAYER4 = [
  { name: 'Prevent', note: 'the glitch does not reach logic', t: 'blue' as Tone, facts: [['Examples', 'Internal regulator, internal oscillator, filters'], ['Limit', 'A laser or EM pulse goes around them']] as [string, string][] },
  { name: 'Detect', note: 'we notice it', t: 'gold' as Tone, facts: [['Examples', 'Voltage, clock and light sensors, canary'], ['Limit', 'Threshold, place, speed']] as [string, string][] },
  { name: 'Tolerate', note: 'one fault is harmless', t: 'green' as Tone, facts: [['Examples', 'Check twice, coded states, default deny'], ['Limit', 'Two faults, or one long one']] as [string, string][] },
  { name: 'React', note: 'an attempt has a price', t: 'red' as Tone, facts: [['Examples', 'Persistent counter, lock, erase keys'], ['Limit', 'False alarms brick products']] as [string, string][] },
]
const Layers4 = () => <Chain items={LAYER4} start={1} />
function Canary() {
  const [g, set] = useState(1.0)
  const real = 1.6 * g, can = 1.8 * g
  const bar = (y: number, len: number, t: Tone, name: string) => <g><Txt x={10} y={y + 27} a="start" b>{name}</Txt><rect x={150} y={y} width={len * 165} height={42} rx={8} fill={tint(t, 30)} stroke={tone(t)} strokeWidth={2} /><Txt x={140 + len * 165} y={y + 27} a="end">{len.toFixed(2)} ns</Txt></g>
  const state = real >= 2 ? 'Real path fails' : can >= 2 ? 'Canary fails: alarm' : 'Both meet timing'
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Stack center gap={16}>
        <svg viewBox="0 0 700 220" className="w-full" role="img" aria-label="Canary and critical path against the clock period">
          {bar(30, real, real >= 2 ? 'red' : 'blue', 'real path')}{bar(100, can, can >= 2 ? 'gold' : 'green', 'canary')}
          <line x1={480} x2={480} y1={10} y2={175} stroke={tone('red')} strokeWidth={3} strokeDasharray="8 6" /><Txt x={480} y={200} c={tone('red')} b>clock edge, 2 ns</Txt>
        </svg>
        <Range label="Gate delay grows (lower voltage)" value={g} min={1} max={1.4} step={0.01} onChange={set} show={`× ${g.toFixed(2)}`} />
      </Stack>
      <Stack center gap={20}>
        <Num label="State" value={state} t={real >= 2 ? 'red' : can >= 2 ? 'gold' : 'green'} />
        <P size={18}>The canary fails at 2 / 1.8 = 1.11, the real path at 2 / 1.6 = 1.25. That window is the warning.</P>
        <Key>A canary sits in one place. A local pulse can miss it, so use several, and keep them silent in the slow corner.</Key>
      </Stack>
    </Split>
  )
}
const Skip = () => (
  <Split cols="540px minmax(0, 1fr)" gap={30}>
    <Stack center><Code size={17}>{`status = FAIL;        // 0x3CA5965A
status = verify();    // 0xC35A69A5
if (status == OK) {
  wait_random();
  if (verify() == OK)
    start(); // the only way
}
lock();
for (;;) ;  // lock() skipped?`}</Code></Stack>
    <Stack center><Points size={20} gap={16} items={[<><b>Default is refusal.</b> A skipped assignment leaves FAIL, and only two passed checks reach start().</>, <><b>The two constants differ in all 32 bits.</b> A cleared or stuck register matches neither.</>, <><b>Random delay.</b> A second pulse at a fixed distance usually misses.</>, <><b>State machines:</b> Hamming distance of at least three between states, unused codes go to alarm. Tell synthesis to keep them.</>, <><b>Check the compiled code.</b> A compiler may merge the two calls.</>]} /></Stack>
  </Split>
)
function FaultCalc() {
  const [p, setP] = useState(0.05), [n, setN] = useState(2)
  const tries = (1 / (p / 100)) ** n, secs = tries / 10
  const time = secs < 3600 ? `${Math.round(secs).toLocaleString('en')} s` : secs < 172800 ? `${(secs / 3600).toFixed(1)} h` : secs < 3e7 * 2 ? `${(secs / 86400).toFixed(1)} days` : `${Math.round(secs / 3.156e7).toLocaleString('en')} years`
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={24}>
        <Range label="Chance that one glitch skips one check" value={p} min={0.05} max={2} step={0.05} onChange={setP} show={`${p.toFixed(2)} %`} />
        <Range label="Independent checks to defeat" value={n} min={1} max={3} onChange={setN} />
        <div className="grid grid-cols-2 gap-6"><Num label="Attempts on average" value={Math.round(tries).toLocaleString('en')} /><Num label="At 10 attempts a second" value={time} t={secs > 3e7 ? 'green' : 'red'} /></div>
      </Stack>
      <Stack center gap={20}>
        <Eq size={28}><V>p</V><sub>all</sub> = <V>p</V><sup><V>n</V></sup></Eq>
        <Key>The word “independent” carries the argument. Two identical checks back to back may both fall to one long pulse.</Key>
        <P size={18}>The reading’s case, p = 1/2,000: one check falls in 200 s, two in 4.6 days.</P>
      </Stack>
    </Split>
  )
}
function Counter() {
  const [limit, set] = useState(20)
  const tries = limit / 0.9, chance = 1 - (1 - 1 / 2000) ** tries
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={24}>
        <Range label="Alarms before the device locks" value={limit} min={1} max={2000} onChange={set} show={limit.toLocaleString('en')} />
        <div className="grid grid-cols-2 gap-6"><Num label="Attempts the attacker gets" value={Math.round(tries).toLocaleString('en')} /><Num label="Chance against one check" value={`${(chance * 100).toPrecision(2)} %`} t={chance < 0.05 ? 'green' : 'red'} /></div>
        <Dim>p = 1/2,000 per attempt, the sensor sees 90 % of attempts.</Dim>
      </Stack>
      <Stack center gap={16}>
        <Key><b>Order matters:</b> write the counter first, then react. If the device resets first, cutting power at the right moment avoids the count.</Key>
        <Points size={19} items={['A sensor without a reaction is a log file.', 'A reaction without a persistent counter is a delay.', 'Too low a limit turns noise in the field into returns.']} />
      </Stack>
    </Split>
  )
}
const FaultTable = () => <Matrix corner="Does it help against…" first={260} rows={['Internal regulator', 'Voltage and clock monitors', 'Light sensors', 'Double check in code', 'Persistent counter']} cols={['voltage glitch', 'clock glitch', 'laser', 'EM pulse']} start={[1, 0]}
  cells={[[2, 0, 0, 0], [2, 2, 0, 0], [0, 0, 1, 0], [1, 1, 1, 1], [1, 1, 1, 1]]} why={{
    '0': 'It isolates the core supply from the pin. It does nothing for the clock, and light and fields do not pass through it.', '1': 'They must be faster than the pulse. Light and local fields may not move the supply or the clock at all.', '2': 'Only where the sensor is. A small spot between sensors passes.', '3': 'One skipped check is caught. A precise attacker can inject two faults.', '4': 'It does not stop any fault. It limits how often the attacker may try, when the fault is detected.',
  }} />

/* ---------------------------------------------------------------- 4.3 */
const BOOT: [string, string][] = [
  ['ROM starts', 'Code in mask ROM cannot be changed. It is the anchor, and its bugs live as long as the chip.'],
  ['Check the key', 'The image header carries the public key. ROM hashes it and compares with the hash in fuses.'],
  ['Check the signature', 'The signature covers the image and its version number.'],
  ['Check the version', 'The version must not be below the rollback counter.'],
  ['Copy, then check, then run', 'Run the same bytes that were checked, from internal RAM.'],
]
const BootChain = () => <Steps cols="470px minmax(0, 1fr)" steps={BOOT} view={(i) => (
  <Stack center gap={10}>{([['Fuses: hash of the public key', 'gold', 1], ['ROM', 'red', 0], ['Bootloader in internal RAM', 'blue', 2], ['Kernel', 'green', 4], ['Application', 'violet', 4]] as [string, Tone, number][]).map(([n, t, from]) => <div key={n} className="rounded-xl border-2 px-6 py-4 text-center font-bold" style={{ fontSize: 19, borderColor: i >= from ? tone(t) : 'var(--d-line)', background: i >= from ? tint(t, 24) : 'transparent', opacity: i >= from ? 1 : 0.4 }}>{n}</div>)}<Dim>Each stage checks the next one before it runs.</Dim></Stack>)} />
function Toctou() {
  const [copy, set] = useState(false)
  const msgs: Msg[] = copy ? [[1, 0, 'read image', 'blue'], [0, 1, 'good image', 'green'], [0, 0, 'verify the copy in RAM'], [0, 0, 'run the copy', 'green']] : [[1, 0, 'read image', 'blue'], [0, 1, 'good image', 'green'], [0, 0, 'verify: fine'], [1, 0, 'read again to execute', 'blue'], [0, 1, 'other image', 'red']]
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Stack center><Lanes actors={[['Chip', 'blue'], ['External flash', copy ? 'green' : 'red']]} msgs={msgs} gap={copy ? 74 : 62} /></Stack>
      <Stack center gap={20}>
        <Btn on={copy} onClick={() => set(!copy)}>{copy ? 'Copy to RAM first' : 'Run from flash: click to fix'}</Btn>
        <P size={19}>Whoever controls the bus can answer the first read honestly and the second one not.</P>
        <Key>Time of check to time of use: check the bytes you will use, where nobody else can change them.</Key>
      </Stack>
    </Split>
  )
}
const AB: [string, string][] = [['Write to slot B', 'Slot A, version 7, stays intact.'], ['Boot B on trial', 'A watchdog returns to A if B does not report success.'], ['B reports success', 'Mark it as good.'], ['Only now raise the counter', 'From now on version 7 is refused.']]
function Rollback() {
  const [early, setEarly] = useState(false)
  return (
    <Stack gap={16}>
      <div className="flex gap-3"><Btn on={!early} onClick={() => setEarly(false)}>Counter raised last</Btn><Btn on={early} t="red" onClick={() => setEarly(true)}>Counter raised first</Btn></div>
      <div className="min-h-0 flex-1"><Steps key={String(early)} steps={early ? [['Raise the counter to 8', 'Version 7 is now forbidden.'], ['Start writing version 8', 'Power fails.'], ['Restart', 'Slot B is broken, slot A is refused.']] : AB} view={(i) => (
        <Stack center gap={18}>
          <div className="grid grid-cols-2 gap-4">{([['Slot A: v7', early ? i < 0 : i < 3], ['Slot B: v8', early ? false : i >= 1]] as [string, boolean][]).map(([n, ok]) => <div key={n} className="rounded-2xl py-8 text-center font-bold" style={{ fontSize: 22, background: tint(ok ? 'green' : early ? 'red' : 'mut', 24) }}>{n}<div style={{ fontSize: 16 }}>{ok ? 'may run' : early ? (n.startsWith('Slot A') ? 'refused' : i >= 1 ? 'broken' : 'empty') : i >= 3 ? 'refused' : 'not yet written'}</div></div>)}</div>
          <Num label="Rollback counter" value={early ? '8' : i >= 3 ? '8' : '7'} t={early ? 'red' : 'gold'} />
          {early && i === 2 && <Key>No accepted image is left. The device is a brick.</Key>}
        </Stack>)} /></div>
    </Stack>
  )
}
const Keys4 = () => <Table size={20} pad={13} cols="28% 36% 36%" head={['Problem', 'Plan', 'Cost']} rows={[
  ['Signing key leaks', 'Several fused key hashes, each with a revoke fuse', 'Fuses, and a recovery procedure'],
  ['Daily signing is exposed', 'Offline root key signs short-lived intermediate keys', 'A process and a second check in ROM'],
  ['Algorithm breaks', 'Room for a larger key hash and a second algorithm', 'ROM size'],
  ['Rollback fuses run out', 'Raise only for releases that close a serious hole', '32 fuses over 12 years ≈ 2.7 raises a year'],
  ['Key is large (post-quantum)', 'Fuse its 256-bit hash, ship the key in the image', 'One hash at each boot'],
]} />
const PARTS = ['ROM', 'bootloader', 'kernel'] as const
function Pcr() {
  const [bad, set] = useState(-1)
  let pcr = Array(32).fill(0) as number[]
  const rows = PARTS.map((n, i) => {
    const word = sha256([...pcr, ...sha256(bytes(bad === i ? `${n} (changed)` : n)).flatMap((w) => [w >>> 24, (w >>> 16) & 255, (w >>> 8) & 255, w & 255])])
    pcr = word.flatMap((w) => [w >>> 24, (w >>> 16) & 255, (w >>> 8) & 255, w & 255])
    return { n, v: hex(word).slice(0, 16) }
  })
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={12}>{rows.map((r, i) => <div key={r.n} className="flex items-center gap-4 rounded-xl px-5 py-4" style={{ background: tint(bad >= 0 && i >= bad ? 'red' : 'green', 14) }}><Btn on={bad === i} t="red" onClick={() => set(bad === i ? -1 : i)}>{bad === i ? 'changed' : 'change'}</Btn><b className="w-28" style={{ fontSize: 19 }}>{r.n}</b><span className="ml-auto font-mono" style={{ fontSize: 18 }}>PCR = {r.v}…</span></div>)}<Eq>PCR ← H(PCR ‖ H(component))</Eq></Stack>
      <Stack center gap={20}>
        <P size={19}>Change any component. Every value from there on differs, and it cannot be set back: there is no “write”, only “extend”.</P>
        <Key>The final value stands for every component and their order. Attestation signs it. Sealing releases a key only for it.</Key>
        <Dim>Real SHA-256, first 8 bytes shown. The inputs are names, not real images.</Dim>
      </Stack>
    </Split>
  )
}
const Dice = () => <Steps steps={[['A secret in hardware', 'The UDS is unique to the chip. Only the first boot layer can read it.'], ['Measure the next layer', 'Hash layer 1 before running it.'], ['Derive', 'CDI = KDF(UDS, H(layer 1)).'], ['Lock the secret', 'The UDS is hidden until the next reset.']]} view={(i) => (
  <Stack center gap={20}>
    <div className="flex items-center justify-center gap-5">{[['UDS', 0, 'gold'], ['H(layer 1)', 1, 'blue'], ['CDI', 2, 'green']].map(([n, from, t], j) => <div key={n as string} className="flex items-center gap-5"><div className="rounded-2xl px-6 py-6 text-center font-bold" style={{ fontSize: 21, background: tint(t as Tone, i >= (from as number) ? 28 : 8), opacity: i >= (from as number) ? 1 : 0.35 }}>{i === 3 && j === 0 ? 'UDS, locked' : n}</div>{j < 2 && <span style={{ fontSize: 26 }}>{j === 0 ? '+' : '→'}</span>}</div>)}</div>
    <Key>Changed firmware gets a different CDI, so different keys. It cannot use the keys of the good version, because it never sees them.</Key>
  </Stack>)} />

/* ---------------------------------------------------------------- 4.4 */
const TRIES: [string, string, Msg[]][] = [
  ['“I am fine”', 'The malware says so too.', [[0, 1, 'I am fine', 'red']]],
  ['Send the hash', 'The malware sends the known good hash.', [[0, 1, 'H(good firmware)', 'red']]],
  ['Sign the hash', 'An old report is recorded and replayed.', [[0, 1, 'Sign(H)', 'blue'], [0, 1, 'the same, tomorrow', 'red']]],
  ['Add a nonce', 'Good, if key and measurement live where the application cannot reach them.', [[1, 0, 'nonce n', 'gold'], [0, 1, 'Sign(H ‖ n)', 'green']]],
]
function Build() {
  const [i, set] = useState(0)
  return (
    <Split cols="330px minmax(0, 1fr)" gap={30}>
      <Stack center gap={10}>{TRIES.map(([a], j) => <Btn key={a} on={i === j} onClick={() => set(j)}>{j + 1}. {a}</Btn>)}</Stack>
      <Stack center gap={20}><Lanes actors={[['Device', 'blue'], ['Verifier', 'green']]} msgs={TRIES[i][2]} gap={70} /><div className="rounded-xl px-6 py-4" style={{ background: tint(i === 3 ? 'green' : 'red', 15) }}><P size={20}>{TRIES[i][1]}</P></div></Stack>
    </Split>
  )
}
const Roles = () => <Chain items={[
  { name: 'Attester', note: 'the device', t: 'blue', facts: [['Does', 'Produces evidence: signed measurements'], ['Needs', 'A protected key and a protected measurer']] },
  { name: 'Verifier', note: 'judges', t: 'gold', facts: [['Does', 'Compares evidence with reference values'], ['Hard part', 'Knowing which hashes are good today']] },
  { name: 'Relying party', note: 'acts', t: 'green', facts: [['Does', 'Opens the door, releases data, or not'], ['Needs', 'Trust in the verifier only']] },
  { name: 'Endorser', note: 'the maker', t: 'violet', facts: [['Does', 'Vouches that the key belongs to genuine hardware'], ['Needs', 'A secure factory process']] },
]} start={1} />
const Gap4 = () => <Table size={20} pad={12} cols="30% 40% 30%" head={['After the measurement…', 'What it catches', 'Price']} rows={[
  ['Measure at start, control what starts', 'Replaced software', 'Misses attacks at run time'],
  ['Repeat at random times', 'Malware that stays', 'A protected timer'],
  ['Atomic measurement', 'Malware that moves during the hash', 'Interrupts off'],
  ['Control-flow attestation', 'Reuse of existing code', 'Much data, hardware support'],
  ['Group (swarm) attestation', 'Many devices cheaply', 'Only “one of them is bad”'],
]} />
function HashCost() {
  const [kb, setKb] = useState(512), [mhz, setMhz] = useState(64), [hw, setHw] = useState(false)
  const ms = (kb * 1024 * (hw ? 1 : 50)) / (mhz * 1e3)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={22}>
        <Range label="Firmware size" value={kb} min={32} max={2048} step={32} onChange={setKb} show={`${kb} KB`} />
        <Range label="Clock" value={mhz} min={16} max={400} step={8} onChange={setMhz} show={`${mhz} MHz`} />
        <Btn on={hw} onClick={() => setHw(!hw)}>{hw ? 'Hardware hash, about 1 cycle per byte' : 'Software SHA-256, about 50 cycles per byte'}</Btn>
        <Num label="Time to hash, interrupts off" value={ms < 1000 ? `${ms < 10 ? ms.toPrecision(2) : Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`} t={ms > 50 ? 'red' : 'green'} />
      </Stack>
      <Stack center gap={18}>
        <Key>A motor controller cannot stop for 0.4 s. A hash engine, or block-wise hashing with a weaker statement.</Key>
        <P size={19}>Also authenticate the <i>request</i> and give it a counter. Otherwise anyone can keep the device busy and empty its battery.</P>
        <Dim>Cycle counts are orders of magnitude. Measure your core.</Dim>
      </Stack>
    </Split>
  )
}
function Nonce() {
  const [bits, set] = useState(16), space = 2 ** bits
  const cover = 1 - Math.exp(-8760 / space)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={24}>
        <Range label="Nonce length" value={bits} min={8} max={32} onChange={set} show={`${bits} bits`} />
        <div className="grid grid-cols-2 gap-6"><Num label="Possible nonces" value={space.toLocaleString('en')} /><Num label="Chance a recording answers the next request" value={cover > 1e-3 ? `${(cover * 100).toFixed(1)} %` : `${(cover * 100).toPrecision(1)} %`} t={cover > 0.001 ? 'red' : 'green'} /></div>
        <Dim>The attacker recorded one report an hour for a year: 8,760.</Dim>
      </Stack>
      <Stack center gap={20}><Eq size={24}>1 − e<sup>−8760 / 2<sup><V>n</V></sup></sup></Eq><Key>Use 128 bits. 14 extra bytes cost nothing next to a signature.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- close */
const Quiz4 = () => <Cases cases={[
  { q: 'A masked AES passes the logic simulation and a formal equivalence check. The layout team asks if masking is now verified.', options: ['Yes, equivalence proves it', 'No, both check values, not glitches or coupling', 'Yes, if synthesis ran without warnings', 'No, because AES cannot be masked'], answer: 1, why: 'The leak can live in arrival order and in parasitics while every value is correct. Check the netlist against a leakage model, then measure.' },
  { q: 'A sensor detects glitches and resets the chip. The attacker simply tries again.', options: ['Add a faster sensor', 'Encrypt the firmware', 'Count alarms in non-volatile memory before continuing', 'Lower the supply voltage'], answer: 2, why: 'Without a persistent count an attempt is free. With one, the attacker has a budget.' },
  { q: 'An old signed firmware with a known hole is loaded on a device with secure boot.', options: ['It is refused, the signature is old', 'It runs unless a rollback counter forbids its version', 'It is refused by the TPM', 'It cannot be loaded at all'], answer: 1, why: 'A signature does not expire by itself. Only a version check against a monotonic counter refuses it.' },
  { q: 'A device attests at boot and runs for a year.', options: ['Its state is known all year', 'Only the boot state is known; run-time changes are not', 'The nonce protects it for a year', 'The PCR updates when memory is attacked'], answer: 1, why: 'Measured boot records what was started. Later attacks need run-time measures.' },
  { q: 'Verifier and relying party are one door lock. What gets hard?', options: ['The lock must know every good firmware hash', 'The lock cannot open', 'The nonce gets longer', 'The device loses its key'], answer: 0, why: 'Separate the roles: a verifier keeps the reference values, the lock trusts its verdict.' },
]} />
const Sum4 = () => <Summary points={[
  <><b>Hiding</b> buys a factor, <b>masking</b> changes the growth, and only with noise.</>, <><b>Independence</b> is lost in synthesis, glitches and coupling while the function stays right.</>, <><b>Detect and react</b>, and count the attempts.</>, <><b>Secure boot</b> proves origin, the <b>counter</b> freshness, the <b>measurement</b> what ran.</>, <><b>Raise the counter last.</b></>, <><b>Evidence</b> is only as good as the independence of what measures.</>,
]} formulas={[['Masked AND, first order', <><V>z</V><sub>0</sub> = <V>a</V><sub>0</sub><V>b</V><sub>0</sub> ⊕ Reg(<V>a</V><sub>0</sub><V>b</V><sub>1</sub> ⊕ <V>r</V>)</>], ['Random bits per AND', <><V>d</V>(<V>d</V>+1)/2</>], ['Traces', <><V>N</V> ∝ (<V>σ</V><sup>2</sup>)<sup><V>d</V>+1</sup></>], ['n independent checks', <><V>p</V><sup><V>n</V></sup></>], ['Extend', <>PCR ← H(PCR ‖ H(c))</>], ['Device identity (DICE)', <>CDI = KDF(UDS, H(L<sub>1</sub>))</>]]} />

const refs: Deck['refs'] = {
  isw: { short: 'Ishai, Sahai, Wagner 2003', text: 'Y. Ishai, A. Sahai, D. Wagner. Private Circuits: Securing Hardware against Probing Attacks. CRYPTO 2003.', url: 'https://doi.org/10.1007/978-3-540-45146-4_27' },
  chari: { short: 'Chari et al. 1999', text: 'S. Chari, C. Jutla, J. Rao, P. Rohatgi. Towards Sound Approaches to Counteract Power-Analysis Attacks. CRYPTO 1999.', url: 'https://doi.org/10.1007/3-540-48405-1_26' },
  dom: { short: 'Gross et al. 2016', text: 'H. Gross, S. Mangard, T. Korak. Domain-Oriented Masking. IACR ePrint 2016/486.', url: 'https://eprint.iacr.org/2016/486' },
  mpg: { short: 'Mangard et al. 2005', text: 'S. Mangard, T. Popp, B. Gammel. Side-Channel Leakage of Masked CMOS Gates. CT-RSA 2005.', url: 'https://doi.org/10.1007/978-3-540-30574-3_24' },
  barenghi: { short: 'Barenghi et al. 2012', text: 'A. Barenghi et al. Fault Injection Attacks on Cryptographic Devices: Theory, Practice, and Countermeasures. Proc. IEEE.', url: 'https://doi.org/10.1109/JPROC.2012.2188769' },
  nist193: { short: 'NIST SP 800-193', text: 'NIST SP 800-193: Platform Firmware Resiliency Guidelines.', url: 'https://csrc.nist.gov/pubs/sp/800/193/final' },
  arbaugh: { short: 'Arbaugh et al. 1997', text: 'W. Arbaugh, D. Farber, J. Smith. A Secure and Reliable Bootstrap Architecture. IEEE S&P 1997.', url: 'https://doi.org/10.1109/SECPRI.1997.601317' },
  tpm: { short: 'TCG TPM 2.0', text: 'Trusted Computing Group. TPM 2.0 Library Specification.', url: 'https://trustedcomputinggroup.org/resource/tpm-library-specification/' },
  dice: { short: 'TCG DICE', text: 'Trusted Computing Group. DICE Architectures work group.', url: 'https://trustedcomputinggroup.org/work-groups/dice-architectures/' },
  rats: { short: 'RFC 9334', text: 'H. Birkholz et al. Remote ATtestation procedureS (RATS) Architecture. RFC 9334, 2023.', url: 'https://www.rfc-editor.org/rfc/rfc9334' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Defences and trusted devices', notes: 'The attack modules showed listening, forcing and replacing. This module answers each of them, and each answer has a price and a limit that belongs on the same slide. Arrow keys turn the pages, F is full screen, N shows or hides these notes.', Body: () => <Cover num={6} title="Defences and trusted devices" line="Build a device that leaks little, survives a fault, and can prove what it runs." able={['say what hiding and masking buy, and where they break', 'design a layered answer to fault injection', 'draw a secure boot chain with updates and rollback', 'build an attestation protocol and name its gap']} topics={[['4.1', 'Hiding and masking', 'Noise, shares and glitches'], ['4.2', 'Faults and lockdown', 'Sensors, code, counters'], ['4.3', 'Roots of trust', 'Secure and measured boot'], ['4.4', 'Attestation', 'Evidence, roles, limits']]} /> },
  { id: 'map', title: 'Each attack family has its own family of defences', notes: 'Click through the three branches. The point of the map is that a defence against one branch does little for the others: a perfect secure boot does not hide a single power trace.', Body: Map4 },
  { id: 'terms', title: 'Eight pairs of terms to keep apart', notes: 'Press the test button and let the audience say the second column. The last but two pair, signature against freshness, is the one most products get wrong.', Body: Terms4 },
  { id: 'hiding', lesson: '4.1', title: 'Hiding makes the secret harder to see, not independent', notes: 'The slider shows the direct effect of noise on an unprotected design: traces grow in proportion to noise variance. Balanced logic is limited by how well two wires can be matched.', Body: Hiding },
  { id: 'shares', lesson: '4.1', title: 'One share alone says nothing about the secret', notes: 'Flip the secret with the random bit fixed, then let the random bit vary. The table is the whole argument: averaged over r, the share is one half for both values of x.', refs: ['isw', 'chari'], Body: Shares },
  { id: 'dom', lesson: '4.1', title: 'A masked AND needs a random bit and a register', notes: 'Walk the four steps. Ask where the secret would appear if the two red terms were added to the blue ones without r. Domain-oriented masking keeps the price small and works at higher orders.', refs: ['dom'], Body: Dom },
  { id: 'glitch', lesson: '4.1', title: 'Remove the register and correct logic leaks', notes: 'Toggle the register. In the version without it, one gate sees a0b0 and a0b1 before r arrives, and computes a0 times b. That is unmasked data on a real net.', refs: ['mpg', 'dom'], Body: Glitch },
  { id: 'cost', lesson: '4.1', title: 'The price of masking grows with the square of the order', notes: 'For AES with 34 AND gates per S-box and 200 S-box calls, first order needs 6,800 random bits per block. The random generator is often the hidden cost.', refs: ['isw'], Body: Cost4 },
  { id: 'noise', lesson: '4.1', title: 'With noise, each order multiplies the attacker’s effort again', notes: 'Start at times one, where all three curves meet: without noise masking buys little. Move right and the curves separate. The rule is asymptotic, so use it for direction and measure for the value.', refs: ['chari'], Body: NoiseOrder },
  { id: 'silicon', lesson: '4.1', title: 'Silicon breaks independence while the function stays right', notes: 'This is the slide for the layout review. None of these five shows up in DRC, LVS or logic simulation.', refs: ['dom'], Body: Silicon },
  { id: 'coupling', lesson: '4.1', title: 'Two neighbouring share wires compute the secret for the attacker', notes: 'The number of pairs grows with the square of the wire count, so the rule must be structural: place the domains apart instead of checking pairs by hand.', Body: Coupling },
  { id: 'layers', lesson: '4.2', title: 'Fault defence is four layers, and none is enough', notes: 'Click each layer and ask which fault goes around it. An attacker works just below every threshold.', refs: ['barenghi'], Body: Layers4 },
  { id: 'canary', lesson: '4.2', title: 'A canary path fails before the real one does', notes: 'Raise the delay slowly. The canary fails at 1.11, the real path at 1.25. A false alarm in the field is a product return, so the margin has to survive ageing and the slow corner.', Body: Canary },
  { id: 'skip', lesson: '4.2', title: 'Write the check so that one skipped instruction refuses', notes: 'Cover each protection in turn and ask what a single skipped instruction does then. Compare with a last line “if (status != OK) lock(); start();”: one skipped branch starts the chip. Read the compiled assembly: the compiler does not know that the second call is deliberate.', Body: Skip },
  { id: 'faultcalc', lesson: '4.2', title: 'Independent checks multiply small probabilities', notes: 'Set two checks and a low probability to see years; then set one check to see seconds. Independence is the assumption that does the work.', refs: ['barenghi'], Body: FaultCalc },
  { id: 'counter', lesson: '4.2', title: 'A persistent counter turns attempts into a budget', notes: 'With a limit of 20 the chance against a single check is about one percent. Without a limit the same attacker needs only patience.', Body: Counter },
  { id: 'faulttable', lesson: '4.2', title: 'No sensor covers all ways of injecting a fault', notes: 'Click the cells. The bottom two rows are yellow everywhere: code and counters help against all four, but stop none completely.', refs: ['barenghi'], Body: FaultTable },
  { id: 'bootchain', lesson: '4.3', title: 'Trust starts in ROM and is handed down one checked stage at a time', notes: 'Step through. Ask what happens if each step is left out: without step 4 an old image runs, without step 5 the bus can swap the image.', refs: ['arbaugh', 'nist193'], Body: BootChain },
  { id: 'toctou', lesson: '4.3', title: 'Checking in flash and running from flash checks nothing', notes: 'Toggle the fix. This flaw has appeared in real products; the test is to draw exactly which memory the check reads and which memory the processor executes.', refs: ['nist193'], Body: Toctou },
  { id: 'rollback', lesson: '4.3', title: 'Raise the rollback counter only after the new version works', notes: 'Run the good order first, then the early counter. A power cut at the wrong moment is normal in the field, not an attack.', refs: ['nist193'], Body: Rollback },
  { id: 'keys', lesson: '4.3', title: 'Plan for the day the signing key or the algorithm fails', notes: 'Everything in this table must be designed before tape-out, because ROM and fuses cannot be added later.', refs: ['nist193'], Body: Keys4 },
  { id: 'pcr', lesson: '4.3', title: 'A measurement register can only be extended, never set', notes: 'Change one component and watch every later value change. Restore it and the old values return, which is why a verifier can know the good value in advance.', refs: ['tpm'], Body: Pcr },
  { id: 'dice', lesson: '4.3', title: 'DICE gives a small device an identity that depends on its software', notes: 'No TPM is needed: one hardware secret that can be locked, a hash and a key derivation in the first boot layer.', refs: ['dice'], Body: Dice },
  { id: 'build', lesson: '4.4', title: 'Each part of the attestation message answers one attack', notes: 'Click the four attempts in order. The last one is good only for the moment of the measurement, which is the subject of the next slides.', refs: ['rats'], Body: Build },
  { id: 'roles', lesson: '4.4', title: 'Separate who produces evidence, who judges it and who acts', notes: 'The names are from the RATS architecture. Many projects fail at the verifier, not in the cryptography: nobody maintains the list of good hashes after the third patch.', refs: ['rats'], Body: Roles },
  { id: 'gap', lesson: '4.4', title: 'Attestation at ten says nothing about one minute past ten', notes: 'Choose a row by what your threat model needs and accept its price. None of them is free on a small device.', refs: ['rats'], Body: Gap4 },
  { id: 'hashcost', lesson: '4.4', title: 'On a small device the hash decides what is practical', notes: 'The default values give 0.4 seconds. Switch on the hash engine to see 8 milliseconds.', Body: HashCost },
  { id: 'nonce', lesson: '4.4', title: 'A short nonce lets old answers come back', notes: 'At 16 bits a year of recordings answers one request in eight. Across thousands of sensors many would pass.', refs: ['rats'], Body: Nonce },
  { id: 'cases', title: 'Decide: five situations from design reviews', notes: 'Answer first, then read the reason. If you miss one, go back to its lesson through the contents list.', Body: Quiz4 },
  { id: 'summary', title: 'What to take from this module', notes: 'If only one sentence stays: every defence here has a condition under which it holds, and the condition belongs in the review.', Body: Sum4 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Numbers marked illustrative on a slide are for teaching and not measurements.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 4, refs, slides }
