import { useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Code, curve, Dim, Eq, Key, Lanes, Matrix, type Msg, Num, P, Plot, Points, Range, Split, Stack, Steps, Summary, T, Table, Taxonomy, tint, type Tone, tone, Txt, V } from './parts'
import type { Deck, Slide } from './types'

/* ---------------------------------------------------------------- overview */
const PROTO: Branch[] = [
  { name: 'Attacker on the wire', note: 'what they can do', t: 'red', leaves: [
    { name: 'Listen', facts: [['Threat', 'Collects challenges, responses, data'], ['Answer', 'Encryption, hashing, fresh values']] },
    { name: 'Replay', facts: [['Threat', 'An old message is accepted again'], ['Answer', 'Nonce, counter']] },
    { name: 'Relay and swap', facts: [['Threat', 'Messages of one session land in another'], ['Answer', 'Names, roles and session in each message']] },
    { name: 'Block', facts: [['Threat', 'The last message never arrives'], ['Answer', 'State that survives a lost message']] }] },
  { name: 'Goals of a key exchange', note: 'what must be true after it', t: 'blue', leaves: [
    { name: 'Authentication', facts: [['Question', 'Who shares the key?']] },
    { name: 'Confirmation', facts: [['Question', 'Has the partner computed it?']] },
    { name: 'Forward secrecy', facts: [['Question', 'Are old sessions safe if a long-term key leaks today?']] },
    { name: 'KCI resistance', facts: [['Question', 'If my key leaks, can others pose to me as someone else?']] }] },
  { name: 'Shared records', note: 'who must believe them', t: 'gold', leaves: [
    { name: 'Signed log', facts: [['Writers', 'One, or a few who trust each other'], ['Check', 'Signature and published root']] },
    { name: 'Permissioned ledger', facts: [['Writers', 'Several parties without a common boss'], ['Price', 'Consensus and operation']] },
    { name: 'Merkle tree', facts: [['Use', 'One small root stands for many records'], ['Proof', 'log₂ n hashes']] }] },
]
const Map6 = () => <Taxonomy root="A protocol under attack" branches={PROTO} start={[0, 2]} />
const Terms6 = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Cipher strength / protocol soundness', 'Can the math be broken?', 'Can the conversation be abused?'],
  ['Nonce / counter', 'Unpredictable, chosen by the checker', 'Predictable, only goes up'],
  ['Aliveness / injective agreement', '“Alice ran the protocol once”', 'Each of my runs matches one of hers, with these values'],
  ['Key authentication / key confirmation', 'Only the partner can know it', 'The partner has shown that they know it'],
  ['Forward secrecy / long-term secrecy', 'Past sessions stay safe after a leak', 'Data must stay safe for years'],
  ['MAC / signature', 'Shared key, two holders', 'Private key, anyone can check'],
  ['Immutability / truth', 'The record cannot be changed', 'What was written may still be wrong'],
  ['Hashing / hiding', 'A fingerprint of the value', 'Small values can be guessed from the hash'],
]} />

/* ---------------------------------------------------------------- 6.1 */
const NSM: Msg[] = [[0, 1, '{Na, A}_I', 'blue'], [1, 2, '{Na, A}_B', 'red'], [2, 1, '{Na, Nb}_A', 'green'], [1, 0, 'forwarded unread', 'red'], [0, 1, '{Nb}_I', 'blue'], [1, 2, '{Nb}_B', 'red']]
const NSSTEP: [string, string][] = [
  ['Alice starts an honest session with Ivan', 'Ivan has a valid account. He is allowed to be a partner.'],
  ['Ivan re-encrypts for Bob', 'He now claims to be Alice, using her fresh nonce.'],
  ['Bob answers Alice', 'Ivan cannot read it, because it is for Alice.'],
  ['Ivan passes it on', 'To Alice this is just her partner’s reply.'],
  ['Alice decrypts Nb for Ivan', 'She answers her partner, and hands him Bob’s nonce.'],
  ['Ivan finishes with Bob', 'Bob believes he talks to Alice. He does not.'],
]
const Attack = () => <Steps cols="400px minmax(0, 1fr)" steps={NSSTEP} view={(i) => <Lanes actors={[['Alice', 'blue'], ['Ivan', 'red'], ['Bob', 'green']]} msgs={NSM} upto={i + 1} gap={70} />} />
function Fix() {
  const [f, set] = useState(false)
  const msgs: Msg[] = [[0, 1, '{Na, A}_I', 'blue'], [1, 2, '{Na, A}_B', 'red'], [2, 1, f ? '{Na, Nb, B}_A' : '{Na, Nb}_A', 'green'], [1, 0, 'forwarded', 'red'], ...(f ? [[0, 0, 'name is Bob, not Ivan: stop', 'green'] as Msg] : [[0, 1, '{Nb}_I', 'blue'] as Msg, [1, 2, '{Nb}_B', 'red'] as Msg])]
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Lanes actors={[['Alice', 'blue'], ['Ivan', 'red'], ['Bob', 'green']]} msgs={msgs} gap={62} />
      <Stack center gap={20}><Btn on={f} onClick={() => set(!f)}>{f ? 'Lowe’s repair applied' : 'Add the responder’s name to message 2'}</Btn><P size={19}>Alice started with Ivan. A message that names Bob cannot belong to that run.</P><Key>Each message should say what it means: who, to whom, which run, which step.</Key></Stack>
    </Split>
  )
}
const DY = () => <Table size={20} pad={12} cols="50% 50%" head={['The Dolev-Yao attacker can', 'and cannot']} rows={[
  ['Record, delete, reorder, replay, send', 'Decrypt without the key'], ['Be a normal participant with their own valid key', 'Forge a signature'], ['Start many sessions at once', 'Guess a fresh nonce'], ['Use one honest party to answer for another', 'Break the cipher (that is a separate question)'],
]} />
const LEVELS: [string, string][] = [['Aliveness', 'Alice has at some time run the protocol.'], ['Weak agreement', 'Alice has run it, with Bob as the intended partner.'], ['Non-injective agreement', 'and both agree on the data.'], ['Injective agreement', 'and each run of Bob matches exactly one run of Alice: no replay.']]
function Levels() {
  const [i, set] = useState(0)
  return (
    <Split cols="420px minmax(0, 1fr)" gap={36}>
      <Stack center gap={10}>{LEVELS.map(([a], j) => <button key={a} onClick={() => set(j)} aria-pressed={i === j} className="rounded-xl border-2 px-6 py-4 text-left font-bold" style={{ fontSize: 19, marginLeft: j * 28, borderColor: i === j ? tone('hue') : 'var(--d-line)', background: i === j ? tint('hue', 22) : 'var(--d-card)' }}>{a}</button>)}</Stack>
      <Stack center gap={20}><P size={26}>Bob may conclude: {LEVELS[i][1]}</P><Key>The original Needham-Schroeder gives Bob only aliveness. “Mutual authentication” is not a specification: write the level for both sides.</Key></Stack>
    </Split>
  )
}
function Reflect() {
  const [role, set] = useState(false)
  const msgs: Msg[] = [[2, 1, 'challenge N', 'green'], [1, 0, 'challenge N (second session)', 'red'], [0, 1, role ? 'MAC(K, “lock” ‖ N)' : 'MAC(K, N)', 'blue'], [1, 2, role ? 'replayed to session 1' : 'the same MAC', 'red'], role ? [0, 0, 'expects “fob”: refused', 'green'] : [0, 0, 'accepted: door opens', 'red']]
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Lanes actors={[['Lock', 'blue'], ['Attacker', 'red'], ['Lock, session 1', 'green']]} msgs={msgs} gap={62} />
      <Stack center gap={20}><Btn on={role} onClick={() => set(!role)}>{role ? 'Role inside the MAC' : 'Bind the role'}</Btn><P size={19}>Without a role, the lock is its own oracle: it computes the answer it is waiting for.</P><Key>On a chip the same flaw is a command that does not say which master it is for.</Key></Stack>
    </Split>
  )
}
const Tools6 = () => <Table size={19} pad={11} cols="28% 36% 36%" head={['Way to check', 'What it gives', 'What it does not']} rows={[
  ['Read by hand', 'Understanding, fast', 'Misses interleaved sessions'],
  ['Small exhaustive search', 'Finds the attack in a finite setting', 'Nothing about larger ones'],
  ['Tamarin, ProVerif', 'Unbounded sessions in a symbolic model', 'May not terminate, and checks only your model'],
  ['Computational proof', 'Reduction to hard problems', 'Implementation errors'],
  ['Test the implementation', 'Real behaviour', 'Cannot show absence'],
]} />

/* ---------------------------------------------------------------- 6.2 */
const SIGMA: [string, string, Msg[]][] = [
  ['Plain Diffie-Hellman', 'A key with somebody. The one in the middle makes one with each side.', [[0, 1, 'gˣ', 'blue'], [1, 0, 'gʸ', 'green']]],
  ['Add signatures', 'Values cannot be changed, but Eve can swap in her own signature: Bob thinks he talks to Eve.', [[0, 1, 'gˣ', 'blue'], [1, 0, 'gʸ, B, Sig_B(gˣ,gʸ)', 'green'], [0, 1, 'A, Sig_A(gʸ,gˣ)', 'blue']]],
  ['SIGMA: add a MAC on the identity', 'The MAC key comes from the shared secret, which Eve does not have.', [[0, 1, 'gˣ', 'blue'], [1, 0, 'gʸ, B, Sig_B, MAC_Km(B)', 'green'], [0, 1, 'A, Sig_A, MAC_Km(A)', 'blue']]],
  ['Key = KDF of secret and transcript', 'Everything said goes into the key, including the offered algorithms. A downgrade gives different keys.', [[0, 1, 'offer, gˣ', 'blue'], [1, 0, 'choice, gʸ, B, Sig_B, MAC', 'green'], [0, 1, 'A, Sig_A, MAC', 'blue'], [0, 0, 'K = KDF(gˣʸ, H(all))', 'hue']]],
]
function Sigma() {
  const [i, set] = useState(0)
  return (
    <Split cols="330px minmax(0, 1fr)" gap={30}>
      <Stack center gap={10}>{SIGMA.map(([a], j) => <Btn key={a} on={i === j} onClick={() => set(j)}>{j + 1}. {a}</Btn>)}</Stack>
      <Stack center gap={20}><Lanes actors={[['A', 'blue'], ['B', 'green']]} msgs={SIGMA[i][2]} gap={68} /><div className="rounded-xl px-6 py-4" style={{ background: tint(i > 1 ? 'green' : 'red', 15) }}><P size={19}>{SIGMA[i][1]}</P></div></Stack>
    </Split>
  )
}
const Props6 = () => <Matrix corner="Does it give…" first={260} rows={['Plain DH', 'Signed DH', 'SIGMA / TLS 1.3', 'Static keys only']} cols={['authentication', 'forward secrecy', 'no misbinding']} start={[1, 2]}
  cells={[[0, 2, 0], [1, 2, 0], [2, 2, 2], [2, 0, 2]]} why={{ '0': 'Nobody is identified, but fresh exponents keep old sessions safe.', '1': 'The values are authentic, the pairing of names is not.', '1.2': 'Eve can put her own signature on the same values.', '2': 'Identity, freshness and names are all bound, with ephemeral keys.', '3': 'A later leak of a static key opens all recorded sessions.' }} />
function Energy() {
  const [perDay, setD] = useState(24), [uj, setU] = useState(0.25), [years, setY] = useState(10)
  const sessions = perDay * 365 * years, e = (bytes: number) => (sessions * bytes * 8 * uj) / 1e6, batt = 2400
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={22}>
        <Range label="Handshakes a day" value={perDay} min={1} max={1440} onChange={setD} />
        <Range label="Radio energy per bit" value={uj} min={0.05} max={1} step={0.05} onChange={setU} show={`${uj.toFixed(2)} µJ`} />
        <Range label="Years" value={years} min={1} max={15} onChange={setY} />
        <Table size={18} pad={8} test={false} cols="46% 27% 27%" head={['Handshake', 'Energy', 'Of a coin cell']} rows={[['TLS 1.3 with certificates, ~3,000 B', `${e(3000).toFixed(0)} J`, `${((e(3000) / batt) * 100).toFixed(0)} %`], ['EDHOC with static keys, ~100 B', `${e(100).toPrecision(2)} J`, `${((e(100) / batt) * 100).toPrecision(2)} %`]]} />
      </Stack>
      <Stack center gap={20}>
        <Num label="Ratio" value="30 ×" t="hue" sub="3,000 / 100 bytes" />
        <Key>For many radios sending costs more than computing, so bytes are battery.</Key>
        <Dim>Plausible short-range values and a 2,400 J coin cell, not measurements. EDHOC is RFC 9528.</Dim>
      </Stack>
    </Split>
  )
}
const Puf6 = () => <Steps steps={[['Power up', 'The PUF and the helper data rebuild the long-term private key.'], ['Run a standard protocol', 'SIGMA, TLS or EDHOC with that key, with its existing proofs.'], ['Erase', 'The key and the ephemeral secrets are wiped after use.']]} view={(i) => (
  <Stack center gap={16}>
    <div className="flex items-center justify-center gap-4">{[['PUF + helper data', 'violet'], ['private key', 'gold'], ['standard handshake', 'blue']].map(([n, t], j) => <div key={n} className="flex items-center gap-4"><div className="rounded-2xl px-6 py-6 text-center font-bold" style={{ fontSize: 19, background: tint(t as Tone, i >= j ? 28 : 8), opacity: i >= j ? 1 : 0.35, maxWidth: 190 }}>{i === 2 && j === 1 ? 'erased' : n}</div>{j < 2 && <span style={{ fontSize: 26 }}>→</span>}</div>)}</div>
    <Key>A standard protocol with a PUF key is easier to defend in a review than a new protocol with raw responses.</Key>
  </Stack>)} />
const Pitfalls = () => <Table size={20} pad={14} cols="34% 66%" head={['A proof did not cover…', 'So the product broke']} rows={[
  ['A second protocol with the same key', 'Messages of one protocol are accepted by the other'],
  ['A state that can be read out', 'Ephemeral keys or nonces are taken from memory'],
  ['A skipped check of a public value', 'Invalid points or small subgroups leak key bits'],
  ['A counter that restarts after reset', 'Old messages are new again'],
  ['“Unnecessary” fields removed', 'The binding they carried is gone'],
]} />
const Forward = () => <Table size={20} pad={14} cols="24% 76%" head={['Where', 'Where the ephemeral secret may still live']} rows={[
  ['Registers', 'Until the next operation overwrites them'], ['RAM', 'Copies made by the compiler or a library'], ['Retention cells', 'Kept through sleep modes'], ['Logs and dumps', 'Crash dumps, debug traces'], ['Back-ups', 'Snapshot of a virtual machine or a flash page'],
]} />

/* ---------------------------------------------------------------- 6.3 */
const Ask = () => <Table size={20} pad={13} cols="40% 60%" head={['Question for each PUF protocol', 'Why it matters']} rows={[
  ['What is stored where?', 'A table of raw responses clones every device if it leaks'],
  ['What can an eavesdropper collect?', 'Raw pairs in the clear train a model'],
  ['What can a holder of the device ask?', 'An hour with the interface may be enough'],
  ['What if a message is lost?', 'Rolling secrets fall out of step at the cost of one packet'],
]} />
function Conservative() {
  const [pk, set] = useState(false)
  const msgs: Msg[] = [[1, 0, 'nonce', 'gold'], [0, 0, 'K = FuzzyExtractor(PUF, helper)'], [0, 1, pk ? 'Sign(sk, nonce, id, data)' : 'HMAC(K, nonce, id, data)', 'blue'], [0, 0, 'erase K']]
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={32}>
      <Lanes actors={[['Device', 'blue'], ['Server', 'green']]} msgs={msgs} gap={74} />
      <Stack center gap={18}><div className="flex gap-3"><Btn on={!pk} onClick={() => set(false)}>Shared key</Btn><Btn on={pk} onClick={() => set(true)}>Key pair</Btn></div>
        <Num label="The server stores" value={pk ? 'Public key only' : 'The secret K'} t={pk ? 'green' : 'red'} sub={pk ? 'Only integrity of the list matters.' : 'The list itself is a secret.'} />
        <Key>An observer attacks a standard MAC or signature, not the delay chain of the PUF.</Key></Stack>
    </Split>
  )
}
const Ledger = () => <Matrix corner="Does it give…" first={300} rows={['Old entries cannot change unnoticed', 'Several distrusting writers', 'Confidential data', 'Corrects a false entry at the source']} cols={['ledger', 'signed database']} start={[1, 1]}
  cells={[[2, 2], [2, 1], [0, 2], [0, 0]]} why={{ '0': 'A signed database needs a published root for the same.', '1': 'A database needs one operator that the others accept.', '2.0': 'Everyone on the ledger keeps a copy.', '2.1': 'The operator controls access.', '3': 'A record keeps what was written. Whether it was true is decided outside.' }} />
function Merkle() {
  const [k, set] = useState(14), n = 2 ** k
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={20}>
        <Range label="Readings in one batch" value={k} min={2} max={20} onChange={set} show={n.toLocaleString('en')} />
        <svg viewBox="0 0 640 260" className="w-full" role="img" aria-label="A Merkle tree and one proof path">
          {[0, 1, 2, 3].map((lvl) => Array.from({ length: 2 ** lvl }, (_, i) => { const x = 40 + ((i + 0.5) * 560) / 2 ** lvl, y = 30 + lvl * 62, on = i === 0, sib = i === 1; return <g key={`${lvl}-${i}`}>{lvl > 0 && <line x1={x} y1={y - 16} x2={40 + ((Math.floor(i / 2) + 0.5) * 560) / 2 ** (lvl - 1)} y2={y - 46} stroke="var(--d-line)" />}<rect x={x - 24} y={y - 16} width={48} height={32} rx={6} fill={tint(on ? 'hue' : sib ? 'gold' : 'mut', on || sib ? 40 : 14)} stroke={tone(on ? 'hue' : sib ? 'gold' : 'mut')} /></g> }))}
          <Txt x={320} y={250} c="var(--d-mut)">gold: the hashes you send as a proof; coloured: the path you recompute</Txt>
        </svg>
      </Stack>
      <Stack center gap={20}>
        <div className="grid grid-cols-2 gap-4"><Num label="On the chain" value="32 B" t="green" sub="one root" /><Num label="Proof of one reading" value={`${k * 32} B`} t="gold" sub={`${k} hashes`} /></div>
        <Num label="Writing every reading" value={n * 32 < 1e6 ? `${((n * 32) / 1024).toFixed(0)} KB` : `${((n * 32) / 1048576).toFixed(0)} MB`} t="red" />
        <Eq size={24}>proof = 32 · log<sub>2</sub> <V>n</V> bytes</Eq>
      </Stack>
    </Split>
  )
}
function Guess() {
  const [bits, set] = useState(20), rate = 1e8, s = 2 ** bits / rate
  const t = s < 1 ? 'under a second' : s < 3600 ? `${Math.round(s)} s` : s < 172800 ? `${(s / 3600).toFixed(0)} h` : s < 3e8 ? `${(s / 86400).toFixed(0)} days` : <>10<sup>{Math.floor(Math.log10(s / 3.156e7))}</sup> years</>
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={24}>
        <Range label="Entropy of the hashed value" value={bits} min={16} max={128} onChange={set} show={`${bits} bits`} />
        <Num label="Time to try all values, at 10⁸ hashes a second" value={t} t={s < 1e9 ? 'red' : 'green'} />
        <Code size={17}>{`anonymous = SHA256(chip_id)          // 32-bit id: 43 s
safer     = SHA256(salt ‖ chip_id)   // 128-bit secret salt`}</Code>
      </Stack>
      <Stack center gap={20}><Key>A hash does not hide a small secret. And what is written to a ledger stays.</Key><P size={19}>Hash only values with at least 128 bits of entropy, or add a secret random salt.</P></Stack>
    </Split>
  )
}
const WHO: [string, string[]][] = [['Do several parties write?', ['No: use a signed log.']], ['Is there no party all accept?', ['No: that party runs a signed database.']], ['Must history be checkable without asking anyone?', ['No: a published root is enough.']]]
function Need() {
  const [a, set] = useState<(boolean | null)[]>([null, null, null])
  const firstNo = a.findIndex((x) => x === false), done = a.every((x) => x === true)
  return (
    <Stack center gap={20}>
      {WHO.map(([q, [no]], i) => <div key={q} className="flex items-center gap-5 rounded-xl px-6 py-4" style={{ background: 'var(--d-card)', opacity: firstNo >= 0 && i > firstNo ? 0.35 : 1 }}><b className="flex-1" style={{ fontSize: 20 }}>{i + 1}. {q}</b>{[true, false].map((v) => <Btn key={String(v)} on={a[i] === v} t={v ? 'green' : 'red'} onClick={() => set(a.map((x, j) => (j === i ? v : x)))}>{v ? 'yes' : 'no'}</Btn>)}<span style={{ fontSize: 17, width: 330, color: 'var(--d-mut)' }}>{a[i] === false ? no : ''}</span></div>)}
      <Key>{done ? 'Three times yes: a permissioned ledger is reasonable.' : firstNo >= 0 ? 'A signed log with a published root does the same for less.' : 'Answer the three questions for your own project.'}</Key>
    </Stack>
  )
}
const Cost6 = () => (
  <Split cols="minmax(0, 1fr) 420px" gap={36}>
    <Plot w={740} h={460} x={[2, 20]} y={[1, 1e8]} logY xt={[2, 8, 14, 20]} yt={[1, 100, 10000, 1e6, 1e8]} fy={(v) => (v < 1000 ? String(v) : v < 1e6 ? `${v / 1000}k` : `${v / 1e6}M`)} xl="log₂ of readings in a batch" yl="bytes written">{(X, Y) => <>
      <path d={curve((k) => 32 * 2 ** k, 2, 20, X, Y)} fill="none" stroke={tone('red')} strokeWidth={3} /><Txt x={X(15)} y={Y(32 * 2 ** 15) - 12} a="end" c={tone('red')} b>every reading</Txt>
      <path d={curve(() => 32, 2, 20, X, Y)} fill="none" stroke={tone('green')} strokeWidth={3} /><Txt x={X(19)} y={Y(32) - 10} a="end" c={tone('green')} b>root only</Txt>
      <path d={curve((k) => 32 * k, 2, 20, X, Y)} fill="none" stroke={tone('gold')} strokeWidth={3} /><Txt x={X(19)} y={Y(640) - 10} a="end" c={tone('gold')} b>one proof (off chain)</Txt></>}</Plot>
    <Stack center gap={20}><P size={20}>The data stays in an ordinary store. Only the root goes on the chain, and each reader checks their reading against it with a short proof.</P><Key>Write the root, keep the data off the chain.</Key></Stack>
  </Split>
)
const Oracle = () => <Table size={20} pad={14} cols="50% 50%" head={['The ledger says', 'It does not say']} rows={[
  ['This public key was registered on that date', 'That the chip in your hand holds it (needs a challenge)'],
  ['This chip was genuine at registration', 'That the board around it is genuine'],
  ['This sensor reported 24.5', 'That the temperature was 24.5'],
  ['Nothing was rewritten since', 'That the first entry was honest'],
]} />

/* ---------------------------------------------------------------- close */
const Quiz6 = () => <Cases cases={[
  { q: 'A protocol uses a strong cipher, fresh nonces and no names. A participant with a valid account misbehaves.', options: ['Safe: all messages are encrypted', 'A message of one session may be used in another', 'Only an outsider could attack', 'Only a broken cipher could matter'], answer: 1, why: 'Without names and roles a reply can be forwarded into another run, as in Needham-Schroeder.' },
  { q: 'A designer removes ephemeral keys to save 64 bytes.', options: ['Forward secrecy is lost', 'Authentication is lost', 'The handshake fails', 'Nothing changes'], answer: 0, why: 'A later leak of the static key then opens every recorded session.' },
  { q: 'A registry stores SHA-256 of a 32-bit chip number “for anonymity”.', options: ['Anonymous, SHA-256 is one-way', 'Reversible in under a minute by trying all numbers', 'Safe if the chain is private', 'Safe if the number is odd'], answer: 1, why: 'There are only 4.3 billion values. A secret 128-bit salt is needed.' },
  { q: 'The server keeps a table of raw PUF responses.', options: ['Fine, responses are random', 'A leaked table can clone every device', 'Only the oldest entries matter', 'Encryption in transit fixes it'], answer: 1, why: 'The table is the secret. Register public keys, or derive a key and store only what you must.' },
  { q: 'One company writes all data, and auditors trust it to run the store.', options: ['A public blockchain', 'A permissioned ledger', 'A signed log with a published root', 'No record at all'], answer: 2, why: 'There is no distrusting set of writers. A signed log gives the same evidence for less.' },
]} />
const Sum6 = () => <Summary points={[
  <><b>Ask what the receiver may conclude</b> after each message.</>, <><b>Bind names, roles, freshness and the whole transcript.</b></>, <><b>Forward secrecy</b> needs fresh exponents that are really erased.</>, <><b>Use a standard protocol</b> with a PUF key.</>, <><b>A ledger keeps what was written.</b> It does not make it true.</>, <><b>Write the root</b>, never a small secret.</>,
]} formulas={[['Lowe’s message 2', <>{'{'}<V>N</V><sub>a</sub>, <V>N</V><sub>b</sub>, <V>B</V>{'}'}<sub>A</sub></>], ['Session key', <>KDF(<V>g</V><sup><V>xy</V></sup>, H(transcript))</>], ['Radio energy', <><V>E</V> = bytes · 8 · <V>e</V><sub>bit</sub></>], ['Merkle proof', <>32 · log<sub>2</sub> <V>n</V> bytes</>], ['Guessing', <>2<sup><V>H</V></sup> / rate</>]]} />

const refs: Deck['refs'] = {
  ns: { short: 'Needham and Schroeder 1978', text: 'R. Needham, M. Schroeder. Using Encryption for Authentication in Large Networks of Computers. CACM.', url: 'https://doi.org/10.1145/359657.359659' },
  dy: { short: 'Dolev and Yao 1983', text: 'D. Dolev, A. Yao. On the Security of Public Key Protocols. IEEE Trans. Information Theory.', url: 'https://doi.org/10.1109/TIT.1983.1056650' },
  lowe95: { short: 'Lowe 1995', text: 'G. Lowe. An Attack on the Needham-Schroeder Public-Key Authentication Protocol. Information Processing Letters.', url: 'https://doi.org/10.1016/0020-0190(95)00144-2' },
  lowe97: { short: 'Lowe 1997', text: 'G. Lowe. A Hierarchy of Authentication Specifications. IEEE CSFW 1997.', url: 'https://doi.org/10.1109/CSFW.1997.596782' },
  an: { short: 'Abadi and Needham 1996', text: 'M. Abadi, R. Needham. Prudent Engineering Practice for Cryptographic Protocols. IEEE TSE.', url: 'https://doi.org/10.1109/32.481513' },
  sigma: { short: 'Krawczyk 2003', text: 'H. Krawczyk. SIGMA: The “SIGn-and-MAc” Approach to Authenticated Diffie-Hellman. CRYPTO 2003.', url: 'https://doi.org/10.1007/978-3-540-45146-4_24' },
  tls: { short: 'RFC 8446', text: 'E. Rescorla. The Transport Layer Security (TLS) Protocol Version 1.3. RFC 8446.', url: 'https://www.rfc-editor.org/rfc/rfc8446' },
  edhoc: { short: 'RFC 9528', text: 'G. Selander et al. Ephemeral Diffie-Hellman Over COSE (EDHOC). RFC 9528.', url: 'https://www.rfc-editor.org/rfc/rfc9528' },
  delvaux: { short: 'Delvaux et al. 2015', text: 'J. Delvaux et al. A Survey on Lightweight Entity Authentication with Strong PUFs. ACM Computing Surveys.', url: 'https://doi.org/10.1145/2818186' },
  merkle: { short: 'Merkle 1987', text: 'R. Merkle. A Digital Signature Based on a Conventional Encryption Function. CRYPTO 1987.', url: 'https://doi.org/10.1007/3-540-48184-2_32' },
  wust: { short: 'Wüst and Gervais 2018', text: 'K. Wüst, A. Gervais. Do you Need a Blockchain? Crypto Valley Conference 2018.', url: 'https://doi.org/10.1109/CVCBT.2018.00011' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Protocols, IoT and ledgers', notes: 'This module is about conversations. All the cryptography can hold while the conversation fails. Arrow keys turn the pages, F is full screen, N shows or hides these notes.', Body: () => <Cover num={8} title="Protocols, IoT and ledgers" line="Good primitives, wrong conversation. What does each side know after each message?" able={['find a replay or relay flaw in a three-message protocol', 'name the properties of a key exchange', 'design a PUF protocol that survives review', 'say when a ledger helps and when it does not']} topics={[['6.1', 'Protocol attacks', 'Needham-Schroeder and Lowe'], ['6.2', 'Key exchange', 'SIGMA, forward secrecy, bytes'], ['6.3', 'PUFs and ledgers', 'Four questions, one calculation']]} /> },
  { id: 'map', title: 'A protocol has an attacker, goals and often a shared record', notes: 'Click through the three branches. Every later slide of this module is one leaf of this map, seen closer.', Body: Map6 },
  { id: 'terms', title: 'Eight pairs of terms that reviewers test', notes: 'The third and the seventh pair cause the most confused discussions. Cover the columns and ask the audience to fill them.', Body: Terms6 },
  { id: 'dy', lesson: '6.1', title: 'The attacker is the network, and may also be a user', notes: 'This model separates two questions that are often mixed: the strength of the cipher and the soundness of the conversation.', refs: ['dy'], Body: DY },
  { id: 'attack', lesson: '6.1', title: 'Ivan uses Alice to answer Bob’s challenge', notes: 'Walk the six steps slowly and ask after each one what Alice and Bob may conclude. Alice did nothing wrong.', refs: ['ns', 'lowe95'], Body: Attack },
  { id: 'fix', lesson: '6.1', title: 'One name in message two ends the attack', notes: 'Toggle the repair. The general rule from Abadi and Needham is that a message should say what it means without depending on context.', refs: ['lowe95', 'an'], Body: Fix },
  { id: 'levels', lesson: '6.1', title: 'Authentication has levels, so say which one', notes: 'Click the levels from top to bottom. Each adds one promise. Ask a team which level their specification states.', refs: ['lowe97'], Body: Levels },
  { id: 'reflect', lesson: '6.1', title: 'A lock can be made to answer its own challenge', notes: 'Toggle the role binding. The reflection attack needs only two sessions and no broken cryptography.', refs: ['an'], Body: Reflect },
  { id: 'tools', lesson: '6.1', title: 'Each way of checking a protocol covers only part', notes: 'A tool answers questions about the model that you wrote. A forgotten assumption stays forgotten.', Body: Tools6 },
  { id: 'sigma', lesson: '6.2', title: 'Each step of a key exchange closes one hole', notes: 'Click the four designs. The misbinding in the second is subtle: Eve never learns the key, and still moves Alice’s message to her own account.', refs: ['sigma', 'tls'], Body: Sigma },
  { id: 'propgrid', lesson: '6.2', title: 'Compare designs by the properties they give', notes: 'Click cells to read why. Static keys alone give authentication but no forward secrecy.', refs: ['sigma'], Body: Props6 },
  { id: 'forward', lesson: '6.2', title: 'Forward secrecy lives or dies with erasure', notes: 'On a chip the ephemeral secret can survive in places that the source code never names. Ask where each copy goes.', Body: Forward },
  { id: 'energy', lesson: '6.2', title: 'For a sensor, every byte of the handshake is battery', notes: 'Move the sliders. Once a day the difference hardly matters; every minute it decides the lifetime. Post-quantum keys turn this around again.', refs: ['edhoc', 'tls'], Body: Energy },
  { id: 'puf', lesson: '6.2', title: 'Put the PUF under a standard protocol', notes: 'The PUF regenerates the key at power-up. The protocol keeps its existing analysis, which a custom protocol does not have.', refs: ['delvaux'], Body: Puf6 },
  { id: 'pitfalls', lesson: '6.2', title: 'A proof covers a model, and the product has more', notes: 'Every row is a place where a proven protocol has failed in practice. Use the current version of a studied protocol.', refs: ['tls'], Body: Pitfalls },
  { id: 'ask', lesson: '6.3', title: 'Four questions decide whether a PUF protocol survives review', notes: 'Use this as a checklist for your own design and for papers you read. Few failures in the surveyed protocols were in the PUF itself.', refs: ['delvaux'], Body: Ask },
  { id: 'conservative', lesson: '6.3', title: 'Derive a key, answer with a standard MAC or signature, erase', notes: 'Toggle between a shared key and a key pair. With a key pair the server list only needs integrity, which is the best argument for a ledger.', refs: ['delvaux'], Body: Conservative },
  { id: 'ledger', lesson: '6.3', title: 'A ledger and a signed database differ in only a few cells', notes: 'Click the cells. The last row is the oracle problem, and no technology of record keeping removes it.', refs: ['wust'], Body: Ledger },
  { id: 'merkle', lesson: '6.3', title: 'One root stands for thousands of readings', notes: 'Move the batch size. The proof grows with the logarithm while writing everything grows linearly.', refs: ['merkle'], Body: Merkle },
  { id: 'cost', lesson: '6.3', title: 'Writing the root only keeps the chain small', notes: 'The vertical axis is logarithmic. At a million readings the difference is six orders of magnitude.', refs: ['merkle'], Body: Cost6 },
  { id: 'guess', lesson: '6.3', title: 'A hash of a small value can be reversed by trying', notes: 'Set 32 bits for the chip number case, then 128. Nothing about SHA-256 is broken: the input space is simply small.', Body: Guess },
  { id: 'oracle', lesson: '6.3', title: 'A record says what was written, not what is true', notes: 'The PUF ties an entry to an object, which is exactly the part a ledger cannot do alone.', Body: Oracle },
  { id: 'need', lesson: '6.3', title: 'Three questions before you choose a ledger', notes: 'Answer for your own project. For a paper: state the threat that a signed log does not solve. If there is none, the ledger is decoration.', refs: ['wust'], Body: Need },
  { id: 'cases', title: 'Decide: five design situations', notes: 'Answer first, then read the reason. If you miss one, go back to its lesson through the contents list.', Body: Quiz6 },
  { id: 'summary', title: 'What to take from this module', notes: 'If one sentence stays: do not ask whether it is encrypted, ask what the receiver knows now that it did not before.', Body: Sum6 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Numbers marked as plausible values are for teaching and not measurements of a product.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 6, refs, slides }
