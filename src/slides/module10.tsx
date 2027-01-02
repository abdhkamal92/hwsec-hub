import { useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, curve, Dim, Eq, Key, Lanes, Matrix, type Msg, Num, P, Plot, Points, Range, Split, Stack, Steps, Summary, T, Table, Taxonomy, tint, tone, Txt } from './parts'
import type { Deck, Slide } from './types'

const mod = (a: number, m: number) => ((a % m) + m) % m
const pow = (b: number, e: number, m: number) => { let r = 1; for (let i = 0; i < e; i++) r = (r * b) % m; return r }

/* ---------------------------------------------------------------- overview */
const MAP: Branch[] = [
  { name: 'Compute on hidden data', note: 'nobody sees the inputs', t: 'blue', leaves: [
    { name: 'Secret sharing (MPC)', facts: [['Idea', 'Split a value among servers'], ['Trust', 'Not all of them cooperate']] },
    { name: 'Homomorphic encryption', facts: [['Idea', 'Compute on ciphertexts'], ['Trust', 'The mathematics; one server is enough']] }] },
  { name: 'Reveal only a little', note: 'about what you know', t: 'green', leaves: [
    { name: 'Zero-knowledge proof', facts: [['Shows', 'That a statement is true, not why']] },
    { name: 'Differential privacy', facts: [['Shows', 'Statistics that barely depend on one person']] }] },
  { name: 'Trust the hardware', note: 'a chip enforces it', t: 'gold', leaves: [
    { name: 'Memory safety', facts: [['Tools', 'CHERI capabilities, Arm memory tags']] },
    { name: 'Confidential VM', facts: [['Shields against', 'The operator, not someone with a screwdriver']] }] },
  { name: 'The frontier', note: 'open ground', t: 'violet', leaves: [
    { name: 'AI hardware and law', facts: [['Topics', 'Model theft, bit flips, the Cyber Resilience Act']] }] },
]
const Map10 = () => <Taxonomy root="Privacy and the frontier" branches={MAP} />
const Terms10 = () => <Table size={18} pad={9} cols="30% 35% 35%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Encrypted at rest / in use', 'Protected on disk', 'Protected while computing'],
  ['MPC / FHE', 'Several parties exchange messages', 'One party computes on ciphertext'],
  ['Additive / fully homomorphic', 'Only sums', 'Sums and products, so any circuit'],
  ['Zero knowledge / soundness', 'The verifier learns nothing more', 'A liar cannot convince'],
  ['Anonymised / differentially private', 'Names removed, often reversible', 'A measured bound on what one person changes'],
  ['CHERI / MTE', 'Exact bounds on every pointer', 'Probabilistic colour match'],
  ['TEE / FHE', 'Trust a chip maker', 'Trust mathematics, pay in speed'],
]} />

/* ---------------------------------------------------------------- 10.1 */
const States = () => <Chain items={[
  { name: 'At rest', note: 'on disk', t: 'green', facts: [['Protection', 'Disk and file encryption'], ['Key', 'Needed only to read']] },
  { name: 'In transit', note: 'on the wire', t: 'green', facts: [['Protection', 'TLS'], ['Key', 'Agreed per session']] },
  { name: 'In use', note: 'in memory and registers', t: 'red', facts: [['Problem', 'The processor needs plain values'], ['Answers', 'Shares, homomorphic encryption, or a protected chip']] },
]} start={2} />
function Shares() {
  const q = 10007, [x, setX] = useState(9000), a = 4321, b = 7777, c = mod(x - a - b, q)
  const [seen, setSeen] = useState(0)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}>
        <Range label="The secret" value={x} min={0} max={10006} onChange={setX} />
        <div className="grid grid-cols-3 gap-3">{[a, b, c].map((v, i) => <div key={i} className="rounded-xl px-4 py-5 text-center font-bold" style={{ fontSize: 26, background: tint(i < seen ? 'red' : 'blue', 24) }}>server {i + 1}<br />{v}</div>)}</div>
        <div className="flex gap-3">{[0, 1, 2].map((n) => <Btn key={n} on={seen === n} onClick={() => setSeen(n)}>Attacker holds {n}</Btn>)}</div>
        <Eq size={22}>x = s₁ + s₂ + s₃ mod 10,007</Eq>
      </Stack>
      <Stack center gap={20}><Num label="Attacker learns about x" value="nothing" t="green" sub={seen ? `For every possible x there is a third share that fits the ${seen === 1 ? 'one' : 'two'} seen` : 'no shares seen'} /><Key>Perfect secrecy with no assumption on computing power. The assumption is that the servers do not all cooperate.</Key></Stack>
    </Split>
  )
}
const Compute = () => <Steps steps={[['Share x and y', 'Each server holds one random-looking part of each.'], ['Addition is free', 'Each adds its own shares. No messages.'], ['Multiplication needs a triple', 'A prepared random c = a·b, shared. Open d = x − a and e = y − b: both look random.'], ['Combine', 'x·y = c + d·b + e·a + d·e, computed share by share.']]} view={(i) => <Stack center gap={18}><Code size={20}>{['x -> x1 x2 x3\ny -> y1 y2 y3', 'z_i = x_i + y_i', 'open d = x - a\nopen e = y - b', 'z = c + d*b + e*a + d*e'][i]}</Code><Key>{i < 2 ? 'Three servers of one cloud provider do not satisfy the trust assumption.' : 'Each multiplication costs a round. Depth 100 with 20 ms between servers is 2 seconds of waiting.'}</Key></Stack>} />
const Fhe = () => (
  <Split cols="minmax(0, 1fr) 380px" gap={30}>
    <Stack center><Lanes w={720} gap={66} actors={[['You (key owner)', 'blue'], ['Server', 'gold']]} msgs={[[0, 1, 'Enc(5), Enc(7)'], [1, 1, 'computes on ciphertexts', 'gold'], [1, 0, 'Enc(5 + 7)', 'gold'], [0, 0, 'decrypt: 12', 'green']] as Msg[]} /></Stack>
    <Stack center gap={18}><Points size={19} items={['Paillier (additive): multiplying ciphertexts adds the plaintexts. A utility can total 1,000 meters without seeing one.', 'Fully homomorphic (since 2009): sums and products, so any circuit.']} /><Key>The server never holds a key or a plaintext.</Key></Stack>
  </Split>
)
function Noise() {
  const [mults, setM] = useState(3), [boot, setBoot] = useState(false)
  const level = (k: number) => (boot ? 8 * 2.2 ** (k % 3) : 8 * 2.2 ** k), limit = 512, dead = !boot && level(mults) >= limit
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Plot w={740} h={440} x={[0, 8]} y={[0, 640]} xt={[0, 2, 4, 6, 8]} yt={[0, 256, 512]} xl="multiplications so far" yl="noise (invented units)">{(X, Y) => <>
        <line x1={X(0)} x2={X(8)} y1={Y(limit)} y2={Y(limit)} stroke={tone('red')} strokeDasharray="8 6" strokeWidth={2.5} /><Txt x={X(0.2)} y={Y(limit) - 8} a="start" c={tone('red')} b>limit: result lost</Txt>
        {Array.from({ length: mults + 1 }, (_, k) => <circle key={k} cx={X(k)} cy={Y(Math.min(640, level(k)))} r={8} fill={tone(level(k) >= limit ? 'red' : 'hue')} />)}</>}</Plot>
      <Stack center gap={20}><Range label="Multiplications" value={mults} min={1} max={8} onChange={setM} /><Btn on={boot} onClick={() => setBoot(!boot)}>Bootstrapping: {boot ? 'on' : 'off'}</Btn><Num label="Result" value={dead ? 'lost' : 'decryptable'} t={dead ? 'red' : 'green'} /><Key>Noise grows with each operation. Bootstrapping refreshes a ciphertext, and it is the most expensive step. Numbers here are invented.</Key></Stack>
    </Split>
  )
}
const HeCost = () => <Table size={20} pad={14} cols="44% 56%" head={['Item', 'Order of magnitude']} rows={[
  ['Ciphertext size', 'kilobytes to megabytes for a few thousand numbers'], ['Slowdown on a processor', '10³ to 10⁶, depending on the task'], ['Accelerators in publications', '10³ times faster than a server, and more'], ['Polynomials', '2¹⁵ to 2¹⁷ coefficients, numbers over 1,000 bits'], ['Bottleneck', 'memory bandwidth, not multipliers'],
]} />
const Which = () => <Table size={20} pad={15} cols="54% 46%" head={['Situation', 'Choice']} rows={[
  ['Sum of many values', 'additive scheme or shares'], ['Several independent parties, good network', 'secret sharing'], ['One untrusted server, small circuit', 'homomorphic encryption'], ['Large programs, trust in a chip maker', 'enclave (TEE)'], ['Average of two salaries', <T t="red">none: the output reveals the input</T>],
]} />

/* ---------------------------------------------------------------- 10.2 */
const Cave = () => <Steps steps={[['Prove without telling', 'Peggy knows a secret. Victor wants proof, not the secret.'], ['The cave', 'A ring-shaped cave has a locked door at the far side. Peggy enters by either path while Victor waits.'], ['The challenge', 'Victor shouts which side to come out of. With the key she always can; without it, half the time.'], ['Repeat', '20 rounds without the key succeed with about one chance in a million.']]} view={(i) => (
  <svg viewBox="0 0 640 300" className="w-full" role="img" aria-label="The ring cave">
    <path d="M320 280V250M320 250C80 250 80 60 320 60C560 60 560 250 320 250" fill="none" stroke="var(--d-mut)" strokeWidth={22} />
    <rect x={308} y={40} width={24} height={40} fill={tint('red', 60)} stroke={tone('red')} /><Txt x={320} y={26} b>locked door</Txt>
    {i >= 1 && <circle cx={165} cy={120} r={16} fill={tone('blue')} />}{i >= 1 && <Txt x={150} y={95} c={tone('blue')} b>Peggy</Txt>}
    {i >= 2 && <Txt x={320} y={296} c={tone('gold')} b>Victor: “come out on the right!”</Txt>}
  </svg>)} />
function Schnorr() {
  const p = 23, g = 2, q = 11, x = 7, y = pow(g, x, p), r = 5, [c, setC] = useState(3), R = pow(g, r, p), s = mod(r + c * x, q), lhs = pow(g, s, p), rhs = (R * pow(y, c, p)) % p
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Stack center><Lanes w={740} gap={70} actors={[['Peggy (knows x)', 'blue'], ['Victor', 'gold']]} msgs={[[0, 1, `commit R = g^r = ${R}`, 'blue'], [1, 0, `challenge c = ${c}`, 'gold'], [0, 1, `response s = r + c·x = ${s}`, 'blue']] as Msg[]} /><Range label="Victor’s challenge c" value={c} min={1} max={10} onChange={setC} /></Stack>
      <Stack center gap={20}><Num label="Check g^s = R · y^c (mod 23)" value={`${lhs} = ${rhs}`} t={lhs === rhs ? 'green' : 'red'} /><Dim>Toy numbers: p = 23, g = 2, q = 11, secret x = 7, y = {y}. Real groups are far larger.</Dim></Stack>
    </Split>
  )
}
const Props = () => <Table size={19} pad={16} cols="22% 48% 30%" head={['Property', 'Why it holds', 'What it needs']} rows={[
  ['Completeness', 'An honest prover always passes the equation', 'correct arithmetic'], ['Soundness', 'Two answers to one R reveal x, so a liar can prepare for one challenge at most', 'a random challenge'], ['Zero knowledge', 'Anyone can fake a transcript: choose s and c, compute R = g^s · y^−c', 'a fresh r'],
]} />
function Reuse() {
  const q = 11, [reuse, setReuse] = useState(true)
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Stack center gap={20}><Btn on={reuse} onClick={() => setReuse(!reuse)}>{reuse ? 'Peggy reused r' : 'Fresh r each time'}</Btn><Code size={24}>{reuse ? `s1 = r + 3·x = 4\ns2 = r + 8·x = 6\nx = (4 - 6) / (3 - 8) mod ${q} = 7` : `s1 = r1 + 3·x\ns2 = r2 + 8·x\ntwo unknown r: one equation short`}</Code><Eq size={24}>x = (s₁ − s₂) / (c₁ − c₂) mod q</Eq></Stack>
      <Stack center gap={20}><Num label="Secret x recovered" value={reuse ? '7' : 'no'} t={reuse ? 'red' : 'green'} /><Key>ECDSA has the same structure. A few biased bits in r over many signatures are enough to recover the key.</Key></Stack>
    </Split>
  )
}
const Fs = () => <Steps steps={[['Remove the conversation', 'Replace Victor by a hash.'], ['Challenge from a hash', 'c = H(R, message, public key, statement).'], ['Result: a signature', 'Anyone can verify it at any time.'], ['The trap', 'Leaving out part of the input from the hash has broken real systems.']]} view={(i) => <Stack center gap={18}><Code size={22}>{['commit R\n(Victor chooses c)\nresponse s', 'c = H(statement, y, R, msg)', 'verify: g^s == R * y^c', 'c = H(R)      <- statement missing!'][i]}</Code><Key>Modern proof systems shrink statements about whole programs into a few hundred bytes. Proving costs orders of magnitude more than running.</Key></Stack>} />
const Average = () => (
  <Split cols="minmax(0, 1fr) 420px" gap={34}>
    <Stack center gap={16}><Table size={21} pad={16} test={false} cols="60% 40%" head={['Question (invented)', 'Answer']} rows={[['Average salary of 50 employees', '10,200'], ['Average of the 49 without Mona', '10,000']]} /><Eq size={26}>50 · 10,200 − 49 · 10,000 = 20,000</Eq></Stack>
    <Stack center gap={18}><Num label="Mona's salary, learned from two harmless questions" value="20,000" t="red" /><Key>Removing names is not enough. The defence must limit what any one person changes.</Key></Stack>
  </Split>
)
function Laplace() {
  const [eps, setEps] = useState(5), e = eps / 10, b = 1 / e, sd = Math.SQRT2 * b
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Plot w={740} h={440} x={[-20, 20]} y={[0, 1.05]} xt={[-20, -10, 0, 10, 20]} yt={[]} xl="noise added to a count" yl="relative likelihood">{(X, Y) => <path d={curve((v) => Math.exp(-Math.abs(v) / b), -20, 20, X, Y, false, 400)} fill="none" stroke={tone('hue')} strokeWidth={3.5} />}</Plot>
      <Stack center gap={20}><Range label="Privacy parameter ε (small = private)" value={eps} min={1} max={20} onChange={setEps} show={e.toFixed(1)} /><Num label="Noise standard deviation √2·(1/ε)" value={sd.toFixed(1)} sub="a count changes by at most Δ = 1 per person" /><Key>On a count of 10,000 this is invisible. On a count of 5 it hides the answer, which is the intent.</Key></Stack>
    </Split>
  )
}
function Budget() {
  const [k, setK] = useState(1), eps = 0.5, sd = (Math.SQRT2 / eps)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}><P size={21}>Ask the same question many times and average the answers.</P><Range label="Number of repeats k" value={k} min={1} max={1000} onChange={setK} /><Eq size={26}>error ≈ 2.8 / √k ,   cost up to k · ε</Eq></Stack>
      <Stack center gap={20}><Num label="Remaining noise" value={(sd / Math.sqrt(k)).toFixed(2)} t={k > 20 ? 'red' : 'green'} /><Num label="Privacy budget spent" value={(k * eps).toLocaleString('en')} /><Key>The system must keep count and at some point refuse.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 10.3 */
const Memory = () => <Steps steps={[['Memory is numbered boxes', 'A pointer is a number that says which box. Nothing in it says how far it may go.'], ['A buffer', 'A program sets aside 8 boxes for a name.'], ['Overflow', 'It writes 12 bytes. Four land in the neighbour.'], ['Use after free', 'The block is released and reused, but an old pointer still reads it.']]} view={(i) => (
  <svg viewBox="0 0 640 170" className="w-full" role="img" aria-label="Memory boxes">
    {Array.from({ length: 12 }, (_, j) => { const bad = i === 2 && j >= 8, t = bad ? 'red' : i >= 1 && j < 8 ? 'blue' : 'mut'; return <g key={j}><rect x={10 + j * 52} y={50} width={46} height={60} rx={6} fill={tint(t, 30)} stroke={tone(t)} /><Txt x={33 + j * 52} y={86}>{i === 2 ? 'A' : i === 3 && j < 8 ? '?' : ''}</Txt></g> })}
    {i >= 1 && <Txt x={218} y={36} b>{i === 3 ? 'freed, then reused by someone else' : 'buffer of 8'}</Txt>}
    {i === 2 && <Txt x={530} y={140} c={tone('red')} b>neighbour overwritten</Txt>}
  </svg>)} />
const Seventy = () => (
  <Split cols="minmax(0, 1fr) 440px" gap={34}>
    <Stack center gap={20}><Num label="Share of serious vulnerabilities that are memory errors" value="about 70 %" sub="reported by Microsoft and by Google" t="red" /><Points size={20} items={['Memory-safe languages are the lasting fix for new code.', 'Billions of existing lines are why hardware help matters.']} /></Stack>
    <Stack center><Key>Two hardware answers: give every pointer a fence (CHERI), or give memory and pointers colours (MTE).</Key></Stack>
  </Split>
)
const Cheri = () => <Steps steps={[['Capability', 'A 128-bit pointer: address, bounds, permissions.'], ['A hidden tag', 'One bit that software cannot set marks it valid.'], ['Checked by hardware', 'Each access must be inside the bounds. Out of bounds always fails.'], ['Forged copies die', 'An ordinary write onto a capability clears the tag: it is only data.']]} view={(i) => <Stack center gap={18}><Code size={20}>{['[ address | base | length | perms ]', '[ address | bounds | perms ]  tag = 1', 'load at base + length   ->  fault', 'memcpy over a capability  ->  tag = 0'][i]}</Code><Key>Deterministic. The price: wider pointers, fuller caches, recompiling, and new processors.</Key></Stack>} />
function Mte() {
  const [k, setK] = useState(1), p = 1 - (15 / 16) ** k
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={18}><P size={21}>Each 16-byte block gets a 4-bit tag, and each pointer carries a matching colour in unused upper bits. A mismatch fails.</P><Range label="Attempts the attacker gets (new tags each time)" value={k} min={1} max={50} onChange={setK} /><Dim>Tag memory: 4 bits per 128, about 3.1 %. Neighbour blocks with different tags always catch a linear overflow.</Dim></Stack>
      <Stack center gap={20}><Num label="Chance one guess gets through" value={`${(100 * p).toFixed(1)} %`} t={p > 0.3 ? 'red' : 'gold'} sub={`1 − (15/16)^${k}`} /><Key>Excellent for finding bugs in the field. Against an attacker, the response to the first mismatch decides.</Key></Stack>
    </Split>
  )
}
const Trusted = () => <Taxonomy root="Who is the opponent?" branches={[
  { name: 'A bug in your code', note: 'accidents and exploits', t: 'blue', leaves: [{ name: 'Memory safety', facts: [['Use', 'Memory-safe language, MTE, CHERI']] }] },
  { name: 'A tenant or an admin', note: 'remote access', t: 'gold', leaves: [{ name: 'Confidential VM', facts: [['Gives', 'Encrypted memory; attestation of what started'], ['Still trusted', 'Processor maker, firmware, your code']] }] },
  { name: 'A screwdriver', note: 'physical access', t: 'red', leaves: [{ name: 'Not covered', facts: [['Limit', 'Large server systems encrypt without freshness: replay is possible'], ['Shown', 'In 2025, interposers under $50'], ['Need', 'Physical control or another place']] }] },
]} />
const Compare = () => <Table size={20} pad={15} cols="30% 35% 35%" head={['', 'CHERI', 'MTE']} rows={[
  ['Guarantee', 'exact', 'statistical'], ['Pointer size', '128 bits', '64 bits'], ['Software change', 'recompile, partly adapt', 'allocator and settings'], ['Available', 'research and first products', 'Arm cores in phones'],
]} />

/* ---------------------------------------------------------------- 10.4 */
const AiAttacks = () => <Matrix corner="attack on an accelerator" rows={['EM side channel', 'Rowhammer on GPU', 'Left-over memory']} cols={['Steals', 'Damages']} cells={[[2, 0], [0, 2], [2, 0]]} why={{ '0.0': 'Layer types and sizes can be recovered from EM emissions. That is the architecture; taking billions of weights off a large accelerator is a much harder problem.', '0.1': 'Listening does not change the model.', '1.0': 'Its aim is damage, not theft.', '1.1': 'A few bit flips collapse accuracy.', '2.0': 'Parts of prompts or data from earlier users.', '2.1': 'It reads; it does not alter.' }} />
function Flip() {
  const [on, setOn] = useState(false)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}>
        <div className="flex gap-1.5">{('0' + (on ? '11110' : '01110') + '0000000000').split('').map((b, i) => <div key={i} className="grid h-14 flex-1 place-items-center rounded-lg font-mono font-bold" style={{ fontSize: 22, background: tint(i === 1 ? (on ? 'red' : 'gold') : i < 1 ? 'mut' : i < 6 ? 'gold' : 'blue', 28) }}>{b}</div>)}</div>
        <Dim>16-bit float: sign, 5 exponent bits (gold), 10 fraction bits (blue).</Dim>
        <Btn on={on} onClick={() => setOn(!on)}>{on ? 'Undo the flip' : 'Flip the top exponent bit'}</Btn>
      </Stack>
      <Stack center gap={20}><Num label="The stored weight" value={on ? '32,768' : '0.5'} t={on ? 'red' : 'green'} /><Key>Bits do not weigh the same. In 8-bit integers a flip moves a value by at most 128 steps.</Key></Stack>
    </Split>
  )
}
const Tool = () => <Table size={20} pad={16} cols="24% 40% 36%" head={['AI as a tool', 'Does well', 'Limit']} rows={[
  ['Attacker', 'Finds leakage in traces without manual alignment', 'Finds what resembles its training data'], ['Defender', 'Ranks anomalies, searches RTL for known patterns', '“Found nothing” is a statement about this test'],
]} />
const Law = () => <Chain items={[
  { name: '11 Sep 2026', note: 'reporting', t: 'gold', facts: [['Applies', 'Actively exploited vulnerabilities must be reported'], ['Early warning', 'Within 24 hours']] },
  { name: '11 Dec 2027', note: 'everything', t: 'red', facts: [['Applies', 'Secure design, updates, documentation'], ['Support', 'Declared period, as a rule at least five years']] },
  { name: 'For your chip', note: 'today’s design', t: 'blue', facts: [['Needs', 'Update mechanism, unique identity'], ['Avoid', 'A common default password'], ['And', 'A process someone runs for years']] },
]} />
const Line = () => <Chain items={[
  { name: 'Physics leaks', note: 'module 5', t: 'red', facts: [['Then', 'Countermeasures cost area and break in tools']] }, { name: 'Identity', note: 'module 7', t: 'blue', facts: [['PUF', 'Physics can identify']] }, { name: 'Protocols', note: 'module 8', t: 'gold', facts: [['Decide', 'Whether it is worth anything']] }, { name: 'Maths and geometry', note: 'modules 10, 11', t: 'violet', facts: [['Change', 'Post-quantum algorithms, new cross-sections']] },
]} />
function Open() {
  const [n, setN] = useState(20), pairs = (n * (n - 1)) / 2, indep = Math.floor(n / 2)
  return (
    <Split cols="minmax(0, 1fr) 440px" gap={34}>
      <Stack center gap={14}><Points size={18} gap={10} items={['A PUF on advanced nodes: how do backside power, heat and bonding stress change reliability and entropy?', 'Masking that survives layout: is there a sign-off for coupling between shares?', 'Freshness for large memories without counter-tree bandwidth.', 'Proofs for a whole system: PUF plus protocol plus ledger.', 'Trust between chiplets of different suppliers.']} /></Stack>
      <Stack center gap={18}><Range label="Chips measured (256-bit responses)" value={n} min={4} max={100} step={2} onChange={setN} /><Num label="Error of uniqueness, optimistic" value={`±${(50 / 16 / Math.sqrt(pairs)).toFixed(2)} %`} sub={`${pairs} pairs treated as independent`} t="red" /><Num label="Counted carefully" value={`±${(50 / 16 / Math.sqrt(indep)).toFixed(2)} %`} sub={`${indep} independent pairs`} t="green" /></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- closing */
const Quiz10 = () => <Cases cases={[
  { q: 'Three servers of one cloud provider hold the shares of a secret. Is the assumption met?', options: ['Yes, three is enough', 'No: one operator can combine them', 'Only with longer keys', 'Yes if encrypted in transit'], answer: 1, why: 'The shares are only safe if the holders do not all cooperate.' },
  { q: 'A startup wants to run a large program privately today at normal speed, and trusts the chip maker.', options: ['Fully homomorphic encryption', 'Secret sharing', 'An enclave (TEE)', 'Zero-knowledge proof'], answer: 2, why: 'FHE costs 10³ to 10⁶ in speed. A TEE trades that for trust in hardware.' },
  { q: 'Two signatures show the same R but different challenges.', options: ['Harmless', 'The secret key can be computed', 'Only forgery of one message', 'A stronger proof'], answer: 1, why: 'Subtracting the two equations leaves only x.' },
  { q: 'A service restarts silently after an MTE tag mismatch.', options: ['Fine, MTE is exact', 'Attackers can retry until a guess passes', 'Tags become longer', 'No effect on risk'], answer: 1, why: 'Twenty tries give about 72 %. Alarm, delay and block instead.' },
  { q: 'A data-centre operator could open the machine. Is a confidential VM enough?', options: ['Yes', 'No: physical attacks are outside its threat model', 'Yes with attestation', 'Only for AI'], answer: 1, why: 'Without memory freshness, physical access allows replay.' },
]} />
const Sum10 = () => <Summary points={['Data in use needs its own protection: split it, encrypt through it, or trust a chip.', 'What is protected is the input. The output can still reveal it.', 'A proof needs a fresh r and privacy needs a budget. Both fail by repetition.', 'Each mechanism names whom it does not trust. Read that sentence first.']} formulas={[['Sharing', 'x = Σ sᵢ mod q'], ['Schnorr check', 'g^s = R · y^c'], ['Laplace scale', 'b = Δ / ε'], ['Tag guessing', '1 − (15/16)^k']]} />

const refs: Deck['refs'] = {
  shamir: { short: 'Shamir 1979', text: 'A. Shamir. How to share a secret. Communications of the ACM.', url: 'https://doi.org/10.1145/359168.359176' },
  beaver: { short: 'Beaver 1991', text: 'D. Beaver. Efficient Multiparty Protocols Using Circuit Randomization. CRYPTO 1991.', url: 'https://doi.org/10.1007/3-540-46766-1_34' },
  paillier: { short: 'Paillier 1999', text: 'P. Paillier. Public-Key Cryptosystems Based on Composite Degree Residuosity Classes. EUROCRYPT 1999.', url: 'https://doi.org/10.1007/3-540-48910-X_16' },
  gentry: { short: 'Gentry 2009', text: 'C. Gentry. Fully homomorphic encryption using ideal lattices. STOC 2009.', url: 'https://doi.org/10.1145/1536414.1536440' },
  schnorr: { short: 'Schnorr 1991', text: 'C. P. Schnorr. Efficient signature generation by smart cards. Journal of Cryptology.', url: 'https://doi.org/10.1007/BF00196725' },
  fs: { short: 'Fiat and Shamir 1986', text: 'A. Fiat, A. Shamir. How To Prove Yourself: Practical Solutions to Identification and Signature Problems. CRYPTO 1986.', url: 'https://doi.org/10.1007/3-540-47721-7_12' },
  dp: { short: 'Dwork et al. 2006', text: 'C. Dwork, F. McSherry, K. Nissim, A. Smith. Calibrating Noise to Sensitivity in Private Data Analysis. TCC 2006.', url: 'https://doi.org/10.1007/11681878_14' },
  cheri: { short: 'Watson et al. 2015', text: 'R. Watson et al. CHERI: A Hybrid Capability-System Architecture for Scalable Software Compartmentalization. IEEE S&P 2015.', url: 'https://doi.org/10.1109/SP.2015.9' },
  mte: { short: 'Android MTE', text: 'Android Open Source Project documentation: Arm Memory Tagging Extension.', url: 'https://source.android.com/docs/security/test/memory-safety/arm-mte' },
  ms: { short: 'Microsoft 2019', text: 'Microsoft Security Response Center: A proactive approach to more secure code.', url: 'https://msrc.microsoft.com/blog/2019/07/a-proactive-approach-to-more-secure-code/' },
  csinn: { short: 'Batina et al. 2019', text: 'L. Batina et al. CSI NN: Reverse Engineering of Neural Network Architectures Through Electromagnetic Side Channel. USENIX Security 2019.', url: 'https://www.usenix.org/conference/usenixsecurity19/presentation/batina' },
  cra: { short: 'Regulation (EU) 2024/2847', text: 'Regulation (EU) 2024/2847, the Cyber Resilience Act. Official Journal of the EU.', url: 'https://eur-lex.europa.eu/eli/reg/2024/2847/oj' },
}

const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Privacy and the frontier', notes: 'Methods that compute or prove without revealing, the hardware that enforces trust, and where research is still open. Arrow keys turn the pages, F is full screen, N shows notes.', Body: () => <Cover num={12} title="Privacy and the frontier" line="Compute on data you may not see, prove without telling, and know whom each mechanism trusts." able={['split a secret and add it without seeing it', 'run a zero-knowledge proof by hand', 'choose between CHERI, memory tags and confidential VMs', 'name open questions worth a paper']} topics={[['10.1', 'Hidden data', 'MPC and homomorphic encryption'], ['10.2', 'Proofs and privacy', 'Schnorr, differential privacy'], ['10.3', 'Confidential and memory-safe', 'CHERI, MTE, TEEs'], ['10.4', 'AI, law, research', 'Bit flips, CRA, open questions']]} /> },
  { id: 'map', title: 'Four ways to keep a secret while using it', notes: 'Click the leaves and ask of each: who is trusted? Ask for each branch who the attacker is and what access they need.', Body: Map10 },
  { id: 'terms', title: 'Terms that sound alike and are not', notes: 'Use the test button. The first pair is the reason this module exists. If you mix up two of these, a protocol can be correct and still protect the wrong thing.', Body: Terms10 },
  { id: 'states', lesson: '10.1', title: 'Data in use is the hardest state to protect', notes: 'Encryption at rest and in transit is routine. Computing needs plain values, unless one of these methods is used.', Body: States },
  { id: 'shares', lesson: '10.1', title: 'A share alone tells nothing', notes: 'Numbers are the reading’s example with modulus 10,007. Change the secret: the first two shares do not move.', refs: ['shamir'], Body: Shares },
  { id: 'compute', lesson: '10.1', title: 'Adding is free; multiplying costs a conversation', notes: 'Step through Beaver’s trick. The opened values d and e look random because a and b are random.', refs: ['beaver'], Body: Compute },
  { id: 'fhe', lesson: '10.1', title: 'A server can compute on ciphertexts it cannot read', notes: 'The picture shows addition. With fully homomorphic schemes multiplication works too.', refs: ['paillier', 'gentry'], Body: Fhe },
  { id: 'noise', lesson: '10.1', title: 'Noise limits the computation until it is refreshed', notes: 'The picture is a schematic with invented units. Real noise growth depends on the scheme.', refs: ['gentry'], Body: Noise },
  { id: 'hecost', lesson: '10.1', title: 'Homomorphic encryption is a memory problem in silicon', notes: 'Note the comparison unit: thousands of times faster than a CPU may still be slower than plaintext.', Body: HeCost },
  { id: 'which', lesson: '10.1', title: 'Choose by who you trust and what you compute', notes: 'Last row: the output itself can leak. The average of two salaries tells each person the other’s.', Body: Which },
  { id: 'cave', lesson: '10.2', title: 'You can convince someone without telling them the secret', notes: 'The cave story: repetition turns a coin flip into near certainty. After 20 rounds a cheat survives with a chance of one in a million.', Body: Cave },
  { id: 'schnorr', lesson: '10.2', title: 'The Schnorr proof is three messages and one equation', notes: 'Change the challenge. The equation always holds for an honest prover. The verifier learns that the prover knows x, and nothing more.', refs: ['schnorr'], Body: Schnorr },
  { id: 'props', lesson: '10.2', title: 'Three properties, three different needs', notes: 'A transcript that anyone can fake proves nothing to a third party, so it carries no knowledge.', refs: ['schnorr'], Body: Props },
  { id: 'reuse', lesson: '10.2', title: 'Reusing r gives away the key', notes: 'Toggle it. The property that makes the proof sound is the same that leaks x. The same mistake with the nonce of ECDSA has exposed real keys.', refs: ['schnorr'], Body: Reuse },
  { id: 'fs', lesson: '10.2', title: 'A hash can play the verifier, if it sees everything', notes: 'Fiat-Shamir turns the protocol into a signature. The hash must include statement, key and commitment.', refs: ['fs'], Body: Fs },
  { id: 'difference', lesson: '10.2', title: 'Two harmless statistics can expose one person', notes: 'Figures are invented. The subtraction is the whole attack. Each answer alone was allowed, so a rule on single queries cannot stop it.', Body: Average },
  { id: 'laplace', lesson: '10.2', title: 'Calibrated noise hides one person, not the trend', notes: 'Move epsilon. At 0.5 the scale is 2 and the standard deviation about 2.8. A smaller epsilon means more noise and more privacy.', refs: ['dp'], Body: Laplace },
  { id: 'budget', lesson: '10.2', title: 'Privacy is a budget that repetition spends', notes: 'At 1,000 repeats the noise is about 0.09 and nothing is hidden. So count the queries, and stop answering when the budget is used.', refs: ['dp'], Body: Budget },
  { id: 'memory', lesson: '10.3', title: 'A pointer has no idea where its block ends', notes: 'From zero: memory is numbered boxes. Both bugs come from using a number that should no longer be valid.', Body: Memory },
  { id: 'seventy', lesson: '10.3', title: 'Most serious bugs in large codebases are memory errors', notes: 'The figure is what the vendors reported for their own products, not a law of nature.', refs: ['ms'], Body: Seventy },
  { id: 'cheri', lesson: '10.3', title: 'CHERI puts a fence in every pointer', notes: 'Step through. The tag is what stops software from forging a capability. Any ordinary write to the memory of a capability clears its tag.', refs: ['cheri'], Body: Cheri },
  { id: 'mte', lesson: '10.3', title: 'Memory tags catch errors with probability, not certainty', notes: 'One guess in sixteen passes. Speculative execution has been used to test tags without a crash.', refs: ['mte'], Body: Mte },
  { id: 'table', lesson: '10.3', title: 'Exact and costly, or cheap and statistical', notes: 'Cover the answers and ask the class. Say for each row whether it stops an attack always or only with some probability.', refs: ['cheri', 'mte'], Body: Compare },
  { id: 'trusted', lesson: '10.3', title: 'Name the opponent before choosing the mechanism', notes: 'Manufacturers place physical attacks outside the threat model of confidential VMs. That is legitimate if the customer reads it.', Body: Trusted },
  { id: 'aiattack', lesson: '10.4', title: 'AI accelerators can be listened to, flipped and scavenged', notes: 'Judge the risk precisely: architecture recovery is not the same as stealing billions of weights.', refs: ['csinn'], Body: AiAttacks },
  { id: 'flip', lesson: '10.4', title: 'One exponent bit turns 0.5 into 32,768', notes: 'IEEE half precision: 0.5 has exponent 01110. Setting the top exponent bit multiplies by two to the sixteenth.', Body: Flip },
  { id: 'aitool', lesson: '10.4', title: 'AI is a tool on both sides and proves nothing by silence', notes: '“The network found nothing” weighs the same as “our t-test found nothing”. It limits what that method found and is no proof of security.', Body: Tool },
  { id: 'law', lesson: '10.4', title: 'A chip designed today ships under the Cyber Resilience Act', notes: 'Check the current text and guidance for the product class; details are still being worked out.', refs: ['cra'], Body: Law },
  { id: 'line', lesson: '10.4', title: 'One line runs through the whole hardware course', notes: 'A review slide. Ask students to place each lab they did. A lab that fits nowhere is a good question for the discussion.', Body: Line },
  { id: 'open', lesson: '10.4', title: 'Open questions, and the sample size a claim needs', notes: 'One pair has a standard deviation of 3.1 percent. Pairs from the same chips are not independent, so count carefully.', Body: Open },
  { id: 'cases', title: 'Decide: five situations', notes: 'Answer first, then read the reason. Say which fact in the question decided your answer.', Body: Quiz10 },
  { id: 'summary', title: 'What to take from this module', notes: 'If one sentence stays: ask whom the mechanism does not trust, and what its output still reveals.', Body: Sum10 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Figures marked invented are for teaching only. Read the original before you quote a number from it.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 10, refs, slides }
