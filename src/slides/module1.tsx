import { useMemo, useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, curve, Dim, Key, Lanes, line, Matrix, type Msg, Num, P, Plot, Points, Range, Sheet, Split, Stack, Steps, Summary, T, Table, Taxonomy, tint, type Tone, tone, Txt, V } from './parts'
import { averaged, dayLoad, pulseHits, treeCost } from './sim'
import type { Deck, Slide } from './types'

/* ---------------------------------------------------------------- overview */
const CLAIM: Branch[] = [
  { name: 'This asset', note: 'what is worth something', t: 'blue', leaves: [
    { name: 'Key', facts: [['Property', 'Confidentiality'], ['If lost', 'Clones, false messages'], ['Where it lives', 'Fuses, SRAM, a PUF, for some cycles in a register']] },
    { name: 'Firmware', facts: [['Property', 'Integrity and authenticity'], ['If lost', 'Full control of the device'], ['Where it lives', 'Flash, often outside the chip']] },
    { name: 'Data', facts: [['Property', 'Integrity, freshness, often privacy'], ['If lost', 'Wrong decisions, exposed people'], ['Where it lives', 'Memory, wire, cloud']] },
    { name: 'Service', facts: [['Property', 'Availability'], ['If lost', 'A plant stands still'], ['Where it lives', 'In the whole system']] }] },
  { name: 'This property', note: 'what must stay true', t: 'gold', leaves: [
    { name: 'Secret', facts: [['Name', 'Confidentiality'], ['Tool', 'Encryption with a fresh nonce'], ['Usual failure', 'A side channel, a repeated nonce']] },
    { name: 'Unchanged', facts: [['Name', 'Integrity and authenticity'], ['Tool', 'MAC, AEAD tag, signature'], ['Usual failure', 'Only a CRC or a plain hash']] },
    { name: 'New', facts: [['Name', 'Freshness'], ['Tool', 'Challenge, counter, timestamp'], ['Usual failure', 'The counter goes back after a reset']] },
    { name: 'Available', facts: [['Name', 'Availability'], ['Tool', 'Limits, redundancy'], ['Usual failure', 'An expensive answer to a free question']] }] },
  { name: 'This attacker', note: 'who, with which means', t: 'red', leaves: [
    { name: 'Remote', facts: [['Access', 'Packets only'], ['Cost', 'Near zero'], ['Danger', 'One attack reaches all devices']] },
    { name: 'On the chip', facts: [['Access', 'Own code beside the victim'], ['Cost', 'Near zero'], ['Danger', 'Caches, shared memory, drivers']] },
    { name: 'At the board', facts: [['Access', 'Pins, wires, supply'], ['Cost', 'Hundreds to thousands'], ['Danger', 'Glitches, power traces, flash']] },
    { name: 'In the die', facts: [['Access', 'Laser, probes, FIB'], ['Cost', 'Tens of thousands and up, or rented'], ['Danger', 'Reads and changes single wires']] }] },
]
const Map1 = () => <Taxonomy root="One security claim" branches={CLAIM} />
const Terms1 = () => <Table size={18} pad={8} cols="26% 37% 37%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Trusted / trustworthy', 'If it fails, your policy breaks. This is dependence', 'There is evidence that it deserves this place'],
  ['Safety / security', 'Protects people from accidents', 'Protects against somebody with a plan'],
  ['Threat / vulnerability', 'What somebody could do', 'The weakness that makes it possible'],
  ['Threat / risk', 'A possible event', 'The same with likelihood and damage'],
  ['Integrity / authenticity', 'Not changed', 'From the one who claims to have sent it'],
  ['Authenticity / non-repudiation', 'The receiver is convinced', 'A third party can be convinced too'],
  ['Secrecy / privacy', 'The content is hidden', 'The person is hidden: when, where, how often'],
  ['Fault / attack', 'By chance, once, independent', 'On purpose, repeated, combined'],
]} />

/* ---------------------------------------------------------------- 1.1 */
const LAYERS: { name: string; t: Tone; needs: string; gives: string; breaks: string }[] = [
  { name: 'Application', t: 'violet', needs: 'The kernel keeps other programs out', gives: 'The service for the user', breaks: 'Injection, broken access rules' },
  { name: 'Operating system', t: 'blue', needs: 'Page tables are obeyed, privilege levels hold', gives: 'Separation between programs', breaks: 'Memory errors in the kernel or a driver' },
  { name: 'Firmware, boot', t: 'green', needs: 'The first instruction comes from ROM', gives: 'Starts only signed code', breaks: 'Rollback to an old version, a skipped check' },
  { name: 'Architecture', t: 'gold', needs: 'The circuit computes what the manual says', gives: 'Privilege, memory protection', breaks: 'Speculation, shared caches' },
  { name: 'Circuit, layout', t: 'red', needs: 'Supply, clock and temperature stay in range', gives: 'Correct logic, stored keys', breaks: 'Power traces, glitches, coupling' },
  { name: 'Factory, supply chain', t: 'mut', needs: 'Many companies do what they signed', gives: 'The physical chip', breaks: 'Trojans, clones, open test ports' },
]
function Layers() {
  const [i, set] = useState(4), x = LAYERS[i]
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={8}>{LAYERS.map((l, j) => <button key={l.name} onClick={() => set(j)} aria-pressed={i === j} className="flex items-center justify-between rounded-xl border-2 px-6 py-4 text-left" style={{ marginInline: (5 - j) * 16, borderColor: i === j ? tone(l.t) : 'transparent', background: tint(l.t, i === j ? 32 : 16) }}><b style={{ fontSize: 20 }}>{l.name}</b><span style={{ fontSize: 16, color: 'var(--d-mut)' }}>{j < i ? 'falls with it' : j === i ? 'broken here' : 'still holds'}</span></button>)}</Stack>
      <Stack center gap={18}><Sheet title={x.name} t={x.t} facts={[['It relies on', x.needs], ['It gives the layers above', x.gives], ['It breaks through', x.breaks]]} /><Key>{i ? `If this layer falls, ${i} ${i === 1 ? 'layer' : 'layers'} above cannot notice it.` : 'If only the top falls, the layers below still limit the damage.'}</Key></Stack>
    </Split>
  )
}
const RelSec = () => <Table cols="22% 39% 39%" head={['', 'Reliability', 'Security']} rows={[
  ['Cause', 'Chance, wear', 'Intent'], ['Events', 'Independent of each other', <T t="red">Chosen, repeated, combined</T>], ['Measure', 'Failure rate, for example FIT', 'Cost, time and skill of the attack'], ['Conditions in the test', 'Typical and corner', 'Also outside the data sheet'], ['Success means', 'It fails rarely', 'There is no cheap way'], ['Redundancy', 'Two copies are enough', 'Two copies must differ in time, place or logic'], ['Over the years', 'Wears out slowly', 'Attacks only get better'],
]} />
function Lockstep() {
  const [w, setW] = useState(2), [d, setD] = useState(0)
  const both = pulseHits(w, d).b, at = 5, cx = (c: number) => 120 + c * 44
  const row = (y: number, shift: number, name: string) => <g><Txt x={6} y={y + 32} a="start" size={18} b>{name}</Txt>{Array.from({ length: 13 }, (_, c) => { const k = c - shift, hit = c >= at && c < at + w, check = k === at; return <g key={c}><rect x={cx(c)} y={y} width={38} height={50} rx={6} fill={check ? tone(hit ? 'red' : 'green') : hit ? tint('red', 28) : 'var(--d-card)'} stroke="var(--d-line)" /><Txt x={cx(c) + 19} y={y + 31} c={check ? 'var(--d-bg)' : 'var(--d-mut)'} b={check}>{k < 0 ? '' : check ? 'IF' : k}</Txt></g> })}</g>
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={32}>
      <Stack center gap={10}>
        <svg viewBox="0 0 700 330" className="w-full" role="img" aria-label="Two cores and one glitch">
          <rect x={cx(at) - 4} y={24} width={w * 44 + 2} height={240} rx={8} fill={tint('red', 14)} stroke={tone('red')} strokeDasharray="6 5" /><Txt x={cx(at) + w * 22 - 3} y={16} c={tone('red')} b>glitch</Txt>
          {row(56, 0, 'Core A')}{row(176, d, 'Core B')}<Txt x={400} y={300} c="var(--d-mut)">clock cycles, IF = the security check</Txt>
        </svg>
        <div className="grid grid-cols-2 gap-6"><Range label="Length of the glitch" value={w} min={1} max={5} onChange={setW} show={`${w} cycles`} /><Range label="Core B runs later by" value={d} min={0} max={6} onChange={setD} show={`${d} cycles`} /></div>
      </Stack>
      <Stack center gap={20}>
        <Num label="The comparison of both cores" value={both ? 'Sees nothing' : 'Raises an alarm'} t={both ? 'red' : 'green'} sub={both ? 'Both skipped the same check, so both are equally wrong.' : 'Only one core is wrong, so the results differ.'} />
        <Points size={18} items={[<><b>By chance:</b> two equal errors in the same cycle practically never happen.</>, <><b>On purpose:</b> one pulse on the shared supply reaches both.</>, <><b>The comparator</b> is a target as well: encode “equal” as a pattern, not as one wire.</>]} />
        <Key>Redundancy buys independence. An attacker removes exactly that.</Key>
      </Stack>
    </Split>
  )
}
const CHANNELS: Branch[] = [
  { name: 'Out', note: 'the chip tells more than its pins', t: 'blue', leaves: [
    { name: 'Time', facts: [['Physics', 'Different work takes different time'], ['Reader', 'A clock, also over a network'], ['Lesson', '5.1']] }, { name: 'Current', facts: [['Physics', 'Each rising node takes charge C·V from the supply'], ['Reader', 'A small resistor and an oscilloscope'], ['Lesson', '5.2']] }, { name: 'Field', facts: [['Physics', 'Current loops radiate'], ['Reader', 'A coil above the die'], ['Layout', 'Small loops, shields']] }, { name: 'Light', facts: [['Physics', 'A switching transistor emits a few infrared photons'], ['Reader', 'Cooled camera through the back of the die'], ['Cost', 'Laboratory']] }, { name: 'Heat', facts: [['Physics', 'Power becomes temperature, slowly'], ['Reader', 'A sensor on the same chip'], ['Use', 'Mostly covert channels, a few bits a second']] }] },
  { name: 'In', note: 'the world changes the chip', t: 'red', leaves: [
    { name: 'Voltage', facts: [['Physics', 'Lower supply, slower gates'], ['Effect', 'A path misses its setup time'], ['Lesson', '5.3']] }, { name: 'Clock', facts: [['Physics', 'One period is too short'], ['Effect', 'The register takes an old value'], ['Defence', 'Internal oscillator']] }, { name: 'Temperature', facts: [['Physics', 'Changes delay and leakage'], ['Effect', 'Biased random numbers, wrong margins'], ['Defence', 'Sensor that is really read']] }, { name: 'Laser', facts: [['Physics', 'Photocurrent in a junction'], ['Effect', 'One chosen bit flips'], ['Defence', 'Light sensors, encoding']] }] },
]
const Channels = () => <Taxonomy root="The real interface" branches={CHANNELS} start={[0, 1]} />
function Averaging() {
  const [k, set] = useState(1), n = Math.round(10 ** k), s = 5 / Math.sqrt(n), g = (x: number, m: number) => Math.exp(-(((x - m) / s) ** 2) / 2)
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={32}>
      <Plot w={740} h={470} x={[-6, 7]} y={[0, 1.15]} xt={[-5, 0, 1, 5]} yt={[]} xl="average of the measured current, in units of one bit" yl="how likely">{(X, Y) => <>
        {([[0, 'blue'], [1, 'red']] as [number, Tone][]).map(([m, t]) => <path key={m} d={`${curve((x) => g(x, m), -6, 7, X, Y, false, 500)}L${X(7)} ${Y(0)}L${X(-6)} ${Y(0)}Z`} fill={tint(t, 22)} stroke={tone(t)} strokeWidth={2.5} />)}
        <Txt x={X(-0.9)} y={Y(1.04)} a="end" c={tone('blue')} b>secret bit = 0</Txt><Txt x={X(1.9)} y={Y(1.04)} a="start" c={tone('red')} b>secret bit = 1</Txt></>}</Plot>
      <Stack center gap={20}>
        <Range label="Repetitions" value={k} min={0} max={4} step={0.05} onChange={set} show={n.toLocaleString('en')} />
        <div className="grid grid-cols-2 gap-4"><Num label="Signal" value="1" t="gold" sub="always the same" /><Num label="Noise that is left" value={s.toFixed(2)} t="blue" sub="5 / √N" /></div>
        <P size={18}>At 10 fF and 0.8 V, one bit costs about 3 fJ. That is far below the noise of one measurement, and visible after enough of them.</P>
        <Key>The attacker pays with repetition. So the number of traces is the natural unit of resistance.</Key>
      </Stack>
    </Split>
  )
}
const Repair = () => <Table size={22} pad={16} cols="25% 25% 25% 25%" head={['Repair of a flaw in silicon', 'It needs', 'Price', 'Reaches chips in the field?']} rows={[
  ['Microcode or firmware', 'A hook that you planned', 'Often speed', <T t="green">Yes, if they are updated</T>],
  ['Switch the feature off', 'A fuse or a setting', 'The feature', <T t="gold">If it can be set later</T>],
  ['Metal revision', 'Spare gates at the right place', 'Weeks to months, some masks', <T t="red">No</T>],
  ['Full revision', 'A new tape-out', 'Months and all masks', <T t="red">No</T>],
]} />
const HIST: [string, string, string][] = [['1996', 'Timing', 'The time was not in the specification. Kocher reads RSA and Diffie–Hellman keys with a clock.'], ['1997', 'Faults', 'Boneh, DeMillo and Lipton show that one computing error can factor an RSA modulus.'], ['1999', 'Power', 'Kocher, Jaffe and Jun publish differential power analysis.'], ['2014', 'Rowhammer', 'Kim and colleagues flip memory bits by reading the rows beside them.'], ['2018', 'Spectre', 'A speed feature becomes a leak across all privilege levels.']]
function History() {
  const [i, set] = useState(4)
  return (
    <Stack center gap={36}>
      <div className="relative grid grid-cols-5"><div className="absolute left-0 right-0 h-1 rounded" style={{ top: 14, background: 'var(--d-line)' }} />{HIST.map(([y, n], j) => <button key={y} onClick={() => set(j)} aria-pressed={i === j} className="relative flex flex-col items-center gap-3"><span className="h-8 w-8 rounded-full border-4" style={{ background: i === j ? tone('hue') : 'var(--d-card)', borderColor: tone('hue') }} /><b style={{ fontSize: 24 }}>{n}</b><span style={{ fontSize: 18, color: 'var(--d-mut)' }}>{y}</span></button>)}</div>
      <div className="rounded-2xl px-7 py-5" style={{ background: 'var(--d-card)', minHeight: 96 }} aria-live="polite"><P size={22}>{HIST[i][2]}</P></div>
      <Split gap={24} style={{ height: 'auto' }}><Key><b>Verification asks:</b> does the chip do what the specification says?</Key><div className="rounded-xl px-5 py-3" style={{ background: tint('red', 16), fontSize: 19, lineHeight: 1.4 }}><b>Security asks:</b> what else does it do?</div></Split>
    </Stack>
  )
}

/* ---------------------------------------------------------------- 1.2 */
const Props = () => <Table size={18} pad={8} cols="19% 42% 39%" head={['Property', 'The attacker must not be able to…', 'Usual tool']} rows={[
  ['Confidentiality', 'learn anything about the content, except its length', 'Encryption with a fresh nonce'],
  ['Integrity', 'change a message without being noticed', 'MAC, AEAD tag, signature'],
  ['Authenticity', 'make a message that is accepted as yours', 'MAC with a shared key, signature'],
  ['Freshness', 'have an old message accepted as new', 'Challenge, counter, timestamp'],
  ['Non-repudiation', '(the sender) deny a message in front of a third party', 'Signature and a registry of keys'],
  ['Availability', 'stop the service at low cost', 'Limits, redundancy, an emergency mode'],
  ['Privacy', 'connect actions with a person', 'Little data, changing names, padding'],
]} />
const ToolGrid = () => <Matrix corner="Does it give…" first={250} rows={['CRC', 'Hash', 'Encryption (CTR)', 'MAC', 'AEAD, for example GCM', 'Signature', 'AEAD + counter']} cols={['secrecy', 'integrity', 'authenticity', 'freshness', 'non-repudiation']} start={[2, 1]}
  cells={[[0, 0, 0, 0, 0], [0, 1, 0, 0, 0], [2, 0, 0, 0, 0], [0, 2, 2, 0, 0], [2, 2, 2, 0, 0], [0, 2, 2, 0, 2], [2, 2, 2, 2, 0]]} why={{
    '0': 'A CRC finds random errors. Everybody can compute a new one, so it gives nothing against an attacker.', '1': 'A hash is computed without a key.', '1.1': 'Only if the hash itself arrives over a safe way. Otherwise the attacker replaces both.', '1.0': 'A hash is not encryption: likely messages can be tried one by one.',
    '2.0': 'Yes, as long as the nonce never repeats.', '2': 'Encryption hides. It does not protect against change: a flipped ciphertext bit flips the same plaintext bit.', '3.0': 'The message is sent in the open.', '3.1': 'Without the key, no valid tag can be made.', '3.2': 'Only the two holders of the key can make it.', '3': 'A valid old message is still valid. And both sides hold the key, so nothing can be proven to a third party.',
    '4.0': 'Yes, with a fresh nonce.', '4.1': 'The tag covers the ciphertext and the associated data.', '4.2': 'Same reason as a MAC.', '4': 'AEAD does not know time, and both sides hold the same key.', '5.0': 'A signed message is readable.', '5.1': 'Each change breaks the signature.', '5.2': 'Only the private key can make it.', '5.3': 'An old signed message stays valid. Sign a challenge or a counter with it.', '5.4': 'Yes, if the link between key and person is accepted, and the key was not stolen.',
    '6.0': 'As with AEAD.', '6.1': 'As with AEAD.', '6.2': 'As with AEAD.', '6.3': 'The receiver keeps the last number and accepts only higher ones.', '6.4': 'Both sides hold the same key.',
  }} />
const h2 = (v: number) => v.toString(16).padStart(2, '0')
function Malleable() {
  const text = '24.5', key = [0x9c, 0x41, 0xe7, 0x3a]
  const [d, set] = useState([0x0b, 0, 0, 0])
  const c = [...text].map((x, i) => x.charCodeAt(0) ^ key[i]), out = d.map((v, i) => String.fromCharCode(text.charCodeAt(i) ^ v)), touched = d.some(Boolean)
  const row = (n: string, v: (string | number)[], t: Tone, sub?: string) => <div className="flex items-center gap-4"><span className="w-56" style={{ fontSize: 18 }}><b>{n}</b>{sub && <span className="block" style={{ fontSize: 15, color: 'var(--d-mut)' }}>{sub}</span>}</span>{v.map((x, i) => <span key={i} className="grid h-14 w-20 place-items-center rounded-lg font-mono" style={{ fontSize: 23, background: tint(t, 20) }}>{typeof x === 'number' ? h2(x) : x}</span>)}</div>
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={32}>
      <Stack center gap={13}>
        {row('Alice sends', [...text], 'blue')}{row('Ciphertext', c, 'mut', 'message ⊕ key stream')}
        <div className="flex items-center gap-4"><span className="w-56" style={{ fontSize: 18 }}><b style={{ color: tone('red') }}>Mallory adds Δ</b><span className="block" style={{ fontSize: 15, color: 'var(--d-mut)' }}>click to change</span></span>{d.map((v, i) => <button key={i} disabled={i === 2} aria-label={`Change character ${i + 1}`} onClick={() => { const now = text.charCodeAt(i) ^ v, nx = 48 + ((now - 48 + 1) % 10); set(d.map((q, j) => (j === i ? text.charCodeAt(i) ^ nx : q))) }} className="grid h-14 w-20 place-items-center rounded-lg border-2 font-mono" style={{ fontSize: 23, borderColor: i === 2 ? 'transparent' : tone('red'), background: v ? tint('red', 30) : 'var(--d-card)' }}>{h2(v)}</button>)}</div>
        {row('On the wire', c.map((v, i) => v ^ d[i]), 'mut')}{row('Bob reads', out, touched ? 'red' : 'green')}
        <div className="flex gap-3"><Btn onClick={() => set([0x0b, 0, 0, 0])}>24.5 to 94.5</Btn><Btn onClick={() => set([0, 0, 0, 0])}>Reset</Btn></div>
      </Stack>
      <Stack center gap={20}><P><V>C</V> ⊕ Δ decrypts to <V>P</V> ⊕ Δ. Mallory needs no key, only a guess about the format.</P><Points size={18} items={['The ciphertext looks as random as before.', 'A CRC does not help. It is linear, so she corrects it blindly.', 'WEP, the first Wi-Fi protection, failed in this way.']} /><Key>Encryption hides the content. It does not hold it in place. That takes a MAC.</Key></Stack>
    </Split>
  )
}
const REPLAY: Msg[] = [[0, 2, 'OPEN, counter 41, tag', 'green'], [2, 2, '41 > 40: opens', 'green'], [1, 1, 'records everything', 'red'], [1, 2, 'OPEN, counter 41, tag', 'red']]
function Replay() {
  const [on, set] = useState(false)
  const msgs: Msg[] = on ? [...REPLAY, [2, 2, '41 is not above 41: refused', 'green']] : [[0, 2, 'OPEN, tag', 'green'], [2, 2, 'tag is right: opens', 'green'], [1, 1, 'records everything', 'red'], [1, 2, 'OPEN, tag', 'red'], [2, 2, 'tag is right: opens again', 'red']]
  return (
    <Split cols="minmax(0, 1fr) 380px" gap={36}>
      <Stack center gap={16}><div className="flex gap-3"><Btn on={!on} t="red" onClick={() => set(false)}>Only a MAC</Btn><Btn on={on} t="green" onClick={() => set(true)}>MAC with a counter</Btn></div><Lanes actors={[['Key fob', 'green'], ['Mallory', 'red'], ['Lock', 'blue']]} msgs={msgs} gap={62} /></Stack>
      <Stack center gap={20}><P>Mallory breaks nothing. She only plays the message again, tonight.</P><Points size={18} items={['A MAC says: somebody with the key wrote this once.', 'It does not say when.', 'The counter must be under the tag, and the lock must remember it without power.']} /><Key>Freshness is a property of the protocol. No cipher gives it to you.</Key><Dim>If she blocks the first message and uses it later, a counter does not help. A challenge from the lock does.</Dim></Stack>
    </Split>
  )
}
const FIELDS: [string, string, string][] = [['value', 'Change the number', 'The tag protects only what it covers.'], ['sensor', 'Send it as another sensor', 'A right value from the wrong place.'], ['direction', 'Send it back to its sender', 'A reflected message passes as an answer.'], ['counter', 'Send it again tomorrow', 'Replay.'], ['version', 'Force the old protocol', 'Downgrade to a weaker variant.']]
function Bind() {
  const [on, set] = useState([true, false, false, false, false]), left = on.filter((x) => !x).length
  return (
    <Split cols="minmax(0, 1fr) 380px" gap={40}>
      <Stack center gap={14}>
        <P>Click a field to put it under the tag.</P>
        {FIELDS.map(([f, atk, why], i) => <div key={f} className="grid items-center gap-4" style={{ gridTemplateColumns: '170px minmax(0, 1fr)' }}><button onClick={() => set(on.map((v, j) => (j === i ? !v : v)))} aria-pressed={on[i]} className="rounded-xl border-2 py-3.5 font-mono font-bold" style={{ fontSize: 19, borderColor: on[i] ? tone('green') : 'var(--d-line)', background: on[i] ? tint('green', 25) : 'var(--d-card)' }}>{f}</button><div style={{ fontSize: 19, opacity: on[i] ? 0.45 : 1 }}><b style={{ color: tone(on[i] ? 'green' : 'red') }}>{on[i] ? 'Closed: ' : 'Open: '}{atk.toLowerCase()}.</b> <span style={{ color: 'var(--d-mut)' }}>{why}</span></div></div>)}
      </Stack>
      <Stack center gap={20}><Num label="Open ways" value={left} t={left ? 'red' : 'green'} sub={left ? 'Each needs no key, only a recorded message.' : 'The tag now covers the meaning, not only the number.'} /><P size={18}>Fix the encoding as well. If “1” + “23” and “12” + “3” give the same bytes, two messages share one tag. Use fixed lengths, or write the length first.</P><Key>AEAD has a field for this: associated data, authenticated and not encrypted.</Key></Stack>
    </Split>
  )
}
function Meter() {
  const day = useMemo(dayLoad, []), opts = [1, 15, 30, 60, 240, 1440], [i, set] = useState(0), step = opts[i], v = useMemo(() => averaged(day, step), [day, step])
  return (
    <Stack gap={12}>
      <Plot w={1160} h={390} x={[0, 1440]} y={[0, 2900]} xt={[0, 360, 720, 1080, 1440]} yt={[0, 1000, 2000]} fx={(m) => `${m / 60}:00`} xl="time of day" yl="power in watts, as the meter reports it">{(X, Y) => <>
        <path d={line(v.flatMap((p, k) => [[X(k * step), Y(p)], [X(Math.min(1440, (k + 1) * step)), Y(p)]] as [number, number][]))} fill="none" stroke={tone('hue')} strokeWidth={2.2} />
        {i < 2 && ([[415, 'breakfast'], [790, 'lunch'], [1102, 'cooking'], [1240, 'television']] as [number, string][]).map(([m, n]) => <Txt key={n} x={X(m)} y={Y(2720)} c={tone('red')} b>{n}</Txt>)}</>}</Plot>
      <div className="grid items-center gap-8" style={{ gridTemplateColumns: '400px minmax(0, 1fr)' }}><Range label="One report for each" value={i} min={0} max={5} onChange={set} show={step < 60 ? `${step} min` : `${step / 60} h`} /><P size={18}>All reports are perfectly encrypted for the energy company, and it still knows when you sleep. {i > 3 ? 'With long intervals the pattern is gone, and also most of the use for the grid.' : 'The cure is not a cipher: report less often, add up many homes, change the names.'}</P></div>
      <Dim>Invented day.</Dim>
    </Stack>
  )
}

/* ---------------------------------------------------------------- 1.3 */
const Method = () => <Steps cols="420px minmax(0, 1fr)" steps={[
  ['List the assets', 'Not attacks. What is worth something, and which property of it?'],
  ['Draw parts and data flows', 'Mark each border where trust changes.'],
  ['Describe the attacker', 'By access, equipment, time, knowledge and number of samples.'],
  ['Find threats at each border', 'Use a list, so that you do not depend on your mood.'],
  ['Decide and write', 'Mitigate, remove, transfer or accept. With a name and a date.'],
]} view={(i) => (
  <svg viewBox="0 0 720 430" className="w-full" role="img" aria-label="A sensor node with its trust borders">
    <rect x={150} y={70} width={250} height={240} rx={16} fill={tint('blue', 10)} stroke={i >= 1 ? tone('blue') : 'var(--d-line)'} strokeWidth={2} strokeDasharray={i >= 1 ? '9 6' : undefined} /><Txt x={275} y={56} size={17} c={tone('blue')} b>chip</Txt>
    {([[170, 95, 'AES + key', 'red', 0], [170, 195, 'CPU', 'mut', -1], [470, 95, 'flash: firmware', 'red', 0], [470, 235, 'radio', 'mut', -1], [20, 195, 'sensor', 'gold', 0], [170, 340, 'debug port', 'red', 0]] as [number, number, string, Tone, number][]).map(([x, y, n, t, a]) => <g key={n}><rect x={x} y={y} width={n === 'sensor' ? 100 : 200} height={62} rx={10} fill={a === 0 && i >= 0 ? tint(t, 28) : 'var(--d-card)'} stroke={a === 0 ? tone(t) : 'var(--d-line)'} /><Txt x={x + (n === 'sensor' ? 50 : 100)} y={y + 38} size={18} b>{n}</Txt></g>)}
    {i >= 1 && ([[370, 126, 470, 126], [370, 226, 470, 262], [120, 226, 170, 226], [270, 340, 270, 257], [270, 157, 270, 195]] as number[][]).map((l, k) => <line key={k} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke="var(--d-text)" strokeWidth={2.5} />)}
    {i >= 2 && ([[640, 35, 'rung 2: probe on the board'], [570, 330, 'rung 0: network'], [530, 372, 'rung 2: debug cable']] as [number, number, string][]).map(([x, y, n]) => <Txt key={n} x={x} y={y} size={16} a={x === 640 ? 'end' : 'middle'} c={tone('red')} b>{n}</Txt>)}
    {i >= 3 && ([[420, 126], [420, 244], [145, 226], [270, 318]] as [number, number][]).map(([x, y], k) => <g key={k}><circle cx={x} cy={y} r={15} fill={tone('red')} /><Txt x={x} y={y + 6} c="var(--d-bg)" b>{k + 1}</Txt></g>)}
    {i >= 4 && <Txt x={360} y={420} size={17} c={tone('green')} b>1: encrypt, verify; 2: AEAD, counter; 3: accept; 4: a key for each device</Txt>}
  </svg>)} />
const Rungs = () => <Table cols="9% 26% 34% 31%" head={['Rung', 'Access', 'Equipment', 'Order of cost']} rows={[
  ['0', 'Network only', 'A laptop', 'Near zero, and it reaches all devices'],
  ['1', 'Own code on the same chip', 'A laptop', 'Near zero'],
  ['2', 'The board, package closed', 'Probe, oscilloscope, glitcher', 'Hundreds to thousands of dollars'],
  ['3', 'Die exposed, not changed', 'Laser, microscope with a stage', 'Tens of thousands and up'],
  ['4', 'Die changed', 'FIB, probe station', 'Higher, plus the time of an expert. Can be rented'],
]} />
const Stride = () => <Table size={18} pad={8} cols="25% 19% 30% 26%" head={['Letter', 'Attacks', 'On the wire to the flash', 'Defence']} rows={[
  ['Spoofing', 'Authenticity', 'Another flash chip is soldered on', 'Bind the content to this chip'],
  ['Tampering', 'Integrity', 'The image changes between check and use', 'Copy inside first, then check'],
  ['Repudiation', 'Accountability', 'Nobody knows who wrote the update', 'Signed log'],
  ['Information disclosure', 'Confidentiality', 'Keys are read in plain text', 'Encrypt with a key from the chip'],
  ['Denial of service', 'Availability', 'The select line is held', 'Time limit, emergency mode'],
  ['Elevation of privilege', 'Authorization', 'An old image with a known hole', 'Version counter in fuses'],
  [<T t="gold">+ Replay? + Person?</T>, 'Freshness, privacy', 'Old content at the same address', 'Counter under the tag'],
]} />
const cost = (v: number) => (v === Infinity ? 'closed' : v.toLocaleString('en'))
function Tree() {
  const [f, set] = useState({ mask: false, flash: false, debug: false }), r = treeCost(f)
  const names = { mask: 'Mask the AES', flash: 'Encrypt the flash', debug: 'Close the debug port' } as const
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={36}>
      <svg viewBox="0 0 720 430" className="w-full self-center" role="img" aria-label={`Attack tree, cheapest way costs ${r.cost}`}>
        <rect x={210} y={6} width={300} height={74} rx={14} fill={tint('hue', 25)} stroke={tone('hue')} strokeWidth={2.5} /><Txt x={360} y={36} size={19} b>Get the device key</Txt><Txt x={360} y={62} size={18} c={tone('red')} b>cheapest: {cost(r.cost)}</Txt><Txt x={360} y={108} size={15} c="var(--d-mut)">OR: one way is enough, take the minimum</Txt>
        {r.paths.map(([n, c], i) => { const min = c === r.cost, y = 126 + i * 76; return <g key={n}><path d={`M210 43H40V${y + 30}H70`} fill="none" stroke={min ? tone('red') : 'var(--d-line)'} strokeWidth={min ? 4 : 2} /><rect x={70} y={y} width={630} height={60} rx={11} fill={min ? tint('red', 24) : 'var(--d-card)'} stroke={min ? tone('red') : 'var(--d-line)'} opacity={c === Infinity ? 0.45 : 1} /><Txt x={92} y={y + 37} size={19} a="start" b={min}>{n}</Txt><Txt x={680} y={y + 37} size={20} a="end" c={c === Infinity ? tone('green') : min ? tone('red') : 'var(--d-text)'} b>{cost(c)}</Txt></g> })}
      </svg>
      <Stack center gap={16}>
        <P>Where do you spend first? Try each repair alone.</P>
        {(Object.keys(names) as (keyof typeof names)[]).map((k) => <Btn key={k} on={f[k]} t="green" onClick={() => set({ ...f, [k]: !f[k] })}>{names[k]}</Btn>)}
        <Num label="Cost of the cheapest attack" value={cost(r.cost)} t={r.cost < 2000 ? 'red' : r.cost < 20000 ? 'gold' : 'green'} sub="invented prices, one device" />
        <Key>{f.mask && r.cost < 15000 ? 'Good work at the wrong place: the total did not move.' : 'AND adds the costs, OR takes the smallest. So only the cheapest way counts.'}</Key>
      </Stack>
    </Split>
  )
}
function ClassBreak() {
  const [k, set] = useState(3), n = Math.round(10 ** k)
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={32}>
      <Plot w={740} h={480} x={[1, 1e5]} y={[1e4, 1e10]} logX logY xt={[1, 10, 100, 1e3, 1e4, 1e5]} yt={[1e4, 1e6, 1e8, 1e10]} fx={(v) => v.toLocaleString('en')} fy={(v) => (v >= 1e9 ? `${v / 1e9} B` : v >= 1e6 ? `${v / 1e6} M` : `${v / 1e3}k`)} xl="devices that the attacker opens" yl="total cost of the attack, in dollars">{(X, Y) => <>
        <path d={curve((v) => 15000 * v, 1, 1e5, X, Y, true)} fill="none" stroke={tone('green')} strokeWidth={4} /><path d={curve(() => 15000, 1, 1e5, X, Y, true)} fill="none" stroke={tone('red')} strokeWidth={4} />
        <Txt x={X(700)} y={Y(9e7)} a="end" c={tone('green')} b>a key for each device</Txt><Txt x={X(1.2e4)} y={Y(2.6e4)} c={tone('red')} b>one shared key</Txt><line x1={X(n)} x2={X(n)} y1={Y(1e4)} y2={Y(1e10)} stroke="var(--d-text)" strokeDasharray="5 5" /></>}</Plot>
      <Stack center gap={20}>
        <Range label="Devices" value={k} min={0} max={5} step={0.1} onChange={set} show={n.toLocaleString('en')} />
        <Num label="Cost for each device, shared key" value={`$${(15000 / n).toLocaleString('en', { maximumFractionDigits: 2 })}`} t="red" /><Num label="Cost for each device, own key" value="$15,000" t="green" />
        <P size={18}>Own keys do not make the first break harder. They make the second one just as hard.</P>
        <Key>Ask for two prices: the first device and the thousandth.</Key><Dim>Invented price of one physical attack.</Dim>
      </Stack>
    </Split>
  )
}
const Decide = () => <Table cols="17% 32% 28% 23%" head={['Decision', 'What you do', 'Example', 'Good if']} rows={[
  ['Remove', 'Take the feature or the asset away', 'No debug port in the product', 'Nobody needs it'],
  ['Mitigate', 'Make the attack more expensive', 'Masking, a counter', 'The price rises above the gain'],
  ['Transfer', 'Somebody else carries it', 'Insurance, contract', 'The damage is only money'],
  ['Accept', 'Write it down with a name and a reason', 'FIB attack on a toy', 'The damage is small'],
  [<T t="red">Forget</T>, 'Nothing is written', '“We did not think of it”', <T t="red">Never</T>],
]} />
const PUFQ: [string, string, string][] = [
  ['Challenges', 'May the attacker choose them, or only listen?', 'Chosen challenges allow stronger learning and reliability attacks.'],
  ['Responses', 'Does the attacker see raw responses?', 'A protocol that hashes them blocks direct modelling, and needs exact error correction.'],
  ['Repetition', 'May the same challenge be asked again?', 'Then unstable answers become a second source of information.'],
  ['Number', 'How many pairs can be collected?', '“Unlimited” and “10,000” give opposite results in the same paper.'],
  ['Helper data', 'Is it public, and may it be changed?', 'Assume that it is public. Many attacks change it and watch for failures.'],
  ['Access', 'Closed device, or probes and light?', 'Claims about tamper evidence need a test, not a sentence.'],
  ['Goal', 'Predict, clone, or link a person?', 'Each goal needs its own measure.'],
]
function PufModel() {
  const [i, set] = useState(0)
  return <Split cols="minmax(0, 1fr) 420px" gap={36}><Stack center gap={9}>{PUFQ.map(([a, b], j) => <button key={a} onClick={() => set(j)} aria-pressed={i === j} className="flex gap-5 rounded-xl border px-5 py-3 text-left" style={{ fontSize: 19, borderColor: i === j ? tone('hue') : 'var(--d-line)', background: i === j ? tint('hue', 20) : 'var(--d-card)' }}><b className="w-32 shrink-0">{a}</b><span>{b}</span></button>)}</Stack><Stack center gap={20}><Sheet title={PUFQ[i][0]} t="hue" facts={[['The question', PUFQ[i][1]], ['Why a reviewer asks', PUFQ[i][2]]]} /><Key>Many published breaks used an ability that the paper had never excluded.</Key></Stack></Split>
}

const Quiz1 = () => <Cases cases={[
  { q: 'A safety controller runs two identical cores and compares them in each cycle. A colleague says: “So we are also safe against glitches.”', options: ['Right, two equal errors at once are practically impossible', 'Right, if both cores have their own cache', 'Wrong, one pulse reaches both cores in the same way', 'Wrong, because three cores are needed'], answer: 2, why: 'Both cores share supply and clock edge, so one pulse gives the same error twice. Delay the second core by some cycles and protect the comparator.' },
  { q: 'A valve receives commands with AES-CTR and an encrypted CRC-32. What can an attacker do who knows the format?', options: ['Turn OPEN into CLOSE without the key', 'Nothing, since the CRC is encrypted too', 'Only cause random errors that the CRC finds', 'Read the key from the CRC'], answer: 0, why: 'XOR with Δ changes the text in a controlled way. The CRC is linear, so its change can be computed and added too.' },
  { q: 'Three ways into a device cost 200, 1,050 and 15,000. The team has money for one task. Which one?', options: ['The one for 15,000, because it is the most serious attack', 'The one for 1,050, because it is in the middle', 'A third of the money for each', 'The one for 200, because it sets the total'], answer: 3, why: 'OR takes the minimum. Until the cheapest way is closed, all other work leaves the total at 200.' },
  { q: 'A lock maker uses one AES key for 50,000 locks. Reading the key costs 8,000. Drilling one door costs 30. Is the key a problem?', options: ['No, drilling is always cheaper', 'Yes: 0.16 for each door, silent, and without traces', 'No, 8,000 is too much for a burglar', 'Yes, but only after 50,000 attacks'], answer: 1, why: 'Drilling costs the same for each door and is loud. The key is paid once and opens all of them.' },
  { q: 'A smart meter sends encrypted values each minute with a perfect AEAD. The lawyer asks if privacy is solved.', options: ['Yes, nobody can read the values', 'Yes, if the keys are changed each month', 'No, the energy company still sees when people cook and sleep', 'No, because AEAD does not hide the length'], answer: 2, why: 'Encryption protects against outsiders. Privacy is also about the receiver. Less data, longer intervals and adding up homes help.' },
]} />
const Sum1 = () => <Summary points={[
  <><b>One sentence for each asset:</b> this property, for this asset, against this attacker.</>, <><b>Trust points down.</b> Almost all arrows end in the silicon.</>, <><b>An attacker is not a random event.</b> Redundancy needs a difference in time, place or logic.</>, <><b>Encryption does not hold content in place</b>, and a MAC does not know the time.</>, <><b>The cheapest way sets the price.</b> Close it first.</>, <><b>First device and thousandth device</b> are two different prices.</>,
]} formulas={[['Noise after N repetitions', <><V>σ</V> / √<V>N</V></>], ['Energy of one bit', <><V>C</V>·<V>V</V><sup>2</sup> / 2</>], ['Changed ciphertext', <><V>C</V> ⊕ Δ → <V>P</V> ⊕ Δ</>], ['OR node', <>min(<V>a</V>, <V>b</V>)</>], ['AND node', <><V>a</V> + <V>b</V></>], ['Class break, each device', <>cost / <V>n</V></>]]} />

const refs: Deck['refs'] = {
  aviz: { short: 'Avizienis et al. 2004', text: 'A. Avizienis, J.-C. Laprie, B. Randell, C. Landwehr. Basic Concepts and Taxonomy of Dependable and Secure Computing. IEEE TDSC.', url: 'https://doi.org/10.1109/TDSC.2004.2' },
  thompson: { short: 'Thompson 1984', text: 'K. Thompson. Reflections on Trusting Trust. Communications of the ACM.', url: 'https://doi.org/10.1145/358198.358210' },
  saltzer: { short: 'Saltzer and Schroeder 1975', text: 'J. Saltzer, M. Schroeder. The Protection of Information in Computer Systems. Proc. IEEE.', url: 'https://doi.org/10.1109/PROC.1975.9939' },
  barenghi: { short: 'Barenghi et al. 2012', text: 'A. Barenghi et al. Fault Injection Attacks on Cryptographic Devices: Theory, Practice, and Countermeasures. Proc. IEEE.', url: 'https://doi.org/10.1109/JPROC.2012.2188769' },
  kocher96: { short: 'Kocher 1996', text: 'P. Kocher. Timing Attacks on Implementations of Diffie-Hellman, RSA, DSS, and Other Systems. CRYPTO 1996.', url: 'https://doi.org/10.1007/3-540-68697-5_9' },
  kocher99: { short: 'Kocher et al. 1999', text: 'P. Kocher, J. Jaffe, B. Jun. Differential Power Analysis. CRYPTO 1999.', url: 'https://doi.org/10.1007/3-540-48405-1_25' },
  boneh: { short: 'Boneh et al. 2001', text: 'D. Boneh, R. DeMillo, R. Lipton. On the Importance of Eliminating Errors in Cryptographic Computations. Journal of Cryptology.', url: 'https://doi.org/10.1007/s001450010016' },
  kim14: { short: 'Kim et al. 2014', text: 'Y. Kim et al. Flipping Bits in Memory Without Accessing Them. ISCA 2014.', url: 'https://doi.org/10.1145/2678373.2665726' },
  spectre: { short: 'Kocher et al. 2019', text: 'P. Kocher et al. Spectre Attacks: Exploiting Speculative Execution. IEEE S&P 2019.', url: 'https://doi.org/10.1109/SP.2019.00002' },
  rogaway: { short: 'Rogaway 2002', text: 'P. Rogaway. Authenticated-Encryption with Associated-Data. ACM CCS 2002.', url: 'https://doi.org/10.1145/586110.586125' },
  dolev: { short: 'Dolev and Yao 1983', text: 'D. Dolev, A. Yao. On the Security of Public Key Protocols. IEEE Trans. Information Theory.', url: 'https://doi.org/10.1109/TIT.1983.1056650' },
  schneier: { short: 'Schneier, Attack Trees', text: 'B. Schneier. Attack Trees. Chapter 21 of Secrets and Lies, Wiley.', url: 'https://doi.org/10.1002/9781119183631.ch21' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Security mindset', notes: 'Three lessons that decide the quality of all later ones. Before a tool comes the question: what do I protect, which property of it, and against whom? Click a topic to jump to it. Arrow keys turn the pages, F is full screen, N shows or hides these notes.', Body: () => <Cover num={3} title="Security mindset" line="Before you choose a cipher or a countermeasure: what do you protect, from whom, and at what price?" able={['say why reliability methods fail against an attacker', 'name the property that a tool gives, and the one it does not', 'build a threat model with numbers', 'write the adversary model of a paper']} topics={[['1.1', 'Why the chip is the weak wall', 'Trust ends in silicon'], ['1.2', 'Seven properties', 'One message, seven ways to lose'], ['1.3', 'Threat models', 'Name the attacker, find the cheapest way']]} /> },
  { id: 'map', title: 'Each security claim has three parts: asset, property, attacker', notes: 'Say one leaf from each branch as a sentence: “The key stays confidential against an attacker at the board.” If one part is missing, the claim cannot be tested. The word “secure” alone has no part at all.', Body: Map1 },
  { id: 'terms', title: 'Eight pairs of terms that change a discussion', notes: 'The first pair surprises most people. Trusted is not praise. It says that you have a problem if this part fails. So a good design has few trusted parts and evidence for each of them. The last pair is the reason for the next slides.', refs: ['aviz'], Body: Terms1 },
  { id: 'layers', lesson: '1.1', title: 'Trust points down, so a broken layer takes all layers above with it', notes: 'Click the layers from top to bottom and read the right side of the bars. The deeper the break, the fewer layers can notice it. Thompson showed in 1984 that even a clean source code does not help if the compiler is not trustworthy. The chip is one step deeper.', refs: ['thompson', 'saltzer'], Body: Layers },
  { id: 'relsec', lesson: '1.1', title: 'Reliability counts accidents, security counts effort', notes: 'This table is for colleagues from reliability and safety. Their methods are good and answer another question. The second row is the core: independence is an assumption about nature, and an attacker does not keep to it. In cars, both meet, and they sometimes want opposite things: one keeps running, the other stops.', refs: ['aviz'], Body: RelSec },
  { id: 'lockstep', lesson: '1.1', title: 'Two identical copies fail together under one glitch', notes: 'Start with no delay: one pulse hits the same check in both cores, and the comparison is happy. Raise the delay until it is at least as long as the pulse. Then only one core is wrong. A longer pulse needs a longer delay, or a different coding of the data in the second core. The picture is a model: a real pulse does not disturb each cycle with certainty.', refs: ['barenghi'], Body: Lockstep },
  { id: 'channels', lesson: '1.1', title: 'The real interface of a chip is larger than its pin list', notes: 'Physical design decides the size of many of these channels: the distance of a key wire from a pad, a shared supply grid, the place of the decoupling. DRC and LVS say nothing about it. Click the leaves and ask for each one: who in my team looks at this?', refs: ['kocher99', 'barenghi'], Body: Channels },
  { id: 'averaging', lesson: '1.1', title: 'A leak far below the noise becomes visible by repetition', notes: 'At 10 repetitions both hills cover each other. At 1,000 they are apart. The signal never grew. This is why “our leak is very small” is not an argument, and “it needs a million traces, and the key changes after a thousand” is one.', refs: ['kocher99'], Body: Averaging },
  { id: 'repair', lesson: '1.1', title: 'A flaw in silicon has four repairs, and most miss the chips in the field', notes: 'Compare with software, where a repair costs a patch. This is the argument for spending early on ways to react later: revoke a key, change an algorithm, close a port. The mask costs of a new node are in the millions of dollars. The exact numbers depend on node and foundry, so ask yours.', Body: Repair },
  { id: 'history', lesson: '1.1', title: 'Each famous attack used something the data sheet did not mention', notes: 'In all five cases the attack used something outside the data sheet. In most of them the chip met its specification, verification was right, and security was still lost. The lesson for a review: look for what is not written down.', refs: ['kocher96', 'boneh', 'kocher99', 'kim14', 'spectre'], Body: History },
  { id: 'props', lesson: '1.2', title: 'Seven properties, each written as something the attacker cannot do', notes: 'Properties written like this can be tested. Integrity without authenticity is almost worthless against an active attacker, because anybody can compute a new hash. A MAC gives both. Sometimes you want the opposite of non-repudiation: private chat uses MACs on purpose, so that nobody can prove what you wrote.', refs: ['dolev'], Body: Props },
  { id: 'toolgrid', lesson: '1.2', title: 'No single tool gives all properties, so read the empty cells', notes: 'Choose a row that your product uses and read its “no” cells aloud. Encryption without integrity is the most common gap, a MAC without freshness is the second. The last row covers most devices. Privacy and availability have no column, because no cryptographic tool gives them.', refs: ['rogaway'], Body: ToolGrid },
  { id: 'malleable', lesson: '1.2', title: 'Encrypted is not protected: one XOR turns 24.5 into 94.5', notes: 'Press the first button, or click the red cells. The numbers are real: “2” is 0x32 and “9” is 0x39, so Δ is 0x0B. The key stream never appears in the calculation of Mallory. The same trick works on each stream cipher and on CTR mode without a tag.', refs: ['rogaway'], Body: Malleable },
  { id: 'replay', lesson: '1.2', title: 'A perfect message, played again, opens the door again', notes: 'Look at both cases. The tag is right each time. Only the counter tells old from new. The note at the bottom is important for car keys: a message that never arrived is still fresh for the lock. Only a challenge from the lock closes that hole.', refs: ['dolev'], Body: Replay },
  { id: 'bind', lesson: '1.2', title: 'A tag protects only what it covers, so cover the meaning', notes: 'Start with only the value. A right tag on “24.5” then moves to another sensor, another direction or another day. Each field you add closes one way. In a review, ask for the exact list of bytes that go into the MAC.', refs: ['rogaway'], Body: Bind },
  { id: 'meter', lesson: '1.2', title: 'Perfect encryption still tells when you sleep', notes: 'Move the interval. At one minute the whole day is visible, at 15 minutes meals still are. The tools for privacy come from outside cryptography, and each costs accuracy. A device with a PUF needs care: its fingerprint is a serial number for life. Never send a raw response as a name.', Body: Meter },
  { id: 'method', lesson: '1.3', title: 'A threat model is five steps on one page', notes: 'Walk through the steps with this sensor node. The wire to the external flash is the border that software teams forget, because it is inside the product. Threat 3, false input at the sensor itself, is accepted here with a reason. That is a respectable decision when it is written down.', refs: ['schneier'], Body: Method },
  { id: 'rungs', lesson: '1.3', title: 'Describe an attacker by access, not by name', notes: 'The words “hacker” or “state” do not help a designer. A rung does. Common Criteria does this formally with points for time, expertise, knowledge, access and equipment. Equipment can be rented by the hour, so the purchase price is an upper limit and not a wall. The costs are orders of magnitude.', Body: Rungs },
  { id: 'stride', lesson: '1.3', title: 'STRIDE turns one wire into a list of questions', notes: 'Take one data flow and go through the letters. The second row is the classic gap between check and use: the image is verified in the flash and read again to run. The last row adds two questions that the list does not have.', Body: Stride },
  { id: 'tree', lesson: '1.3', title: 'In an attack tree, only the cheapest way counts', notes: 'Click “Mask the AES” first. The total stays at 200. Now encrypt the flash: 1,050. Close the debug port: 15,000, and only now does masking raise the result. The tree gives the order of the work. The same tree can carry time or probability instead of money.', refs: ['schneier'], Body: Tree },
  { id: 'classbreak', lesson: '1.3', title: 'A shared key turns one break into all breaks', notes: 'With a shared key, the cost for each device falls to cents, and after publication to zero. With own keys the line rises with each device. This single decision is often worth more than each countermeasure on the chip.', Body: ClassBreak },
  { id: 'decide', lesson: '1.3', title: 'Four honest answers to a threat, and one that is not', notes: 'Accept is a real answer with a name, a reason and a date. The last row is what remains when nothing is written. Write assumptions as sentences that can be tested: “The boot area is write-protected before the first packet arrives.” Later attacks come out of exactly these assumptions.', Body: Decide },
  { id: 'pufmodel', lesson: '1.3', title: 'A PUF paper stands or falls with seven answers', notes: 'For your own papers: answer these seven in the section on the adversary model, before the first result. A reviewer looks for the missing one. Module 7 shows what happens when an attacker may repeat challenges or change the helper data.', refs: ['dolev'], Body: PufModel },
  { id: 'cases', title: 'Decide: five situations from reviews', notes: 'Answer first, then read the reason. If you miss one, go back to its lesson through the contents list.', Body: Quiz1 },
  { id: 'summary', title: 'What to take from this module', notes: 'The first sentence is the most useful one of the whole Academy. If you cannot finish it, it is too early to choose an algorithm.', Body: Sum1 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Simulated and illustrative parts are named as such on their slide or in its notes.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 1, refs, slides }
