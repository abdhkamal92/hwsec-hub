import { useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, curve, Dim, Eq, Key, type Msg, Lanes, Num, P, Plot, Points, Range, Split, Stack, Steps, Summary, T, Table, Taxonomy, tint, tone, Txt, V } from './parts'
import type { Deck, Slide } from './types'

const fmt = (v: number) => Math.round(v).toLocaleString('en')

/* ---------------------------------------------------------------- overview */
const MAP: Branch[] = [
  { name: 'Read the design', note: 'reverse engineering', t: 'blue', leaves: [
    { name: 'Image layers', facts: [['Gets', 'Pictures of every layer'], ['Needs', 'Lab with mill and electron microscope']] },
    { name: 'Extract netlist', facts: [['Gets', 'Gates and wires, no names'], ['Needs', 'Recognition software']] },
    { name: 'Understand it', facts: [['Gets', 'Where the secret travels'], ['Needs', 'Skilled people, most of the time']] }] },
  { name: 'Hide the function', note: 'obfuscation', t: 'violet', leaves: [
    { name: 'Camouflage', facts: [['Idea', 'Look-alike cells'], ['Limit', 'Tests narrow it down']] },
    { name: 'Logic locking', facts: [['Idea', 'Function needs a key'], ['Limit', 'Solver attacks with a working chip']] },
    { name: 'Split manufacture', facts: [['Idea', 'No factory sees everything'], ['Limit', 'Placement gives hints']] }] },
  { name: 'Fake the part', note: 'supply chain', t: 'red', leaves: [
    { name: 'Recycled', facts: [['Sign', 'Ageing'], ['Catch', 'Passes a function test']] },
    { name: 'Remarked', facts: [['Sign', 'Fails outside its real grade']] },
    { name: 'Overproduced', facts: [['Sign', 'Identity not on the owner’s list']] }] },
]
const Map13 = () => <Taxonomy root="Who has your chip and time" branches={MAP} />
const Terms = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Layout / netlist', 'Shapes on each layer', 'Gates and their connections, no shapes'],
  ['Reverse engineering / copying', 'Recovering understanding', 'Reproducing the part, understood or not'],
  ['Camouflage / locking', 'Hides which gate it is', 'Makes the function depend on a key'],
  ['Obfuscation / encryption', 'Raises the effort', 'Protects data as long as the key is secret'],
  ['Netlist / oracle', 'The attacker’s map', 'A working chip that answers questions'],
  ['Recycled / remarked', 'Used part sold as new', 'Part sold as a better grade'],
  ['Serial number / device key', 'Can be copied', 'Can be proven by signing a challenge'],
  ['Testing / authentication', 'Does it work?', 'Is it the part it claims to be?'],
]} />

/* ---------------------------------------------------------------- 13.1 */
const Anatomy = () => <Chain items={[
  { name: 'Transistors', note: 'in the silicon', t: 'blue', facts: [['What', 'Switches, the lowest layer'], ['Seen by', 'Imaging after removing all metal']] },
  { name: 'Standard cells', note: 'NAND, flip-flop…', t: 'green', facts: [['What', 'A library of a few hundred ready-made gates'], ['Why it helps', 'Understand each cell once, then find it everywhere']] },
  { name: 'Vias and wires', note: 'metal layers', t: 'gold', facts: [['What', 'Connect the cells, layer over layer'], ['Seen by', 'One picture per layer']] },
  { name: 'Netlist', note: 'the logic', t: 'violet', facts: [['What', 'List of gates and what connects to what'], ['Missing', 'Names, hierarchy, intent']] },
  { name: 'Meaning', note: 'the function', t: 'red', facts: [['What', 'This is a key register, that is an S-box'], ['Cost', 'Mostly human work']] },
]} />
const FLOW: [string, string][] = [['Open', 'Acid or a mill removes the package.'], ['Delayer', 'Polishing or plasma removes one layer after another. Flatness is the hard part: a tilt of 100 nm mixes two layers.'], ['Image', 'An electron microscope takes thousands of tiles per layer.'], ['Align', 'Software stitches the tiles and stacks the layers.'], ['Extract', 'Vias, wires and standard cells are recognised, giving a netlist.']]
const Pipeline = () => <Steps steps={FLOW} view={(i) => (
  <Stack center gap={20}>
    <svg viewBox="0 0 640 300" className="w-full" role="img" aria-label="Layers of a chip being removed">
      {['package', 'passivation', 'metal 3', 'metal 2', 'metal 1', 'transistors'].map((n, j) => {
        const gone = i === 0 ? j < 1 : j < 1 + Math.min(i, 3)
        return <g key={n} opacity={gone ? 0.15 : 1}><rect x={60} y={10 + j * 46} width={520} height={38} rx={6} fill={tint(j === 0 ? 'mut' : j === 5 ? 'violet' : 'blue', 28)} stroke={tone(j === 5 ? 'violet' : 'blue')} /><Txt x={320} y={34 + j * 46} b>{n}</Txt></g>
      })}
    </svg>
    <Key>{['Nothing learned yet, and the chip is usually destroyed.', 'Each removed layer reveals the next one.', 'Each layer becomes pictures.', 'Pictures become one stacked 3-D view.', 'Pictures become gates and connections.'][i]}</Key>
  </Stack>)} />
function Data() {
  const [side, setS] = useState(1), [px, setP] = useState(5), [layers, setL] = useState(10)
  const perSide = (side * 1e6) / px, per = perSide * perSide, total = per * layers, secs = total / 2e7
  const time = secs < 3600 ? `${(secs / 60).toFixed(1)} min` : `${(secs / 3600).toFixed(1)} h`
  return (
    <Split cols="minmax(0, 1fr) 440px" gap={36}>
      <Stack center gap={22}>
        <Range label="Side of the square block" value={side} min={0.05} max={3} step={0.05} onChange={setS} show={`${side.toFixed(2)} mm`} />
        <Range label="Pixel size" value={px} min={3} max={10} onChange={setP} show={`${px} nm`} />
        <Range label="Layers" value={layers} min={4} max={16} onChange={setL} />
        <Code size={17}>{`pixels per layer = (side / pixel)²
bytes            = pixels × layers   (1 byte each)
time             = bytes / 20,000,000 per second`}</Code>
      </Stack>
      <Stack center gap={22}>
        <Num label="Data" value={total >= 1e12 ? `${(total / 1e12).toFixed(2)} TB` : `${fmt(total / 1e9)} GB`} />
        <Num label="Imaging time, no overhead" value={time} />
        <Key>An attacker who already knows where the key register sits images 50 × 50 µm in a minute or two. The search is the cost, not the microscope.</Key>
        <Dim>The speed of 20 million pixels per second is the figure of the lesson exercise.</Dim>
      </Stack>
    </Split>
  )
}
const Clues = () => <Table size={20} pad={14} cols="30% 38% 32%" head={['Clue in a flat netlist', 'What it gives away', 'Defender’s question']} rows={[
  ['Registers sharing control signals', 'Words and buses', 'Does the key travel as one bus?'],
  ['Regular structures', 'Adders, S-boxes, counters by library match', 'Is the crypto block recognisable?'],
  ['Constants', 'AES round constants, SHA-2 initial values', 'Which constants name the block?'],
  ['Strongly connected parts', 'Candidate state machines', 'Is “debug permitted” one wire?'],
]} />
const Hide = () => <Table size={20} pad={14} cols="28% 38% 34%" head={['Method', 'Effect', 'Limit']} rows={[
  ['Camouflaged cells', 'One picture, several possible functions', 'Input-output tests narrow it down'],
  ['Doping instead of geometry', 'Invisible in ordinary images', 'Visible with special preparation'],
  ['Dummy vias', 'False connections', 'Cost in yield and reliability'],
  ['Logic locking', 'Function depends on a key', 'The next lesson'],
]} />
function Economics() {
  const [n, set] = useState(6), [shared, setS] = useState(true), devices = 10 ** n, each = 100000 / (shared ? devices : 1)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={22}>
        <div className="flex gap-3"><Btn on={shared} onClick={() => setS(true)}>Same key in every device</Btn><Btn on={!shared} onClick={() => setS(false)}>Unique key per device</Btn></div>
        <Range label="Devices in the field" value={n} min={0} max={7} onChange={set} show={devices.toLocaleString('en')} />
        <P size={22}>The attack on one chip costs 100,000 euros (an assumption of the lesson). Not one transistor differs between the two designs.</P>
      </Stack>
      <Stack center gap={22}>
        <Num label="Cost per device opened" value={`€${each < 1 ? each.toFixed(2) : fmt(each)}`} t={each < 100 ? 'red' : 'green'} sub={shared ? 'one attack opens all' : 'one attack opens one'} />
        <Key>Judge a design by the cost for each device opened, not by the cost of the first.</Key>
        <Dim>Assume the netlist will be known. Then ask what the attacker still lacks.</Dim>
      </Stack>
    </Split>
  )
}
const Legal = () => (
  <Split cols="minmax(0, 1fr) 460px" gap={40}>
    <Stack center gap={18}><Points size={21} gap={14} items={['Reverse engineering for analysis is permitted in many countries under conditions, and restricted in others by contract or copyright.', 'Clarify this before you start, not after publication.', 'Practise on your own designs, open layouts or chips you are authorised to examine.', 'Acids and plasma are lab hazards: use a trained facility.']} /></Stack>
    <Stack center gap={18}><Key>Kerckhoffs, 1883: the system must stay secure when everything except the key is known.</Key><Dim>All obfuscation raises effort. None of it replaces a secret key.</Dim></Stack>
  </Split>
)

/* ---------------------------------------------------------------- 13.2 */
const TRUST: Msg[] = [[0, 1, 'netlist / mask data', 'blue'], [1, 2, 'chips, maybe extra ones', 'gold'], [0, 2, 'key, loaded after test', 'green'], [1, 1, 'the factory holds the netlist', 'red']]
const Why = () => (
  <Split cols="minmax(0, 1fr) 400px" gap={30}>
    <Stack center><Lanes actors={[['Design owner', 'blue'], ['Factory', 'gold'], ['Customer', 'green']]} msgs={TRUST} w={800} gap={80} /></Stack>
    <Stack center gap={20}><P size={21}>A fabless company must hand its design to a factory it cannot watch.</P><Key>Locking: the chips the factory makes do not work until the owner loads a key.</Key><Dim>The attacker has the netlist and one working chip from the shop, called the oracle.</Dim></Stack>
  </Split>
)
function Gate() {
  const [k1, s1] = useState(0), [k2, s2] = useState(0), [a, sa] = useState(1), [b, sb] = useState(1)
  const y = (a ^ k1) & (b ^ k2), good = a & b
  const bit = (label: string, v: number, set: (n: number) => void) => <Btn on={v === 1} onClick={() => set(v ^ 1)}>{`${label} = ${v}`}</Btn>
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={22}>
        <Code size={24}>{`correct function   Y = A AND B
locked             Y = (A xor k1) AND (B xor k2)
correct key        k1 = 0, k2 = 0`}</Code>
        <div className="flex gap-3">{bit('A', a, sa)}{bit('B', b, sb)}<span style={{ width: 30 }} />{bit('k1', k1, s1)}{bit('k2', k2, s2)}</div>
      </Stack>
      <Stack center gap={22}><Num label="Locked chip output" value={String(y)} t={y === good ? 'green' : 'red'} sub={y === good ? 'equals the correct output here' : `should be ${good}`} /><Key>A key gate with XOR passes the signal when the key bit is 0 and inverts it when 1. Real designs mix gate types so the gate does not reveal the bit.</Key></Stack>
    </Split>
  )
}
const SAT: [string, string][] = [['Build two copies', 'The same input X goes to two copies of the locked circuit with different keys K1 and K2.'], ['Ask the solver', 'Find X, K1 and K2 so that the two outputs differ: a distinguishing input.'], ['Ask the oracle', 'Feed X to the working chip and record the answer Y.'], ['Add the rule', 'Both keys must now give Y for X. Every key that does not is gone.'], ['Stop', 'When no distinguishing input exists, any remaining key works.']]
const SatSteps = () => <Steps steps={SAT} view={(i) => <Stack center gap={20}><Code size={20}>{['C(X, K1)    C(X, K2)', 'find X, K1, K2 :  C(X,K1) != C(X,K2)', 'Y = chip(X)', 'C(X,K1) = Y  and  C(X,K2) = Y', 'no such X left  →  pick any allowed key'][i]}</Code><Key>Each question removes every key that answers it wrongly, not just one key.</Key></Stack>} />

/* toy: 4 inputs, 4 key bits; the correct key is 0b0110 (invented) */
const SECRET = 0b0110
const xorLock = (x: number, k: number) => { const v = x ^ k ^ SECRET; return ((v & 1) & ((v >> 1) & 1)) ^ (((v >> 2) & 1) | ((v >> 3) & 1)) }
const pointLock = (x: number, k: number) => { const f = ((x & 1) & ((x >> 1) & 1)) ^ (((x >> 2) & 1) | ((x >> 3) & 1)); return f ^ (x === k && k !== SECRET ? 1 : 0) }
const bits = (v: number) => v.toString(2).padStart(4, '0')
function Oracle() {
  const [point, setPoint] = useState(false)
  const [asked, setAsked] = useState<number[]>([])
  const lock = point ? pointLock : xorLock
  const alive = Array.from({ length: 16 }, (_, k) => asked.every((x) => lock(x, k) === lock(x, SECRET)))
  return (
    <Split cols="minmax(0, 1fr) 500px" gap={30}>
      <Stack center gap={16}>
        <div className="flex gap-3"><Btn on={!point} onClick={() => { setPoint(false); setAsked([]) }}>XOR locking</Btn><Btn on={point} onClick={() => { setPoint(true); setAsked([]) }}>Point function</Btn></div>
        <Dim>Ask the oracle about an input (4 bits):</Dim>
        <div className="grid grid-cols-8 gap-2">{Array.from({ length: 16 }, (_, x) => <button key={x} aria-pressed={asked.includes(x)} onClick={() => setAsked(asked.includes(x) ? asked : [...asked, x])} className="rounded-lg border py-2 font-mono" style={{ fontSize: 15, borderColor: asked.includes(x) ? tone('hue') : 'var(--d-line)', background: asked.includes(x) ? tint('hue', 25) : 'var(--d-card)' }}>{bits(x)}</button>)}</div>
        <Btn onClick={() => setAsked([])}>Start again</Btn>
      </Stack>
      <Stack center gap={14}>
        <Dim>Keys still possible (16 at the start):</Dim>
        <div className="grid grid-cols-4 gap-2">{alive.map((ok, k) => <span key={k} className="rounded-lg py-2 text-center font-mono" style={{ fontSize: 17, background: ok ? tint('green', 28) : tint('red', 12), opacity: ok ? 1 : 0.45 }}>{bits(k)}</span>)}</div>
        <Num label={`After ${asked.length} question${asked.length === 1 ? '' : 's'}`} value={`${alive.filter(Boolean).length} keys left`} />
        <Dim>Toy circuit invented for this slide.</Dim>
      </Stack>
    </Split>
  )
}
const Trade = () => <Table size={20} pad={14} cols="34% 33% 33%" head={['Design', 'Many errors with a wrong key', 'Resists the SAT attack']} rows={[
  ['XOR locking', <T t="green">yes</T>, <T t="red">no</T>],
  ['Point function (SARLock, Anti-SAT)', <T t="red">no: wrong on 1 input in 2ⁿ</T>, <T t="green">yes: 2ⁿ questions</T>],
  ['Combination', <T t="gold">partly</T>, <T t="gold">the structure can be found and removed</T>],
]} />
const Others = () => <Table size={19} pad={12} cols="30% 40% 30%" head={['Other attack', 'How it works', 'Defence direction']} rows={[
  ['Removal', 'A large key comparator stands out in the netlist and is cut out', 'Merge the protection into real logic'],
  ['Oracle-less learning', 'A model guesses XOR or XNOR from the surrounding structure', 'Break structural hints'],
  ['Scan access', 'Internal states visible, questions become easy', 'Close or protect scan'],
  ['Reading the key', 'Fuses or the wire to the gates are probed', 'Protect key storage and routing'],
]} />
const Verdict = () => (
  <Split cols="minmax(0, 1fr) 460px" gap={40}>
    <Stack center gap={16}><Points size={21} gap={14} items={['As the only protection of a product, locking is not reliable today.', 'Research moves in both directions: attack and defence.', 'Against overproduction, activation by certificate has a firmer base: chips not on the list get no service.', 'If you use locking, count the keys one question excludes, not the key space.']} /></Stack>
    <Stack center gap={18}><Key>Key space 2¹²⁸ says little if each question halves what is left: about 128 questions end it.</Key></Stack>
  </Split>
)

/* ---------------------------------------------------------------- 13.3 */
const FAKES = [
  { name: 'Recycled', note: 'from old boards', t: 'red' as const, facts: [['Origin', 'Removed, cleaned, sold as new'], ['Works?', 'Yes, but aged']] as [string, string][] },
  { name: 'Remarked', note: 'new print', t: 'gold' as const, facts: [['Origin', 'Slower or commercial grade relabelled'], ['Works?', 'Yes, outside its range no']] as [string, string][] },
  { name: 'Overproduced', note: 'extra run', t: 'violet' as const, facts: [['Origin', 'The factory made more than ordered'], ['Works?', 'Yes']] as [string, string][] },
  { name: 'Rejected', note: 'failed test', t: 'blue' as const, facts: [['Origin', 'Sold although it failed'], ['Works?', 'Mostly']] as [string, string][] },
  { name: 'Cloned', note: 'copied design', t: 'green' as const, facts: [['Origin', 'A copy of the design'], ['Works?', 'Depends']] as [string, string][] },
  { name: 'Forged papers', note: 'real part', t: 'mut' as const, facts: [['Origin', 'Invented certificate'], ['Works?', 'Yes']] as [string, string][] },
]
const Types = () => <Chain items={FAKES} />
function Sample() {
  const [p, setP] = useState(5), [n, setN] = useState(50), miss = (1 - p / 100) ** n
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}>
        <Range label="Share of fakes in the delivery" value={p} min={0.1} max={10} step={0.1} onChange={setP} show={`${p.toFixed(1)} %`} />
        <Range label="Parts tested (each test catches a fake)" value={n} min={1} max={3000} onChange={setN} show={fmt(n)} />
        <Plot w={700} h={300} x={[1, 3000]} y={[0, 1]} logX xt={[1, 10, 100, 1000, 3000]} yt={[0, 0.5, 1]} xl="parts tested" yl="chance of finding none">{(X, Y) => <>
          <path d={curve((v) => (1 - p / 100) ** v, 1, 3000, X, Y, true)} fill="none" stroke={tone('hue')} strokeWidth={3} /><circle cx={X(n)} cy={Y(miss)} r={8} fill={tone('red')} /></>}</Plot>
      </Stack>
      <Stack center gap={20}><Num label="Chance that no fake shows up" value={`${(miss * 100).toFixed(miss < 0.01 ? 2 : 0)} %`} t={miss > 0.05 ? 'red' : 'green'} /><Eq>(1 − <V>p</V>)<sup><V>n</V></sup></Eq><Key>To find 0.1 % with 95 % confidence needs about 3 / 0.001 = 3,000 parts. Sampling finds bad lots, not single fakes.</Key></Stack>
    </Split>
  )
}
function Ageing() {
  const [months, set] = useState(1), d = (m: number) => (m / 12) ** 0.2
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={14}>
        <Plot w={740} h={400} x={[0, 36]} y={[0, 1.4]} xt={[0, 12, 24, 36]} yt={[0, 0.5, 1]} xl="months in use" yl="frequency gap (one year = 1)">{(X, Y) => <>
          <path d={curve(d, 0, 36, X, Y, false, 300)} fill="none" stroke={tone('hue')} strokeWidth={3} /><circle cx={X(months)} cy={Y(d(months))} r={9} fill={tone('red')} /></>}</Plot>
        <Range label="Use" value={months} min={0} max={36} onChange={set} show={`${months} month${months === 1 ? '' : 's'}`} />
      </Stack>
      <Stack center gap={18}><Num label="Gap between the two rings" value={`${d(months).toFixed(2)} × one year`} /><Points size={18} gap={10} items={['Two identical ring oscillators: one runs in the field, one only when measured.', 'Ageing (NBTI, hot carriers) raises the threshold voltage and slows the first.', 'Temperature and variation largely cancel in the comparison.']} /><Dim>Shape t^0.2 as a rough model from the lesson; real exponents depend on the process.</Dim></Stack>
    </Split>
  )
}
const Identity = () => <Table size={20} pad={14} cols="30% 40% 30%" head={['Identity on the chip', 'How it is checked', 'Copyable?']} rows={[
  ['ECID: serial number in fuses', 'Read it', <T t="red">easily</T>],
  ['Key pair with certificate', 'Chip signs a fresh nonce', <T t="green">not by copying numbers</T>],
  ['PUF as key source', 'Key rebuilt at power-on', <T t="green">nothing stored to read when off</T>],
  ['Register of seen identities', 'Same identity in two places raises an alarm', <T t="gold">needs a database and people who report</T>],
]} />
function Alarms() {
  const [p, setP] = useState(2), n = 10000, bad = (n * p) / 100, hit = bad * 0.9, fp = (n - bad) * 0.005, none = (1 - (p / 100) * 0.9) ** 100
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}>
        <Range label="Share of recycled chips in a lot of 10,000" value={p} min={0.1} max={20} step={0.1} onChange={setP} show={`${p.toFixed(1)} %`} />
        <Code size={19}>{`sensor catches 90 % of recycled, 0.5 % false alarms
correct alarms  = ${fmt(bad)} × 0.9   = ${fmt(hit)}
false alarms    = ${fmt(n - bad)} × 0.005 = ${fmt(fp)}`}</Code>
        <P size={20}>Testing only 100 chips: no recycled one raises an alarm with probability {(none * 100).toFixed(0)} %.</P>
      </Stack>
      <Stack center gap={22}><Num label="Share of alarms that are real" value={`${((hit / (hit + fp)) * 100).toFixed(0)} %`} t={hit / (hit + fp) > 0.7 ? 'green' : 'gold'} /><Key>The rarer the fake, the more of your alarms are false. State the base rate with every detector.</Key></Stack>
    </Split>
  )
}
const Split13 = () => (
  <Split cols="minmax(0, 1fr) 440px" gap={36}>
    <Stack center gap={18}>
      <svg viewBox="0 0 700 260" className="w-full" role="img" aria-label="Split manufacturing">
        <rect x={20} y={20} width={660} height={90} rx={10} fill={tint('blue', 22)} stroke={tone('blue')} /><Txt x={350} y={72} size={20} b>Factory B: upper metal layers</Txt>
        <rect x={20} y={130} width={660} height={110} rx={10} fill={tint('gold', 22)} stroke={tone('gold')} /><Txt x={350} y={170} size={20} b>Factory A: transistors and lower metal</Txt><Txt x={350} y={205} c="var(--d-mut)">sees millions of gates, not all connections</Txt>
      </svg>
      <Key>The hint that remains is proximity: placement puts connected cells near each other.</Key>
    </Stack>
    <Stack center gap={18}><Points size={19} gap={12} items={['Disturbing the placement costs wire length and speed.', 'Two factories must align their layers precisely.', 'Backside power and chiplets give natural borders, which makes the idea interesting again.']} /></Stack>
  </Split>
)

/* ---------------------------------------------------------------- close */
const Quiz13 = () => <Cases cases={[
  { q: 'The same firmware key sits in a million devices.', options: ['Fine if the chip is camouflaged', 'One opened chip opens all', 'Fine if the package is strong', 'Add more metal layers'], answer: 1, why: 'Use a key per device: then an attack pays for one device.' },
  { q: 'A locking scheme advertises a 128-bit key.', options: ['It is as strong as AES-128', 'Ask how many keys one question excludes', 'It stops removal attacks', 'It needs no scan protection'], answer: 1, why: 'Key space alone says nothing about a SAT attack.' },
  { q: 'A point-function lock resists the SAT attack.', options: ['So it is fully secure', 'A wrong key then works almost always, and the block can be cut out', 'It needs no key', 'It cannot be found'], answer: 1, why: 'SAT resistance is bought with low corruption, and the comparator is conspicuous.' },
  { q: 'A supplier offers a function test at 25 °C as proof of authenticity.', options: ['Accept it', 'Recycled and remarked parts pass it', 'Only for military parts', 'Only if 50 parts are tested'], answer: 1, why: 'Test over temperature, use an ageing sensor and a signed identity.' },
  { q: 'Fifty parts from a lot pass an authentication test.', options: ['The lot is clean', 'A 5 % fake share still slips through about 8 % of the time', 'There are no fakes under 5 %', 'Sample size does not matter'], answer: 1, why: '0.95 to the power 50 is about 7.7 %.' },
]} />
const Sum13 = () => <Summary points={[
  <><b>Assume the netlist is known.</b> Only a secret key, one per device, remains.</>, <><b>Imaging is cheap, search is not.</b> Layout decides the search.</>, <><b>Locking is not a product defence alone.</b></>, <><b>SAT resistance and corruption trade off.</b></>, <><b>Fakes mostly work.</b> Ask what happened to the part before it came to you.</>,
]} formulas={[['Missed fakes', <>(1 − <V>p</V>)<sup><V>n</V></sup></>], ['Sample for rare fakes', <><V>n</V> ≈ 3 / <V>p</V></>], ['Pixels per layer', <>(side / pixel)²</>], ['Ageing gap', <>∝ <V>t</V><sup>0.2</sup></>]]} />

const refs: Deck['refs'] = {
  torrance: { short: 'Torrance and James 2009', text: 'R. Torrance, D. James. The State-of-the-Art in IC Reverse Engineering. CHES 2009.', url: 'https://www.iacr.org/archive/ches2009/57470361/57470361.pdf' },
  subra: { short: 'Subramanyan et al. 2015', text: 'P. Subramanyan, S. Ray, S. Malik. Evaluating the Security of Logic Encryption Algorithms. HOST 2015.', url: 'https://malik-group.scholar.princeton.edu/publications/evaluating-security-logic-encryption-algorithms' },
  nist161: { short: 'SP 800-161r1', text: 'NIST SP 800-161 Rev. 1: Cybersecurity Supply Chain Risk Management.', url: 'https://csrc.nist.gov/pubs/sp/800/161/r1/upd1/final' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Reverse engineering and IP protection', notes: 'This module asks what somebody with your chip and enough time can learn, and what still protects you after that. Arrow keys turn the pages, F is full screen, N shows notes.', Body: () => <Cover num={15} title="Reverse engineering and IP protection" line="What somebody with your chip and time can learn, and what survives it." able={['follow a chip from package to netlist', 'judge a logic locking claim', 'spot the kinds of counterfeit parts', 'cost an attack per device']} topics={[['13.1', 'Opening a chip', 'Layers, netlist, meaning'], ['13.2', 'Logic locking', 'Key gates and the SAT attack'], ['13.3', 'Counterfeit chips', 'Types, sampling, identity']]} /> },
  { id: 'map', title: 'Three threats: read the design, hide it, or fake the part', notes: 'Click through each branch. The first is the threat, the second the usual answer, the third what happens in the supply chain even without reading anything.', Body: Map13 },
  { id: 'terms', title: 'Eight pairs of terms that decide whether a claim means anything', notes: 'Cover the answers and test the audience. The netlist and oracle pair is the key to the logic locking lesson.', Body: Terms },
  { id: 'anatomy', lesson: '13.1', title: 'A chip is layers of ready-made cells joined by wires', notes: 'Start here before any attack. Standard cells repeat, which is what makes extraction possible at all: understand each cell once and find it everywhere.', refs: ['torrance'], Body: Anatomy },
  { id: 'flow', lesson: '13.1', title: 'Reverse engineering is open, delayer, image, align, extract', notes: 'Step through. The physical work is a service that specialised labs sell; the flatness of delayering is a real difficulty.', refs: ['torrance'], Body: Pipeline },
  { id: 'data', lesson: '13.1', title: 'A square millimetre is tens of gigabytes per layer', notes: 'Move the sliders. The point of the slide is the last box: knowing where to look turns days of imaging into seconds.', refs: ['torrance'], Body: Data },
  { id: 'clues', lesson: '13.1', title: 'A flat netlist still gives itself away', notes: 'Full understanding is not needed for an attack. Finding the bus that carries the key, or the wire that permits debug, is enough.', refs: ['torrance'], Body: Clues },
  { id: 'hide', lesson: '13.1', title: 'Obfuscation raises the effort and never replaces a key', notes: 'Each method has a limit in the right column. Treat the cost as a multiplier on effort, not as secrecy.', Body: Hide },
  { id: 'money', lesson: '13.1', title: 'A key per device changes the economics of every attack', notes: 'Switch between the two designs. The silicon is the same, the business case for the attacker is not.', Body: Economics },
  { id: 'legal', lesson: '13.1', title: 'Study it on chips you are allowed to open', notes: 'Legal position depends on country and contract. Say this before students think of trying it, and keep practical work to authorised samples.', Body: Legal },
  { id: 'why', lesson: '13.2', title: 'Locking answers a trust problem with the factory', notes: 'The owner cannot watch the factory. The attacker in this model has both the netlist and a working chip bought in a shop.', refs: ['subra'], Body: Why },
  { id: 'gate', lesson: '13.2', title: 'A key gate passes the signal only with the right key bit', notes: 'Toggle the bits. With a wrong key the output is wrong for some inputs, not necessarily all, which matters later.', refs: ['subra'], Body: Gate },
  { id: 'sat', lesson: '13.2', title: 'The SAT attack asks only questions that separate keys', notes: 'Step through the loop. In the original work most benchmark circuits fell within hours, many in seconds.', refs: ['subra'], Body: SatSteps },
  { id: 'oracle', lesson: '13.2', title: 'Count the keys one question removes, not the key space', notes: 'Try both designs. With XOR locking a question removes many keys at once; with the point function it removes at most one, and a wrong key works almost everywhere.', refs: ['subra'], Body: Oracle },
  { id: 'trade', lesson: '13.2', title: 'Error rate and SAT resistance pull against each other', notes: 'This is a structural trade-off, not an implementation detail. Any claim of both should be examined for a removable block.', refs: ['subra'], Body: Trade },
  { id: 'others', lesson: '13.2', title: 'The solver is not the only way in', notes: 'Four other routes. Scan protection belongs to locking, because scan access makes the questions easy.', refs: ['subra'], Body: Others },
  { id: 'verdict', lesson: '13.2', title: 'Treat locking as one layer, not the protection', notes: 'Give the honest position of the field: a lively research exchange, no reliable stand-alone product protection today.', Body: Verdict },
  { id: 'types', lesson: '13.3', title: 'Most counterfeit chips are genuine chips with a false history', notes: 'Click each type. Because most of them work, an ordinary function test finds little.', refs: ['nist161'], Body: Types },
  { id: 'sample', lesson: '13.3', title: 'Sampling finds bad lots and misses single fakes', notes: 'The rule of three again. Ask what share of fakes the customer can live with before choosing the sample size.', refs: ['nist161'], Body: Sample },
  { id: 'ageing', lesson: '13.3', title: 'A recycled chip remembers its use in its ring oscillator', notes: 'The early change is large, so even short use shows. The second ring cancels temperature and process variation.', Body: Ageing },
  { id: 'identity', lesson: '13.3', title: 'A number can be copied, a signature over a fresh nonce cannot', notes: 'The last row is organisational: duplicates are only found if somebody records identities and reports events.', refs: ['nist161'], Body: Identity },
  { id: 'alarms', lesson: '13.3', title: 'Even a good detector gives many false alarms on rare fakes', notes: 'With two percent recycled, about four of five alarms are real. Lower the share and watch the share of real alarms fall.', Body: Alarms },
  { id: 'split', lesson: '13.3', title: 'Splitting manufacture hides connections, not placement', notes: 'Split manufacturing limits what one factory learns, against overproduction and cloning. It costs wire length, speed and alignment effort.', Body: Split13 },
  { id: 'cases', title: 'Decide: five design and purchasing situations', notes: 'Answer first, then read the reason. The last question repeats the sampling calculation.', Body: Quiz13 },
  { id: 'summary', title: 'What to take from this module', notes: 'If one sentence stays: assume your netlist will be known, and ask what the attacker still lacks.', Body: Sum13 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Toy circuits and assumed costs are named on their slides and are not measurements.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 13, refs, slides }
