import { useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, curve, Dim, Key, Lanes, Num, P, Plot, Range, Split, Stack, Steps, Summary, Table, Taxonomy, tint, type Tone, tone, Txt } from './parts'
import { bytes, hex, sha256 } from './sim'
import type { Deck, Slide } from './types'

const Box = ({ t = 'hue', children, size = 19 }: { t?: Tone; children: React.ReactNode; size?: number }) => <div className="rounded-xl px-5 py-3" style={{ background: tint(t, 20), fontSize: size, lineHeight: 1.4 }}>{children}</div>
const Side = ({ left, children, w = 420 }: { left: React.ReactNode; children: React.ReactNode; w?: number }) => <Split cols={`minmax(0, 1fr) ${w}px`} gap={34}><Stack center gap={16}>{left}</Stack><Stack center gap={18}>{children}</Stack></Split>

/* ---------------------------------------------------------------- overview */
const SOC: Branch[] = [
  { name: 'Over time', note: 'factory to scrap', t: 'blue', leaves: [
    { name: 'Key birth', facts: [['Question', 'Who has ever seen it?']] },
    { name: 'Key use', facts: [['Question', 'How often is it used?']] },
    { name: 'Key death', facts: [['Question', 'Is it really gone?']] }] },
  { name: 'Between blocks', note: 'inside one chip', t: 'gold', leaves: [
    { name: 'DMA and masters', facts: [['Question', 'Who may reach which address?']] },
    { name: 'External memory', facts: [['Question', 'Hidden, unchanged, and current?']] }] },
  { name: 'Operating point', note: 'voltage and frequency', t: 'red', leaves: [
    { name: 'Faults', facts: [['Question', 'Can software push the chip past timing?']] },
    { name: 'Side channel', facts: [['Question', 'Does speed depend on data?']] }] },
]
const Map = () => <Taxonomy root="Keeping the promise on a chip" branches={SOC} />
const Terms = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['MMU / IOMMU', 'Checks the processor’s accesses', 'Checks other bus masters'],
  ['Encryption / authentication', 'Hides the content', 'Detects a change'],
  ['Integrity / freshness', 'Was it modified?', 'Is it the latest copy?'],
  ['Erase / cryptographic erase', 'Overwrite the data', 'Delete the key to encrypted data'],
  ['Wrapping / deriving', 'Store a key encrypted', 'Compute a key from another'],
  ['f and V limits / allowed pair', 'Each value checked alone', 'The combination checked'],
]} />

/* ---------------------------------------------------------------- 12.1 */
const Life = () => <Chain items={[
  { name: 'Birth', note: 'factory', t: 'blue', facts: [['Risk', 'Somebody sees or copies it']] },
  { name: 'Storage', note: 'where it rests', t: 'gold', facts: [['Risk', 'Read under a microscope or from flash']] },
  { name: 'Use', note: 'every operation', t: 'violet', facts: [['Risk', 'Each use can leak a little']] },
  { name: 'Change', note: 'rotation', t: 'green', facts: [['Risk', 'Old data and offline devices forgotten']] },
  { name: 'Death', note: 'return, scrap', t: 'red', facts: [['Risk', 'Copies remain in flash']] },
]} />
const Birth = () => <Table size={20} pad={14} cols="36% 28% 36%" head={['How the key is born', 'Who knows it', 'Risk']} rows={[
  ['Factory injects it from a file', 'factory, file, backup', 'one theft reveals all devices'], ['Derived from a master key', 'whoever has the master', 'the same, in a smaller file'], ['Generated inside the chip', 'nobody else', 'TRNG quality on first start'],
]} />
function Factory() {
  const [i, set] = useState(0)
  return (
    <Side left={<>
      <Lanes actors={[['Chip', 'blue'], ['Factory station', 'gold'], ['HSM', 'green']]} w={760} upto={i + 1} msgs={[[0, 0, 'generate key pair inside', 'blue'], [0, 1, 'public key only', 'blue'], [1, 2, 'sign a certificate', 'gold'], [2, 0, 'certificate (not secret)', 'green']]} />
      <div className="flex gap-3"><Btn disabled={i === 0} onClick={() => set(i - 1)}>Back</Btn><Btn on disabled={i === 3} onClick={() => set(i + 1)}>Next message</Btn></div></>}>
      <Key>A million chips mean a million certificates, about 500 MB, none secret. What remains is integrity.</Key>
      <Box t="gold">If 1,000,000 chips were ordered, certificate 1,000,001 must raise an alarm.</Box>
    </Side>
  )
}
const Store = () => <Table size={20} pad={13} cols="22% 78%" head={['Where', 'Property']} rows={[
  ['Fuses', 'permanent, often readable under a microscope'], ['Antifuses', 'harder to see: a tiny breakdown in the oxide'], ['Flash', 'can be erased, and also manipulated'], ['PUF', 'nothing stored when off; needs helper data and error correction'],
]} />
function Derive() {
  const [chip, set] = useState(1)
  const k = (label: string) => hex(sha256(bytes(`root|${label}`))).slice(0, 16)
  return (
    <Side left={<>
      <Code size={20}>{`K_boot   = KDF(K_root, "boot",    version)
K_store  = KDF(K_root, "storage", 0)
K_debug  = KDF(K_root, "debug",   chip id)`}</Code>
      <Range label="Chip id" value={chip} min={1} max={20} onChange={set} />
      <Table test={false} size={18} pad={8} cols="30% 70%" head={['Label', 'Derived key (demo with SHA-256)']} rows={[['boot v1', k('boot1')], ['storage', k('storage0')], [`debug, chip ${chip}`, k(`debug${chip}`)]]} />
    </>}>
      <Key>The root key never leaves the hardware and only derives. One key, one purpose.</Key>
      <Dim>The demo hashes a label string to show the separation; a real design uses a standard KDF from NIST SP 800-108.</Dim>
    </Side>
  )
}
function Rekey() {
  const [blocks, set] = useState(400)
  const lifetime = blocks / 10, uses = Math.round(31_536_000 / lifetime)
  return (
    <Side left={<>
      <P size={20}>Invented exercise: an attack needs 20,000 traces, the device encrypts 10 blocks per second.</P>
      <Range label="Blocks encrypted per key" value={blocks} min={100} max={20000} step={100} onChange={set} /></>}>
      <Num label="Traces per key against 20,000 needed" value={blocks.toLocaleString('en')} t={blocks <= 400 ? 'green' : blocks < 20000 ? 'gold' : 'red'} />
      <Num label="Root key derivations per year" value={uses.toLocaleString('en')} t={uses > 20000 ? 'red' : 'green'} />
      <Key>Re-keying starves the attack, and moves the traces to the derivation: chain or tree the keys and mask it.</Key>
    </Side>
  )
}
const Death = () => <Steps steps={[['Problem', 'Wear levelling keeps old copies of flash pages.'], ['Encrypt always', 'Data is only ever stored encrypted.'], ['Delete the key', 'Cryptographic erase takes microseconds.'], ['Clear RAM too', 'Overwrite registers and RAM, and check the compiler kept the writes.']]} view={(i) => <Box size={24} t={i === 0 ? 'red' : 'green'}>{['“Erased” data may still be on the die.', 'Without the key the copies are noise.', 'One small secret to destroy instead of gigabytes.', 'A “useless” write is exactly what an optimiser removes.'][i]}</Box>} />
const States = () => <Steps cols="400px minmax(0, 1fr)" steps={[['Test', 'Debug open, no user secrets yet.'], ['Production', 'Keys are created and certified.'], ['Field', 'Debug closed.'], ['Return', 'Debug opens only after user keys are destroyed.']]} view={(i) => <Stack center gap={20}><div className="flex gap-2">{['Test', 'Production', 'Field', 'Return'].map((x, j) => <div key={x} className="flex-1 rounded-lg py-5 text-center font-bold" style={{ fontSize: 18, background: tint(j === i ? 'hue' : 'mut', j === i ? 40 : 12) }}>{x} {j < 3 ? '→' : ''}</div>)}</div><Key>The states are a one-way street.</Key></Stack>} />

/* ---------------------------------------------------------------- 12.2 */
const Levels = () => <Table size={20} pad={13} cols="32% 30% 38%" head={['Boundary', 'Enforced by', 'Typical failure']} rows={[
  ['Process', 'MMU, page tables', 'bug in the kernel'], ['Region on a microcontroller', 'MPU', 'too few regions, set too generously'], ['Bus master', 'firewall in the interconnect', 'DMA with too many rights'], ['Die', 'separate chip', 'the link between them'],
]} />
function Dma() {
  const [fw, set] = useState(false)
  return (
    <Side left={<>
      <Lanes actors={[['Network block', 'red'], ['Bus', 'mut'], ['Key memory', 'gold']]} w={760} msgs={fw ? [[0, 1, 'DMA write to key memory', 'red'], [1, 1, 'firewall: this master may not', 'green']] : [[0, 1, 'DMA write to key memory', 'red'], [1, 2, 'passes straight through', 'red']]} />
      <Btn on={fw} onClick={() => set(!fw)}>{fw ? 'Bus firewall with deny by default' : 'No firewall'}</Btn></>}>
      <Num label="A block that can write all memory" value={fw ? 'Contained' : 'As powerful as the kernel'} t={fw ? 'green' : 'red'} />
      <Key>The processor’s MMU does not check other masters. Rules must be in place before the first master wakes.</Key>
    </Side>
  )
}
const PIC = ['00111100', '01000010', '10100101', '10000001', '10100101', '10011001', '01000010', '00111100']
function Ecb() {
  const [xts, set] = useState(false)
  const colour = (row: number, col: number, v: string) => { const h = sha256(bytes(xts ? `${v}@${row},${col}` : v)); return `hsl(${(h[0] * 360) / 256} 65% 55%)` }
  return (
    <Side left={<>
      <div className="flex gap-10">{[['Plain data', false], ['In external memory', true]].map(([n, enc]) => <div key={String(n)}><Dim>{n}</Dim><div className="mt-2 grid gap-0.5" style={{ gridTemplateColumns: 'repeat(8, 38px)' }}>{PIC.flatMap((r, i) => [...r].map((v, j) => <div key={`${i}.${j}`} className="h-[38px]" style={{ background: enc ? colour(i, j, v) : v === '1' ? 'var(--d-text)' : 'var(--d-card)' }} />))}</div></div>)}</div>
      <Btn on={xts} onClick={() => set(!xts)}>{xts ? 'Address mixed in (as XTS does)' : 'Same cipher on every block (ECB)'}</Btn></>}>
      <Num label="The picture is" value={xts ? 'Hidden' : 'Still visible'} t={xts ? 'green' : 'red'} />
      <Key>XTS: C = E_K1(P ⊕ T) ⊕ T, with tweak T from the address. The colours here are a hash, a toy for the idea.</Key>
    </Side>
  )
}
const Modes = () => <Table size={20} pad={12} cols="34% 22% 22% 22%" head={['', 'XTS', 'Counter + MAC', '+ tree']} rows={[
  ['Hides equal content over time', 'no', 'yes', 'yes'], ['Detects changes', 'no', 'yes', 'yes'], ['Detects replay', 'no', 'no', 'yes'], ['Additional memory', '0', 'about 12 to 25 %', 'a little more'], ['Additional accesses', '0', '1 to 2', 'several, without a cache'],
]} />
function Replay() {
  const [m, set] = useState(0), OK = [false, false, true]
  return (
    <Side left={<>
      <P size={21}>Yesterday user U was an administrator, today not. The attacker controls the memory bus and writes yesterday’s block back.</P>
      <div className="flex gap-3">{['XTS', 'Counter + MAC', 'Counter + MAC + tree'].map((x, i) => <Btn key={x} on={m === i} onClick={() => set(i)}>{x}</Btn>)}</div>
      <Box t={OK[m] ? 'green' : 'red'} size={22}>{['The old block decrypts correctly. U is an administrator again.', 'The old block with its old MAC and counter is consistent, so it is accepted.', 'The tree root in the chip has moved on. The old block is rejected.'][m]}</Box></>}>
      <Num label="Replay" value={OK[m] ? 'Detected' : 'Succeeds'} t={OK[m] ? 'green' : 'red'} />
      <Key>A 4 KB decision table can also simply live in internal SRAM. Protect fully what decides, encrypt the rest.</Key>
    </Side>
  )
}
function Meet() {
  const [n, set] = useState(64)
  return (
    <Side left={<>
      <P size={21}>Two independent encryptions with n-bit keys. With two or three known pairs, compute all encryptions from the front and all decryptions from the back, then match.</P>
      <Range label="Bits in each key" value={n} min={40} max={128} step={8} onChange={set} /></>}>
      <Num label="What you hoped for" value={<>2<sup>{2 * n}</sup></>} t="mut" /><Num label="What meet in the middle needs" value={<>2<sup>{n + 1}</sup></>} t="red" sub="plus a very large table" />
      <Key>Also when key halves can be checked separately: efforts add, they do not multiply.</Key>
    </Side>
  )
}
const Time = () => <Steps steps={[['User A runs', 'Registers, caches, buffers and accelerators hold A’s data.'], ['Switch', 'The unit is handed to user B.'], ['Clear', 'Everything is wiped at each change.'], ['Measure', 'Check that the clearing time does not depend on what was there.']]} view={(i) => <Box size={24} t={i === 1 ? 'red' : 'green'}>{['Private data is in the unit.', 'Without clearing, B can read what A left.', 'Nothing is left behind.', 'A data-dependent wipe time is itself a leak.'][i]}</Box>} />

/* ---------------------------------------------------------------- 12.3 */
const fmax = (v: number) => (2 * ((v - 0.35) ** 1.3 / v)) / (0.55 ** 1.3 / 0.9)
const What = () => <Chain items={[
  { name: 'Load', note: 'how busy', t: 'blue', facts: [['Why change', 'Less work needs less speed and energy']] },
  { name: 'Software governor', note: 'decides', t: 'gold', facts: [['What', 'Writes power management registers'], ['Catch', 'Whoever writes them controls timing']] },
  { name: 'Regulator and clock', note: 'obey', t: 'violet', facts: [['What', 'Set supply voltage and frequency']] },
  { name: 'Logic', note: 'must meet timing', t: 'red', facts: [['Rule', 'Each voltage has a maximum frequency']] },
]} />
function Curve() {
  const [v, setV] = useState(0.7), [f, setF] = useState(2), [age, set] = useState(false)
  const k = age ? 0.9 : 1, safe = f <= fmax(v) * k + 0.005
  return (
    <Side w={390} left={<Plot w={760} h={440} x={[0.65, 0.95]} y={[0.8, 2.4]} xt={[0.7, 0.8, 0.9]} yt={[1, 1.5, 2]} xl="supply voltage (V)" yl="clock (GHz)">{(X, Y) => <>
      <path d={curve((u) => fmax(u) * k, 0.65, 0.95, X, Y)} fill="none" stroke={tone('hue')} strokeWidth={3} />
      <line x1={X(0.7)} x2={X(0.7)} y1={Y(0.8)} y2={Y(2)} stroke="var(--d-mut)" strokeDasharray="6 5" /><line x1={X(0.7)} x2={X(0.9)} y1={Y(2)} y2={Y(2)} stroke="var(--d-mut)" strokeDasharray="6 5" />
      <circle cx={X(v)} cy={Y(f)} r={10} fill={tone(safe ? 'green' : 'red')} /><Txt x={X(0.93)} y={Y(fmax(0.93) * k) - 12} c={tone('hue')} b>f max</Txt></>}</Plot>}>
      <Range label="Voltage (V)" value={v} min={0.7} max={0.9} step={0.05} onChange={setV} show={v.toFixed(2)} /><Range label="Frequency (GHz)" value={f} min={1.2} max={2} step={0.4} onChange={setF} show={f.toFixed(1)} />
      <Btn on={age} onClick={() => set(!age)}>{age ? 'Aged and hot: 10 % slower' : 'Fresh silicon'}</Btn>
      <Num label={`f max here is ${(fmax(v) * k).toFixed(2)} GHz`} value={safe ? 'Timing met' : 'Timing violated'} t={safe ? 'green' : 'red'} />
      <Dim>Model from the lesson: f max ∝ (V − 0.35)^1.3 / V, 2.0 GHz at 0.9 V.</Dim>
    </Side>
  )
}
const Order = () => <Steps steps={[['Going faster', 'Raise the voltage first, then the frequency.'], ['Going slower', 'Lower the frequency first, then the voltage.'], ['Two threads', 'If two threads interleave the steps, there is a dangerous moment between.'], ['Sequencer', 'Hardware accepts one request, “go to operating point 3”.']]} view={(i) => <Code size={22}>{['V ↑   wait until measured   f ↑', 'f ↓   then   V ↓', 'thread 1: lowers V for a slow point\nthread 2: raises f for a fast point\n→ high f at low V', 'request: operating point 3\nhardware: checks the pair, orders the steps'][i]}</Code>} />
const Attacks = () => <Table size={19} pad={13} cols="24% 38% 38%" head={['Work', 'Knob used', 'Result']} rows={[
  ['CLKSCREW (2017)', 'frequency control from the normal world', 'faults in the secure world; key extracted'], ['Plundervolt (2019/2020)', 'undocumented voltage interface', 'faults inside SGX enclaves'], ['Hertzbleed (2022)', 'automatic frequency under a power limit', 'timing leak over a network'],
]} />
const Hertz = () => <Steps cols="400px minmax(0, 1fr)" steps={[['Data', 'Different data cause different power.'], ['Power limit', 'The processor lowers its frequency when power is high.'], ['Time', 'Same cycle count, longer cycles.'], ['Remote', 'Run time can be measured from far away.']]} view={(i) => <Lanes actors={[['Secret data', 'red'], ['Power loop', 'gold'], ['Attacker', 'blue']]} w={700} upto={i + 1} msgs={[[0, 1, 'more power', 'red'], [1, 1, 'clock slows', 'gold'], [1, 2, 'answer arrives later', 'gold'], [2, 2, 'learns about the data', 'blue']]} />} />
const Defend = () => <Table size={19} pad={12} cols="42% 30% 28%" head={['Measure', 'Works against', 'Price']} rows={[
  ['Table of permitted pairs in hardware', 'faults by software', 'flexibility'], ['Secure block on its own domain', 'both', 'area, level shifters'], ['Fixed frequency during cryptography', 'side channel', 'energy'], ['Droop detector that stops the secure block', 'glitches of all kinds', 'false alarms'], ['Masking', 'side channel', 'area, random bits'],
]} />

const Quiz = () => <Cases cases={[
  { q: 'A factory injects each device key from a file. What is the weakness?', options: ['One theft of the file reveals all those devices', 'Keys are too short'], answer: 0, why: 'Generate inside the chip and export only the public key.' },
  { q: 'External memory holds access rights encrypted with XTS. Does that stop an attacker restoring yesterday’s rights?', options: ['No, XTS has no freshness', 'Yes, it is encrypted'], answer: 0, why: 'The old block decrypts correctly. Keep it inside the chip, or add counters and a tree.' },
  { q: 'A network block has unrestricted DMA. The CPU has an MMU. Are the keys safe from it?', options: ['No, the MMU does not check that master', 'Yes, the MMU protects all memory'], answer: 0, why: 'A bus firewall or IOMMU with deny by default is needed.' },
  { q: 'Hardware allows V ≥ 0.7 V and f ≤ 2.0 GHz, checked separately. Problem?', options: ['The pair 0.7 V, 2.0 GHz passes and violates timing', 'No problem'], answer: 0, why: 'The check has to be on the pair.' },
  { q: 'A device is returned for analysis. When may debug open?', options: ['Only after the user’s keys are destroyed', 'As soon as the serial number matches'], answer: 0, why: 'Life cycle states are one way.' },
]} />
const Identity = () => <Table size={20} pad={13} cols="24% 40% 36%" head={['Step', 'What the device gets', 'What goes wrong']} rows={[
  ['Factory identity', 'a key born inside and a long-lived certificate', 'one shared key in every unit'],
  ['Onboarding', 'its first contact with the owner’s system', 'trusting whoever answers first'],
  ['Operational identity', 'a shorter-lived certificate from the owner', 'never renewed, never replaced'],
  ['Retirement', 'credentials revoked, keys erased', 'the server still accepts it'],
]} />
function Ota() {
  const [i, set] = useState(0)
  return (
    <Side left={<>
      <Lanes actors={[['Update server', 'blue'], ['Device', 'gold'], ['Second slot', 'green']]} w={760} upto={i + 1} msgs={[[0, 1, 'image and signed manifest', 'blue'], [1, 1, 'check signature, version, device type', 'gold'], [1, 2, 'write the new image', 'gold'], [2, 1, 'boot it and report healthy, else fall back', 'green']]} />
      <div className="flex gap-3"><Btn disabled={i === 0} onClick={() => set(i - 1)}>Back</Btn><Btn on disabled={i === 3} onClick={() => set(i + 1)}>Next step</Btn></div></>}>
      <Key>The network and the server are not trusted. The device decides.</Key>
      <Box t="gold">Raise the anti-rollback counter only after the new image runs, or a bad update can leave nothing to boot.</Box>
    </Side>
  )
}
const Rotate = () => <Table size={20} pad={14} cols="22% 39% 39%" head={['', 'Rotation', 'Revocation']} rows={[
  ['When', 'on a schedule', 'on theft or leak'],
  ['How', 'add the new, test it, retire the old', 'publish it; CRL, OCSP or a server deny list'],
  ['Fails if', 'an offline device cannot find its way back', 'the server does not check'],
]} />
const Sum = () => <Summary points={[
  <><b>Ask of each key</b>: who saw it, how often used, what if it leaks.</>, <><b>Deny by default</b> on the bus.</>, <><b>Encryption hides, a MAC detects, a counter orders.</b></>, <><b>Software may wish, hardware decides</b> the operating point.</>,
]} formulas={[['Derive', <>K<sub>i</sub> = KDF(K, label)</>], ['Tweakable', <>C = E(P ⊕ T) ⊕ T</>], ['Double cipher', <>2<sup>n+1</sup>, not 2<sup>2n</sup></>], ['Safe pair', <>V ≥ V<sub>min</sub>(f)</>]]} />

const DataStates = () => <Table size={20} pad={14} cols="20% 28% 26% 26%" head={['State of the data', 'Where', 'Protect with', 'Does not stop']} rows={[
  ['At rest', 'Disk, flash, backup', 'Storage encryption', 'A program allowed to read it'], ['In transit', 'Network, bus, link', 'TLS, link encryption', 'A dishonest end point'], ['In use', 'RAM, caches', 'Isolation, memory encryption', 'A bug inside the same domain'],
]} />
const Envelope = () => <Steps steps={[['Data key', 'Each file or disk gets its own data encryption key, the DEK.'], ['Key-encryption key', 'A second key, the KEK, encrypts the DEKs and stays in a secure element, TPM or key service.'], ['Rotate', 'A new KEK means re-encrypting only the small DEKs, not the data.'], ['Crypto-erase', 'Destroy every copy of the key and the data cannot be read, even if copies of the data remain.']]} view={(i) => <Stack center gap={14}>{[['KEK in protected storage', 'red'], ['wraps the DEK', 'gold'], ['DEK encrypts the file', 'blue']].map(([s, c], j) => <Box key={s} t={c as Tone} size={22}>{i === 3 && j === 0 ? 'KEK destroyed' : s}</Box>)}<Key>{['A key stored beside the data protects nothing.', 'The KEK never leaves its protected place.', 'Rotation is cheap because the DEKs are small.', 'Works only if no other copy of the key exists.'][i]}</Key></Stack>} />
const Apart = () => <Side left={<Table size={19} pad={12} cols="40% 60%" head={['Invented case', 'What is still open']} rows={[
  ['Full-disk encryption only', 'Project A can read project B while the machine runs'], ['Separate users and permissions', 'An administrator or a kernel bug reads both'], ['Separate keys per project', 'Whoever may use both keys reads both'], ['Backups left unencrypted', 'Everything, from the copy'],
]} />}><Box t="green">Check ownership on every read.</Box><Box t="blue">Give each owner its own key.</Box><Box t="gold">Treat backups, logs and caches as data.</Box></Side>

const refs: Deck['refs'] = {
  otlc: { short: 'OpenTitan life cycle', text: 'OpenTitan: device life cycle specification.', url: 'https://opentitan.org/book/doc/security/specs/device_life_cycle/' },
  sp108: { short: 'SP 800-108', text: 'NIST SP 800-108 Rev. 1: Recommendation for Key Derivation Using Pseudorandom Functions.', url: 'https://csrc.nist.gov/pubs/sp/800/108/r1/upd1/final' },
  sp57: { short: 'SP 800-57', text: 'NIST SP 800-57 Part 1 Rev. 5: Recommendation for Key Management.', url: 'https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final' },
  ar8021: { short: 'IEEE 802.1AR', text: 'IEEE 802.1AR: Secure Device Identity.', url: 'https://1.ieee802.org/security/802-1ar/' },
  suit: { short: 'RFC 9019', text: 'B. Moran et al. RFC 9019: A Firmware Update Architecture for Internet of Things, 2021.', url: 'https://www.rfc-editor.org/rfc/rfc9019' },
  crl: { short: 'RFC 5280', text: 'D. Cooper et al. RFC 5280: X.509 Public Key Infrastructure Certificate and CRL Profile, 2008.', url: 'https://www.rfc-editor.org/rfc/rfc5280' },
  arm: { short: 'Arm A-profile', text: 'Arm: Learn the architecture (A-profile).', url: 'https://www.arm.com/architecture/learn-the-architecture/a-profile' },
  clkscrew: { short: 'CLKSCREW 2017', text: 'A. Tang et al. CLKSCREW: Exposing the Perils of Security-Oblivious Energy Management. USENIX Security 2017.', url: 'https://www.usenix.org/conference/usenixsecurity17/technical-sessions/presentation/tang' },
  plunder: { short: 'Plundervolt 2020', text: 'Plundervolt: software-based fault injection attacks against Intel SGX. IEEE S&P 2020.', url: 'https://plundervolt.com' },
  hertz: { short: 'Hertzbleed 2022', text: 'Hertzbleed: turning power side-channel attacks into remote timing attacks.', url: 'https://www.hertzbleed.com' },
}
const s = (lesson: string, id: string, title: string, notes: string, Body: Slide['Body'], ...refs: string[]): Slide => ({ id, lesson, title, notes, Body, ...(refs.length ? { refs } : {}) })
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Secure SoC', notes: 'A system on chip has to keep its promise over years and between blocks that do not trust each other. Arrow keys turn the pages.', Body: () => <Cover num={14} title="Secure SoC" line="The life of a key, isolation between blocks, and who controls voltage and frequency." able={['follow a key from factory to scrap', 'choose a memory protection mode', 'find the unchecked bus master', 'judge an operating point rule']} topics={[['12.1', 'The life of a key', 'Birth, use, change, death'], ['12.2', 'Isolation in the SoC', 'Bus masters and memory'], ['12.3', 'Voltage and frequency', 'Faults and timing from software']]} /> },
  { id: 'map', title: 'Three places where the promise can break', notes: 'Time, the space between blocks, and the operating point. Click each leaf for the question to ask.', Body: Map },
  { id: 'terms', title: 'Six pairs of terms that are easy to confuse', notes: 'Cover the answers and test yourself before going on. Each pair is used in the lessons of this module, so come back to it later.', Body: Terms },
  s('12.1', 'life', 'A key has a life, and the attacker picks its weakest moment', 'Often the first day in the factory. Click through the five stages. A key that leaks there is lost for the whole life of the product.', Life, 'sp57'),
  s('12.1', 'birth', 'The best key is one that nobody outside the chip ever saw', 'Compare the three rows. Only the last keeps the private key from people and files.', Birth),
  s('12.1', 'factory', 'Provisioning moves only public keys and certificates', 'Step through the messages. The certificate station needs an HSM and a counter that matches the order.', Factory),
  s('12.1', 'store', 'Every storage technology has its own weakness', 'A common structure keeps a root in fuses or a PUF and stores other keys wrapped in flash.', Store, 'otlc'),
  s('12.1', 'derive', 'One root derives a separate key for each purpose', 'Change the chip id. Learning one derived key says nothing about the others. The label and the chip id must be unique for each purpose.', Derive, 'sp108'),
  s('12.1', 'rekey', 'Using each key rarely can defeat power analysis by arithmetic', 'Move the slider. Watch how the pressure moves to the derivation from the root. That derivation runs often, so it needs the masking.', Rekey),
  s('12.1', 'identity', 'A connected device needs an identity at every stage', 'Provisioning gives the device its identity before use. The factory identity says the part is genuine; the owner adds a second one that can be replaced.', Identity, 'ar8021'),
  s('12.1', 'ota', 'An update is accepted by the device, not by the network', 'Step through it. Signature proves who made the image, the version counter blocks rollback, and the second slot saves a device whose update fails.', Ota, 'suit'),
  s('12.1', 'rotate', 'Rotation is planned change, revocation is an emergency stop', 'Ask which of the two a lost device needs, and who has to check the revocation for it to have any effect.', Rotate, 'crl'),
  s('12.1', 'death', 'Delete the key, not the data', 'Flash does not overwrite in place, so erasing data is unreliable. Without the key the remaining ciphertext is useless.', Death),
  s('12.1', 'states', 'Life cycle states only move forward', 'A returned chip opens its debug port only after user secrets are gone. No command may move it back, not even one from the maker.', States, 'otlc'),
  s('12.2', 'levels', 'Isolation means a fault in one part does not reach another', 'Each boundary has something that enforces it and a typical way it fails. For each boundary, name what happens when it fails.', Levels, 'arm'),
  s('12.2', 'dma', 'A DMA master walks past the processor’s memory protection', 'Toggle the firewall. If software without rights can program this block, the block reads for it: a confused deputy on the bus. Filter every master on the bus, not only the processor.', Dma, 'arm'),
  s('12.2', 'ecb', 'The same cipher on every block leaves the picture visible', 'Toggle the address tweak. The grid is a teaching toy, not a real cipher. Equal blocks at different addresses must give different ciphertext.', Ecb),
  s('12.2', 'modes', 'Three protections cost more at each step', 'Choose the column that matches your threat. Each extra property is paid in memory and time.', Modes),
  s('12.2', 'replay', 'Only a freshness check stops an old block from returning', 'Try the three designs against the same replay. Encryption and a MAC both accept the old block, because it was valid once.', Replay),
  s('12.2', 'meet', 'Two keys do not give twice the strength', 'This is why a home-made combination of ciphers needs analysis. The attack trades memory for time, and one extra key adds only one bit of work.', Meet),
  s('12.2', 'time', 'Users who share a unit must find nothing left behind', 'Isolation is also in time, not only in address space. Clear registers, caches and buffers before the next user starts.', Time),
  s('12.2', 'datastates', 'Data has three states, and each needs its own protection', 'Ask where a given secret is at this moment. Encryption of stored data says nothing about the moment a program is working on it.', DataStates, 'sp57'),
  s('12.2', 'envelope', 'Keys that encrypt keys make rotation and erasure cheap', 'Step through. The weak point is always where the top key lives and who may ask it to unwrap.', Envelope, 'sp57'),
  s('12.2', 'apart', 'Isolation of owners is a check, a key and care for copies', 'Cover the right column and say what remains open in each row. The case is invented.', Apart),
  s('12.3', 'dv-what', 'Power management lets software choose voltage and frequency', 'First how it works: the governor writes registers and the hardware obeys. Nothing in that path asks whether the pair of values is safe.', What),
  s('12.3', 'curve', 'Two separate limits allow a pair that breaks timing', 'Start at 0.7 volts and 2 gigahertz: each value is allowed and the pair is not. So the check must look at both values together.', Curve),
  s('12.3', 'order', 'The order of the steps matters as much as the values', 'A hardware sequencer removes the race between two software threads. Going up, raise the voltage first. Going down, lower the frequency first.', Order),
  s('12.3', 'attacks', 'The power registers have been used as an attack tool', 'No probe and no laser: software alone. The dates are those given in the lesson. Two of them cause faults, and one reads time.', Attacks, 'clkscrew', 'plunder', 'hertz'),
  s('12.3', 'hertz', 'A power control loop turns power into time', 'Any loop that reacts to power does this: frequency scaling, throttling, clock stretching.', Hertz, 'hertz'),
  s('12.3', 'defend', 'Hardware must decide whether an operating point exists', 'Match each measure to the threat, because several stop only one of the two. A check in software can be changed by the attacker who already has the rights.', Defend),
  { id: 'cases', title: 'Decide: five design situations', notes: 'Answer first, then read the reason. If you miss one, go back to its lesson through the contents list.', Body: Quiz },
  { id: 'summary', title: 'What to take from this module', notes: 'If one sentence stays: ask who can reach it, when, and under which operating conditions.', Body: Sum },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Exercise figures are invented and named on their slides; they are not measurements.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 12, refs, slides }
