import { useMemo, useState } from 'react'
import { gcd, powmod } from '../lib/labmath'
import { humanTime } from '../lib/hw'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, curve, Dim, Eq, Key, Lanes, type Msg, Num, P, Plot, Points, Range, Sheet, Split, Stack, Steps, Summary, T, Table, Taxonomy, tint, type Tone, tone, Txt, V } from './parts'
import { AES_KEY, aesRounds, byteEntropy, bytes, collision, csaLevels, ctr, ecb, hex, sha256, shaPad, wordBits } from './sim'
import type { Deck, Slide } from './types'

const pow2 = (e: number | string) => <>2<sup>{e}</sup></>

/* ---------------------------------------------------------------- overview */
const TOOLS: Branch[] = [
  { name: 'No key', note: 'everybody can compute it', t: 'mut', leaves: [
    { name: 'Hash', facts: [['Gives', 'A short fingerprint of any data'], ['Does not give', 'Protection against an attacker who can change both'], ['Examples', 'SHA-256, SHA-3, Ascon-Hash256'], ['Lesson', '4.2']] },
    { name: 'Random numbers', facts: [['Gives', 'Values that nobody can predict'], ['Does not give', 'More surprise than its source had'], ['Examples', 'TRNG with a DRBG'], ['Lesson', '4.4']] }] },
  { name: 'One shared key', note: 'fast, both sides hold it', t: 'blue', leaves: [
    { name: 'Block cipher', facts: [['Gives', 'A keyed shuffle of 128 bits'], ['Does not give', 'Protection of a message. That needs a mode'], ['Examples', 'AES'], ['Lesson', '4.1']] },
    { name: 'AEAD', facts: [['Gives', 'Secrecy and integrity in one step'], ['Does not give', 'Freshness'], ['Examples', 'AES-GCM, ChaCha20-Poly1305, Ascon'], ['Lesson', '4.1']] },
    { name: 'MAC', facts: [['Gives', 'Integrity and authenticity'], ['Does not give', 'Secrecy, proof to a third party'], ['Examples', 'HMAC, CMAC, KMAC'], ['Lesson', '4.2']] },
    { name: 'Key derivation', facts: [['Gives', 'Many independent keys from one secret'], ['Does not give', 'More entropy'], ['Examples', 'HKDF'], ['Lesson', '4.2']] }] },
  { name: 'A key pair', note: 'slow, no shared secret needed', t: 'gold', leaves: [
    { name: 'Key agreement', facts: [['Gives', 'A common secret in public'], ['Does not give', 'The name of the other side'], ['Examples', 'X25519, ECDH, ML-KEM'], ['Lesson', '4.3']] },
    { name: 'Signature', facts: [['Gives', 'Proof that the private key was used'], ['Does not give', 'Secrecy, freshness'], ['Examples', 'ECDSA, Ed25519, RSA-PSS, ML-DSA'], ['Lesson', '4.3']] },
    { name: 'Certificate', facts: [['Gives', 'A name for a public key'], ['Does not give', 'Honesty of the owner'], ['Examples', 'X.509'], ['Lesson', '4.3']] }] },
]
const Map2 = () => <Taxonomy root="The toolbox" branches={TOOLS} start={[1, 1]} />
const Terms2 = () => <Table size={18} pad={8} cols="26% 37% 37%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Encoding / encryption', 'No key, everybody reads it (Base64)', 'Only readable with the key'],
  ['Block cipher / mode', 'Shuffles one block of 128 bits', 'Makes messages out of blocks. Most failures are here'],
  ['MAC / signature', 'Shared key: convinces the partner', 'Private key: convinces everybody'],
  ['Unique / unpredictable', 'Never used before. Enough for a GCM nonce', 'Nobody can guess it. Needed for a challenge and a key'],
  ['Preimage / collision', <>Find an input for a given digest: {pow2('n')}</>, <>Find any two inputs that agree: {pow2('n/2')}</>],
  ['Key size / security level', 'Length of the number', 'Work of the best attack: RSA-3072 gives 128 bits'],
  ['TRNG / DRBG', 'Physics makes surprise', 'An algorithm stretches it'],
  ['Secret / forward secret', 'Safe today', 'Still safe when the long-term key leaks later'],
]} />
const NEEDS: { q: string; a: string; t: Tone; why: string; miss: string }[] = [
  { q: 'Send readings to a server that shares a key', a: 'AEAD with a counter', t: 'blue', why: 'Secrecy, integrity and freshness, at low cost', miss: 'The counter must survive a power cut' },
  { q: 'Update the firmware of a million devices', a: 'Signature + version counter', t: 'gold', why: 'Devices hold only a public key, so one opened device gives nothing', miss: 'Without the version, an old signed image comes back' },
  { q: 'Two devices that never met', a: 'Key agreement + certificates', t: 'gold', why: 'A fresh secret, and each side knows who it talks to', miss: 'Without the certificate, there may be a third one in the middle' },
  { q: 'Store passwords', a: 'Argon2id with salt', t: 'violet', why: 'Slow on purpose, and hungry for memory', miss: 'SHA-256 is far too fast here' },
  { q: 'Make five keys from one PUF secret', a: 'HKDF with five labels', t: 'blue', why: 'Independent keys, one job for each', miss: 'It does not add entropy' },
  { q: 'Protect a disk sector by sector', a: 'XTS', t: 'blue', why: 'No room for a tag or a nonce', miss: 'No integrity: a changed sector is not noticed' },
]
function Choose() {
  const [i, set] = useState(0), x = NEEDS[i]
  return <Split cols="minmax(0, 1fr) 450px" gap={36}><Stack center gap={11}>{NEEDS.map((n, j) => <button key={n.q} onClick={() => set(j)} aria-pressed={i === j} className="rounded-xl border px-5 py-4 text-left font-semibold" style={{ fontSize: 20, borderColor: i === j ? tone('hue') : 'var(--d-line)', background: i === j ? tint('hue', 20) : 'var(--d-card)' }}>{n.q}</button>)}</Stack><Stack center gap={20}><Sheet title={x.a} t={x.t} facts={[['Why', x.why], ['Do not forget', x.miss]]} /><Key>Start from the property you need, then choose the tool. Never the other way round.</Key></Stack></Split>
}
const Levels = () => <Table size={21} pad={13} cols="18% 20% 20% 22% 20%" head={['Security', 'Symmetric key', 'Hash (collision)', 'RSA, classic DH', 'Elliptic curve']} rows={[
  ['112 bits', '112', 'SHA-224', '2048', '224'], ['128 bits', 'AES-128', 'SHA-256', '3072', '256'], ['192 bits', 'AES-192', 'SHA-384', '7680', '384'], ['256 bits', 'AES-256', 'SHA-512', '15360', '512 or more'],
]} test={false} />
const LevelsSlide = () => <Stack gap={26}><Levels /><div className="grid grid-cols-3 gap-5"><Key>Curve keys are short: only a generic attack is known, with about {pow2('n/2')} steps. Factoring has faster attacks, so RSA keys grow quicker.</Key><Key>The weakest part sets the level. AES-256 with a key sent under RSA-2048 is a system of 112 bits.</Key><Key>A large quantum computer breaks the last two columns at every length. Symmetric keys and hashes stay usable.</Key></div></Stack>

/* ---------------------------------------------------------------- 2.1 */
const STEPS = Array(16).fill(0) as number[]
function Diffusion() {
  const [r, setR] = useState(1), [bit, setBit] = useState(0)
  const { a, b } = useMemo(() => { const other = STEPS.map((v, i) => (i === bit >> 3 ? v ^ (0x80 >> (bit & 7)) : v)); return { a: aesRounds(AES_KEY, STEPS), b: aesRounds(AES_KEY, other) } }, [bit])
  const diff = a.map((s, i) => s.map((v, j) => v ^ b[i][j])), bits = diff.map((s) => s.reduce((n, v) => n + v.toString(2).replace(/0/g, '').length, 0))
  return (
    <Split cols="430px minmax(0, 1fr)" gap={44}>
      <Stack center gap={16}>
        <div className="grid grid-cols-4 gap-2 self-center">{Array.from({ length: 16 }, (_, k) => { const i = (k % 4) * 4 + (k >> 2), d = diff[r][i]; return <span key={k} className="grid h-20 w-20 place-items-center rounded-lg font-mono" style={{ fontSize: 22, background: d ? tone('blue') : 'var(--d-card)', color: d ? 'var(--d-bg)' : 'var(--d-mut)', fontWeight: d ? 700 : 400 }}>{b[r][i].toString(16).padStart(2, '0')}</span> })}</div>
        <Dim>The 16 bytes of AES after round {r}. Blue: different from the run without the flipped bit.</Dim>
      </Stack>
      <Stack center gap={18}>
        <Range label="After round" value={r} min={0} max={10} onChange={setR} />
        <Range label="Input bit that is flipped" value={bit} min={0} max={127} onChange={setBit} />
        <svg viewBox="0 0 620 170" className="w-full" role="img" aria-label="Changed bits after each round">{bits.map((v, i) => <g key={i} onClick={() => setR(i)} className="cursor-pointer"><rect x={i * 56} y={140 - v * 1.6} width={44} height={v * 1.6} rx={4} fill={i === r ? tone('blue') : tint('blue', 40)} /><Txt x={i * 56 + 22} y={160} size={15} c="var(--d-mut)">{i}</Txt><Txt x={i * 56 + 22} y={v > 30 ? 130 : 133 - v * 1.6} size={15}>{v}</Txt></g>)}<line x1={0} x2={610} y1={140 - 64 * 1.6} y2={140 - 64 * 1.6} stroke={tone('gold')} strokeDasharray="5 5" /></svg>
        <Dim>Changed bits after each round. Gold line: 64 of 128, what chance would give.</Dim>
        <Key>One bit reaches one column after round 1 and all 16 bytes after round 2. The other rounds are the safety margin.</Key>
      </Stack>
    </Split>
  )
}
const RoundSteps = () => <Table size={21} pad={14} cols="19% 29% 26% 26%" head={['Step', 'What it does', 'Without it', 'In hardware']} rows={[
  ['SubBytes', <>Inverse in GF({pow2(8)}), then an affine map. The only non-linear step</>, 'All of AES is one system of linear equations', 'The large part: about 115 logic gates, 200 to 250 GE, for each S-box'],
  ['ShiftRows', 'Moves rows sideways', 'Four separate ciphers, one for each column', 'Only wires'],
  ['MixColumns', 'Mixes the 4 bytes of a column', 'Each byte stays alone', 'XOR gates'],
  ['AddRoundKey', 'XOR with the round key', 'Everybody can compute it', '128 XOR gates'],
]} />
const PW = 48, PH = 30
const chip = Array.from({ length: PW * PH }, (_, i) => { const x = i % PW, y = Math.floor(i / PW); if (x >= 12 && x < 36 && y >= 6 && y < 24) return x >= 19 && x < 29 && y >= 11 && y < 19 ? 3 : 2; if ((y === 3 || y === 4 || y === 5 || y === 24 || y === 25 || y === 26) && x >= 13 && x < 35 && x % 4 < 2) return 1; if (((x >= 9 && x < 12) || (x >= 36 && x < 39)) && y >= 7 && y < 23 && y % 4 < 2) return 1; return 0 })
const keyPic = Array.from({ length: PW * PH }, (_, i) => { const x = i % PW, y = Math.floor(i / PW), d = Math.hypot(x - 13, y - 15); return (d < 9 && d > 4) || (x >= 21 && x < 43 && y >= 13 && y < 17) || (x >= 34 && x < 38 && y >= 17 && y < 22) || (x >= 40 && x < 43 && y >= 17 && y < 21) ? 3 : 0 })
/** A picture from numbers: each different value modulo 8 gets its own shade. */
function Pixels({ v, label, t = 'blue' }: { v: number[]; label: string; t?: Tone }) {
  return <figure className="min-w-0"><svg viewBox={`0 0 ${PW} ${PH}`} className="w-full rounded-lg" style={{ background: 'var(--d-card)' }} role="img" aria-label={label} shapeRendering="crispEdges">{Array.from({ length: 7 }, (_, s) => <path key={s} d={v.map((q, i) => (q % 8 === s + 1 ? `M${i % PW} ${Math.floor(i / PW)}h1v1h-1z` : '')).join('')} fill={tone(t)} opacity={0.2 + 0.13 * s} />)}</svg><figcaption className="mt-2 text-center" style={{ fontSize: 17 }}>{label}</figcaption></figure>
}
const Penguin = () => {
  const plain = chip.map((v) => v * 2), e = useMemo(() => ecb(chip), []), c = useMemo(() => ctr(chip, 1), [])
  return <Stack center gap={24}><div className="grid grid-cols-3 gap-6"><Pixels v={plain} label="The picture" /><Pixels v={e} label="AES in ECB mode" t="red" /><Pixels v={c} label="AES in CTR mode" t="green" /></div><Split gap={24} style={{ height: 'auto' }}><div className="rounded-xl px-5 py-3" style={{ background: tint('red', 14), fontSize: 19, lineHeight: 1.4 }}><b>ECB:</b> equal blocks give equal ciphertext. The key is strong and the outline is still there.</div><div className="rounded-xl px-5 py-3" style={{ background: tint('green', 14), fontSize: 19, lineHeight: 1.4 }}><b>CTR:</b> each block gets another mask from a counter. Equal blocks look different.</div></Split><Dim>Real AES-128 in your browser. One square stands for one block of 16 bytes and shows the first ciphertext byte as a shade.</Dim></Stack>
}
const Modes = () => <Table size={18} pad={8} cols="13% 15% 16% 21% 35%" head={['Mode', 'Hides repeats', 'Notices change', 'Parallel', 'Breaks when…']} rows={[
  ['ECB', <T t="red">No</T>, <T t="red">No</T>, 'Yes', 'always, as soon as data repeat'], ['CBC', 'Yes', <T t="red">No</T>, 'Only decryption', 'the IV can be predicted, or errors in the padding are visible'], ['CTR', 'Yes', <T t="red">No</T>, 'Yes', 'a counter block is used twice'], ['GCM', 'Yes', <T t="green">Yes</T>, 'Yes', 'a nonce is used twice, or the tag is cut short'], ['XTS', 'By position', <T t="red">No</T>, 'Yes', 'you need integrity. The same data at the same place look the same'], ['GCM-SIV', 'Yes', <T t="green">Yes</T>, 'Yes, two passes', 'a repeated nonce shows only that two messages are equal'],
]} />
function TwoTime() {
  const [same, set] = useState(true)
  const c1 = useMemo(() => ctr(chip.map((v) => v * 2), 1), []), c2 = useMemo(() => ctr(keyPic.map((v) => v * 2), same ? 1 : 2), [same]), x = c1.map((v, i) => v ^ c2[i])
  return (
    <Stack center gap={20}>
      <div className="flex gap-3"><Btn on={same} t="red" onClick={() => set(true)}>The same nonce twice</Btn><Btn on={!same} t="green" onClick={() => set(false)}>A new nonce</Btn></div>
      <div className="grid grid-cols-3 gap-6"><Pixels v={c1} label="Ciphertext 1" t="mut" /><Pixels v={c2} label="Ciphertext 2" t="mut" /><Pixels v={x} label="Ciphertext 1 ⊕ ciphertext 2" t={same ? 'red' : 'green'} /></div>
      <Split gap={24} style={{ height: 'auto' }}><Stack center><Eq size={25}><V>C</V><sub>1</sub> ⊕ <V>C</V><sub>2</sub> = <V>P</V><sub>1</sub> ⊕ <V>P</V><sub>2</sub> <span style={{ marginLeft: 14, color: 'var(--d-mut)' }}>if the masks are equal</span></Eq></Stack><Key>{same ? 'The masks cancel. Both pictures appear, and nobody touched the key.' : 'Two different masks: the result is noise.'}</Key></Split>
    </Stack>
  )
}
const Gcm = () => <Chain items={[
  { name: 'Nonce', note: '96 bits, unique', t: 'gold', facts: [['Job', 'Makes the masks of this message new'], ['Rule', 'Never twice under the same key'], ['Who watches', 'A counter that survives a power cut, or a good generator']] },
  { name: 'CTR', note: 'secrecy', t: 'blue', facts: [['Job', 'AES of nonce and counter gives a mask, XOR hides the data'], ['Hardware', 'Only the forward direction of AES'], ['Weakness', 'Alone, each bit can be flipped']] },
  { name: 'GHASH', note: 'a polynomial', t: 'violet', facts: [['Job', 'Ciphertext blocks are coefficients, evaluated at a secret H'], ['Hardware', <>A multiplier in GF({pow2(128)})</>], ['Weakness', 'Linear, so H must stay secret']] },
  { name: 'Tag', note: 'integrity', t: 'green', facts: [['Job', 'GHASH result XOR one more AES mask'], ['Rule', 'Check it before you release a single byte'], ['Length', 'Keep all 128 bits']] },
  { name: 'Nonce twice', note: 'both are lost', t: 'red', facts: [['Secrecy', 'The masks of two messages cancel'], ['Integrity', 'Two tags cancel too, and leave an equation for H'], ['Result', 'With H the attacker forges messages under this key']] },
]} start={4} />
function NonceLife() {
  const [k, set] = useState(0), rate = 10 ** k
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={32}>
      <Plot w={740} h={480} x={[20, 50]} y={[-60, 0]} xt={[20, 25, 32, 40, 48]} yt={[-60, -45, -33, -15, 0]} fx={(v) => `2${[...String(v)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}`} fy={(v) => (v ? `2⁻${[...String(-v)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}` : '1')} xl="messages under one key" yl="chance that a random 96-bit nonce repeats">{(X, Y) => <>
        <path d={curve((q) => Math.max(-60, Math.log2(collision(q, 96))), 20, 50, X, Y)} fill="none" stroke={tone('blue')} strokeWidth={4} /><line x1={X(32)} x2={X(32)} y1={Y(-60)} y2={Y(0)} stroke={tone('gold')} strokeWidth={2.5} strokeDasharray="6 5" /><circle cx={X(32)} cy={Y(-33)} r={8} fill={tone('gold')} /><Txt x={X(32) + 14} y={Y(-6)} a="start" c={tone('gold')} b>limit of NIST</Txt></>}</Plot>
      <Stack center gap={20}>
        <Range label="Messages each second" value={k} min={0} max={6} onChange={set} show={rate.toLocaleString('en')} />
        <Num label={<>Time until {pow2(32)} messages</>} value={humanTime(2 ** 32 / rate)} t={rate > 1e4 ? 'red' : 'green'} sub="then change the key" />
        <Points size={18} items={[<><b>Counter:</b> safe if it never goes back.</>, <><b>Random:</b> safe up to {pow2(32)}, if the generator is good right after reset.</>, <><b>Neither is sure:</b> use GCM-SIV.</>]} />
        <Key>Write the nonce rule next to the key: who makes it, where it is stored, what happens at power loss.</Key>
      </Stack>
    </Split>
  )
}
const AesHw = () => <Table size={21} pad={14} cols="20% 16% 20% 22% 22%" head={['Architecture', 'S-boxes', 'Cycles for a block', 'Used in', 'Side channel']} rows={[
  ['Byte by byte', '1', '160 to 230', 'RFID, small sensors', <T t="red">One byte at a time, clean signal</T>], ['One column', '4 + 4 for the key', '44 to 54', 'Microcontrollers', 'Three other bytes as noise'], ['Full round', '16 + 4', '11', 'Engines in an SoC', '15 other bytes as noise'], ['Pipeline', '160 and more', '1 result each cycle', 'Networks, memory', 'Most noise, largest area'],
]} />

/* ---------------------------------------------------------------- 2.2 */
function Avalanche() {
  const base = 'open the door', [flip, set] = useState(1), [last, setLast] = useState(4)
  const msg = bytes(base).map((v, i) => (i === last ? v ^ flip : v)), a = wordBits(sha256(bytes(base))), b = wordBits(sha256(msg)), n = a.filter((v, i) => v !== b[i]).length, code = bytes(base)[last] ^ flip
  const show = (c: number) => (c >= 33 && c < 127 ? String.fromCharCode(c) : '·')
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={14}><div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(32, minmax(0, 1fr))' }}>{b.map((v, i) => <span key={i} className="grid place-items-center rounded font-mono" style={{ height: 38, fontSize: 15, background: v !== a[i] ? tone('red') : 'var(--d-card)', color: v !== a[i] ? 'var(--d-bg)' : 'var(--d-mut)' }}>{v}</span>)}</div><Dim>All 256 bits of the SHA-256 digest. Red: different from the digest of the original message.</Dim></Stack>
      <Stack center gap={18}>
        <div className="font-mono" style={{ fontSize: 26 }}>{msg.map((c, i) => <button key={i} onClick={() => { setLast(i); set(0) }} aria-label={`Character ${i + 1}`} className="rounded px-0.5" style={{ background: i === last ? tint('gold', 40) : undefined }}>{c === 32 ? '\u00a0' : show(c)}</button>)}</div>
        <Dim>Click a character, then one of its 8 bits.</Dim>
        <div className="flex gap-1.5">{Array.from({ length: 8 }, (_, i) => { const m = 0x80 >> i; return <button key={i} onClick={() => set(flip ^ m)} aria-label={`Bit ${7 - i}`} className="grid h-12 w-11 place-items-center rounded-lg border font-mono font-bold" style={{ fontSize: 20, borderColor: flip & m ? tone('red') : 'var(--d-line)', background: flip & m ? tint('red', 28) : 'var(--d-card)' }}>{code & m ? 1 : 0}</button> })}</div>
        <Num label="Changed bits of the digest" value={`${n} of 256`} t={n ? 'red' : 'green'} sub={n ? `${((n / 256) * 100).toFixed(0)} %. Chance would give 50 %` : 'Nothing is flipped yet'} />
        <Key>One bit in, about half of all bits out. A small change leaves no small trace.</Key>
      </Stack>
    </Split>
  )
}
function Birthday() {
  const [n, setN] = useState(64), [q, setQ] = useState(30)
  const p = collision(q, n)
  return (
    <Split cols="minmax(0, 1fr) 410px" gap={32}>
      <Plot w={730} h={480} x={[0, 1]} y={[0, 1]} xt={[0, 0.25, 0.5, 0.75, 1]} yt={[0, 0.25, 0.5, 0.75, 1]} fx={(v) => (v ? (v === 0.5 ? 'n/2' : v === 1 ? 'n' : v === 0.25 ? 'n/4' : '3n/4') : '0')} fy={(v) => `${v * 100} %`} xl="tries, as a power of two" yl="chance of success">{(X, Y) => <>
        <path d={curve((v) => collision(v * n, n), 0, 1, X, Y, false, 400)} fill="none" stroke={tone('red')} strokeWidth={4} /><path d={curve((v) => -Math.expm1(-(2 ** (v * n - n))), 0, 1, X, Y, false, 400)} fill="none" stroke={tone('blue')} strokeWidth={4} /><Txt x={X(0.54)} y={Y(0.55)} a="start" c={tone('red')} b>any two agree</Txt><Txt x={X(0.94)} y={Y(0.3)} a="end" c={tone('blue')} b>this digest</Txt><circle cx={X(Math.min(1, q / n))} cy={Y(p)} r={8} fill={tone('red')} /></>}</Plot>
      <Stack center gap={16}>
        <div className="flex gap-2">{[64, 128, 160, 256].map((v) => <Btn key={v} on={v === n} onClick={() => { setN(v); setQ(Math.round(v / 2) - 2) }}>{v}</Btn>)}<Dim>bits</Dim></div>
        <Range label="Tries" value={q} min={8} max={n} onChange={setQ} show={pow2(q)} />
        <Num label="Chance of a collision" value={p > 0.995 ? '> 99 %' : p > 0.001 ? `${(p * 100).toPrecision(2)} %` : pow2(`−${Math.round(-Math.log2(p))}`)} t="red" />
        <P size={18}><b>You wrote the file yourself:</b> second preimage counts, {pow2(n)}.<br /><b>Somebody else gives you a file to sign:</b> collision counts, {pow2(n / 2)}. They can prepare two versions.</P>
        <Key>For collisions, only half of the bits count. SHA-1 with its 160 bits fell even earlier, in 2017.</Key>
      </Stack>
    </Split>
  )
}
const SECRET = 'k7#Qz!9pLw2@xV5e', ORDER = 'pay=100&to=omar', EXTRA = '&to=mallory'
const ext = (() => { const first = [...bytes(SECRET), ...bytes(ORDER)], tag = sha256(first), pad = shaPad(first.length), forged = sha256(bytes(EXTRA), tag, first.length + pad.length); return { tag, forged, real: sha256([...first, ...pad, ...bytes(EXTRA)]), pad: pad.length } })()
const LengthExt = () => <Steps cols="400px minmax(0, 1fr)" steps={[
  ['The server makes a tag', 'It hashes the secret, then the message. This looks reasonable.'],
  ['The attacker sees tag and message', 'The digest is the whole inner state of SHA-256 after the last block.'],
  ['They load the state and go on', 'They add more text, without the secret. They only guess its length.'],
  ['The server checks', 'It computes the same value. The forged order is accepted.'],
  ['HMAC closes the door', 'A second hash with the key hides the inner state.'],
]} view={(i) => { const box = (n: string, v: string, t: Tone) => <div className="rounded-xl px-5 py-3" style={{ background: tint(t, 15) }}><Dim>{n}</Dim><div className="truncate font-mono" style={{ fontSize: 19 }}>{v}</div></div>; return (
  <Stack center gap={13}>
    {i < 4 ? <>
      {box('tag = SHA-256(secret | message)', hex(ext.tag).slice(0, 48) + '…', 'blue')}{box('message', ORDER, 'mut')}
      {i >= 2 && <>{box('new message', `${ORDER} [${ext.pad} padding bytes] ${EXTRA}`, 'red')}{box('new tag, computed without the secret', hex(ext.forged).slice(0, 48) + '…', 'red')}</>}
      {i >= 3 && box('what the server computes with the secret', hex(ext.real).slice(0, 48) + '…', hex(ext.real) === hex(ext.forged) ? 'gold' : 'green')}
    </> : <>{box('forged tag = tag of the server, so SHA-256(secret | message) is broken', hex(ext.forged).slice(0, 48) + '…', 'red')}<Code size={20}>{'HMAC(K, m) =\n  H( (K ⊕ opad) | H( (K ⊕ ipad) | m ) )'}</Code><Points size={19} items={['The attacker sees only the outer digest.', 'SHA-3 does not have the problem: the digest shows only a part of its state.', 'SHA-384 and SHA-512/256 do not have it either, because they are cut.']} /></>}
  </Stack>) }} />
function Datapath() {
  const [n, set] = useState(7), lv = csaLevels(n), names = ['h', 'Σ1(e)', 'Ch(e,f,g)', 'K', 'W', 'Σ0(a)', 'Maj(a,b,c)'], ops = n === 7 ? names : ['h', 'Σ1(e)', 'Ch(e,f,g)', 'K + W', 'Σ0(a)', 'Maj(a,b,c)']
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={32}>
      <svg viewBox="0 0 740 470" className="w-full self-center" role="img" aria-label="Carry-save tree for the new a">
        {ops.map((o, i) => { const x = 370 + (i - (n - 1) / 2) * 104; return <g key={o}><rect x={x - 49} y={6} width={98} height={42} rx={8} fill={tint(o === 'K + W' ? 'green' : 'blue', 24)} /><Txt x={x} y={33} size={17} b>{o}</Txt><line x1={x} x2={x} y1={48} y2={74} stroke="var(--d-mut)" strokeWidth={2} /></g> })}
        {lv.slice(0, -1).map((v, i) => <g key={i}><rect x={370 - v * 48} y={74 + i * 68} width={v * 96} height={42} rx={8} fill={tint('violet', 26)} stroke={tone('violet')} /><Txt x={370} y={101 + i * 68} size={17} b>3:2 adders, {v} → {lv[i + 1]}</Txt>{Array.from({ length: lv[i + 1] }, (_, k) => { const x = 370 + (k - (lv[i + 1] - 1) / 2) * 60; return <line key={k} x1={x} x2={x} y1={116 + i * 68} y2={142 + i * 68} stroke="var(--d-mut)" strokeWidth={2} /> })}</g>)}
        <rect x={250} y={74 + (lv.length - 1) * 68} width={240} height={52} rx={8} fill={tint('red', 26)} stroke={tone('red')} /><Txt x={370} y={106 + (lv.length - 1) * 68} size={18} b>32-bit carry adder</Txt><Txt x={370} y={154 + (lv.length - 1) * 68} size={18} c={tone('gold')} b>new a, in each of 64 rounds</Txt>
      </svg>
      <Stack center gap={20}>
        <div className="flex gap-3"><Btn on={n === 7} onClick={() => set(7)}>Direct</Btn><Btn on={n === 6} t="green" onClick={() => set(6)}>Add K + W a cycle earlier</Btn></div>
        <div className="grid grid-cols-2 gap-4"><Num label="Values to add" value={n} t="blue" /><Num label="Levels of 3:2 adders" value={lv.length - 1} t="violet" /></div>
        <Points size={18} items={['Six normal adders in a row would carry six times.', 'A 3:2 adder has no carry chain: it turns three numbers into two.', 'Only one real carry chain remains, at the end.']} />
        <Key>One block takes 64 cycles and one or two more. HMAC of a short message needs four blocks, about 260 cycles.</Key>
      </Stack>
    </Split>
  )
}
const HashTypes = () => <Table size={18} cols="22% 26% 26% 26%" head={['', 'SHA-256', 'SHA-3-256', 'Ascon-Hash256']} rows={[
  ['Construction', 'Merkle–Damgård: the digest is the state', 'Sponge: most of the state stays hidden', 'Sponge'], ['State', '256 bits', '1600 bits', '320 bits'], ['Operations', 'Addition, XOR, AND, rotation', 'XOR, AND, NOT, rotation', 'XOR, AND, NOT, rotation'], ['Can be extended', <T t="red">Yes, so use HMAC</T>, 'No', 'No'], ['Masking', <T t="red">Expensive: two kinds of mask</T>, 'Cheaper, only Boolean masks', 'Cheapest, 5-bit S-box'], ['Good for', 'Compatibility, processors with instructions for it', 'Protected hardware, post-quantum', 'Small devices'],
]} />
function Merkle() {
  const [leaf, set] = useState(5), X = (l: number, i: number) => (i + 0.5) * (720 / (8 >> l)), Y = (l: number) => 380 - l * 112
  const path = [0, 1, 2, 3].map((l) => leaf >> l), sib = [0, 1, 2].map((l) => (leaf >> l) ^ 1)
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={32}>
      <svg viewBox="0 0 720 440" className="w-full self-center" role="img" aria-label={`Hash tree, proof for leaf ${leaf}`}>
        {[0, 1, 2, 3].map((l) => Array.from({ length: 8 >> l }, (_, i) => { const on = path[l] === i, s = l < 3 && sib[l] === i; return <g key={`${l}.${i}`} onClick={() => l === 0 && set(i)} className={l === 0 ? 'cursor-pointer' : undefined}>{l < 3 && <line x1={X(l, i)} y1={Y(l)} x2={X(l + 1, i >> 1)} y2={Y(l + 1) + 44} stroke={on ? tone('gold') : 'var(--d-line)'} strokeWidth={on ? 4 : 2} />}<rect x={X(l, i) - 36} y={Y(l)} width={72} height={44} rx={9} fill={on ? tint('gold', 35) : s ? tone('blue') : 'var(--d-card)'} stroke={on ? tone('gold') : 'var(--d-line)'} /><Txt x={X(l, i)} y={Y(l) + 28} size={17} c={s ? 'var(--d-bg)' : 'var(--d-text)'} b>{l === 3 ? 'root' : l ? `h${l}.${i}` : `leaf ${i}`}</Txt></g> }))}
      </svg>
      <Stack center gap={20}><P>Click a leaf. <T t="blue">Blue</T> values are sent as a proof, <T t="gold">gold</T> ones are computed by the checker.</P><div className="grid grid-cols-2 gap-4"><Num label="Proof for 8 leaves" value="3 hashes" t="blue" /><Num label="For a million leaves" value="20 hashes" t="blue" sub="640 bytes" /></div><Points size={18} items={['Memory integrity: the root stays on the chip.', 'Certificate logs, blockchains, signed updates in parts.', 'Mark leaves and inner nodes differently. Otherwise a node can pass as a leaf.']} /><Key>One value of 32 bytes in safe storage protects any amount of data outside.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 2.3 */
function Dh() {
  const [a, setA] = useState(6), [b, setB] = useState(15), p = 23, g = 5, A = powmod(g, a, p), B = powmod(g, b, p), s = powmod(B, a, p), tries = Array.from({ length: 22 }, (_, i) => i + 1)
  return (
    <Stack center gap={20}>
      <div className="grid gap-5" style={{ gridTemplateColumns: '1fr 1.1fr 1fr' }}>
        <div className="rounded-2xl px-6 py-5" style={{ background: tint('blue', 13) }}><h3 className="font-display font-bold" style={{ fontSize: 24, color: tone('blue') }}>Alice</h3><div className="mt-3"><Range label="Secret a" value={a} min={1} max={22} onChange={setA} /></div><div className="mt-3"><Eq size={21}><V>A</V> = 5<sup>{a}</sup> mod 23 = <b>{A}</b></Eq><Eq size={21}>{B}<sup>{a}</sup> mod 23 = <b style={{ color: tone('gold') }}>{s}</b></Eq></div></div>
        <div className="rounded-2xl px-6 py-5" style={{ background: tint('red', 11) }}><h3 className="font-display font-bold" style={{ fontSize: 24, color: tone('red') }}>Eve hears everything</h3><p className="mt-3" style={{ fontSize: 18, lineHeight: 1.45 }}>p = 23, g = 5, A = {A}, B = {B}</p><div className="mt-3 grid grid-cols-11 gap-1">{tries.map((x) => <span key={x} className="grid h-9 place-items-center rounded font-mono" style={{ fontSize: 15, background: x === a ? tone('red') : 'var(--d-card)', color: x === a ? 'var(--d-bg)' : 'var(--d-mut)' }}>{x}</span>)}</div><p className="mt-3" style={{ fontSize: 17, lineHeight: 1.4 }}>She tries all x until 5<sup>x</sup> = {A}. With 22 numbers this is easy.</p></div>
        <div className="rounded-2xl px-6 py-5" style={{ background: tint('green', 13) }}><h3 className="font-display font-bold" style={{ fontSize: 24, color: tone('green') }}>Bob</h3><div className="mt-3"><Range label="Secret b" value={b} min={1} max={22} onChange={setB} /></div><div className="mt-3"><Eq size={21}><V>B</V> = 5<sup>{b}</sup> mod 23 = <b>{B}</b></Eq><Eq size={21}>{A}<sup>{b}</sup> mod 23 = <b style={{ color: tone('gold') }}>{powmod(A, b, p)}</b></Eq></div></div>
      </div>
      <Split gap={24} style={{ height: 'auto' }}><Key>Both get {s}, because (5<sup>a</sup>)<sup>b</sup> = (5<sup>b</sup>)<sup>a</sup>. The secret itself was never sent.</Key><Key>Real groups: a prime of 2048 bits or more, or a curve of about 256 bits. Then trying all is hopeless.</Key></Split>
    </Stack>
  )
}
function Middle() {
  const [sig, set] = useState(false)
  const msgs: Msg[] = sig ? [[0, 1, 'A', 'blue'], [1, 2, 'M, instead of A', 'red'], [2, 1, 'B + signature over (M, B)', 'green'], [1, 0, 'passes it on, cannot sign for Bob', 'red'], [0, 0, 'I sent A, not M: stop', 'green']] : [[0, 1, 'A', 'blue'], [1, 2, 'M, instead of A', 'red'], [2, 1, 'B', 'green'], [1, 0, 'M, instead of B', 'red'], [1, 1, 'one key with each of them', 'red']]
  return <Split cols="minmax(0, 1fr) 390px" gap={36}><Stack center gap={16}><div className="flex gap-3"><Btn on={!sig} t="red" onClick={() => set(false)}>Only Diffie–Hellman</Btn><Btn on={sig} t="green" onClick={() => set(true)}>With a signature</Btn></div><Lanes actors={[['Alice', 'blue'], ['Mallory', 'red'], ['Bob', 'green']]} msgs={msgs} gap={64} /></Stack><Stack center gap={20}><P>{sig ? 'Bob signs what he saw. Mallory changed it and cannot sign the change.' : 'Both have a perfectly secret channel, to Mallory.'}</P><Points size={19} items={[<><b>Diffie–Hellman</b> makes a secret.</>, <><b>A signature</b> gives it an owner.</>, <><b>A certificate</b> gives the owner a name.</>]} /><Key>A protocol without one of the three has a hole of exactly this shape.</Key></Stack></Split>
}
function RsaSign() {
  const [m1, a] = useState(2), [m2, b] = useState(3), n = 3233, d = 413, e = 17, s1 = powmod(m1, d, n), s2 = powmod(m2, d, n), s = (s1 * s2) % n
  return (
    <Split gap={44}>
      <Stack center gap={16}><P><b>Keys small enough to check by hand</b></P><Eq size={23}><V>n</V> = 61 · 53 = 3233</Eq><Eq size={23}><V>e</V> = 17, <V>d</V> = 413</Eq><Eq size={23}>sign: <V>s</V> = <V>m</V><sup>413</sup> mod 3233</Eq><Eq size={23}>check: <V>s</V><sup>17</sup> mod 3233 = <V>m</V></Eq><Dim>Works because 17 · 413 = 7021 = 9 · 780 + 1, and 780 is the least common multiple of 60 and 52.</Dim><Points size={18} items={['Padding (PSS) destroys the structure on the right.', 'It is a part of the security, not decoration.', 'Check a signature with a tested library, never with one power.']} /></Stack>
      <Stack center gap={16}>
        <P><b>Mallory signs without the key</b></P>
        <div className="grid grid-cols-2 gap-6"><Range label="Signed message 1" value={m1} min={2} max={40} onChange={a} /><Range label="Signed message 2" value={m2} min={2} max={40} onChange={b} /></div>
        <div className="grid grid-cols-2 gap-6"><Num label={`Signature of ${m1}`} value={s1} t="blue" /><Num label={`Signature of ${m2}`} value={s2} t="blue" /></div>
        <div className="rounded-2xl px-6 py-5" style={{ background: tint('red', 14) }}><Eq size={22}>{s1} · {s2} mod 3233 = <b style={{ color: tone('red') }}>{s}</b></Eq><Eq size={22}>check: {s}<sup>17</sup> mod 3233 = <b style={{ color: tone('red') }}>{powmod(s, e, n)}</b> = {m1} · {m2}</Eq></div>
        <Key>The product of two signatures is the signature of the product. A valid signature on {m1 * m2}, and nobody signed it.</Key>
      </Stack>
    </Split>
  )
}
const FAULTS: [string, string, string][] = [
  ['Nothing', 'none', 'The chain is good.'], ['Expired', 'date', 'The device certificate ended last month.'], ['Other name', 'name', 'A valid certificate, for somebody else.'], ['A customer as CA', 'CA flag', 'An ordinary certificate signs another one. All signatures are right.'], ['Withdrawn', 'revocation', 'The key was stolen and the certificate was called back.'], ['Changed content', 'signature', 'One bit of the public key is different.'],
]
function CertChain() {
  const [f, set] = useState(3), [full, setFull] = useState(false), what = FAULTS[f][1], bad = what !== 'none', found = bad && (full || what === 'signature')
  const checks = ['signature', 'date', 'name', 'CA flag', 'revocation']
  return (
    <Split cols="minmax(0, 1fr) 430px" gap={36}>
      <Stack center gap={20}>
        <div className="flex items-center gap-3">{([['Root', 'offline, in an HSM', 'gold'], ['Product line', 'signs devices', 'blue'], ['Device', 'key made in the chip', 'green']] as [string, string, Tone][]).map(([n, w, t], i) => <div key={n} className="contents">{i > 0 && <span style={{ fontSize: 17, color: 'var(--d-mut)' }}>signs</span>}<div className="min-w-0 flex-1 rounded-xl border-2 px-3 py-5 text-center" style={{ borderColor: tone(t), background: tint(t, 16) }}><b className="block" style={{ fontSize: 20 }}>{n}</b><span style={{ fontSize: 15, color: 'var(--d-mut)' }}>{w}</span></div></div>)}</div>
        <Dim>What is wrong with this chain?</Dim><div className="grid grid-cols-3 gap-3">{FAULTS.map(([n], i) => <Btn key={n} on={i === f} t="red" onClick={() => set(i)}>{n}</Btn>)}</div><P>{FAULTS[f][2]}</P>
      </Stack>
      <Stack center gap={16}>
        <div className="flex gap-3"><Btn on={!full} t="red" onClick={() => setFull(false)}>Only signatures</Btn><Btn on={full} t="green" onClick={() => setFull(true)}>All five checks</Btn></div>
        <div className="flex flex-col gap-2">{checks.map((c, i) => { const run = full || i === 0, hit = run && c === what; return <div key={c} className="flex justify-between rounded-lg px-5 py-3" style={{ fontSize: 19, background: hit ? tint('red', 26) : run ? tint('green', 16) : 'var(--d-card)', opacity: run ? 1 : 0.55 }}><b>{c}</b><span>{!run ? 'not checked' : hit ? 'fails' : 'fits'}</span></div> })}</div>
        <Num label="Result" value={!bad ? 'Accepted' : found ? 'Refused' : 'Accepted by mistake'} t={!bad || found ? 'green' : 'red'} />
      </Stack>
    </Split>
  )
}
const Mistakes = () => <Table size={18} pad={9} cols="26% 38% 36%" head={['Mistake', 'What happened', 'Rule']} rows={[
  ['Exchange without identity', 'A secure channel to an unknown person', 'Sign the whole exchange'],
  ['Received point not checked', 'Points of small order give the private key piece by piece', 'Check the point, or use X25519'],
  ['ECDSA nonce used twice', 'Two signatures give the private key with school algebra', 'RFC 6979, plus fresh randomness against faults'],
  ['Zero accepted as signature', 'Java, 2022: r = s = 0 was valid for each message', 'Check the range before the mathematics'],
  ['Time depends on the key', 'The scalar is read from the duration or from a power trace', 'Same steps for each bit, blinded values'],
  ['CA flag ignored', 'Each customer of the CA could issue certificates', 'Check all five points of a chain'],
]} />

/* ---------------------------------------------------------------- 2.4 */
function Surprise() {
  const [p, set] = useState(0.5), e = byteEntropy(p)
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={32}>
      <Plot w={740} h={480} x={[0, 1]} y={[0, 8.4]} xt={[0, 0.25, 0.5, 0.75, 1]} yt={[0, 2, 4, 6, 8]} fx={(v) => `${v * 100} %`} xl="how often the byte is zero" yl="bits of entropy in one byte">{(X, Y) => <>
        <path d={curve((v) => byteEntropy(v).shannon, 1 / 256, 1, X, Y, false, 300)} fill="none" stroke={tone('blue')} strokeWidth={4} /><path d={curve((v) => byteEntropy(v).min, 1 / 256, 1, X, Y, false, 300)} fill="none" stroke={tone('red')} strokeWidth={4} /><line x1={X(p)} x2={X(p)} y1={Y(0)} y2={Y(8.2)} stroke="var(--d-text)" strokeDasharray="5 5" /><circle cx={X(p)} cy={Y(e.shannon)} r={7} fill={tone('blue')} /><circle cx={X(p)} cy={Y(e.min)} r={7} fill={tone('red')} /><Txt x={X(0.53)} y={Y(6)} a="start" c={tone('blue')} b>Shannon: the average</Txt><Txt x={X(0.17)} y={Y(3.2)} a="start" c={tone('red')} b>min-entropy: best guess</Txt></>}</Plot>
      <Stack center gap={20}>
        <Range label="The byte is zero in" value={p} min={0.01} max={0.99} step={0.01} onChange={set} show={`${Math.round(p * 100)} % of cases`} />
        <div className="grid grid-cols-2 gap-4"><Num label="Shannon" value={`${e.shannon.toFixed(2)} bits`} t="blue" /><Num label="Min-entropy" value={`${e.min.toFixed(2)} bits`} t="red" /></div>
        <Eq><V>H</V><sub>min</sub> = −log<sub>2</sub> <V>p</V><sub>max</sub></Eq>
        <P size={18}>An attacker does not guess the average. They say “zero” first.</P><Key>For keys, only min-entropy counts.</Key>
      </Stack>
    </Split>
  )
}
const Sources = () => <Table size={21} pad={14} cols="32% 20% 20% 28%" head={['Source', 'Looks like', 'Min-entropy', 'Why']} rows={[
  ['Fair coin, 128 times', '128 bits', <T t="green">128 bits</T>, 'Nothing is known before'], ['Start time in seconds, day known', '32 bits', <T t="red">16.4 bits</T>, 'A day has 86,400 seconds'], ['16-bit seed, hashed to a key', '256 bits', <T t="red">16 bits</T>, 'Only 65,536 results exist'], ['LFSR with 64 bits', 'An endless stream', <T t="gold">64 bits in total</T>, 'The first 64 bits give the rest'], ['AES-CTR with key zero', 'Passes all tests', <T t="red">0 bits</T>, 'Everybody can compute it'],
]} />
const MODS: [string, number, number][] = [['Camera', 61, 53], ['Router', 61, 71], ['Printer', 67, 73]]
function SharedPrime() {
  const [i, set] = useState(0), pairs = [[0, 1], [0, 2], [1, 2]], [x, y] = pairs[i], n1 = MODS[x][1] * MODS[x][2], n2 = MODS[y][1] * MODS[y][2], g = gcd(n1, n2)
  const rows: string[] = []; for (let a = n2, b = n1; b; [a, b] = [b, a % b]) rows.push(`${a} mod ${b} = ${a % b}`)
  return (
    <Split cols="minmax(0, 1fr) 440px" gap={40}>
      <Stack center gap={18}>
        <P>Three devices made an RSA key at their first start. Eve has only the public numbers.</P>
        <div className="grid grid-cols-3 gap-4">{MODS.map(([n, p, q], j) => <div key={n} className="rounded-xl px-4 py-5 text-center" style={{ background: tint(j === x || j === y ? 'blue' : 'mut', 18) }}><b style={{ fontSize: 20 }}>{n}</b><Eq size={26}><V>n</V> = {p * q}</Eq></div>)}</div>
        <div className="flex gap-3">{pairs.map(([a, b], j) => <Btn key={j} on={i === j} onClick={() => set(j)}>{MODS[a][0]} + {MODS[b][0]}</Btn>)}</div>
        <div className="grid grid-cols-2 gap-6"><Num label="Greatest common divisor" value={g} t={g > 1 ? 'red' : 'green'} sub={g > 1 ? 'A common prime. Both keys are open.' : 'No common prime. Eve learns nothing.'} />{g > 1 && <Num label="Both private primes" value={`${g} · ${n1 / g}`} t="red" sub={`and ${g} · ${n2 / g}`} />}</div>
      </Stack>
      <Stack center gap={16}><Dim>Euclid, 300 BC, needs a few lines</Dim><Code size={18}>{rows.join('\n')}</Code><Points size={18} items={['At first start there was no randomness yet, so two devices had the same state.', 'The first prime was equal, the second was not.', 'Repair: wait for the generator, and give each device its own secret at the factory.']} /><Key>Studies in 2012 found many devices on the internet with common primes.</Key></Stack>
    </Split>
  )
}
const Fresh = () => <Table size={20} pad={12} cols="25% 25% 25% 25%" head={['', 'Challenge', 'Counter', 'Timestamp']} rows={[
  ['Extra messages', 'One round trip', <T t="green">None</T>, <T t="green">None</T>], ['The sender needs', <T t="green">Nothing</T>, 'Storage that survives a power cut', 'A clock that can be trusted'], ['The receiver needs', 'Good random numbers', 'The last value of each device', 'A clock and a tolerance'], ['Time for a replay', 'None', 'None', <T t="red">The tolerance</T>], ['Usual failure', 'Predictable or used twice', 'Goes back after a reset', 'Attacker moves the clock'], ['Good for', 'Login, attestation', 'Sensors that mostly send', 'Large systems with a time service'],
]} />
function CounterFlash() {
  const [k, set] = useState(3), step = Math.round(10 ** k), [rate, setR] = useState(0), perSec = 10 ** -rate, life = (1e5 * step) / perSec
  const skip = 4, W = 700
  return (
    <Split cols="minmax(0, 1fr) 410px" gap={36}>
      <Stack center gap={18}>
        <svg viewBox={`0 0 ${W} 300`} className="w-full" role="img" aria-label="Counter reserved in steps">
          <Txt x={0} y={24} a="start" size={17} b>In flash: “all numbers below this limit may be used”</Txt>
          {[0, 1, 2].map((i) => <g key={i}><rect x={i * 235} y={42} width={225} height={52} rx={9} fill={tint('blue', 24)} stroke={tone('blue')} /><Txt x={i * 235 + 112} y={75} size={18} b>limit = {(step * (i + 1)).toLocaleString('en')}</Txt></g>)}
          <Txt x={0} y={138} a="start" size={17} b>Used numbers, from RAM</Txt>
          {Array.from({ length: 30 }, (_, i) => { const lost = i >= 20 - skip && i < 20; return <rect key={i} x={i * 23.5} y={156} width={19} height={40} rx={4} fill={lost ? 'transparent' : tone('green')} stroke={lost ? tone('red') : 'none'} strokeDasharray="4 3" /> })}
          <Txt x={18 * 23.5} y={226} c={tone('red')} size={17} b>power cut: the rest is skipped</Txt><Txt x={25 * 23.5} y={226} a="start" c={tone('green')} size={17} b>new start</Txt>
          <Txt x={0} y={276} a="start" size={17} c="var(--d-mut)">A number may be skipped. It must never come back.</Txt>
        </svg>
        <div className="grid grid-cols-2 gap-6"><Range label="Reserve in steps of" value={k} min={0} max={4} step={0.5} onChange={set} show={step.toLocaleString('en')} /><Range label="One message each" value={rate} min={0} max={3} onChange={setR} show={`${(10 ** rate).toLocaleString('en')} s`} /></div>
      </Stack>
      <Stack center gap={20}><div className="grid grid-cols-2 gap-4"><Num label="Flash lives for" value={life > 3.2e9 ? '> 100 years' : humanTime(life)} t={life < 3e8 ? 'red' : 'green'} sub="at 100,000 writes" /><Num label="Skipped at most" value={step.toLocaleString('en')} t="gold" sub="for each power cut" /></div><Points size={18} items={['Write the new limit first, read it back, then use a number.', 'Keep two places with a checksum. Overwrite the older one.', 'If neither is valid: stop. Never start again at zero.']} /><Key>Write after each message, and the flash dies in a day. Write rarely without a reserve, and a nonce repeats.</Key></Stack>
    </Split>
  )
}

const Quiz2 = () => <Cases cases={[
  { q: 'A memory encryption engine uses AES-CTR. The counter block is only the address, so that no counter has to be stored. What does somebody on the bus learn?', options: ['Nothing, because AES is a strong cipher', 'The XOR of two values written to the same address', 'The AES key, after enough traffic', 'Only the addresses, which are open anyway'], answer: 1, why: 'The mask depends only on the address, so it repeats with each write: C₁ ⊕ C₂ = P₁ ⊕ P₂. A version counter for each line is needed.' },
  { q: 'A supplier sends you a firmware file to sign. Your hash has 128 bits. Is that enough?', options: ['No, the supplier can prepare two files with one digest', 'Yes, 128 bits is the usual security level', 'Yes, if the signature key has 256 bits', 'No, because hashes need a secret key'], answer: 0, why: 'Somebody else controls the content, so collisions count: 2⁶⁴ work for 128 bits. Use 256 bits.' },
  { q: 'A tag comparison in hardware takes 32 bits each cycle and stops at the first difference. The tag has 256 bits. How many tries does a forgery need at most?', options: ['2²⁵⁶, since the tag is long enough', '2¹²⁸, by the birthday rule', '2³², since all words are tried at once', '2³⁵, since each word is found alone'], answer: 3, why: 'Eight words with 2³² tries each make 8 · 2³² = 2³⁵. Compare all words, decide only at the end.' },
  { q: 'A generator passes all statistical tests at its output. The designer calls it a secure source. What is missing?', options: ['Longer tests with more data', 'A second generator of the same kind', 'A physical model that says how much surprise is in a sample', 'A faster clock for the output'], answer: 2, why: 'AES-CTR with the key zero passes too. Tests find broken sources. Only a model of the noise can support “unpredictable”.' },
  { q: 'A sensor stores its nonce counter in flash. During a brown-out the write fails and the old value stays. It uses AES-GCM. How bad is it?', options: ['One message is lost, then all is normal', 'Two messages share a nonce: secrecy of both and the tag key are lost', 'Only the two messages can be read', 'Nothing happens, since the tag shows the error'], answer: 1, why: 'The masks cancel, and the two tags give an equation for the secret H. An attacker who controls the supply causes this on purpose.' },
]} />
const Sum2 = () => <Summary points={[
  <><b>The cipher rarely breaks. The rules around it do:</b> nonce, tag, order of checks.</>, <><b>Never the same nonce twice.</b> One repeat costs secrecy and integrity.</>, <><b>For collisions, half of the bits count.</b> Ask who controls the content.</>, <><b>Secret, owner, name:</b> key agreement, signature, certificate.</>, <><b>Entropy is what the attacker does not know.</b> No algorithm adds to it.</>, <><b>Freshness needs memory, a clock, or a question.</b> Choose one and protect it.</>,
]} formulas={[['Nonce used twice', <><V>C</V><sub>1</sub> ⊕ <V>C</V><sub>2</sub> = <V>P</V><sub>1</sub> ⊕ <V>P</V><sub>2</sub></>], ['Collision after q values', <><V>q</V><sup>2</sup> / 2<sup><V>n</V>+1</sup></>], ['Shared secret', <><V>g</V><sup><V>ab</V></sup> mod <V>p</V></>], ['RSA', <><V>s</V> = <V>m</V><sup><V>d</V></sup>, <V>m</V> = <V>s</V><sup><V>e</V></sup> mod <V>n</V></>], ['Proof in a hash tree', <>log<sub>2</sub> <V>n</V> hashes</>], ['Min-entropy', <>−log<sub>2</sub> <V>p</V><sub>max</sub></>]]} />

const refs: Deck['refs'] = {
  aes: { short: 'FIPS 197', text: 'NIST FIPS 197 (update 1). Advanced Encryption Standard. 2023.', url: 'https://doi.org/10.6028/NIST.FIPS.197-upd1' },
  gcm: { short: 'NIST SP 800-38D', text: 'NIST SP 800-38D. Galois/Counter Mode (GCM) and GMAC. 2007.', url: 'https://doi.org/10.6028/NIST.SP.800-38D' },
  canright: { short: 'Canright 2005', text: 'D. Canright. A Very Compact S-Box for AES. CHES 2005.', url: 'https://doi.org/10.1007/11545262_32' },
  ascon: { short: 'NIST SP 800-232', text: 'NIST SP 800-232. Ascon-Based Lightweight Cryptography Standards for Constrained Devices. 2025.', url: 'https://doi.org/10.6028/NIST.SP.800-232' },
  sha: { short: 'FIPS 180-4', text: 'NIST FIPS 180-4. Secure Hash Standard. 2015.', url: 'https://doi.org/10.6028/NIST.FIPS.180-4' },
  shattered: { short: 'Stevens et al. 2017', text: 'M. Stevens et al. The First Collision for Full SHA-1. CRYPTO 2017.', url: 'https://doi.org/10.1007/978-3-319-63688-7_19' },
  hmac: { short: 'Bellare et al. 1996', text: 'M. Bellare, R. Canetti, H. Krawczyk. Keying Hash Functions for Message Authentication. CRYPTO 1996.', url: 'https://doi.org/10.1007/3-540-68697-5_1' },
  hkdf: { short: 'Krawczyk 2010', text: 'H. Krawczyk. Cryptographic Extraction and Key Derivation: The HKDF Scheme. CRYPTO 2010.', url: 'https://doi.org/10.1007/978-3-642-14623-7_34' },
  merkle: { short: 'Merkle 1989', text: 'R. Merkle. A Certified Digital Signature. CRYPTO 1989.', url: 'https://doi.org/10.1007/0-387-34805-0_21' },
  dh: { short: 'Diffie and Hellman 1976', text: 'W. Diffie, M. Hellman. New Directions in Cryptography. IEEE Trans. Information Theory.', url: 'https://doi.org/10.1109/TIT.1976.1055638' },
  rsa: { short: 'Rivest et al. 1978', text: 'R. Rivest, A. Shamir, L. Adleman. A Method for Obtaining Digital Signatures and Public-Key Cryptosystems. Communications of the ACM.', url: 'https://doi.org/10.1145/359340.359342' },
  x25519: { short: 'Bernstein 2006', text: 'D. Bernstein. Curve25519: New Diffie-Hellman Speed Records. PKC 2006.', url: 'https://doi.org/10.1007/11745853_14' },
  rfc6979: { short: 'RFC 6979', text: 'RFC 6979. Deterministic Usage of DSA and ECDSA. 2013.', url: 'https://www.rfc-editor.org/rfc/rfc6979' },
  sp90b: { short: 'NIST SP 800-90B', text: 'NIST SP 800-90B. Recommendation for the Entropy Sources Used for Random Bit Generation. 2018.', url: 'https://doi.org/10.6028/NIST.SP.800-90B' },
  lenstra: { short: 'Lenstra et al. 2012', text: 'A. Lenstra et al. Public Keys. CRYPTO 2012.', url: 'https://doi.org/10.1007/978-3-642-32009-5_37' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Cryptographic toolbox', notes: 'Four lessons with the few tools that each secure chip is built from. We do not prove them. We learn what each one promises, the rule it needs, and what happens when the rule is broken. Click a topic to jump to it. Arrow keys turn the pages, F is full screen, N shows or hides these notes.', Body: () => <Cover num={4} title="Cryptographic toolbox" line="Few tools, clear promises, strict rules. Products fail at the rules, not at the mathematics." able={['choose the right tool for a property', 'explain what one repeated nonce destroys', 'check a key exchange and a signature by hand', 'tell real surprise from numbers that look random']} topics={[['2.1', 'AES and its modes', 'A strong cipher, used well or badly'], ['2.2', 'Hashes and HMAC', 'Fingerprints, tags and a circuit'], ['2.3', 'Public keys', 'A secret, an owner, a name'], ['2.4', 'Randomness and freshness', 'Could anybody know it? Did it happen now?']]} /> },
  { id: 'map', title: 'All tools fall into three groups by the key they need', notes: 'Read the “does not give” line of each leaf, because that is where designs go wrong. In practice, all three groups work together: a key pair once for each session, a shared key for the data, and hashes everywhere between.', refs: ['hkdf'], Body: Map2 },
  { id: 'terms', title: 'Eight pairs of terms that decide whether a design is right', notes: 'The fourth pair is the one that experts still mix up. A nonce for GCM has to be unique, it may be predictable. A challenge has to be unpredictable. If you use one value for both, you need both properties.', Body: Terms2 },
  { id: 'choose', title: 'Start from the need, and the tool follows', notes: 'Six common tasks. Before you click, say the property that is needed. The line “do not forget” is the mistake that we find most often in reviews.', refs: ['hkdf', 'ascon'], Body: Choose },
  { id: 'levels', title: 'Keys of very different length give the same security', notes: 'The table uses the usual comparison of NIST. Post-quantum algorithms, the replacement for the last two columns, are module 10. A hash of 256 bits gives 128 bits against collisions, which is why SHA-256 is in the row of AES-128.', Body: LevelsSlide },
  { id: 'diffusion', lesson: '2.1', title: 'After two rounds, one changed bit has reached all of AES', notes: 'This is real AES-128 with the key 00 01 02 … 0f and a block of zeros. Move the round from 0 to 2: one byte, one column, all bytes. Then change which bit is flipped. The count stays near 64 of 128, as if by chance. The attack on a reduced number of rounds uses exactly this structure.', refs: ['aes'], Body: Diffusion },
  { id: 'roundsteps', lesson: '2.1', title: 'Each of the four steps of a round is needed', notes: 'Read the third column: remove one step and the cipher falls apart. For a designer, the S-box is the main decision. A table is fast and large. Canright showed in 2005 how to compute it with few gates, and this form is also the usual start for masking.', refs: ['aes', 'canright'], Body: RoundSteps },
  { id: 'ecb', lesson: '2.1', title: 'The same cipher hides the picture or shows it', notes: 'The famous example with a chip instead of a penguin. All three pictures use the same key. ECB is not weak because of AES, it is weak because equal blocks stay equal. The same happens in a memory with many zeros, or in a database with a column yes/no.', refs: ['aes'], Body: Penguin },
  { id: 'modes', lesson: '2.1', title: 'Choose a mode by its last column: when does it break?', notes: 'Only two rows notice a change. In a new design, take an AEAD mode and explain each exception. XTS is such an exception: a disk sector has no room for a tag. GCM-SIV is the choice when you cannot promise that a nonce never repeats.', refs: ['gcm'], Body: Modes },
  { id: 'twotime', lesson: '2.1', title: 'One nonce used twice shows both messages', notes: 'Switch between both cases. With the same nonce, the masks are equal and cancel. The attacker needs no key and no computing power, only both ciphertexts. If one of the messages is known, the other one is read directly.', refs: ['gcm'], Body: TwoTime },
  { id: 'gcm', lesson: '2.1', title: 'GCM is CTR for secrecy and a polynomial for integrity', notes: 'Click from left to right and end with the red box. The repeated nonce is worse here than in plain CTR: the attacker also gets the key of the tag and can forge messages. A receiver must not use a byte before the tag is checked.', refs: ['gcm'], Body: Gcm },
  { id: 'noncelife', lesson: '2.1', title: 'A random 96-bit nonce is safe for four billion messages', notes: 'NIST limits random nonces to 2 to the power 32 messages for one key, which keeps the chance of a repeat near 2 to the power −33. One message a second takes 136 years. A fast network link reaches it in hours, so there you count and change keys often.', refs: ['gcm'], Body: NonceLife },
  { id: 'aeshw', lesson: '2.1', title: 'The number of S-boxes sets speed, area, and the noise an attacker sees', notes: 'More S-boxes at the same time mean more noise from the other bytes. That raises the number of traces, and it is not a protection. The cycle counts are typical ranges and depend on the design. For small devices, Ascon was standardised in August 2025 and is cheaper to mask.', refs: ['canright', 'ascon'], Body: AesHw },
  { id: 'avalanche', lesson: '2.2', title: 'Change one bit of the message, and half of the digest changes', notes: 'This is real SHA-256. Click a character and flip one of its bits. The number of red squares moves around 128. It is never a hint how near you are, and that is why nobody can work towards a wanted digest step by step.', refs: ['sha'], Body: Avalanche },
  { id: 'birthday', lesson: '2.2', title: 'Finding any two equal digests takes only half of the bits', notes: 'The red curve rises at n/2, the blue one only at n. The practical question is who controls the content. Your own firmware needs only the blue curve. A file from somebody else needs the red one. In 2017 two different PDF files with the same SHA-1 were shown.', refs: ['shattered'], Body: Birthday },
  { id: 'lengthext', lesson: '2.2', title: 'A secret in front of the message is not a MAC', notes: 'All values are computed here with real SHA-256. In step 3 the attacker continues from the published digest, because it is the full inner state. In step 4 the server gets the same value. Use HMAC, or a hash that does not show its whole state.', refs: ['hmac', 'sha'], Body: LengthExt },
  { id: 'datapath', lesson: '2.2', title: 'In SHA-256 the adders set the clock', notes: 'You know this problem from arithmetic design. Seven values become one in each round. Four levels of carry-save adders and one carry chain do it. K and W are both known a cycle before, so adding them early saves one level.', refs: ['sha'], Body: Datapath },
  { id: 'hashtypes', lesson: '2.2', title: 'Three hash families, and the cost of protecting them differs', notes: 'The row on masking matters for a chip under attack. SHA-2 mixes addition with XOR, and each needs another kind of mask, so the values must be converted all the time. If you are free to choose and need a protected hash, that is a good reason for a sponge.', refs: ['sha', 'ascon'], Body: HashTypes },
  { id: 'merkle', lesson: '2.2', title: 'A hash tree proves one part without showing the rest', notes: 'Click several leaves. The number of blue boxes stays at three. With each doubling of the data, only one more hash is needed. Memory protection uses this tree with its root on the chip, so that even an old copy of the memory is noticed.', refs: ['merkle'], Body: Merkle },
  { id: 'dh', lesson: '2.3', title: 'Two strangers agree on a secret in front of everybody', notes: 'Move the two secrets. The gold numbers are always equal. Eve sees all other numbers and has to find the exponent. With 22 candidates it is easy, with a real group nobody knows a practical way. A large quantum computer would change that.', refs: ['dh', 'x25519'], Body: Dh },
  { id: 'middle', lesson: '2.3', title: 'A secret channel is worthless if you do not know to whom', notes: 'In the first case nothing is broken: both exchanges are correct Diffie–Hellman, and Mallory sits between them. The signature has to cover both public values. A signature over only one of them can be moved to another session.', refs: ['dh'], Body: Middle },
  { id: 'rsasign', lesson: '2.3', title: 'Without padding, anybody can multiply two signatures into a third', notes: 'The numbers are small enough for a pocket calculator. Choose two messages and check the last line. Hashing the message first stops this simple version, and full padding stops the clever ones. This is why “we use RSA” is not a complete sentence.', refs: ['rsa'], Body: RsaSign },
  { id: 'certchain', lesson: '2.3', title: 'A chain with right signatures can still be wrong', notes: 'Leave the check at “only signatures” and go through the faults. Only the last one is noticed. The fault “a customer as CA” is a classic hole. For devices: the key pair is made inside the chip, only the public part comes out, and the factory never sees the secret.', Body: CertChain },
  { id: 'mistakes', lesson: '2.3', title: 'Six mistakes that turned good mathematics into broken products', notes: 'Not one row attacks the mathematics. Each is a missing check, a repeated number, or a measured time. The fifth one is the job of the hardware designer: the same sequence of steps for each key bit, and values that are blinded with fresh random numbers.', refs: ['x25519', 'rfc6979'], Body: Mistakes },
  { id: 'surprise', lesson: '2.4', title: 'Security counts the best guess, not the average', notes: 'Set 50 %. The average still says 5 bits, and an attacker who says “zero” is right every second time: 1 bit. The gap between both curves is the mistake that you make when you use the wrong measure.', refs: ['sp90b'], Body: Surprise },
  { id: 'sources', lesson: '2.4', title: 'A number can look perfect and hold almost no surprise', notes: 'Cover the third column and guess. The last row is the most important one: it passes each statistical test. A test can prove that a source is bad. It can never prove that it is good. That needs a model of the physics, which is module 7.', refs: ['sp90b'], Body: Sources },
  { id: 'sharedprime', lesson: '2.4', title: 'Two devices without randomness give away both keys', notes: 'Try all three pairs. The first two devices share the prime 61, and one line of Euclid finds it. The public keys were enough. In 2012, two groups collected keys from the internet and found many real devices with this fault, mostly routers and other small devices.', refs: ['lenstra'], Body: SharedPrime },
  { id: 'fresh', lesson: '2.4', title: 'Three ways to prove that a message is new, each with its price', notes: 'Choose by what the device lacks. No clock and no memory: challenge. Mostly sends: counter. A large system with a time service: timestamp. Then protect exactly this part, because now it is a target.', Body: Fresh },
  { id: 'counterflash', lesson: '2.4', title: 'A counter must survive the power cut without killing the flash', notes: 'Set the step to 1 and one message a second: the flash is dead after about a day. With steps of 1,000 it lives for years, and a power cut costs at most 1,000 numbers. 100,000 writes is a typical value for flash. Check your data sheet, small nodes often promise less.', Body: CounterFlash },
  { id: 'cases', title: 'Decide: five situations from designs', notes: 'Answer first, then read the reason. If you miss one, go back to its lesson through the contents list.', Body: Quiz2 },
  { id: 'summary', title: 'What to take from this module', notes: 'Six sentences and six formulas. The next module changes the side: the mathematics stays correct, and the chip that computes it gives the key away.', Body: Sum2 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Simulated and illustrative parts are named as such on their slide or in its notes.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 2, refs, slides }
