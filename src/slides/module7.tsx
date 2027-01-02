import { useMemo, useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, curve, Dim, Eq, Key, Matrix, Num, P, Plot, Range, Split, Stack, Steps, Summary, T, Table, Taxonomy, tint, type Tone, tone, Txt, V } from './parts'
import { tracesFor } from './sim'
import type { Deck, Slide } from './types'

/* ---------------------------------------------------------------- overview */
const VER: Branch[] = [
  { name: 'Review', note: 'people and patterns', t: 'blue', leaves: [
    { name: 'Asset list', facts: [['Asks', 'What must never leave, and where does it live?']] },
    { name: 'Pattern check', facts: [['Asks', 'Debug, reset, decode, permission order, locks'], ['Source', 'MITRE CWE hardware list']] },
    { name: 'Second reader', facts: [['Asks', 'Every change to security logic, also a “timing fix”']] }] },
  { name: 'Simulate', note: 'run examples', t: 'gold', leaves: [
    { name: 'Functional', facts: [['Finds', 'Wrong behaviour you thought of'], ['Misses', 'The question nobody asked']] },
    { name: 'Power model', facts: [['Finds', 'Leakage from register and gate toggles'], ['Misses', 'What is not modelled']] }] },
  { name: 'Prove', note: 'search all cases', t: 'green', leaves: [
    { name: 'Model checking', facts: [['Finds', 'Counterexample within k cycles']] },
    { name: 'Induction', facts: [['Gives', 'A proof for all time, with good invariants']] },
    { name: 'Two copies', facts: [['Gives', 'No flow from the key to outputs or timing']] }] },
]
const Map7 = () => <Taxonomy root="Three ways to find a flaw" branches={VER} start={[2, 1]} />
const Terms7 = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Verification / security verification', 'Does what it should', 'Does not do anything else'],
  ['Test / proof', 'One example', 'All inputs and sequences'],
  ['Bounded check / induction', 'No violation up to k cycles', 'Holds forever'],
  ['Property / invariant', 'What you want to hold', 'Extra fact that helps the proof'],
  ['Assumption / assertion', 'What the environment is taken to do', 'What the design must do'],
  ['Simulation clean / chip safe', 'A statement about the model', 'Needs silicon measurement'],
  ['Redundant logic / duplicated logic', 'Removed by synthesis as useless', 'Your protection'],
  ['Taint tracking / two-copy proof', 'Cheap, may give false alarms', 'Exact, more costly'],
]} />

/* ---------------------------------------------------------------- 7.1 */
const Never = () => (
  <Split cols="520px minmax(0, 1fr)" gap={32}>
    <Stack center><Code size={18}>{`always @(*)
  if (unlocked | test_mode)  // the bug
    dbg_out = key;
  else
    dbg_out = 0;`}</Code></Stack>
    <Stack center gap={18}><Table size={19} pad={10} test={false} cols="26% 26% 48%" head={['unlocked', 'test', 'tested?']} rows={[['0', '0', 'yes'], ['1', '0', 'yes'], ['0', '1', <T t="red">never asked: the key is out</T>], ['1', '1', 'no']]} /><Key>“The debug port <i>never</i> shows the key when locked” is a statement about all modes. Write requirements as: asset, condition, never.</Key></Stack>
  </Split>
)
const Suspects = () => <Table size={18} pad={8} cols="24% 34% 42%" head={['Pattern', 'What happens', 'Review question']} rows={[
  ['Debug or scan reaches a secret', 'The key is shifted out', 'Is every secret cleared on entry to test mode?'],
  ['Incomplete reset', 'Key survives a warm reset', 'Which registers have no reset, and hold secrets?'],
  ['Address decoding', 'An alias reaches a protected register', 'Are the upper address bits checked?'],
  ['Late permission check', 'Data is on the bus before the check ends', 'Is data gated by the result?'],
  ['Lock register', 'Written again, or reset with a peripheral', 'Write-once until power-on reset?'],
  ['Uninitialised value', 'X in simulation, 0 or 1 in silicon', 'Is there an X in a security signal?'],
]} />
function Alias() {
  const [bits, set] = useState(8), [a, setA] = useState(0x140)
  const mask = (1 << bits) - 1, hit = (a & mask) === (0x040 & mask), denied = a === 0x040
  const hex = (v: number) => `0x${v.toString(16).toUpperCase().padStart(3, '0')}`
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={22}>
        <Range label="Address bits the decoder checks" value={bits} min={4} max={12} onChange={set} />
        <Range label="Address the normal master reads" value={a} min={0x040} max={0xf40} step={0x100} onChange={setA} show={hex(a)} />
        <Code size={17}>{`select key:  addr[${bits - 1}:0] == 0x40
rule:        addr == 12'h040 && !secure  → deny`}</Code>
        <Num label="Addresses that select the key" value={(1 << (12 - bits)).toLocaleString('en')} t={bits < 12 ? 'red' : 'green'} />
      </Stack>
      <Stack center gap={20}>
        <Num label={`Read at ${hex(a)}`} value={!hit ? 'Not the key' : denied ? 'Denied' : 'Key returned'} t={hit && !denied ? 'red' : 'green'} />
        <Key>Put the check behind the decoder, on the select signal: <span className="font-mono">deny = sel_key &amp;&amp; !secure</span>. Then check and access cannot differ. And decode all bits.</Key>
      </Stack>
    </Split>
  )
}
const STATES = ['IDLE 000', 'PWD 011', 'OPEN 101', 'ALARM 110']
function Fsm() {
  const [safe, setS] = useState(false), [code, set] = useState('000')
  const known: Record<string, string> = { '000': 'IDLE', '011': 'PWD', '101': 'OPEN', '110': 'ALARM' }
  const flip = (i: number) => set(code.slice(0, i) + (code[i] === '0' ? '1' : '0') + code.slice(i + 1))
  const where = known[code] ?? (safe ? 'ALARM' : code[0] === '1' ? 'read as OPEN' : 'hangs')
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={24}>
        <Dim size={18}>Four states in three flip-flops, any two differ in two bits. Flip one bit, as a glitch would.</Dim>
        <div className="flex justify-center gap-5">{code.split('').map((b, i) => <button key={i} onClick={() => flip(i)} aria-label={`Flip bit ${2 - i}`} className="h-24 w-24 rounded-2xl font-display font-bold" style={{ fontSize: 48, background: tint('hue', 22) }}>{b}</button>)}</div>
        <div className="flex justify-center gap-3">{STATES.map((s) => <span key={s} className="rounded-lg px-4 py-2 font-mono" style={{ fontSize: 17, background: 'var(--d-card)' }}>{s}</span>)}</div>
        <div className="flex justify-center gap-3"><Btn on={safe} onClick={() => setS(!safe)}>{safe ? 'Invalid codes go to ALARM' : 'No default for invalid codes'}</Btn><Btn onClick={() => set('000')}>Reset</Btn></div>
      </Stack>
      <Stack center gap={20}>
        <Num label="The machine is in" value={where} t={where === 'read as OPEN' || where === 'hangs' ? 'red' : where === 'ALARM' ? 'gold' : 'green'} sub="A decoder that looks only at the top bit is assumed." />
        <Key>Distance between valid codes keeps one flip from making another state. The default must survive synthesis.</Key>
      </Stack>
    </Split>
  )
}
const Synth = () => <Table size={20} pad={14} cols="34% 33% 33%" head={['Synthesis does', 'Because', 'You do']} rows={[
  ['Merges duplicate registers', 'They always hold the same value', 'Keep attribute, check the instance count'],
  ['Removes “useless” writes', 'Nobody reads the erased key', 'Constrain and check the netlist'],
  ['Restructures masked logic', 'Masks cancel logically', 'Preserve hierarchy, “don’t touch”'],
  ['Drops unreachable states', 'No path reaches them in normal operation', 'Tell it to keep the safe default'],
]} />
const Habits = () => <Chain items={[
  { name: 'List assets', note: 'where each lives', t: 'blue', facts: [['Output', 'A table of assets, places and rules']] },
  { name: 'One gatekeeper', note: 'one module decides', t: 'gold', facts: [['Why', 'Rules spread over blocks drift apart']] },
  { name: 'Default deny', note: 'unless permitted', t: 'green', facts: [['Why', 'A forgotten case refuses']] },
  { name: 'Clear secrets', note: 'reset, test, error, sleep', t: 'violet', facts: [['Why', 'The key outlives the operation']] },
  { name: 'Alarm on illegal', note: 'more than one bit', t: 'red', facts: [['Why', 'A single flip must not open']] },
]} />

/* ---------------------------------------------------------------- 7.2 */
const Levels7 = () => <Table size={20} pad={14} cols="34% 40% 26%" head={['Level', 'Sees', 'Speed']} rows={[
  ['RTL, register flips', 'Architecture, reuse of registers', 'very fast'],
  ['Gates with delays', 'Glitches', '10 to 100 times slower'],
  ['Post-layout, extracted C', 'Wire loads, some coupling', 'slower again'],
  ['SPICE', 'Everything in the model', 'small blocks only'],
]} />
const RECOVER: [string, string][] = [['Simulate 2,000 encryptions', 'Count register flips per cycle and keep the ciphertexts.'], ['Pick one byte', 'With the last round undone, S9[j] = InvSbox(C[i] ⊕ k).'], ['Guess all 256 keys', 'The hypothesis is HW(S9[j] ⊕ C[j]): the flips of the state register.'], ['Correlate', 'The right guess stands out. Positions i and j differ because of ShiftRows.'], ['Run the key schedule backwards', 'From the last round key to the main key.']]
const Recover = () => <Steps cols="470px minmax(0, 1fr)" steps={RECOVER} view={(i) => (
  <Stack center gap={18}><Code size={18}>{`S9[j]      = InvSbox(C[i] ^ k)
hypothesis = HW(S9[j] ^ C[j])      // 256 values of k
rho        = corr(hypothesis, simulated power)`}</Code><Key>{i < 3 ? 'The model needs only what the attacker knows: the ciphertext and a guess.' : 'Forgetting ShiftRows is the most common reason why a first attempt finds nothing.'}</Key></Stack>)} />
function Need7() {
  const [rho, set] = useState(0.25)
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Plot w={740} h={460} x={[0.05, 0.6]} y={[10, 2e4]} logY xt={[0.1, 0.2, 0.3, 0.4, 0.5, 0.6]} yt={[10, 100, 1000, 10000]} fy={(v) => (v < 1000 ? String(v) : `${v / 1000}k`)} xl="correlation ρ of the right guess" yl="traces needed">{(X, Y) => <>
        <path d={curve((r) => 28 / r ** 2, 0.05, 0.6, X, Y)} fill="none" stroke={tone('hue')} strokeWidth={3} /><circle cx={X(rho)} cy={Y(28 / rho ** 2)} r={7} fill={tone('gold')} /><Txt x={X(0.5)} y={Y(200)} c={tone('hue')} b>28 / ρ²</Txt></>}</Plot>
      <Stack center gap={20}>
        <Range label="ρ" value={rho} min={0.06} max={0.6} step={0.01} onChange={set} show={rho.toFixed(2)} />
        <Num label="N = 28 / ρ²" value={Math.round(28 / rho ** 2).toLocaleString('en')} /><Num label="More exact formula" value={Math.round(tracesFor(rho)).toLocaleString('en')} t="gold" />
        <Dim>In a 16-byte parallel core one byte has ρ = 0.25 even without noise.</Dim>
      </Stack>
    </Split>
  )
}
function Lab7() {
  const [k, set] = useState(3), rho = Math.sqrt(1 / 16 / (1 + k))
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={24}>
        <Range label="Measurement noise, in units of the core’s signal variance" value={k} min={0} max={20} onChange={set} show={`${k} ×`} />
        <div className="grid grid-cols-2 gap-6"><Num label="ρ for one byte" value={rho.toFixed(3)} t="gold" /><Num label="Traces, 28 / ρ²" value={Math.round(28 / rho ** 2).toLocaleString('en')} t="red" /></div>
        <Eq size={24}>ρ = √( (1/16) / (1 + noise) )</Eq>
      </Stack>
      <Stack center gap={20}><Key>Simulation has no measurement noise. It is the best case for the attacker: if simulation needs a million traces, a laboratory needs more.</Key><P size={19}>With three times the signal variance as noise, ρ halves and N grows four times: 448 to 1,792.</P></Stack>
    </Split>
  )
}
const Ttest = () => <Table size={20} pad={14} cols="28% 72%" head={['Step', 'Fixed-against-random test on simulated traces']} rows={[
  ['Two sets', 'One fixed input many times, random inputs otherwise, mixed in random order'], ['Per point', 'Welch’s t between the two sets'], ['Threshold', '|t| < 4.5 per module'], ['When', 'Every night, next to the functional regression'], ['Meaning', 'A large t shows a difference, not yet an attack. A small t shows nothing about what was not modelled'],
]} />
const Blind = () => <Matrix corner="Does the model see it?" first={280} rows={['Register toggles', 'Glitches', 'Coupling between wires', 'IR drop between shares', 'Package and EM field', 'Changes by synthesis or P&R']} cols={['RTL', 'gates + delays', 'post-layout']} start={[2, 0]}
  cells={[[2, 2, 2], [0, 2, 2], [0, 0, 1], [0, 0, 1], [0, 0, 0], [0, 1, 2]]} why={{ '0': 'The simplest model already counts them.', '1': 'They need gate delays.', '2': 'Only if extracted and modelled.', '3': 'Needs a supply network model.', '4': 'Board-level, measure it.', '5': 'Each step changes the netlist: simulate the netlist that is taped out.' }} />

/* ---------------------------------------------------------------- 7.3 */
function Space() {
  const [bits, set] = useState(40), s = 2 ** bits / 1e6
  const t = s < 60 ? `${s.toPrecision(2)} s` : s < 3600 ? `${(s / 60).toFixed(1)} min` : s < 86400 ? `${(s / 3600).toFixed(1)} h` : s < 3e7 * 3 ? `${(s / 86400).toFixed(1)} days` : <>10<sup>{Math.floor(Math.log10(s / 3.156e7))}</sup> years</>
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={24}><Range label="Input bits" value={bits} min={16} max={128} onChange={set} /><Num label="To test one clock cycle completely, at 10⁶ tests a second" value={t} t={s < 86400 ? 'green' : 'red'} /></Stack>
      <Stack center gap={20}><Key>A solver does not enumerate. It learns from each contradiction and excludes whole regions at once.</Key><P size={19}>With state, testing every sequence is impossible, so the property is proved instead.</P></Stack>
    </Split>
  )
}
function Induct() {
  const [fix, set] = useState(false)
  const run = useMemo(() => { const out: number[] = []; let f = 0; for (let i = 0; i < 9; i++) { out.push(f); f = fix ? Math.min(5, f + 1) : (f + 1) % 8 } return out }, [fix])
  return (
    <Stack gap={20}>
      <div className="flex gap-3"><Btn on={!fix} t="red" onClick={() => set(false)}>Counter always counts</Btn><Btn on={fix} onClick={() => set(true)}>Stop at 5, lock if ≥ 5</Btn></div>
      <Code size={18}>{fix ? `lock = (fails >= 5);
if (wrong && fails < 5) fails <= fails + 1;
invariant: fails <= 5` : `lock = (fails == 5);
if (wrong) fails <= fails + 1;   // 3 bits, also when locked`}</Code>
      <div className="flex gap-2">{run.map((f, i) => { const locked = fix ? f >= 5 : f === 5; return <div key={i} className="flex-1 rounded-xl py-4 text-center" style={{ background: tint(locked ? 'green' : i > 5 ? 'red' : 'mut', locked ? 30 : 18) }}><div className="font-display font-bold" style={{ fontSize: 30 }}>{f}</div><div style={{ fontSize: 15 }}>{locked ? 'locked' : 'open'}</div></div> })}</div>
      <Dim size={17}>fails after each of 9 wrong passwords, starting at 0.</Dim>
      <Key>{fix ? 'Once locked, always locked until reset. The invariant lets the induction step start only from reachable states.' : 'Counterexample: the sixth wrong password unlocks, and the counter wraps to a fresh set of attempts.'}</Key>
    </Stack>
  )
}
const Miter = () => (
  <Split cols="minmax(0, 1fr) 440px" gap={34}>
    <Stack center gap={14}>
      {[['copy 1', 'key 1', 'blue'], ['copy 2', 'key 2', 'violet']].map(([c, k, t]) => <div key={c} className="flex items-center gap-4"><div className="rounded-xl px-4 py-3 text-center font-bold" style={{ background: tint(t as Tone, 24), fontSize: 18 }}>{k}<div style={{ fontSize: 15, fontWeight: 400 }}>same public input</div></div><span style={{ fontSize: 24 }}>→</span><div className="flex-1 rounded-xl border-2 py-6 text-center font-bold" style={{ borderColor: tone(t as Tone), fontSize: 20 }}>{c} of the design</div><span style={{ fontSize: 24 }}>→</span><span className="font-mono" style={{ fontSize: 18 }}>out, done</span></div>)}
      <Code size={18}>{`assert done1 == done2   // constant time
assert out1  == out2    // no flow of the key`}</Code>
    </Stack>
    <Stack center gap={18}><Key>“The key does not influence the output” is about two runs, so build two copies and compare.</Key><P size={19}>For a cipher the second assertion is too strong: the ciphertext must depend on the key. Declare the permitted output, check the rest.</P></Stack>
  </Split>
)
function Taint() {
  const [a, setA] = useState(0)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={24}>
        <div className="flex items-center justify-center gap-6"><button onClick={() => setA(1 - a)} className="rounded-2xl px-6 py-5 text-center font-bold" style={{ background: tint('blue', 24), fontSize: 20 }}>a = {a}<div style={{ fontSize: 15, fontWeight: 400 }}>clean, click</div></button><div className="rounded-2xl px-6 py-5 text-center font-bold" style={{ background: tint('red', 28), fontSize: 20 }}>b = secret<div style={{ fontSize: 15, fontWeight: 400 }}>marked</div></div><span style={{ fontSize: 30 }}>→ AND →</span><div className="rounded-2xl px-6 py-5 text-center font-bold" style={{ background: tint(a ? 'red' : 'green', 26), fontSize: 20 }}>{a ? 'marked' : 'clean'}</div></div>
        <Dim size={18}>With a = 0 the output is 0 whatever b is, so no information flows.</Dim>
      </Stack>
      <Stack center gap={18}><Key>A precise rule stops the mark at a closed gate. A simple rule that marks every output raises false alarms.</Key><P size={19}>Taint tracking is cheaper than a two-copy proof and less exact.</P></Stack>
    </Split>
  )
}
const Covered = () => <Table size={20} pad={13} cols="60% 40%" head={['Question', 'Covered by a proof?']} rows={[
  ['All inputs and all sequences', <T t="green">yes</T>], ['Properties that you did not write', <T t="red">no</T>], ['Wrong assumptions about the environment', <T t="red">no</T>], ['Glitches, probes, side channels', <T t="gold">only if modelled</T>], ['Changes after synthesis', <T t="gold">only with an equivalence check</T>],
]} />
const Vacuous = () => <Table size={20} pad={16} cols="36% 34% 30%" head={['How a green result means nothing', 'Example', 'Test']} rows={[
  ['Assumptions contradict', 'assume(x) and assume(!x)', 'Ask the tool to cover a normal scenario'],
  ['The condition never happens', 'locked tied to 0 makes “locked |-> …” true', 'Cover the antecedent'],
  ['The property is too weak', 'Checks only one address', 'Review the sentence, not the proof'],
]} />

/* ---------------------------------------------------------------- close */
const Quiz7 = () => <Cases cases={[
  { q: 'All functional tests pass: locked, unlocked, test mode.', options: ['The debug port is secure', 'Combinations such as locked and test mode may never have been asked', 'Only timing can be wrong', 'Synthesis will fix it'], answer: 1, why: 'Security is a “never” statement over all combinations. Tests sample a few.' },
  { q: 'After synthesis the second check in your lock logic is gone.', options: ['It was not needed', 'The tool removes redundancy: constrain it and count the instances', 'A simulation problem', 'Increase the clock period'], answer: 1, why: 'Synthesis preserves function, not security.' },
  { q: 'A bounded model check finds no violation in 50 cycles.', options: ['Proved for all time', 'Says nothing about cycle 51', 'The design is wrong', 'The property is false'], answer: 1, why: 'Use induction with invariants for all time.' },
  { q: 'A t-test on simulated traces is clean for a masked block.', options: ['The chip will not leak', 'The model shows no difference; coupling and layout changes may still leak', 'The test is invalid', 'No silicon test is needed'], answer: 1, why: 'A clean simulation is a statement about the model.' },
  { q: 'A decoder checks addr[7:0] of 12 bits, the permission rule checks all 12.', options: ['Safe, the rule is stricter', 'Aliases select the register and the rule does not match', 'Only a timing problem', 'Fine for secure masters'], answer: 1, why: 'Put the check behind the decoder on the same select signal.' },
]} />
const Sum7 = () => <Summary points={[
  <><b>Write security as “never”</b> with an asset and a condition.</>, <><b>One gatekeeper, default deny</b>, secrets cleared on every exit.</>, <><b>Check what synthesis keeps.</b></>, <><b>Simulate leakage before tape-out</b>, at three netlist stages.</>, <><b>Prove small security blocks</b>, and review the sentences.</>, <><b>Green is not safe:</b> cover the conditions.</>,
]} formulas={[['Alias count', <>2<sup><V>unchecked bits</V></sup></>], ['Traces', <><V>N</V> ≈ 28 / <V>ρ</V><sup>2</sup></>], ['Parallel core', <><V>ρ</V> = √(1/16) = 0.25</>], ['Lock property', <>lock ∧ ¬rst ⇒ lock next</>], ['Constant time', <>done<sub>1</sub> = done<sub>2</sub></>]]} />

const refs: Deck['refs'] = {
  cwe: { short: 'MITRE CWE, hardware design', text: 'MITRE. CWE View 1194: Hardware Design.', url: 'https://cwe.mitre.org/data/definitions/1194.html' },
  brier: { short: 'Brier et al. 2004', text: 'E. Brier, C. Clavier, F. Olivier. Correlation Power Analysis with a Leakage Model. CHES 2004.', url: 'https://doi.org/10.1007/978-3-540-28632-5_2' },
  goodwill: { short: 'Goodwill et al. 2011', text: 'G. Goodwill, B. Jun, J. Jaffe, P. Rohatgi. A Testing Methodology for Side-Channel Resistance Validation. NIST Non-Invasive Attack Testing Workshop 2011.', url: 'https://www.rambus.com/wp-content/uploads/2015/08/a-testing-methodology-for-side-channel-resistance-validation.pdf' },
  fabris: { short: 'Faust et al. 2018', text: 'S. Faust et al. Composable Masking Schemes in the Presence of Physical Defaults and the Robust Probing Model. IACR TCHES 2018.', url: 'https://doi.org/10.46586/tches.v2018.i3.89-120' },
  biere: { short: 'Biere et al. 1999', text: 'A. Biere, A. Cimatti, E. Clarke, Y. Zhu. Symbolic Model Checking without BDDs. TACAS 1999.', url: 'https://doi.org/10.1007/3-540-49059-0_14' },
  sheeran: { short: 'Sheeran et al. 2000', text: 'M. Sheeran, S. Singh, G. Stålmarck. Checking Safety Properties Using Induction and a SAT-Solver. FMCAD 2000.', url: 'https://doi.org/10.1007/3-540-40922-X_8' },
  barthe: { short: 'Barthe et al. 2004', text: 'G. Barthe, P. D’Argenio, T. Rezk. Secure Information Flow by Self-Composition. IEEE CSFW 2004.', url: 'https://doi.org/10.1109/CSFW.2004.1310735' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Secure RTL and verification', notes: 'Functional verification asks whether the design does what it should. This module asks whether it does anything else. Arrow keys turn the pages, F is full screen, N shows or hides these notes.', Body: () => <Cover num={9} title="Secure RTL and verification" line="Find the flaw before the tape-out: by review, by simulating leakage, and by proof." able={['recognise the common RTL security bugs', 'estimate leakage in simulation', 'write a security property and prove it', 'say what a green result does not show']} topics={[['7.1', 'RTL bugs', 'Debug, reset, decode, FSMs'], ['7.2', 'Pre-silicon leakage', 'Toggles, traces, limits'], ['7.3', 'Formal methods', 'Proof, induction, two copies']]} /> },
  { id: 'map', title: 'Review, simulate and prove find different flaws', notes: 'No single method is enough. Review finds what people know to look for, simulation what an example triggers, proof what you can write as a sentence.', Body: Map7 },
  { id: 'terms', title: 'Eight pairs of terms of the verification meeting', notes: 'The first pair is the whole module. Cover the right columns and let the team answer.', Body: Terms7 },
  { id: 'never', lesson: '7.1', title: 'Security requirements are “never” statements', notes: 'Tests existed for locked and for unlocked. The combination of locked and test mode was never asked about, and the key leaves the chip there.', refs: ['cwe'], Body: Never },
  { id: 'suspects', lesson: '7.1', title: 'Most RTL security bugs follow a few patterns', notes: 'Use this table as a review sheet. The hardware view of the CWE list has these classes and more.', refs: ['cwe'], Body: Suspects },
  { id: 'alias', lesson: '7.1', title: 'A partial address decode opens a second door to the key', notes: 'Move the decoded bits. With eight bits there are sixteen aliases. Read at 0x140: the rule does not match and the decoder does.', refs: ['cwe'], Body: Alias },
  { id: 'fsm', lesson: '7.1', title: 'A glitch reaches the states that simulation never visits', notes: 'Flip one bit from a valid code. Without a default the machine lands in an unused code; with the alarm default it is caught.', refs: ['cwe'], Body: Fsm },
  { id: 'synth', lesson: '7.1', title: 'Synthesis keeps the function and may delete the protection', notes: 'Count instances of the protected module before and after synthesis. This simple check finds most removals.', Body: Synth },
  { id: 'habits', lesson: '7.1', title: 'Five habits prevent most of the patterns', notes: 'Click each. None costs much if it is done from the start; all are expensive to add after the design is frozen.', Body: Habits },
  { id: 'levels', lesson: '7.2', title: 'Start at the highest level that can show the leak', notes: 'A design that fails at RTL needs no further simulation. Later levels add effects at a large cost in time.', Body: Levels7 },
  { id: 'recover', lesson: '7.2', title: 'A simulator is enough to recover a key byte', notes: 'Step through the attack. It is the same correlation analysis as in the laboratory, with perfect traces.', refs: ['brier'], Body: Recover },
  { id: 'traces', lesson: '7.2', title: 'The number of traces follows one over the correlation squared', notes: 'Move rho. Halving the correlation multiplies the traces by four. The rule of thumb and the more exact formula agree well for small values.', refs: ['brier'], Body: Need7 },
  { id: 'lab', lesson: '7.2', title: 'Simulation is the attacker’s best case', notes: 'Add measurement noise. At three times the signal variance the trace count is four times the simulated one.', Body: Lab7 },
  { id: 'ttest', lesson: '7.2', title: 'A fixed-against-random test runs every night', notes: 'You do not need a full key recovery as a gate. A t-test per module takes minutes and can run with the nightly regression.', refs: ['goodwill'], Body: Ttest },
  { id: 'blind', lesson: '7.2', title: 'Each simulation level is blind to something', notes: 'Click the cells. Plan three gates before tape-out: RTL, netlist after synthesis and after layout. Masked blocks also have an exact glitch-extended model.', refs: ['fabris'], Body: Blind },
  { id: 'space', lesson: '7.3', title: 'Testing all inputs is impossible long before the design is large', notes: 'Forty bits are already almost two weeks for one cycle. Beyond that only a solver can say “no counterexample exists”.', refs: ['biere'], Body: Space },
  { id: 'induct', lesson: '7.3', title: 'A small counter breaks the lock, and a proof finds it', notes: 'Run the first design: the sixth wrong password unlocks. Then the fixed one, and name the invariant that the induction step needs.', refs: ['sheeran'], Body: Induct },
  { id: 'miter', lesson: '7.3', title: 'Independence from the key is proved with two copies', notes: 'This is self-composition. Both copies see the same public inputs and different keys; any difference in output or timing is a flow of information.', refs: ['barthe'], Body: Miter },
  { id: 'taint', lesson: '7.3', title: 'A good taint rule knows that a closed gate stops the mark', notes: 'Toggle a. When it is zero the secret cannot pass. Rules that ignore this mark everything and the alarms are ignored.', Body: Taint },
  { id: 'covered', lesson: '7.3', title: 'A proof covers its sentence and nothing else', notes: 'Say each line aloud. The second and third rows are where proven designs still fail.', Body: Covered },
  { id: 'vacuous', lesson: '7.3', title: 'A green result can be empty', notes: 'Always ask the tool to cover a normal scenario and the left side of each implication. If it cannot reach them, the proof says nothing.', refs: ['biere'], Body: Vacuous },
  { id: 'cases', title: 'Decide: five design reviews', notes: 'Answer first, then read the reason. If you miss one, go back to its lesson through the contents list.', Body: Quiz7 },
  { id: 'summary', title: 'What to take from this module', notes: 'If one sentence stays: a test bench contains the questions the designer thought of, and the bug is in the question nobody thought of.', Body: Sum7 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Code on the slides is schematic and meant for teaching, not for copying into a design.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 7, refs, slides }
