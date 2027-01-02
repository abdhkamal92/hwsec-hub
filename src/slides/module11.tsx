import { useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, Dim, Key, Lanes, Matrix, type Msg, Num, P, Range, Split, Stack, Steps, Summary, Table, Taxonomy, tint, type Tone, tone } from './parts'
import { bytes, hex, sha256 } from './sim'
import type { Deck, Slide } from './types'

const Box = ({ t = 'hue', children, size = 19 }: { t?: Tone; children: React.ReactNode; size?: number }) => <div className="rounded-xl px-5 py-3" style={{ background: tint(t, 20), fontSize: size, lineHeight: 1.4 }}>{children}</div>
const Side = ({ left, children, w = 420 }: { left: React.ReactNode; children: React.ReactNode; w?: number }) => <Split cols={`minmax(0, 1fr) ${w}px`} gap={34}><Stack center gap={16}>{left}</Stack><Stack center gap={18}>{children}</Stack></Split>

/* ---------------------------------------------------------------- overview */
const BOXES: Branch[] = [
  { name: 'Separate chip', note: 'own silicon', t: 'blue', leaves: [
    { name: 'TPM', facts: [['Serves', 'One computer'], ['Job', 'Witness the boot, release a key on a condition']] },
    { name: 'Secure element', facts: [['Serves', 'One card, phone or lock'], ['Job', 'Keep a key while held by an attacker']] }] },
  { name: 'Appliance', note: 'for a company', t: 'gold', leaves: [
    { name: 'HSM', facts: [['Serves', 'An organisation'], ['Job', 'Use keys under rules agreed by several people']] }] },
  { name: 'Mode of the processor', note: 'no extra chip', t: 'violet', leaves: [
    { name: 'TrustZone', facts: [['Unit', 'A secure world for the whole chip']] },
    { name: 'Enclave', facts: [['Unit', 'Part of one process (SGX)']] },
    { name: 'Confidential VM', facts: [['Unit', 'A whole virtual machine (SEV-SNP, TDX, CCA)']] }] },
  { name: 'Proof to others', note: 'across a network', t: 'green', leaves: [
    { name: 'Attestation', facts: [['Job', 'Convince somebody far away what is running']] }] },
]
const Map = () => <Taxonomy root="Where can a secret live?" branches={BOXES} />
const Terms = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Measured / secure boot', 'Records what started', 'Refuses to start unsigned code'],
  ['Sealing / encryption', 'Opens only in a chosen machine state', 'Opens for whoever has the key'],
  ['TPM / HSM', 'One machine, passive', 'An organisation, fast, guarded'],
  ['Secure element / TEE', 'Separate silicon', 'Shares the processor'],
  ['Evidence / reference value', 'What the device says it is', 'What it should be'],
  ['Certified / secure', 'Passed a test at a version and date', 'A claim nobody can give for ever'],
  ['Wrap / decrypt', 'Key leaves encrypted', 'Data comes out in the clear'],
]} />

/* ---------------------------------------------------------------- 11.1 */
const TpmWhat = () => <Chain items={[
  { name: 'Protected memory', note: 'keys and secrets', t: 'blue', facts: [['What', 'Small storage software cannot read directly']] },
  { name: 'Random generator', note: 'for keys', t: 'green', facts: [['What', 'Supplies unpredictable numbers']] },
  { name: 'PCRs', note: 'at least 24', t: 'gold', facts: [['What', 'Registers that only accumulate hashes']] },
  { name: 'Command port', note: 'LPC or SPI', t: 'red', facts: [['What', 'It only answers commands'], ['Note', 'Slow, passive, controls nothing']] },
]} start={2} />
function Pcr() {
  const [list, set] = useState<string[]>([])
  let p = Array<number>(32).fill(0)
  for (const x of list) p = sha256([...p, ...sha256(bytes(x))])
  return (
    <Side left={<>
      <P size={21}>Each boot stage hashes the next one and <b>extends</b> a register. Nobody can write it directly.</P>
      <Code size={20}>PCR_new = SHA-256( PCR_old ‖ SHA-256(component) )</Code>
      <div className="flex flex-wrap gap-2">{['firmware', 'loader', 'kernel', 'malware'].map((x) => <Btn key={x} t={x === 'malware' ? 'red' : 'hue'} onClick={() => set([...list, x].slice(0, 8))}>extend: {x}</Btn>)}<Btn onClick={() => set([])}>reboot</Btn></div>
      <Box>Order: {list.join(' → ') || 'nothing yet (register is all zeros)'}</Box></>}>
      <Num label="PCR value (first 8 bytes)" value={hex(p).slice(0, 16)} t={list.includes('malware') ? 'red' : 'green'} sub="computed here with real SHA-256" />
      <Key>Swap two steps and the value changes. Malware can add an entry, never remove its own.</Key>
    </Side>
  )
}
const SEAL: Msg[] = [[0, 1, 'extend PCRs during boot', 'blue'], [0, 1, 'unseal the disk key, please', 'gold'], [1, 1, 'policy: PCRs match?', 'violet'], [1, 0, 'disk key', 'green']]
const Seal = () => <Steps cols="420px minmax(0, 1fr)" steps={[['Measure', 'The boot fills the registers.'], ['Ask', 'The system asks for a sealed secret.'], ['Check', 'The TPM compares the registers with the stored policy.'], ['Release', 'Only on a match does the key leave the chip.']]} view={(i) => <Lanes actors={[['Processor', 'blue'], ['TPM', 'gold']]} msgs={SEAL} upto={i + 1} w={700} />} />
const Forms = () => <Table size={20} pad={14} cols="24% 36% 40%" head={['Form of TPM', 'Isolation', 'Typical weakness']} rows={[
  ['Discrete chip', 'own silicon, tested against attacks', 'the bus to the processor'], ['Integrated', 'block in chipset or processor', 'shares supply and die'], ['Firmware TPM', 'program in a trusted environment', 'bugs and glitches of the host'], ['Virtual', 'offered by a hypervisor', 'only as good as the hypervisor'],
]} />
function Bus() {
  const [pin, set] = useState(false)
  return (
    <Side left={<>
      <Lanes actors={[['Thief with probe', 'red'], ['Processor', 'blue'], ['TPM', 'gold']]} w={760} msgs={pin ? [[1, 2, 'boot measured', 'blue'], [2, 1, 'PIN required', 'gold'], [0, 2, 'guesses are counted', 'red']] : [[1, 2, 'boot measured', 'blue'], [2, 1, 'disk key, in the clear', 'gold'], [0, 0, 'reads it off the wire', 'red']]} />
      <Btn on={pin} onClick={() => set(!pin)}>{pin ? 'PIN before start: on' : 'PIN before start: off'}</Btn></>}>
      <Num label="Stolen laptop, switched off" value={pin ? 'Key stays inside' : 'Key exposed'} t={pin ? 'green' : 'red'} />
      <Key>The TPM was not broken: it gave the key to the correct software. A 2024 demonstration read it within 43 seconds.</Key>
      <Dim>Other remedies: parameter encryption on the bus (needs the TPM’s real public key), or integration, which brings its own risks (faulTPM, 2023).</Dim>
    </Side>
  )
}
function Update() {
  const [m, set] = useState(0), [bios, up] = useState(false)
  return (
    <Side left={<>
      <div className="flex gap-3"><Btn on={m === 0} onClick={() => set(0)}>Seal to exact code values</Btn><Btn on={m === 1} onClick={() => set(1)}>Seal to PCR 7 (who signed)</Btn></div>
      <Btn on={bios} onClick={() => up(!bios)}>{bios ? 'BIOS was updated' : 'Apply a signed BIOS update'}</Btn>
      <Box t={bios && m === 0 ? 'gold' : 'green'}>{bios && m === 0 ? 'A measured value changed: the user sees the recovery screen.' : 'The key is released.'}</Box></>}>
      <Key>{m === 0 ? 'Exact values are strict and break at every update.' : 'PCR 7 is convenient and coarser: an old signed boot loader with a hole still satisfies it until revoked.'}</Key>
      <Dim>A third way: a policy that is itself signed, so the maker can approve new values.</Dim>
    </Side>
  )
}

/* ---------------------------------------------------------------- 11.2 */
const HsmWhat = () => <Table size={20} pad={14} cols="24% 34% 42%" head={['', 'TPM', 'HSM']} rows={[
  ['Serves', 'one machine', 'an organisation'], ['Speed', 'some signatures per second', 'thousands and more per second'], ['If opened', 'mostly passive', 'sensors and battery: keys erased'], ['Administered by', 'the owner', 'several people together'],
]} />
const Levels = () => <Chain start={2} items={[
  { name: 'Level 1', note: 'basic', t: 'mut', facts: [['Means', 'Approved algorithms; little physical protection']] },
  { name: 'Level 2', note: 'shows traces', t: 'blue', facts: [['Means', 'Opening leaves visible evidence']] },
  { name: 'Level 3', note: 'resists', t: 'gold', facts: [['Means', 'Resists opening and erases keys'], ['Also', 'Separated interfaces']] },
  { name: 'Level 4', note: 'reacts to environment', t: 'green', facts: [['Means', 'Also reacts to voltage and temperature out of range']] },
]} />
const Wrap = () => <Steps steps={[['A key with two rights', 'Key K may wrap other keys and may decrypt data.'], ['Permitted: wrap', 'C = Wrap(K, S). The secret key S leaves encrypted.'], ['Permitted: decrypt', 'S = Decrypt(K, C). C is treated as ordinary data.'], ['The repair', 'One key, one purpose, enforced by the module, including copies of the key.']]} view={(i) => <Stack center gap={20}><Code size={22}>{['K: wrap = yes, decrypt = yes', 'C = Wrap(K, S)        allowed', 'C = Wrap(K, S)\nS = Decrypt(K, C)     allowed', 'K: wrap = yes, decrypt = no'][i]}</Code><Box t={i === 2 ? 'red' : i === 3 ? 'green' : 'hue'}>{['Each right looks reasonable alone.', 'Nothing secret is visible yet.', 'S is now in the clear. Nothing was broken: two permitted commands.', 'Wrap and decrypt never meet in one key.'][i]}</Box></Stack>} />
function Quorum() {
  const [n, setN] = useState(5), [m0, setM] = useState(3), m = Math.min(m0, n)
  return (
    <Side left={<>
      <div className="flex gap-3">{Array.from({ length: n }, (_, i) => <div key={i} className="grid h-20 w-14 place-items-center rounded-lg font-bold" style={{ background: tint(i < m ? 'green' : 'mut', 30), fontSize: 18 }}>{i + 1}</div>)}</div>
      <Range label="N: cards issued" value={n} min={2} max={7} onChange={setN} /><Range label="M: cards needed" value={m} min={1} max={n} onChange={setM} /></>}>
      <Num label="Insiders who must conspire" value={m} t={m === 1 ? 'red' : 'green'} />
      <Num label="Cards you may lose" value={n - m} t={n === m ? 'red' : 'green'} />
      <Key>M = 1: any one person can steal it. M = N: one lost card loses it. Root keys are generated in a witnessed, scripted ceremony.</Key>
    </Side>
  )
}
function Sign() {
  const [lim, set] = useState(true), [per, setPer] = useState(600), [hrs, setH] = useState(8)
  const free = hrs * 3600 * 1000, capped = Math.min(free, per * (hrs > 2 ? 2 : 1))
  return (
    <Side left={<>
      <P size={21}>A server allowed to sign is taken over. The key never leaves the HSM, and the attacker gets valid signatures anyway.</P>
      <Range label="Attacker controls the server for (hours)" value={hrs} min={1} max={12} onChange={setH} />
      <Range label="Daily limit (signatures)" value={per} min={300} max={2000} step={100} onChange={setPer} />
      <Btn on={lim} onClick={() => set(!lim)}>{lim ? 'Rate limit: on' : 'Rate limit: off'}</Btn></>}>
      <Num label="Worst-case signatures" value={(lim ? capped : free).toLocaleString('en')} t={lim ? 'gold' : 'red'} sub={lim ? (hrs > 2 ? 'at most two daily allowances around midnight' : 'one daily allowance') : `${hrs} h × 3,600 × 1,000 per second`} />
      <Key>An HSM stops copying a key, not using it. Invented exercise numbers: normal load 300 a day, peak 450.</Key>
    </Side>
  )
}
const Controls = () => <Table size={20} pad={14} cols="46% 54%" head={['Control', 'What it buys']} rows={[
  ['Rate limit per hour and day', 'bounds the damage'], ['Second person for critical types', 'stops silent use'], ['Log outside the attacker’s reach', 'shows what was signed'], ['Sign the full document, not an outside hash', 'the module can check what it signs'], ['Separate rights administrator and key user', 'no single person does both'],
]} />

/* ---------------------------------------------------------------- 11.3 */
const SeWhat = () => <Chain start={0} items={[
  { name: 'Small processor', note: 'own memory', t: 'blue', facts: [['What', 'A complete computer in a few square millimetres']] },
  { name: 'Sensors and shield', note: 'against tampering', t: 'gold', facts: [['What', 'Notice and resist physical attack']] },
  { name: 'Masked crypto', note: 'and encrypted buses', t: 'violet', facts: [['What', 'Makes side channels harder']] },
  { name: 'Narrow interface', note: 'ISO 7816, SPI, I²C', t: 'green', facts: [['Why', 'Few commands can be reviewed'], ['So', 'The interface is part of the protection']] },
]} />
const Cert = () => (
  <Side left={<Table size={20} pad={14} test={false} cols="34% 66%" head={['Word on a datasheet', 'What it really says']} rows={[['EAL5+ / 6+', 'how thoroughly design evidence was reviewed'], ['AVA_VAN.5', 'a laboratory attacked it with high attack potential'], ['Certificate', 'this version, this configuration, following the guidance']]} />}>
    <Key>If the application ignores the guidance document, the certificate says nothing.</Key>
    <Dim>A certificate is a statement about the knowledge of its date.</Dim>
  </Side>
)
const Eucleak = () => <Steps steps={[['Certified library', 'A widely used library passed many evaluations over some fourteen years.'], ['The flaw', 'Modular inversion for ECDSA was not constant-time.'], ['The attack', 'Physical access, an antenna over the chip, minutes of recording, then heavy mathematics.'], ['The lesson', 'Plan for the day a certificate stops holding.']]} view={(i) => <Box size={24} t={(['blue', 'red', 'red', 'green'] as Tone[])[i]}>{['Evaluated many times, and still vulnerable (EUCLEAK, 2024).', 'Timing and signal depend on secret values.', 'A high bar: equipment, expertise and the device in hand.', 'Have key replacement, a library update path and a list of affected devices.'][i]}</Box>} />
function Fleet() {
  const [plan, set] = useState(0), cost = 50000, devices = 200000, each = 500
  const gain = plan === 1 ? each : devices * each
  return (
    <Side left={<>
      <div className="flex gap-3">{['Same key in all', 'Key per device', 'Derived from a master in a file'].map((x, i) => <Btn key={x} on={plan === i} onClick={() => set(i)}>{x}</Btn>)}</div>
      <P size={21}>Invented exercise: opening one element costs 50,000 € and a month. 200,000 locks, each guarding about 500 €.</P>
      <Box t={plan === 1 ? 'green' : 'red'}>{['Open one lock and all open: 0.25 € per lock.', 'Open one lock and gain one lock.', 'Skip the chip and attack the server file: every lock.'][plan]}</Box></>}>
      <Num label="Attacker’s gain" value={`${gain.toLocaleString('en')} €`} t={gain > cost ? 'red' : 'green'} sub={plan === 2 ? 'cost: breaking a server, not the chip' : `cost: ${cost.toLocaleString('en')} €`} />
      <Key>The master key must never be inside a device, and belongs in an HSM.</Key>
    </Side>
  )
}
function Answer() {
  const [good, set] = useState(false)
  return (
    <Side left={<>
      <Lanes actors={[['Element', 'green'], ['Wire', 'red'], ['Processor', 'blue']]} w={760} msgs={good ? [[2, 0, 'authenticated, encrypted channel', 'blue'], [0, 2, 'key that decrypts the application', 'green']] : [[2, 0, 'is this genuine?', 'blue'], [1, 2, '“yes” (from an attacker’s wire)', 'red']]} />
      <Btn on={good} onClick={() => set(!good)}>{good ? 'Paired channel, returns a key' : 'Plain I²C, returns yes or no'}</Btn></>}>
      <Key>Make the result useful: a released key, not a bit that a glitch or a wire can fake.</Key>
    </Side>
  )
}
const Pay = () => <Steps cols="400px minmax(0, 1fr)" steps={[['Screen shows', 'The processor draws the amount.'], ['User confirms', 'Fingerprint or double click reaches the element on a path software cannot imitate.'], ['Element signs', 'The card token never leaves it.'], ['Terminal checks', 'The terminal verifies the answer.']]} view={(i) => <Lanes actors={[['User', 'gold'], ['Phone CPU', 'blue'], ['Element', 'green']]} w={700} upto={i + 1} msgs={[[1, 0, 'amount on screen', 'blue'], [0, 2, 'trusted confirm', 'gold'], [2, 1, 'signed answer', 'green'], [1, 1, 'forwards to terminal', 'blue']]} />} />

/* ---------------------------------------------------------------- 11.4 */
const TeeWhat = () => {
  const [tee, set] = useState(true)
  return (
    <Side left={<>
      {['Your secret code and data', 'Applications', 'Operating system or hypervisor', 'Processor hardware'].map((x, i) => <div key={x} className="rounded-xl px-6 py-4 font-bold" style={{ fontSize: 20, background: tint(i === 0 ? 'green' : i === 3 ? 'violet' : tee ? 'mut' : 'gold', 22), outline: tee && (i === 0 || i === 3) ? `3px solid ${tone('green')}` : 'none' }}>{x}</div>)}
      <Btn on={tee} onClick={() => set(!tee)}>{tee ? 'With a TEE' : 'Without a TEE'}</Btn></>}>
      <Num label="Must be trusted" value={tee ? 'Hardware + your code' : 'Everything below you'} t={tee ? 'green' : 'gold'} />
      <Key>Normally the operating system can read all memory. A trusted execution environment asks the processor to refuse, even to the system.</Key>
    </Side>
  )
}
const Three = () => <Table size={19} pad={14} cols="30% 32% 38%" head={['Design', 'Unit of isolation', 'What you must trust']} rows={[
  ['Arm TrustZone', 'one secure world for the chip', 'all secure-world code and the hardware'], ['Intel SGX', 'an enclave, part of a process', 'the processor and your enclave'], ['SEV-SNP, TDX, Arm CCA', 'a whole virtual machine', 'processor, firmware, your whole guest system'],
]} />
const Ns = () => <Chain items={[
  { name: 'Bus access', note: 'carries the NS bit', t: 'blue', facts: [['TrustZone', 'Every access says secure or not']] },
  { name: 'Memory controller', note: 'checks it', t: 'green', facts: [['Rule', 'Non-secure requests cannot reach secure regions']] },
  { name: 'Peripheral', note: 'must check too', t: 'gold', facts: [['Trap', 'One that forgets opens the world']] },
  { name: 'DMA engine', note: 'must carry it', t: 'red', facts: [['Trap', 'Dropping or forging the bit breaks isolation'], ['So', 'This is an RTL review item']] },
]} />
const OS: Branch[] = [
  { name: 'It still controls', note: 'scheduling and memory', t: 'red', leaves: [
    { name: 'Page faults', facts: [['Learns', 'Which 4 KB page the enclave touches, without noise']] },
    { name: 'Single stepping', facts: [['Learns', 'Very precise timing per instruction']] },
    { name: 'Refusing to run', facts: [['Effect', 'Denial of service. No TEE promises availability']] }] },
  { name: 'It hands you data', note: 'treat as hostile', t: 'gold', leaves: [
    { name: 'Rollback', facts: [['Trick', 'Give back an old encrypted file'], ['Defence', 'A monotonic counter']] },
    { name: 'Pointers', facts: [['Rule', 'Check they lie outside, copy in, then check the copy']] }] },
]
const OsAttack = () => <Taxonomy root="What the system can still do" branches={OS} />
function Pages() {
  const [k, setK] = useState(700), [fix, set] = useState(false), page = Math.floor(k / 16)
  return (
    <Side left={<>
      <P size={20}>An enclave searches 1,024 sorted numbers, 16 per page. The system sees which pages are touched, not the values.</P>
      <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>{Array.from({ length: 64 }, (_, i) => <div key={i} className="h-8 rounded" style={{ background: fix ? tint('green', 45) : i === page ? tint('red', 70) : 'var(--d-card)' }} />)}</div>
      <Range label="Customer position searched (secret)" value={k} min={0} max={1023} onChange={setK} />
      <Btn on={fix} onClick={() => set(!fix)}>{fix ? 'Oblivious: read every page' : 'Binary search'}</Btn></>}>
      <Num label="Bits the system learns" value={fix ? '0 of 10' : '6 of 10'} t={fix ? 'green' : 'red'} sub={fix ? '1,024 comparisons instead of about 10' : `it ends on page ${page}: a group of 16 customers`} />
      <Key>Enclave code must have no secret-dependent branch, address or page.</Key>
    </Side>
  )
}
const Promise_ = () => <Matrix corner="Threat" rows={['Curious OS reads memory', 'OS watches page faults', 'OS refuses to run it', 'Person at the memory slot']} cols={['Covered by the TEE?']} first={420} cells={[[2], [0], [0], [0]]} words={['no', 'partly', 'yes']} why={{ '0': 'This is the core promise: hardware blocks the read.', '1': 'Side channels in your own code are your job.', '2': 'Availability is not promised by any TEE.', '3': 'A 2025 interposer under US$1,000 extracted attestation keys (TEE.fail); vendors treat this as outside their model.' }} start={[3, 0]} />

/* ---------------------------------------------------------------- 11.5 */
const AttWhat = () => <Steps steps={[['The problem', 'A server far away must decide whether to trust your device.'], ['Evidence', 'The device signs a report of what it is running.'], ['Judging', 'Someone compares it with what should be running.'], ['Decision', 'A policy says what follows.']]} view={(i) => <Box size={24}>{['A password proves who. It says nothing about the software on the machine.', 'Signed with a key inside the hardware.', 'Reference values: the hashes of good versions.', 'Full access, update first, or isolate.'][i]}</Box>} />
const Roles = () => <Steps cols="400px minmax(0, 1fr)" steps={[['Endorsement', 'The chip maker vouches that the attestation key is on genuine hardware.'], ['Reference values', 'The software maker lists good hashes.'], ['Evidence', 'The attester sends its signed report.'], ['Result', 'The verifier sends a short signed result to the relying party.']]} view={(i) => <Lanes actors={[['Makers', 'mut'], ['Attester', 'blue'], ['Verifier', 'gold'], ['Relying party', 'green']]} w={760} upto={i + 1} msgs={[[0, 2, 'endorsement', 'mut'], [0, 2, 'reference values', 'violet'], [1, 2, 'evidence', 'blue'], [2, 3, 'result: healthy, 10 min', 'green']]} />} />
const Models = () => <Table size={19} pad={14} cols="22% 44% 34%" head={['Model', 'Path', 'Good when']} rows={[
  ['Passport', 'attester fetches the result and carries it', 'many relying parties, verifier not always reachable'], ['Background check', 'relying party forwards evidence to the verifier', 'few relying parties, always online'],
]} />
const Fresh = () => <Table size={19} pad={14} cols="34% 30% 36%" head={['Freshness method', 'Advantage', 'Weakness']} rows={[
  ['Nonce from the verifier', 'exact', 'a round trip'], ['Timestamp', 'no round trip', 'needs a trusted clock'], ['Regular epoch number', 'one message for all', 'only as fine as the epoch'],
]} />
function Relay() {
  const [bind, set] = useState(false)
  return (
    <Side left={<>
      <Lanes actors={[['Healthy device', 'green'], ['Attacker', 'red'], ['Server', 'blue']]} w={760} msgs={bind ? [[2, 1, 'prove it (nonce)', 'blue'], [1, 0, 'forwards', 'red'], [0, 1, 'evidence + its own session key', 'green'], [2, 2, 'key ≠ attacker’s session: reject', 'blue']] : [[2, 1, 'prove it (nonce)', 'blue'], [1, 0, 'forwards', 'red'], [0, 1, 'valid evidence', 'green'], [1, 2, 'evidence, then own data', 'red']]} />
      <Btn on={bind} onClick={() => set(!bind)}>{bind ? 'Evidence contains the session key' : 'Evidence not bound to the connection'}</Btn></>}>
      <Num label="Attacker’s data is" value={bind ? 'Refused' : 'Accepted'} t={bind ? 'green' : 'red'} />
      <Key>The healthy state and the channel must belong together.</Key>
    </Side>
  )
}
function Policy() {
  const S: [string, string, Tone][] = [['Known and current', 'Full access', 'green'], ['Known and old', 'Access, plus update order within a period', 'blue'], ['Known and vulnerable', 'Only the update server is reachable', 'gold'], ['Unknown', 'Isolated; a person looks', 'red']]
  const [i, set] = useState(1)
  return (
    <Side left={<>{S.map(([a, , t], j) => <Btn key={a} t={t} on={i === j} onClick={() => set(j)}>{a}</Btn>)}</>}>
      <Box size={24} t={S[i][2]}>{S[i][1]}</Box>
      <Key>A yes/no policy either stops the fleet or nobody looks. Keep the evidence: later you will ask which devices ran a bad version.</Key>
    </Side>
  )
}
function Validity() {
  const [min, set] = useState(1440), n = 50000
  return (
    <Side left={<><Range label="Passport validity (minutes)" value={min} min={10} max={1440} step={10} onChange={set} /><P size={20}>Invented exercise: 50,000 devices, one compromised 30 minutes after its passport was issued.</P></>}>
      <Num label="Attacker can use it for up to" value={`${(Math.max(0, min - 30) / 60).toFixed(1)} h`} t={min > 60 ? 'red' : 'green'} />
      <Num label="Verifications per second" value={(n / (min * 60)).toFixed(1)} />
      <Key>Short validity limits abuse, and makes the verifier critical: plan a second one and what happens in an outage.</Key>
    </Side>
  )
}

const Quiz = () => <Cases cases={[
  { q: 'Laptops seal disk keys to a discrete TPM without a PIN. One is stolen while off. Is the data safe from a thief with a probe?', options: ['No, the key crosses the bus in the clear', 'Yes, the TPM is tamper resistant'], answer: 0, why: 'The genuine system boots, so the TPM releases the key, and it can be read on the way.' },
  { q: 'A signing server is compromised. The key is in an HSM. What limits the damage?', options: ['Limits, second approvals and an outside log', 'Nothing is needed, the key cannot leave'], answer: 0, why: 'The attacker uses the key without copying it.' },
  { q: 'A lock checks its secure element by asking a yes/no question over plain I²C. What is the fix?', options: ['An authenticated channel that returns a useful key', 'A higher EAL number'], answer: 0, why: 'A wire can say yes. It cannot invent the right key.' },
  { q: 'An enclave looks up a secret in a large table. The operating system is hostile. What must the code avoid?', options: ['Secret-dependent page accesses', 'Using encryption'], answer: 0, why: 'Page faults reveal which pages were touched.' },
  { q: 'A server accepts valid evidence and then data over a different connection. What is missing?', options: ['Binding the session key into the evidence', 'A longer nonce'], answer: 0, why: 'Otherwise a healthy device lends its health to another connection.' },
]} />
const Sum = () => <Summary points={[
  <><b>A TPM keeps a secret until a condition holds</b>; check the condition and the bus.</>, <><b>An HSM stops copying, not using.</b></>, <><b>The key plan decides</b> what one opened chip is worth.</>, <><b>Read each TEE as a contract.</b></>, <><b>Evidence, reference values, policy</b>: all three.</>,
]} formulas={[['PCR extend', <>P′ = H(P ‖ H(c))</>], ['Quorum', <>M of N cards</>], ['Per-device key', <>K = KDF(K<sub>m</sub>, serial)</>], ['Load', <>devices / validity</>]]} />

const refs: Deck['refs'] = {
  tpm: { short: 'TCG TPM 2.0', text: 'Trusted Computing Group: TPM 2.0 Library specification.', url: 'https://trustedcomputinggroup.org/resource/tpm-library-specification/' },
  faultpm: { short: 'faulTPM 2023', text: 'faulTPM: Exposing AMD fTPMs’ deepest secrets. arXiv 2304.14717.', url: 'https://arxiv.org/abs/2304.14717' },
  cmvp: { short: 'FIPS 140-3', text: 'NIST Cryptographic Module Validation Program (FIPS 140-3).', url: 'https://csrc.nist.gov/projects/cryptographic-module-validation-program' },
  cc: { short: 'Common Criteria', text: 'Common Criteria for Information Technology Security Evaluation, CC:2022.', url: 'https://www.commoncriteriaportal.org/cc/index.cfm' },
  shamir: { short: 'Shamir 1979', text: 'A. Shamir. How to Share a Secret. Communications of the ACM.', url: 'https://dl.acm.org/doi/10.1145/359168.359176' },
  eucleak: { short: 'EUCLEAK 2024', text: 'EUCLEAK: side-channel attack on the YubiKey 5 series. IACR ePrint 2024/1380.', url: 'https://eprint.iacr.org/2024/1380' },
  keystore: { short: 'Android Keystore', text: 'Android: hardware-backed Keystore.', url: 'https://source.android.com/docs/security/features/keystore' },
  teefail: { short: 'TEE.fail 2025', text: 'TEE.fail: attacks on trusted execution environments through the memory bus.', url: 'https://tee.fail' },
  cca: { short: 'Arm CCA', text: 'Arm Confidential Compute Architecture.', url: 'https://www.arm.com/architecture/security-features/arm-confidential-compute-architecture' },
  rats: { short: 'RFC 9334', text: 'RFC 9334: Remote ATtestation procedureS (RATS) Architecture.', url: 'https://www.rfc-editor.org/rfc/rfc9334' },
}
const s = (lesson: string, id: string, title: string, notes: string, Body: Slide['Body'], ...refs: string[]): Slide => ({ id, lesson, title, notes, Body, ...(refs.length ? { refs } : {}) })
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Trusted hardware', notes: 'Every box here is a small trusted place inside a system that is not trusted. Learn what each one promises before learning how it was broken. Arrow keys turn the pages.', Body: () => <Cover num={13} title="Trusted hardware" line="TPM, HSM, secure element, TEE and attestation: which box for which secret, and what each does not promise." able={['choose the right box for a secret', 'say what a certificate covers', 'find the weak path around a good chip', 'design an attestation policy']} topics={[['11.1', 'TPM', 'Measure, seal, and the bus'], ['11.2', 'HSM', 'Quorums, ceremonies, limits'], ['11.3', 'Secure elements', 'Certificates and key plans'], ['11.4', 'TEEs', 'What is in the trusted base'], ['11.5', 'Attestation', 'Evidence, verdict, policy']]} /> },
  { id: 'map', title: 'Four families of places to keep a secret', notes: 'Click each leaf. The families differ in who they serve and in what is physically separate.', Body: Map },
  { id: 'terms', title: 'Seven pairs of terms that are easy to confuse', notes: 'Cover the answers and test yourself. The first and last rows cause the most mistakes in design reviews.', Body: Terms },
  s('11.1', 'tpm-what', 'A TPM is a small, passive witness inside an untrusted computer', 'It does not watch or block anything. Software asks it questions and it answers according to stored rules.', TpmWhat, 'tpm'),
  s('11.1', 'tpm-pcr', 'A PCR records the sequence of what started', 'Press the buttons. The values are real SHA-256 results. This is the measurement half of trusted boot.', Pcr, 'tpm'),
  s('11.1', 'tpm-seal', 'Sealing releases a secret only in the expected state', 'Step through. Sealing couples a secret to the registers, which is what disk encryption tools use.', Seal, 'tpm'),
  s('11.1', 'tpm-forms', 'Four forms of TPM, four different weak spots', 'The same command set can sit on separate silicon or be only software. Ask which one your product has.', Forms, 'tpm', 'faultpm'),
  s('11.1', 'tpm-bus', 'Without a PIN the disk key crosses the board in the clear', 'Toggle the PIN. The chip behaved correctly in both cases, the policy was the weak part.', Bus, 'faultpm'),
  s('11.1', 'tpm-update', 'Firmware updates break seals, so the policy is a trade-off', 'Compare the two sealing choices. Convenience buys a coarser promise. Decide before the first update how a broken seal is recovered.', Update, 'tpm'),
  s('11.2', 'hsm-what', 'An HSM serves an organisation and reacts when attacked', 'Both guard keys, but the scale, the speed and the administration are very different.', HsmWhat, 'cmvp'),
  s('11.2', 'hsm-levels', 'A security level describes the module, not how you use it', 'Click the levels. A level four box with a careless policy is still careless. Ask who may use the key, and how often.', Levels, 'cmvp'),
  s('11.2', 'hsm-wrap', 'Two permitted commands can extract a key', 'This is an interface attack: the cryptography is fine and the rules about what a key may do are not.', Wrap),
  s('11.2', 'hsm-quorum', 'M of N splits the power to use the root key', 'Move both sliders. Secret sharing gives exactly this property: fewer than M shares reveal nothing.', Quorum, 'shamir'),
  s('11.2', 'hsm-sign', 'The common incident is a misused key, not a stolen one', 'Turn the limit off and look at the number. The exercise figures are invented to show the scale.', Sign),
  s('11.2', 'hsm-controls', 'Controls around the box decide what an incident costs', 'The log is the control that matters afterwards, because it says what has to be revoked.', Controls),
  s('11.3', 'se-what', 'A secure element is a computer built to be held by its attacker', 'Click through the parts. The narrow interface is protection too, because few commands can be reviewed well.', SeWhat),
  s('11.3', 'se-cert', 'A certificate is a precise and limited statement', 'Read the three rows. It names a version, a configuration and the guidance you must follow.', Cert, 'cc'),
  s('11.3', 'se-eucleak', 'A certified library still leaked a key', 'Step through. The attack needed physical access and skill, so the bar was high, but it was not infinite.', Eucleak, 'eucleak'),
  s('11.3', 'se-fleet', 'The key plan decides what one opened chip is worth', 'Change the plan with the same attacker budget. The exercise numbers are invented.', Fleet),
  s('11.3', 'se-answer', 'Never let the element answer with a plain yes', 'An element on an open bus can be replaced by a wire that always agrees. Return something the system needs.', Answer),
  s('11.3', 'se-pay', 'In a phone the confirmation must reach the element by a trusted path', 'Malware with full rights still gets no key, but it can try to trigger a payment. So the user must see the amount on a screen that malware cannot draw on.', Pay, 'keystore'),
  s('11.4', 'tee-what', 'A TEE removes the operating system from what you must trust', 'Toggle it. The idea is simple: the processor itself refuses the access, whoever asks.', TeeWhat, 'cca'),
  s('11.4', 'tee-three', 'The designs trend from small enclaves to whole virtual machines', 'A small unit means less trusted code but more work splitting programs. With a whole virtual machine, its operating system becomes trusted code.', Three, 'cca'),
  s('11.4', 'tee-ns', 'TrustZone isolation is only as good as every block that checks one bit', 'This is the slide an RTL team should remember: one forgotten check in one peripheral is enough.', Ns, 'cca'),
  s('11.4', 'tee-os', 'The operating system is still a very strong attacker', 'It cannot read the memory, but it decides when and how the protected code runs. Page faults and scheduling can therefore leak what the code does.', OsAttack),
  s('11.4', 'tee-pages', 'Page faults reveal what a secret-dependent search touched', 'Move the slider and watch the page. Then switch to the oblivious version and see the price.', Pages),
  s('11.4', 'tee-promise', 'Read each TEE as a contract with limits', 'Click the rows. Anything not promised is yours to solve or to accept. Physical attacks on the memory bus are often outside the contract.', Promise_, 'teefail'),
  s('11.5', 'att-what', 'Attestation tells a distant server what a device is running', 'Start with the need: identity alone does not tell you whether the software has been changed.', AttWhat, 'rats'),
  s('11.5', 'att-roles', 'Evidence, endorsements and reference values meet at the verifier', 'Step through the four messages. The relying party sees only the short result. So the policy lives in one place and can change without touching the device.', Roles, 'rats'),
  s('11.5', 'att-models', 'Passport or background check decides who carries the result', 'A passport needs an expiry date and must be bound to the holder, or it can be lent.', Models, 'rats'),
  s('11.5', 'att-fresh', 'Each freshness method has its own weakness', 'Choose according to what the device has: a trusted clock, or a connection for a round trip.', Fresh, 'rats'),
  s('11.5', 'att-relay', 'Valid evidence can be relayed unless the session is inside it', 'Toggle the binding. This is the most frequent practical mistake in deployments. Put the public key of the session into the evidence.', Relay, 'rats'),
  s('11.5', 'att-policy', 'Decisions should be staged, not yes or no', 'Click each class. A thousand devices after an update will not all be in one state.', Policy, 'rats'),
  s('11.5', 'att-validity', 'Validity time trades abuse window against verifier load', 'Move the slider between ten minutes and a day. The figures are an invented exercise.', Validity, 'rats'),
  { id: 'cases', title: 'Decide: five design situations', notes: 'Answer first, then read the reason. If you miss one, go back to its lesson through the contents list.', Body: Quiz },
  { id: 'summary', title: 'What to take from this module', notes: 'If one sentence stays: every trusted box keeps a narrow promise, and the attacks go around the promise.', Body: Sum },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Exercise figures are invented and named on their slides; they are not measurements.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 11, refs, slides }
