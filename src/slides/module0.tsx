import { useState } from 'react'
import { falseAccept, falseReject, GENUINE, IMPOSTOR } from '../lib/labmath'
import { humanTime } from '../lib/hw'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, curve, Dim, Key, Lanes, Matrix, type Msg, Num, P, Plot, Points, Range, Split, Stack, Steps, Summary, T, Table, Taxonomy, tint, tone, Txt, V } from './parts'
import { alarms, ALPHABETS, anyFalseMatch, crackTime, RATES } from './sim'
import type { Deck, Slide } from './types'

/* ---------------------------------------------------------------- overview */
const FIELD: Branch[] = [
  { name: 'Who are you?', note: 'authentication', t: 'blue', leaves: [
    { name: 'Password', facts: [['Proof', 'You know something'], ['How it falls', 'Guessed, reused, or typed into a false page'], ['What the server keeps', 'A salted, slow hash'], ['Best use', 'Together with a second factor']] },
    { name: 'One-time code', facts: [['Proof', 'You have a phone or an app'], ['How it falls', 'A false page passes the code on within seconds'], ['What the server keeps', 'The same secret as the app'], ['Best use', 'Better than a password alone']] },
    { name: 'Passkey', facts: [['Proof', 'A private key signs a fresh challenge'], ['How it falls', 'Recovery path, stolen session'], ['What the server keeps', 'A public key, useless to a thief'], ['Best use', 'The first choice today']] },
    { name: 'Biometric', facts: [['Proof', 'A measurement of your body'], ['How it falls', 'Copy of a finger, injected sensor data'], ['What to remember', 'It is public and cannot be changed'], ['Best use', 'Unlocks a key inside a chip']] }] },
  { name: 'What may you do?', note: 'session and authorization', t: 'gold', leaves: [
    { name: 'Session', facts: [['Job', 'Remembers the login for the next request'], ['How it falls', 'Whoever holds the string is you'], ['Main defence', 'Cookie flags, short life, binding to a key']] },
    { name: 'Single sign-on', facts: [['Job', 'One provider logs you in to many sites'], ['How it falls', 'Loose return address, stolen code'], ['Main defence', 'Code flow with PKCE, exact address match']] },
    { name: 'Authorization', facts: [['Job', 'Decides on each request'], ['How it falls', 'One forgotten check, too many rights'], ['Main defence', 'Deny by default, least privilege']] }] },
  { name: 'Does it hold?', note: 'program, network, company', t: 'red', leaves: [
    { name: 'Memory error', facts: [['Cause', 'A pointer has no bounds and no lifetime'], ['Result', 'Read, write, then control'], ['Main defence', 'Memory-safe languages, tagging, capabilities']] },
    { name: 'Injection', facts: [['Cause', 'Command and data share one string'], ['Result', 'The input rewrites the command'], ['Main defence', 'Send the command and the data separately']] },
    { name: 'Malware', facts: [['Cause', 'Somebody ran it, or a service was open'], ['Result', 'Theft, encryption, a way back in'], ['Main defence', 'Allow-lists, segmentation, offline backup']] }] },
]
const Map0 = () => <Taxonomy root="General security" branches={FIELD} />
const Terms0 = () => <Table size={18} pad={8} cols="27% 36.5% 36.5%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Authentication / authorization', 'Who are you?', 'What may you do? It is asked again for each request'],
  ['Encryption / hashing', 'Reversible with the key', 'One way. A password is hashed, never encrypted'],
  ['Salt / pepper', 'Public, different for each user', 'Secret, the same for all, kept outside the database'],
  ['Online / offline guessing', 'The server answers and can count', 'The thief has the file, and nobody counts'],
  ['Verification / identification', 'One comparison: is it Nadia?', 'N comparisons: who is it? Errors add up'],
  ['Access token / ID token', 'What the holder may do', 'Who logged in, and for which app'],
  ['Vulnerability / exploit', 'The hole', 'A working way through the hole'],
  ['Virus / worm / Trojan', 'A virus needs a host file, a worm spreads by itself', 'A Trojan is invited in, because it looks useful'],
]} />
const Handover = () => <Chain items={[
  { name: 'Password or key', note: 'proves who you are', t: 'blue', facts: [['Works for', 'One login'], ['If stolen', 'The thief logs in until you change it'], ['Attack today', 'False login pages, reused passwords']] },
  { name: 'Session', note: 'remembers it', t: 'violet', facts: [['Works for', 'Hours to weeks'], ['If stolen', 'The thief is already logged in, and the second factor is never asked'], ['Attack today', 'Malware copies the cookies of the browser']] },
  { name: 'Authorization', note: 'limits it', t: 'gold', facts: [['Works for', 'Each request'], ['If missing', 'A valid user reads the data of others'], ['Attack today', 'Changing a number in the address']] },
  { name: 'Program', note: 'carries it out', t: 'red', facts: [['Works for', 'Each byte of input'], ['If broken', 'The attacker skips the three steps before'], ['Attack today', 'Overflow and injection in exposed services']] },
  { name: 'Network', note: 'connects it all', t: 'green', facts: [['Works for', 'The whole company'], ['If flat', 'One laptop is enough to reach the backups'], ['Attack today', 'Ransomware after days of quiet movement']] },
]} />

/* ---------------------------------------------------------------- 0.1 */
const Store = () => <Table size={18} pad={9} cols="20% 24% 17% 39%" head={['How it is stored', 'What it adds', 'Memory hard', 'After the file is stolen']} rows={[
  ['Plain text', 'Nothing', 'No', <T t="red">All passwords are known at once</T>],
  ['SHA-256', 'One way, but very fast', 'No', 'One graphics card tests 22 billion guesses in a second'],
  ['SHA-256 + salt', 'Each user is a separate search', 'No', 'No table helps, still fast for each user'],
  ['PBKDF2', 'Many rounds', 'No', 'Slower. A GPU still runs thousands side by side'],
  ['bcrypt', 'A cost that doubles', 'About 4 KB', 'Slower on a GPU. Ignores input after 72 bytes'],
  ['Argon2id, scrypt', 'Rounds and memory', 'Yes', <><T t="green">Each guess needs its own block of RAM</T>. The usual choice today</>],
]} />
function Crack() {
  const [a, setA] = useState(1), [len, setLen] = useState(8), [f, setF] = useState(0), [cards, setCards] = useState(0)
  const [name, size] = ALPHABETS[a], t = crackTime(size, len, RATES[f][1] * 10 ** cards), bits = len * Math.log2(size)
  return (
    <Split cols="560px minmax(0, 1fr)" gap={44}>
      <Stack center gap={18}>
        <div className="flex flex-wrap gap-2">{ALPHABETS.map((x, i) => <Btn key={x[0]} on={i === a} onClick={() => { setA(i); if (i === 4) setLen(4) }}>{x[0]}</Btn>)}</div>
        <Range label={a === 4 ? 'Words' : 'Characters'} value={len} min={a === 4 ? 2 : 4} max={a === 4 ? 8 : 20} onChange={setLen} />
        <div className="grid grid-cols-2 gap-2">{RATES.map((x, i) => <Btn key={x[0]} on={i === f} t="blue" onClick={() => setF(i)}>{x[0]}</Btn>)}</div>
        <Range label="Graphics cards" value={cards} min={0} max={4} onChange={setCards} show={(10 ** cards).toLocaleString('en')} />
      </Stack>
      <Stack center gap={22}>
        <Num label="Average time to find it" value={t < 1 ? 'under a second' : humanTime(t)} t={t < 3e7 ? 'red' : t < 3e9 ? 'gold' : 'green'} sub={`${name}, chosen by a machine`} />
        <div className="grid grid-cols-2 gap-4"><Num label="Randomness" value={`${bits.toFixed(1)} bits`} t="blue" /><Num label="Guesses each second" value={<>{(RATES[f][1] * 10 ** cards).toExponential(1).replace('e+', ' × 10^').split('^')[0]}<sup>{Math.floor(Math.log10(RATES[f][1] * 10 ** cards))}</sup></>} t="gold" /></div>
        <Key>One more random {a === 4 ? 'word' : 'character'} helps as much as a hash that is {size} times slower.</Key>
        <Dim>SHA-256 is a measured rate of one RTX 4090. The other three are scaled from its measured rates to the settings that OWASP recommends.</Dim>
      </Stack>
    </Split>
  )
}
const PEOPLE = [['Nadia', 'sunshine1', '9f2c'], ['Omar', 'Cairo2024!', '41be'], ['Sara', 'sunshine1', 'd07a'], ['Youssef', 'sunshine1', '6e15']]
const tag = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(16).padStart(8, '0') }
function Salt() {
  const [on, set] = useState(false)
  return (
    <Split cols="minmax(0, 1fr) 380px" gap={40}>
      <Stack center gap={16}>
        <div className="flex gap-3"><Btn on={!on} onClick={() => set(false)}>Without salt</Btn><Btn on={on} onClick={() => set(true)}>With salt</Btn></div>
        <div className="grid gap-y-2" style={{ gridTemplateColumns: on ? '1fr 1fr 1.4fr' : '1fr 1.4fr', fontSize: 20 }}>
          <Dim>User</Dim>{on && <Dim>Salt, public</Dim>}<Dim>Stored value (shortened)</Dim>
          {PEOPLE.map(([n, p, s]) => { const v = tag(on ? s + p : p), same = !on && p === 'sunshine1'; return [<b key={n} className="py-2">{n}</b>, on && <span key={n + 's'} className="py-2 font-mono">{s}</span>, <span key={n + 'v'} className="rounded-lg px-4 py-2 font-mono" style={{ background: same ? tint('red', 25) : 'var(--d-card)' }}>{v}…</span>] })}
        </div>
        <P>{on ? 'Three people still have the same password. The file no longer shows it, and each one must be attacked alone.' : 'Three equal lines: the thief breaks one and has three. A table computed last year works on all of them.'}</P>
      </Stack>
      <Stack center gap={20}><Points items={[<><b>Salt</b> stops sharing: one guess tests one user.</>, <><b>Salt is public.</b> It does not make one guess slower.</>, <><b>Slow hash</b> makes each guess expensive.</>, <><b>Pepper</b> in an HSM: without the key, no guess can be tested at all.</>]} /><Key>With 1 million users, salt alone multiplies the thief’s work by 1 million, but one chosen victim is as weak as before.</Key></Stack>
    </Split>
  )
}
function Offline() {
  const [bits, set] = useState(20)
  const rows: [string, number, 'red' | 'gold' | 'green', string][] = [['File stolen, fast hash', 2.2e10, 'red', 'nobody counts'], ['File stolen, bcrypt cost 10', 5750, 'red', 'nobody counts'], ['Secure chip, one try an hour', 1 / 3600, 'green', 'the chip counts and waits']]
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={40}>
      <Stack center gap={24}>
        <Range label="Randomness of the secret" value={bits} min={13} max={80} onChange={set} show={`${bits} bits`} />
        {rows.map(([n, r, t, w]) => { const s = 2 ** bits / 2 / r, len = Math.max(1.5, Math.min(100, ((Math.log10(s) + 6) / 24) * 100)); return <div key={n}><div className="flex justify-between" style={{ fontSize: 18 }}><span><b>{n}</b> <span style={{ color: 'var(--d-mut)' }}>{w}</span></span><b style={{ color: tone(t) }}>{s < 1 ? 'under a second' : humanTime(s)}</b></div><div className="mt-2 h-8 rounded-md" style={{ width: `${len}%`, background: tone(t) }} /></div> })}
        <Dim>Average time, logarithmic bars. 20 bits is a six-digit PIN, 13 bits is a four-digit one.</Dim>
      </Stack>
      <Stack center gap={20}><P>A six-digit PIN is weak as mathematics and strong inside a phone.</P><Points items={['The chip mixes the PIN with a key that never leaves it.', 'So each guess has to go through that chip.', 'The chip counts, waits, and can erase the key.']} /><Key>Ask of each secret: can it be tested offline? If yes, it needs about 80 random bits or more. If no, a counter protects even a short one.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 0.2 */
const Factors = () => <Matrix corner="Does it stop…" rows={['Password', 'Code by SMS', 'Code from an app', 'Push: “Is it you?”', 'Synced passkey', 'Hardware key']} cols={['a reused password', 'a false login page', 'a stolen server file', 'a stolen SIM number', 'a lost phone']} start={[2, 1]}
  cells={[[0, 0, 1, 2, 2], [2, 0, 2, 0, 1], [2, 0, 0, 2, 1], [2, 0, 2, 2, 1], [2, 2, 2, 2, 2], [2, 2, 2, 2, 1]]} why={{
    '0.0': 'The same password works on the next site. This is called credential stuffing.', '0.1': 'The user types it where the thief asks for it.', '0.2': 'Only as far as the hash is slow and the password is random.', '0.3': 'The password does not depend on the phone number.', '0.4': 'The password is in your head or in a manager.',
    '1.0': 'The old password is not enough, because a code is needed too.', '1.1': 'The false page asks for the code as well and passes it on.', '1.2': 'The codes are made fresh and are not in the file.', '1.3': 'With a moved SIM the code arrives at the thief. NIST calls this channel restricted.', '1.4': 'The lost phone shows the code, unless its screen is locked.',
    '2.0': 'The thief also needs the code that changes every 30 seconds.', '2.1': 'The page passes the code on within its 30 seconds. The code does not know where it is typed.', '2.2': 'The server holds the same secret as the app, so a stolen file produces valid codes.', '2.3': 'The secret is in the app, not in the SIM.', '2.4': 'A screen lock helps, and you need a recovery path.',
    '3.0': 'The login waits for the push.', '3.1': 'The thief starts the real login and you press yes. Matching a number helps, it does not solve it.', '3.2': 'The approval key is on the phone.', '3.3': 'The app is bound to the device, not to the number.', '3.4': 'The screen lock is what remains.',
    '4.0': 'There is no password to reuse.', '4.1': 'The browser offers the key only to the right domain, and the signature contains the origin.', '4.2': 'The server holds public keys only.', '4.3': 'The phone number plays no part, unless recovery uses it.', '4.4': 'The key is also in your account on other devices. That account is now the thing to protect.',
    '5.0': 'There is no password to reuse.', '5.1': 'Same reason as a passkey: the origin is in the signature.', '5.2': 'The server holds public keys only.', '5.3': 'The phone number plays no part.', '5.4': 'The finder needs your PIN or finger, but you need a second key that you registered before.',
  }} />
const RELAY: Msg[] = [[0, 1, 'user name + password', 'red'], [1, 2, 'user name + password', 'red'], [2, 1, '“Enter the code”', 'mut'], [1, 0, '“Enter the code”', 'mut'], [0, 1, '492 817', 'red'], [1, 2, '492 817', 'red'], [2, 1, 'session cookie', 'gold']]
const Relay = () => <Steps cols="390px minmax(0, 1fr)" steps={[
  ['The false page', 'It looks right, has a valid certificate, and its name is almost right.'],
  ['It starts a real login', 'The thief’s server types your password into the real bank at once.'],
  ['The bank asks for a code', 'The false page shows you the same question.'],
  ['You type a correct code', 'The code is right, the user is right, the place is wrong.'],
  ['The thief is logged in', 'The bank gives the session to the browser that asked, and that is the thief’s.'],
]} view={(i) => <Stack center gap={14}><Lanes actors={[['You', 'blue'], ['bank-login.example', 'red'], ['bank.example', 'green']]} msgs={RELAY} upto={[0, 2, 4, 6, 7][i]} gap={52} /><Key>A shorter code time does not help. The page needs less than a second.</Key></Stack>} />
function PasskeyFlow() {
  const [good, set] = useState(true)
  const site = good ? 'bank.example' : 'bank-login.example'
  const msgs: Msg[] = good ? [[2, 1, 'random challenge', 'gold'], [1, 0, 'challenge + origin bank.example', 'gold'], [0, 0, 'finger or PIN, then sign', 'blue'], [0, 2, 'signature over challenge + origin', 'green'], [2, 2, 'checks all five points', 'green']]
    : [[2, 1, 'challenge, passed on from the bank', 'red'], [1, 0, 'key for bank-login.example?', 'red'], [0, 0, 'no key for this name', 'green'], [1, 2, 'nothing to send', 'mut']]
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={32}>
      <Stack center gap={16}><div className="flex gap-3"><Btn on={good} t="green" onClick={() => set(true)}>The real site</Btn><Btn on={!good} t="red" onClick={() => set(false)}>A false page</Btn></div><Lanes actors={[['Authenticator', 'blue'], [good ? 'Browser' : 'Browser', 'mut'], [site, good ? 'green' : 'red']]} msgs={msgs} gap={64} /></Stack>
      <Stack center gap={18}><P><b>What the server must check</b></P><Points size={18} gap={9} items={['The challenge is its own, and used once', 'The origin is exactly its own', 'The hash of the site name matches', 'The flag “user verified” is set, if it asked for it', 'The signature fits the stored public key']} /><Key>{good ? 'You do not have to notice anything. The browser writes the origin, not the user.' : 'The false page gets no signature, even if you are completely fooled.'}</Key></Stack>
    </Split>
  )
}
const PassTypes = () => <Table cols="24% 38% 38%" head={['', 'Synced passkey', 'Device-bound key']} rows={[
  ['Where the private key is', 'In all devices of the account, encrypted on the way', 'In one secure element, cannot be exported'],
  ['Lost device', 'Nothing is lost', 'You need a second key, registered before'],
  ['Weakest point', 'The cloud account and its recovery', 'A physical attack on the token (EUCLEAK, 2024)'],
  ['Highest NIST level', 'AAL2', 'AAL3, if the other conditions are met'],
  ['Good for', 'The public and most staff', 'Administrators, signing, payments'],
  ['Proof of the model', 'Usually none', 'Attestation, signed by the maker'],
]} />

/* ---------------------------------------------------------------- 0.3 */
const gauss = (x: number, m: number, s: number) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * 2.5066)
const pct = (p: number) => (p >= 0.0995 ? `${(p * 100).toFixed(0)} %` : p >= 1e-4 ? `${(p * 100).toPrecision(2)} %` : '< 0.01 %')
function Threshold() {
  const [t, set] = useState(0.6)
  return (
    <Split cols="minmax(0, 1fr) 360px" gap={32}>
      <Plot w={780} h={490} x={[0, 1.1]} y={[0, 6.4]} xt={[0, 0.2, 0.4, 0.6, 0.8, 1]} yt={[]} xl="score of the comparison" yl="how often">{(X, Y) => {
        const area = (m: number, s: number, a: number, b: number) => `${curve((x) => gauss(x, m, s), a, b, X, Y)}L${X(b)} ${Y(0)}L${X(a)} ${Y(0)}Z`
        return <>
          <path d={area(IMPOSTOR.mean, IMPOSTOR.sd, 0, 1.1)} fill={tint('blue', 20)} stroke={tone('blue')} strokeWidth={2.5} /><path d={area(GENUINE.mean, GENUINE.sd, 0, 1.1)} fill={tint('green', 20)} stroke={tone('green')} strokeWidth={2.5} />
          <path d={area(IMPOSTOR.mean, IMPOSTOR.sd, t, 1.1)} fill={tone('red')} /><path d={area(GENUINE.mean, GENUINE.sd, 0, t)} fill={tone('gold')} />
          <line x1={X(t)} x2={X(t)} y1={Y(0)} y2={Y(6.2)} stroke="var(--d-text)" strokeWidth={2.5} strokeDasharray="6 5" /><Txt x={X(t)} y={Y(6.2) - 6} b>threshold</Txt>
          <Txt x={X(0.35)} y={Y(5.3)} c={tone('blue')} b>different fingers</Txt><Txt x={X(0.8)} y={Y(5.95)} a="start" c={tone('green')} b>same finger</Txt></>
      }}</Plot>
      <Stack center gap={20}>
        <Range label="Threshold" value={t} min={0.35} max={0.85} step={0.01} onChange={set} show={t.toFixed(2)} />
        <div className="grid grid-cols-2 gap-4"><Num label="False match (FMR)" value={pct(falseAccept(t))} t="red" sub="a stranger gets in" /><Num label="False non-match" value={pct(falseReject(t))} t="gold" sub="you stay outside" /></div>
        <P size={18}>You cannot lower both with the threshold. Only a better sensor moves the two curves apart.</P>
        <Key>It is the PUF problem again: distance inside one chip against distance between chips.</Key><Dim>Invented distributions.</Dim>
      </Stack>
    </Split>
  )
}
function OneToMany() {
  const [e, setE] = useState(5), [k, setK] = useState(3.3)
  const fmr = 10 ** -e, n = Math.round(10 ** k), p = anyFalseMatch(fmr, n)
  return (
    <Split cols="minmax(0, 1fr) 380px" gap={32}>
      <Plot w={740} h={480} x={[1, 1e7]} y={[0, 1]} logX xt={[1, 1e2, 1e4, 1e6]} yt={[0, 0.25, 0.5, 0.75, 1]} fx={(v) => v.toLocaleString('en')} fy={(v) => `${v * 100} %`} xl="people in the database" yl="chance that a stranger matches somebody">{(X, Y) => <>
        {[4, 5, 6].map((q) => <g key={q}><path d={curve((v) => anyFalseMatch(10 ** -q, v), 1, 1e7, X, Y, true)} fill="none" stroke={tone(q === e ? 'red' : 'mut')} strokeWidth={q === e ? 4 : 1.8} /></g>)}
        <circle cx={X(n)} cy={Y(p)} r={8} fill={tone('red')} /></>}</Plot>
      <Stack center gap={20}>
        <div className="flex gap-2">{[4, 5, 6].map((q) => <Btn key={q} on={q === e} t="red" onClick={() => setE(q)}>1 in {(10 ** q).toLocaleString('en')}</Btn>)}</div>
        <Range label="People in the database" value={k} min={0} max={7} step={0.1} onChange={setK} show={n.toLocaleString('en')} />
        <div className="grid grid-cols-2 gap-4"><Num label="A stranger matches" value={pct(p)} t="red" /><Num label="Wrong matches expected" value={n * fmr < 0.1 ? '< 0.1' : (n * fmr).toFixed(1)} t="gold" /></div>
        <P size={18}><V>P</V> = 1 − (1 − FMR)<sup>N</sup>. A sensor that is excellent for one phone is dangerous for a national database.</P>
        <Key>First ask for a card or a PIN. Then one comparison remains.</Key>
      </Stack>
    </Split>
  )
}
const BioChain = () => <Chain items={[
  { name: 'Finger', note: 'false finger', t: 'red', facts: [['Attack', 'A cast, a photo, a mask'], ['Defence', 'Liveness detection'], ['How to test it', 'Success rate for each kind of false finger (ISO/IEC 30107-3), never one total']] },
  { name: 'Sensor link', note: 'injected data', t: 'red', facts: [['Attack', 'Replace the sensor data on the bus'], ['Defence', 'Encrypted, authenticated link, paired in the factory'], ['Why it matters', 'Liveness sees nothing, because there is no false finger']] },
  { name: 'Matcher', note: 'many templates', t: 'gold', facts: [['Attack', 'Use the many partial prints of a small sensor'], ['Defence', 'Limit the templates and the tries'], ['Why it matters', 'Each stored part is one more chance to match']] },
  { name: 'Template', note: 'theft', t: 'gold', facts: [['Attack', 'Copy the stored template'], ['Defence', 'Encrypted with a key of the secure processor'], ['Why it matters', 'A finger cannot be changed after a leak']] },
  { name: 'Decision', note: 'forged “yes”', t: 'blue', facts: [['Attack', 'Malware says “match”'], ['Defence', 'The match releases a key, which signs a challenge'], ['Review question', 'Which wire or function carries the decision? What if it is forced to 1?']] },
]} />

/* ---------------------------------------------------------------- 0.4 */
const TwoSessions = () => <Table cols="24% 38% 38%" head={['', 'Random identifier', 'Signed token (JWT)']} rows={[
  ['What the browser holds', 'A number without meaning, 128 bits', 'A statement with a signature'],
  ['Where the truth is', 'In a table on the server', 'Inside the token'],
  ['Check on each request', 'A look-up', 'A signature check, no look-up'],
  ['End it early', <T t="green">Delete the row</T>, <><T t="red">Hard</T>: needs a deny list or a short life</>],
  ['Typical mistake', 'Predictable numbers', 'The token chooses its own algorithm (alg: none)'],
  ['Good for', 'One site with its own server', 'Many services that trust one issuer'],
]} />
const Cookies = () => <Matrix corner="Does it stop…" first={230} rows={['Secure', 'HttpOnly', 'SameSite', '__Host- name', 'Short life', 'Bound to a key']} cols={['listening on the network', 'a script that reads it', 'a request from another site', 'a planted cookie', 'malware on the device']} start={[1, 1]}
  cells={[[2, 0, 0, 0, 0], [0, 2, 0, 0, 0], [0, 0, 2, 0, 0], [2, 0, 0, 2, 0], [1, 1, 0, 0, 1], [1, 1, 0, 0, 1]]} why={{
    '0': 'Secure has one job: the cookie travels only over HTTPS.', '1': 'HttpOnly has one job: scripts cannot read the cookie.', '1.1': 'The script cannot copy it. It can still use the session while the page is open.', '2': 'SameSite has one job: other sites cannot send requests in your name.', '2.2': 'Lax covers most requests, Strict covers all. A hostile subdomain counts as the same site.', '3': 'The prefix is a promise that the browser checks.', '3.0': 'The browser accepts the name only together with Secure.', '3.3': 'A subdomain cannot set it, because no domain attribute is allowed.', '4': 'The theft still works, but only for a short time.', '5': 'A copied token is useless without the key.', '4.2': 'The request comes from your own browser while the session is alive.', '5.2': 'Your browser signs the request itself, so this needs SameSite.', '4.3': 'A planted cookie is new, so its age does not matter.', '5.3': 'The planted session belongs to the attacker’s key. Use the name prefix.', '5.4': 'The malware can use the key while it is there, and cannot take it away if it is in a TPM or secure element.',
  }} />
const OAUTH: Msg[] = [[0, 1, 'hash of a secret + state', 'gold'], [1, 1, 'you log in here, and only here', 'blue'], [1, 0, 'one-time code + state', 'gold'], [0, 2, 'state fits? then pass on the code', 'gold'], [2, 1, 'code + the secret itself', 'green'], [1, 2, 'access token + ID token', 'green']]
const OAuth = () => <Steps cols="390px minmax(0, 1fr)" steps={[
  ['Start', 'The app makes a random secret, the verifier. It sends only its hash, and a random state.'],
  ['Log in', 'You type your password at the provider. The app never sees it.'],
  ['Return', 'The provider sends the browser to an address that was registered before, letter by letter.'],
  ['Exchange', 'The app sends code and verifier directly. The provider hashes, compares, and gives the tokens.'],
]} view={(i) => <Stack center gap={12}><Lanes actors={[['Browser', 'mut'], ['Provider', 'blue'], ['App', 'green']]} msgs={OAUTH} upto={[1, 2, 4, 6][i]} gap={52} /><Key>{['state: is this the answer to my own question?', 'The password stays at one place.', 'Exact address: the code cannot be delivered to somebody else.', 'PKCE: a stolen code is useless without the verifier.'][i]}</Key></Stack>} />
function TokenLife() {
  const [k, set] = useState(1440)
  const steps = [1, 5, 15, 60, 240, 1440], users = 10000, i = steps.indexOf(k)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={44}>
      <Stack center gap={26}>
        <Range label="Life of the access token" value={i} min={0} max={5} onChange={(v) => set(steps[v])} show={k < 60 ? `${k} min` : `${k / 60} h`} />
        <div><P><b>A stolen or dismissed session still works for</b></P><div className="mt-2 h-10 rounded-md" style={{ width: `${8 + i * 18}%`, background: tone('red') }} /></div>
        <div><P><b>Refresh checks for 10,000 users</b></P><div className="mt-2 h-10 rounded-md" style={{ width: `${8 + (5 - i) * 18}%`, background: tone('blue') }} /></div>
        <div className="grid grid-cols-2 gap-4"><Num label="Longest reaction time" value={k < 60 ? `${k} minutes` : `${k / 60} hours`} t="red" /><Num label="Checks each second" value={(users / (k * 60)).toPrecision(2)} t="blue" /></div>
      </Stack>
      <Stack center gap={20}><P>The life of a token is a dial between load and reaction time.</P><Points items={[<><b>Bearer token:</b> like cash. Whoever has it can pay.</>, <><b>Bound token</b> (DPoP, mTLS): like a cheque. It needs your key as a signature.</>, <><b>Key in a TPM:</b> the theft shrinks from “for ever, from anywhere” to “now, from here”.</>]} /><Key>Ask: how long does a stolen copy work, and from where?</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 0.5 */
const SUB = ['Nadia', 'Omar', 'Printer', 'Backup'], OBJ = ['Payroll', 'Invoices', 'Print queue', 'Archive']
function AccessMatrix() {
  const [m, setM] = useState([['rw', 'r', 'w', ''], ['', 'rw', 'w', ''], ['', '', 'rw', ''], ['r', 'r', '', 'w']]), [sel, setSel] = useState<['col' | 'row', number]>(['col', 0])
  const next: Record<string, string> = { '': 'r', r: 'rw', rw: 'w', w: '' }
  const [kind, i] = sel, col = kind === 'col', list = col ? SUB.map((s, a) => [s, m[a][i]]) : OBJ.map((o, b) => [o, m[i][b]])
  const headCls = 'rounded-lg px-3 py-3 font-semibold'
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={16}>
        <P size={18}>Click a cell to change a right. Click a name to read the table by row or by column.</P>
        <div className="grid grid-cols-5 gap-2" style={{ fontSize: 18 }}>
          <span />{OBJ.map((o, b) => <button key={o} onClick={() => setSel(['col', b])} className={headCls} style={{ background: col && i === b ? tint('blue', 35) : tint('blue', 12) }}>{o}</button>)}
          {SUB.map((s, a) => [<button key={s} onClick={() => setSel(['row', a])} className={headCls} style={{ background: !col && i === a ? tint('gold', 35) : tint('gold', 12) }}>{s}</button>, ...OBJ.map((o, b) => <button key={s + o} aria-label={`${s}, ${o}: ${m[a][b] || 'nothing'}`} onClick={() => setM(m.map((r, x) => r.map((v, y) => (x === a && y === b ? next[v] : v))))} className="rounded-lg border-2 font-mono" style={{ borderColor: (col ? i === b : i === a) ? tone(col ? 'blue' : 'gold') : 'transparent', background: 'var(--d-card)' }}>{m[a][b] || '·'}</button>)])}
        </div>
        <Dim>r = read, w = write. An empty cell means no: deny by default.</Dim>
      </Stack>
      <Stack center gap={18}>
        <div className="rounded-2xl px-6 py-5" style={{ background: 'var(--d-card)' }}><h3 className="font-display font-bold" style={{ fontSize: 24, color: tone(col ? 'blue' : 'gold') }}>{col ? `Access list of ${OBJ[i]}` : `Capabilities of ${SUB[i]}`}</h3><p className="mt-3 font-mono" style={{ fontSize: 18, lineHeight: 1.6, minHeight: 116 }}>{list.filter(([, v]) => v).map(([n, v]) => <span key={n} className="block">{n}: {v}</span>)}{!list.some(([, v]) => v) && 'empty'}</p></div>
        <Points size={18} items={col ? ['Answers at once: who can touch this?', 'Hard question: what can this person do?', 'Examples: file rights, page tables'] : ['Answers at once: what can this one do?', 'Hard question: how do I take a right back?', 'Examples: file descriptors, CHERI pointers']} />
      </Stack>
    </Split>
  )
}
const Models = () => <Table size={18} pad={9} cols="20% 30% 24% 26%" head={['Model', 'The rule looks like', 'Strong at', 'Weak at']} rows={[
  ['DAC, by the owner', 'The owner of a file decides who reads it', 'Simple sharing', 'A Trojan has all rights of its user'],
  ['MAC, by the system', 'Secret data never flow to a public process', 'Holds even if the user is careless', 'Rigid, much work'],
  ['RBAC, by role', 'Accountants may read payroll', 'Easy to review', 'Too many roles, forgotten roles'],
  ['ABAC, by attribute', 'Allow if the department fits and the device is healthy', 'Fine rules', 'Hard to answer “who can see this?”'],
  ['ReBAC, by relation', 'Allow if you own the folder above', 'Sharing in large apps', 'Needs a graph service'],
]} />
const InSilicon = () => <Table size={18} cols="24% 38% 38%" head={['Idea', 'In software', 'In the chip']} rows={[
  ['Reference monitor', 'One place that checks each request', 'Memory management unit, bus firewall'],
  ['Roles', 'User, administrator', 'Privilege levels: user, supervisor, machine, secure world'],
  ['Access list', 'Rights stored with the file', 'Page-table bits R, W, X'],
  ['Confused deputy', 'A print service that reads a file for you', 'A DMA engine used by code without the right'],
  ['Deny by default', 'No rule means no', 'An unknown address returns an error, not data'],
  ['Forgotten path', 'An API route without a check', 'A master that reaches memory around the firewall'],
]} />
function Blast() {
  const [rule, set] = useState(0)
  const cases = [['Everybody reads everything', 40000, 'red'], ['Only assigned patients', 80, 'green'], ['Assigned + emergency without limit', 40000, 'red'], ['Assigned + 3 emergencies an hour', 80 + 24, 'green']] as const
  const [, n, t] = cases[rule], dots = 800, lit = Math.max(1, Math.round((n / 40000) * dots))
  return (
    <Split cols="minmax(0, 1fr) 430px" gap={36}>
      <Stack center gap={12}>
        <svg viewBox="0 0 700 400" className="w-full" role="img" aria-label={`${n} of 40,000 files reached`}>{Array.from({ length: dots }, (_, i) => <rect key={i} x={(i % 40) * 17.5} y={Math.floor(i / 40) * 20} width={13} height={15} rx={2} fill={i < lit ? tone('red') : 'var(--d-line)'} />)}</svg>
        <Dim>40,000 patient files, one square = 50 files. Red: what a thief with one doctor’s session takes in 8 hours at 100 files a minute.</Dim>
      </Stack>
      <Stack center gap={14}>
        {cases.map(([name], i) => <Btn key={name} on={i === rule} onClick={() => set(i)}>{name}</Btn>)}
        <Num label="Files lost in one night" value={n.toLocaleString('en')} t={t} />
        <Key>You rarely control whether an account is stolen. You do control what it reaches.</Key>
        <P size={18}>The review the next day detects. The limit prevents.</P>
      </Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 0.6 */
function Overflow() {
  const [n, set] = useState(12), [canary, setC] = useState(true)
  const zones: [string, number, number, 'blue' | 'gold' | 'violet' | 'mut' | 'red'][] = [['name', 0, 16, 'blue'], ['is_admin', 16, 17, 'gold'], ['unused', 17, 24, 'mut'], [canary ? 'canary' : 'unused', 24, 32, canary ? 'violet' : 'mut'], ['saved frame', 32, 40, 'mut'], ['return address', 40, 48, 'red']]
  const msg = n <= 16 ? ['Fits. Nothing happens.', 'green'] : n <= 24 || (!canary && n <= 32) ? ['is_admin is no longer 0: the user is an administrator. No crash, no alarm.', 'red'] : canary ? ['The canary has changed. The program stops before it returns.', 'gold'] : n <= 40 ? ['Other data are damaged. Probably a crash.', 'gold'] : ['The return address belongs to the attacker: control of the program.', 'red']
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={36}>
      <svg viewBox="0 0 720 500" className="h-full w-full" role="img" aria-label="Stack memory, byte by byte">
        {Array.from({ length: 48 }, (_, i) => { const z = zones.find((q) => i >= q[1] && i < q[2])!, x = 190 + (i % 8) * 64, y = 14 + Math.floor(i / 8) * 80, hit = i < n; return <g key={i}><rect x={x} y={y} width={58} height={58} rx={7} fill={hit ? tone(i < 16 ? 'blue' : 'red') : tint(z[3], 20)} stroke={tone(z[3])} /><Txt x={x + 29} y={y + 36} size={18} c={hit ? 'var(--d-bg)' : 'var(--d-mut)'} b={hit}>{hit ? 'A' : i}</Txt></g> })}
        {[['name', 0], ['name', 1], ['is_admin, unused', 2], [canary ? 'canary' : 'unused', 3], ['saved frame', 4], ['return address', 5]].map(([s, r]) => <Txt key={String(r)} x={176} y={50 + +r * 80} size={17} a="end" b>{s}</Txt>)}
      </svg>
      <Stack center gap={20}>
        <P>The function copies the name without a limit into a field of 16 bytes.</P>
        <Range label="Bytes that the attacker sends" value={n} min={1} max={48} onChange={set} />
        <Btn on={canary} t="violet" onClick={() => setC(!canary)}>{canary ? 'Canary is on' : 'Canary is off'}</Btn>
        <div className="rounded-xl px-5 py-4" style={{ background: tint(msg[1] as 'red', 18), minHeight: 112 }} aria-live="polite"><P>{msg[0]}</P></div>
        <Key>With 17 bytes the attacker wins, and no protection of the control flow notices it. This is a data-only attack.</Key>
      </Stack>
    </Split>
  )
}
const MemErrors = () => <Table size={18} pad={8} cols="19% 14% 32% 35%" head={['Error', 'Family', 'What happens', 'The same in RTL']} rows={[
  ['Overflow', 'Spatial', 'Writes past the end of an object', 'FIFO writes although it is full'],
  ['Over-read', 'Spatial', 'Reads past the end: Heartbleed gave up to 64 KB for each request', 'DMA length is checked in one unit and used in another'],
  ['Wrong index', 'Spatial', 'Jumps over the canary to any address', 'Address wider than the depth of the register file'],
  ['Use after free', 'Temporal', 'Uses memory that belongs to somebody else now', 'Buffer goes to another domain without being cleared'],
  ['Double free', 'Temporal', 'Damages the lists of the allocator', 'The same credit is returned twice'],
  ['Uninitialised read', 'Content', 'Shows what was there before', 'Register without reset is visible on the bus'],
]} />
const Ladder = () => <Table size={18} pad={8} cols="24% 36% 40%" head={['Defence', 'What it stops', 'How it is passed']} rows={[
  ['Canary', 'A straight overflow up to the return address', 'Read the canary first, or write past it by index'],
  ['Data are not code (NX)', 'Running injected bytes', 'Reuse code that is already there (ROP)'],
  ['Random addresses (ASLR)', 'Knowing where that code is', 'One leaked pointer'],
  ['Shadow stack', 'Changed return addresses', 'Forward calls, data-only attacks'],
  ['Memory tagging', '15 of 16 wrong accesses, by chance', 'Try again, or stay inside one 16-byte unit'],
  ['CHERI', 'Each access out of bounds', 'Errors in the logic remain'],
  [<T t="green">Safe language</T>, 'The bug itself', 'Code that is marked unsafe'],
]} />
const INPUTS = ['Nadia', "O'Brien", "' OR '1'='1", "x'; DROP TABLE users; --"]
function Inject() {
  const [i, set] = useState(2), [prep, setP] = useState(false)
  const s = INPUTS[i], cut = s.indexOf("'"), data = prep || cut < 0 ? s : s.slice(0, cut), cmd = prep || cut < 0 ? '' : s.slice(cut)
  const C = ({ children }: { children: string }) => <span style={{ color: tone('blue') }}>{children}</span>
  const res = prep ? (i === 0 ? 'One row: Nadia.' : 'No attack. The database looks for a user with exactly this strange name.') : ['One row: Nadia.', 'Error: the name of an honest user breaks the command.', 'All rows. The condition is true for each user.', 'The table is gone, if the driver allows two commands.'][i]
  return (
    <Split cols="minmax(0, 1fr) 380px" gap={40}>
      <Stack center gap={20}>
        <div className="flex gap-3"><Btn on={!prep} t="red" onClick={() => setP(false)}>Glued together</Btn><Btn on={prep} t="green" onClick={() => setP(true)}>Prepared statement</Btn></div>
        <Dim>What the user types</Dim><div className="flex flex-wrap gap-2">{INPUTS.map((x, j) => <button key={x} onClick={() => set(j)} aria-pressed={i === j} className="rounded-lg border px-4 py-2 font-mono" style={{ fontSize: 18, borderColor: i === j ? tone('hue') : 'var(--d-line)', background: i === j ? tint('hue', 20) : 'var(--d-card)' }}>{x}</button>)}</div>
        <Dim>What the database understands</Dim>
        <div className="rounded-xl px-6 py-5 font-mono" style={{ fontSize: 21, lineHeight: 1.6, background: 'var(--d-card)', minHeight: 116 }}>
          {prep ? <><C>SELECT * FROM users WHERE name = ?</C><br />? = <span className="rounded px-1" style={{ background: tint('green', 30) }}>{data}</span></> : <><C>SELECT * FROM users WHERE name = '</C><span className="rounded px-1" style={{ background: tint('green', 30) }}>{data}</span>{cmd && <span className="rounded px-1" style={{ background: tint('red', 40) }}>{cmd}</span>}<C>'</C></>}
        </div>
        <div className="flex gap-6" style={{ fontSize: 17 }}><span><T t="blue">Blue</T>: written by you</span><span><T t="green">Green</T>: data</span><span><T t="red">Red</T>: input that became a command</span></div>
      </Stack>
      <Stack center gap={20}><Num label="Result" value={prep || i === 0 ? 'Safe' : 'Broken'} t={prep || i === 0 ? 'green' : 'red'} sub={res} /><Points size={18} items={['The quote moves the border between command and data.', 'A list of forbidden characters fails. The attacker knows more encodings than you.', 'The same bug: shell commands, HTML (XSS), LDAP, format strings.']} /><Key>Fix the structure first, then add the data.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 0.7 */
const Breach = () => <Chain items={[
  { name: 'Entry', note: 'one click', t: 'blue', facts: [['The attacker needs', 'One password, one click, or one open service'], ['It is stopped by', 'Passkeys, fast patching of what faces the internet'], ['Real case', 'Colonial Pipeline, 2021: an old VPN account without a second factor']] },
  { name: 'Foothold', note: 'survives a restart', t: 'violet', facts: [['The attacker needs', 'Code that starts again by itself'], ['It is stopped by', 'Allow-lists, monitoring of the end devices'], ['Sign', 'A new service or scheduled task']] },
  { name: 'Escalation', note: 'more rights', t: 'gold', facts: [['The attacker needs', 'The password of an administrator'], ['It is stopped by', 'Separate admin accounts, protected credentials'], ['Sign', 'An admin login from an office laptop']] },
  { name: 'Movement', note: 'next machines', t: 'gold', facts: [['The attacker needs', 'Neighbours that answer'], ['It is stopped by', 'Segments, no shared local passwords'], ['Sign', 'One machine talks to hundreds']] },
  { name: 'Theft', note: 'data go out', t: 'red', facts: [['The attacker needs', 'Time and bandwidth'], ['It is stopped by', 'Limits and alarms on outgoing traffic'], ['Sign', 'Large uploads at night']] },
  { name: 'Ransom', note: 'data are locked', t: 'red', facts: [['The attacker needs', 'Backups that can be reached'], ['It is stopped by', 'An offline or unchangeable copy'], ['Test', 'When did you last restore from it?']] },
]} />
const Malware = () => <Table size={18} pad={9} cols="18% 28% 26% 28%" head={['Kind', 'What makes it special', 'How it spreads', 'First defence']} rows={[
  ['Virus', 'Needs a host file', 'A person opens the file', 'No macros, allow-lists'],
  ['Worm', 'Spreads without a person', 'Open network services', 'Patches, segments'],
  ['Trojan', 'Looks like something useful', 'You install it yourself', 'Signed sources only'],
  ['Ransomware', 'Locks data, today also steals them', 'After a complete break-in', 'Offline backup, tested'],
  ['Infostealer', 'Copies passwords and sessions, then leaves', 'Cracked software, adverts', 'Passkeys, bound sessions'],
  ['Rootkit, bootkit', 'Hides under the operating system', 'After administrator rights', 'Verified boot, attestation'],
]} />
const TLSM: Msg[] = [[0, 1, 'my half of the key exchange', 'gold'], [1, 0, 'its half', 'gold'], [1, 0, 'certificate + signature over all of this', 'blue'], [0, 0, 'chain, name, date, signature', 'blue'], [0, 1, 'finished: encrypted with the new keys', 'green'], [1, 0, 'data, each record with a tag', 'green']]
const Tls = () => (
  <Split cols="minmax(0, 1fr) 420px" gap={36}>
    <Stack center><Lanes actors={[['Browser', 'mut'], ['Server', 'green']]} msgs={TLSM} w={700} gap={62} /></Stack>
    <Stack center gap={16}><P><T t="green">What it proves</T></P><Points size={18} gap={8} items={['This server holds the key for this name.', 'Nobody on the way reads or changes the data.', 'Recorded traffic stays closed, even if the server key leaks later.']} /><P><T t="red">What it does not prove</T></P><Points size={18} gap={8} items={['That the site is honest. A false page has a lock too.', 'That you meant this name.', 'That the server was not broken into.']} /><Dim>Still visible: addresses, sizes, times, and usually the server name.</Dim></Stack>
  </Split>
)
function BaseRate() {
  const [f, setF] = useState(3), [atk, setA] = useState(10), [two, setTwo] = useState(false)
  const rate = 10 ** -f, r = alarms(1e6, atk, 0.99, two ? rate * 0.02 : rate), shown = Math.min(400, Math.round(r.hit + r.wrong)), real = Math.max(1, Math.round(shown * r.share))
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={40}>
      <Stack center gap={14}>
        <svg viewBox="0 0 700 360" className="w-full" role="img" aria-label="Alarms of one day">{Array.from({ length: shown }, (_, i) => <circle key={i} cx={12 + (i % 25) * 28} cy={12 + Math.floor(i / 25) * 22} r={8} fill={i < real ? tone('red') : 'var(--d-line)'} />)}</svg>
        <Dim>Alarms of one day{r.hit + r.wrong > 400 ? ' (400 of them, in the right proportion)' : ''}. Red: a real attack.</Dim>
      </Stack>
      <Stack center gap={18}>
        <Range label="False alarm rate" value={f} min={2} max={5} onChange={setF} show={`${Number((rate * 100).toPrecision(1))} %`} />
        <Range label="Attacks among a million events" value={atk} min={1} max={100} onChange={setA} />
        <Btn on={two} t="green" onClick={() => setTwo(!two)}>Ask for a second sign (2 % of normal events)</Btn>
        <div className="grid grid-cols-2 gap-4"><Num label="Alarms in a day" value={Math.round(r.hit + r.wrong).toLocaleString('en')} t="blue" /><Num label="Share that is real" value={r.share > 0.99 ? '> 99 %' : `${(r.share * 100).toPrecision(2).replace(/\.0$/, '')} %`} t={r.share < 0.5 ? 'red' : 'green'} /></div>
        <Key>{r.share < 0.5 ? 'The detector finds 99 % of the attacks and is still wrong most of the time, because attacks are rare.' : 'Now most alarms are real. Fewer false alarms did it, not a better detection rate.'}</Key>
        <Dim>The second sign is counted as independent. Real signs are correlated, so measure it.</Dim>
      </Stack>
    </Split>
  )
}
const Response = () => <Table size={18} pad={9} cols="20% 40% 40%" head={['Question', 'Good answer, written before', 'Common mistake']} rows={[
  ['Who decides?', 'One named person may cut the network at 3 a.m.', 'Everybody waits for the manager'],
  ['How do we talk?', 'Phone list on paper', 'The company chat, which the attacker reads'],
  ['What do we keep?', 'Memory first, then disk, then logs', 'Switch the machine off, and the memory is gone'],
  ['When is it clean?', 'Rebuild from known media, change all credentials', 'Remove one file and go on'],
  ['How much data may we lose?', 'Recovery point: sets how often you copy', 'Nobody knows until the day'],
  ['How long may we stand still?', 'Recovery time: measured in a drill', 'A number from a meeting'],
]} />

const Quiz0 = () => <Cases cases={[
  { q: 'A debug port is protected by a 32-bit password. Its SHA-256 hash is in an external flash. The team wants 100,000 rounds of hashing. What do you say?', options: ['Good, the attack now takes many years', 'Not enough: 32 bits fall in hours at any such speed', 'Good, if a salt is added for each device', 'Not enough: SHA-256 must become SHA-512'], answer: 1, why: 'At 10¹⁰ hashes a second, 100,000 rounds leave 10⁵ guesses a second: 2³² takes about 12 hours. Use a random 128-bit secret for each device, or a counter inside the chip.' },
  { q: 'A bank adds passkeys and keeps the code by SMS “for emergencies”. How strong is the login now?', options: ['As strong as the passkey, since most people use it', 'Between the two, depending on the users', 'As strong as the SMS code', 'Stronger than both, since there are two ways'], answer: 2, why: 'The attacker chooses the way in. Two ways joined by “or” are as weak as the weaker one.' },
  { q: 'A door identifies 2,000 employees by finger alone. The sensor has a false match rate of 1 in 100,000. What is the chance for a stranger with one touch?', options: ['About 2 %, one in fifty', 'About 0.001 %, one in 100,000', 'About 0.02 %, one in 5,000', 'Zero, since the stranger is not enrolled'], answer: 0, why: 'One touch is 2,000 comparisons: 1 − (1 − 10⁻⁵)²⁰⁰⁰ is about 0.0198. With a card first, one comparison remains.' },
  { q: 'An API returns invoice 501 to a logged-in user, although it belongs to another customer. What is the right repair?', options: ['Use long random invoice numbers', 'Ask for a second factor before each invoice', 'Encrypt the number in the address', 'Put the owner into the query itself'], answer: 3, why: 'The user is authenticated and not authorized. Random numbers leak in links and logs. With the owner in the query, a forgotten check returns nothing.' },
  { q: 'Your detector has 200 alarms a day and two are real. Management wants to buy a detector with a higher detection rate. What helps more?', options: ['Exactly that, since missed attacks are the danger', 'Fewer false alarms, or a second independent sign', 'More analysts for the 200 alarms', 'A longer storage time for the logs'], answer: 1, why: 'The share of real alarms is set by the false alarms, because attacks are rare. Better detection adds at most a few real alarms; the 198 false ones stay.' },
]} />
const Sum0 = () => <Summary points={[
  <><b>Offline or online?</b> This question decides how strong a secret has to be.</>, <><b>The origin is in the signature.</b> That is why a passkey survives a perfect false page.</>, <><b>A biometric unlocks a key.</b> It is never the secret itself.</>, <><b>After the login, the session is you.</b> Make a stolen copy short-lived and bound.</>, <><b>Input must not change the structure.</b> That covers overflow and injection.</>, <><b>Plan for the click.</b> Limit the reach and test the restore.</>,
]} formulas={[['Success of guessing', <><V>P</V> ≈ <V>R</V>·<V>T</V> / <V>N</V></>], ['Random password', <>bits = <V>L</V> · log<sub>2</sub> <V>A</V></>], ['Search in a database', <><V>P</V> = 1 − (1 − FMR)<sup><V>N</V></sup></>], ['No error in n tests (95 %)', <>rate &lt; 3 / <V>n</V></>], ['Share of real alarms', <><V>TP</V> / (<V>TP</V> + <V>FP</V>)</>], ['Nobody clicks', <>(1 − <V>p</V>)<sup><V>n</V></sup></>]]} />

const refs: Deck['refs'] = {
  nist63: { short: 'NIST SP 800-63B-4', text: 'NIST SP 800-63B-4. Digital Identity Guidelines: Authentication and Authenticator Management. 2025.', url: 'https://pages.nist.gov/800-63-4/sp800-63b.html' },
  owasp: { short: 'OWASP', text: 'OWASP Password Storage Cheat Sheet. Settings for Argon2id, scrypt, bcrypt and PBKDF2.', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html' },
  hashcat: { short: 'hashcat, RTX 4090', text: 'hashcat 6.2.6 benchmark of an RTX 4090 at stock clocks. Chick3nman, 2022.', url: 'https://gist.github.com/Chick3nman/32e662a5bb63bc4f51b847bb422222fd' },
  argon: { short: 'Biryukov et al. 2016', text: 'A. Biryukov, D. Dinu, D. Khovratovich. Argon2: New Generation of Memory-Hard Functions. EuroS&P 2016.', url: 'https://doi.org/10.1109/EuroSP.2016.31' },
  oechslin: { short: 'Oechslin 2003', text: 'P. Oechslin. Making a Faster Cryptanalytic Time-Memory Trade-Off. CRYPTO 2003.', url: 'https://doi.org/10.1007/978-3-540-45146-4_36' },
  quest: { short: 'Bonneau et al. 2012', text: 'J. Bonneau et al. The Quest to Replace Passwords: A Framework for Comparative Evaluation of Web Authentication Schemes. IEEE S&P 2012.', url: 'https://doi.org/10.1109/SP.2012.44' },
  jain: { short: 'Jain et al. 2004', text: 'A. Jain, A. Ross, S. Prabhakar. An Introduction to Biometric Recognition. IEEE Trans. Circuits and Systems for Video Technology.', url: 'https://doi.org/10.1109/TCSVT.2003.818349' },
  oauth: { short: 'RFC 9700', text: 'RFC 9700. Best Current Practice for OAuth 2.0 Security. 2025.', url: 'https://www.rfc-editor.org/rfc/rfc9700' },
  lampson: { short: 'Lampson 1974', text: 'B. Lampson. Protection. ACM SIGOPS Operating Systems Review.', url: 'https://doi.org/10.1145/775265.775268' },
  saltzer: { short: 'Saltzer and Schroeder 1975', text: 'J. Saltzer, M. Schroeder. The Protection of Information in Computer Systems. Proc. IEEE.', url: 'https://doi.org/10.1109/PROC.1975.9939' },
  hardy: { short: 'Hardy 1988', text: 'N. Hardy. The Confused Deputy. ACM SIGOPS Operating Systems Review.', url: 'https://doi.org/10.1145/54289.871709' },
  rbac: { short: 'Ferraiolo et al. 2001', text: 'D. Ferraiolo et al. Proposed NIST Standard for Role-Based Access Control. ACM TISSEC.', url: 'https://doi.org/10.1145/501978.501980' },
  sok: { short: 'Szekeres et al. 2013', text: 'L. Szekeres, M. Payer, T. Wei, D. Song. SoK: Eternal War in Memory. IEEE S&P 2013.', url: 'https://doi.org/10.1109/SP.2013.13' },
  rop: { short: 'Shacham 2007', text: 'H. Shacham. The Geometry of Innocent Flesh on the Bone: Return-into-libc without Function Calls. ACM CCS 2007.', url: 'https://doi.org/10.1145/1315245.1315313' },
  bleed: { short: 'Durumeric et al. 2014', text: 'Z. Durumeric et al. The Matter of Heartbleed. ACM IMC 2014.', url: 'https://doi.org/10.1145/2663716.2663755' },
  rust: { short: 'Google 2025', text: 'Google Security. Rust in Android: Move Fast and Fix Things. 2025.', url: 'https://blog.google/security/rust-in-android-move-fast-fix-things/' },
  tls: { short: 'RFC 8446', text: 'RFC 8446. The Transport Layer Security (TLS) Protocol Version 1.3. 2018.', url: 'https://www.rfc-editor.org/rfc/rfc8446' },
  axelsson: { short: 'Axelsson 1999', text: 'S. Axelsson. The Base-Rate Fallacy and its Implications for the Difficulty of Intrusion Detection. ACM CCS 1999.', url: 'https://doi.org/10.1145/319709.319710' },
  ir: { short: 'NIST SP 800-61r3', text: 'NIST SP 800-61 Rev. 3. Incident Response Recommendations and Considerations for Cybersecurity Risk Management. 2025.', url: 'https://csrc.nist.gov/pubs/sp/800/61/r3/final' },
  cisa: { short: 'CISA 2023', text: 'CISA. The Attack on Colonial Pipeline: What We’ve Learned and What We’ve Done Over the Past Two Years.', url: 'https://www.cisa.gov/news-events/news/attack-colonial-pipeline-what-weve-learned-what-weve-done-over-past-two-years' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Security foundations', notes: 'Seven lessons about security outside the chip. Each idea comes back later in silicon: counters, bounds, access rules, fresh challenges. Click a topic to jump to it. Arrow keys turn the pages, F is full screen, N shows or hides these notes.', Body: () => <Cover num={0} title="Security foundations" line="Who are you, what may you do, and does the program hold? Three questions that come back in each chip." able={['compute how long a stolen password file survives', 'explain why a passkey resists a perfect false page', 'judge a session, a role model and a memory defence', 'read an alarm rate without being fooled']} topics={[['0.1', 'Passwords', 'A race against a graphics card'], ['0.2', 'MFA and passkeys', 'What a false page can and cannot pass on'], ['0.3', 'Biometrics', 'Two curves and a threshold'], ['0.4', 'Sessions', 'After the login, a string is you'], ['0.5', 'Authorization', 'Who may do what'], ['0.6', 'Memory and injection', 'Input that becomes a command'], ['0.7', 'A whole breach', 'From one click to the ransom']]} /> },
  { id: 'map', title: 'General security asks three questions, one after the other', notes: 'Use this as the map of the module. Click a leaf to see how it works, how it falls, and its main defence. The order matters: a perfect login is useless if the session leaks, and both are useless if a memory error lets the attacker skip them.', Body: Map0 },
  { id: 'terms', title: 'Eight pairs of terms to keep apart', notes: 'The most expensive confusion is the first one. A system can know exactly who you are and still show you the data of another person. The fourth decides how strong a secret must be. Cover the answers and test yourself.', Body: Terms0 },
  { id: 'handover', title: 'Each layer hands your identity to the next, and each can lose it', notes: 'Follow one user from left to right. The attacker needs only one of the five. This explains a trend: since logins became strong, attackers steal the session after the login, or go around it through recovery.', Body: Handover },
  { id: 'store', lesson: '0.1', title: 'The way of storing decides what a stolen file is worth', notes: 'Read the last column from top to bottom. The step that matters most is the last one, memory. A graphics card has thousands of cores and only some gigabytes of RAM. If each guess needs its own block of memory, most cores have nothing to do. bcrypt ignores everything after 72 bytes, so long phrases need care.', refs: ['owasp', 'argon'], Body: Store },
  { id: 'crack', lesson: '0.1', title: 'A password is a race: size of the space against speed of the guess', notes: 'Start with 8 letters and SHA-256: about five seconds. Then change one thing at a time. Length beats everything else. All numbers assume that a machine chose the password at random. People do not, and a cracker tries leaked and common passwords first, so a password that a person invented falls much sooner. NIST now asks for at least 15 characters when the password is the only factor, and forbids rules about special characters.', refs: ['hashcat', 'owasp', 'nist63'], Body: Crack },
  { id: 'salt', lesson: '0.1', title: 'Salt makes each user a separate search', notes: 'Switch between the two views. Without salt, equal passwords look equal, and a table computed in advance works on each stolen file. Salt is not secret and does not slow down one guess. That is the job of the slow function. The stored values here come from a simple checksum, for illustration.', refs: ['oechslin'], Body: Salt },
  { id: 'offline', lesson: '0.1', title: 'A short secret is safe only where somebody counts the guesses', notes: 'Set 20 bits, a six-digit PIN. Offline it falls at once, even with a slow hash. Inside a secure chip with one try an hour, the average is decades. The mathematics did not change, only who does the counting. One try an hour is a simplification: real devices raise the waiting time step by step.', Body: Offline },
  { id: 'factors', lesson: '0.2', title: 'Only a signature that contains the site stops a false login page', notes: 'Read the second column: everything a person can type, a person can type in the wrong place. The third column is less known. An app code uses a secret that the server also has, so a stolen server file produces valid codes. Cells are a summary judgement, click them for the reason.', refs: ['nist63', 'quest'], Body: Factors },
  { id: 'relay', lesson: '0.2', title: 'A false page passes a correct code on in less than a second', notes: 'Walk through the steps. Each message is genuine: the right password, the right code, the right user. Only the place is wrong, and nothing in the code says where it was typed. At the end the thief has the session, so changing the password alone does not throw them out.', Body: Relay },
  { id: 'passkey', lesson: '0.2', title: 'A passkey signs the name of the site, so a false page gets nothing', notes: 'Compare the two cases. The origin is written by the browser and checked by the server. The user cannot be tricked, because the user is not asked. If a developer removes the origin check on the server, one forgotten subdomain is enough for an attack.', refs: ['nist63'], Body: PasskeyFlow },
  { id: 'passtypes', lesson: '0.2', title: 'Phishing resistance comes from the origin, copy resistance from the chip', notes: 'These are two separate promises. Both kinds resist phishing. Only the second one keeps the key in one chip, and that promise has a budget: in 2024 a side channel in a widely used library allowed a key to be extracted with physical access and laboratory equipment.', refs: ['nist63'], Body: PassTypes },
  { id: 'threshold', lesson: '0.3', title: 'A biometric is a detector with a threshold, not a certainty', notes: 'Move the threshold. Red is the stranger who gets in, gold is the owner who stays outside. A single number such as “99.9 % accurate” hides where the threshold was. NIST asks for a false match rate of 1 in 10,000 or better. To show 1 in 50,000 you need at least 150,000 independent comparisons without an error, by the rule of three.', refs: ['jain', 'nist63'], Body: Threshold },
  { id: 'onetomany', lesson: '0.3', title: 'Searching a database multiplies the error by its size', notes: 'Set 1 in 100,000 and 2,000 people: a stranger gets in with 2 %. Then move to a million. The same sensor, a different question. This is why a match in a large database is a hint and never proof.', refs: ['jain'], Body: OneToMany },
  { id: 'biochain', lesson: '0.3', title: 'The finger is only the first of five places to attack', notes: 'Published error rates describe a stranger who simply tries. They say nothing about somebody who prepares. For a chip designer the interesting places are the link and the decision: a wire that says “match” can be forced, the release of a key cannot be forged so easily.', refs: ['jain'], Body: BioChain },
  { id: 'sessions', lesson: '0.4', title: 'A session is a look-up or a signature, and each fails differently', notes: 'The two designs move the truth to different places. The signed token saves a look-up and pays with slow revocation. The mistake “alg: none” deserves attention: the message chose how it was verified. The same pattern comes back in secure boot.', Body: TwoSessions },
  { id: 'cookies', lesson: '0.4', title: 'Each cookie flag stops one theft, and none stops malware', notes: 'Each row has one clear job, so you need several of them. The last column is the important one. Malware that copies the cookie store beats all four flags. Only a short life and a key that cannot be copied make the loot worthless.', Body: Cookies },
  { id: 'oauth', lesson: '0.4', title: 'In single sign-on, each random value closes one hole', notes: 'Go through the four steps and name the hole that each value closes: state against answers that were planted, the exact address against wrong delivery, PKCE against a stolen code. RFC 9700 asks for this flow and advises against the older implicit flow. An access token is not a proof of identity. That is what the ID token is for.', refs: ['oauth'], Body: OAuth },
  { id: 'tokenlife', lesson: '0.4', title: 'The life of a token trades server load against reaction time', notes: 'At 24 hours, a dismissed employee still works until tomorrow. At 5 minutes, 10,000 users cost about 33 checks a second, which is little. The bars show direction, not scale. Binding the token to a key answers the second question: from where does a stolen copy work?', refs: ['oauth'], Body: TokenLife },
  { id: 'matrix', lesson: '0.5', title: 'One table of rights, read by column or by row', notes: 'Click a column, then a row. The rights are the same, and the easy question changes. With an access list, a program names an object and the system uses the rights of whoever runs it. With a capability, the name and the right are one thing, and that removes the confused deputy.', refs: ['lampson', 'hardy'], Body: AccessMatrix },
  { id: 'models', lesson: '0.5', title: 'Five models answer “who may do what” with different rules', notes: 'In practice you combine them: roles for the coarse shape, a few attributes for the exceptions. Two principles from 1975 stand above all models, least privilege and fail-safe defaults. Write tests for what must be refused. Teams usually test only what must work.', refs: ['saltzer', 'rbac'], Body: Models },
  { id: 'insilicon', lesson: '0.5', title: 'The review of an SoC is a review of authorization', notes: 'Take each row and find it in your own chip. For each master and each slave ask: what can it reach, who sets the rule, and is the rule locked after boot? The last row is the most common finding.', refs: ['saltzer', 'hardy'], Body: InSilicon },
  { id: 'blast', lesson: '0.5', title: 'Least privilege decides how large a theft becomes', notes: 'One stolen session, four rules. The emergency override is needed, a doctor must be able to open any file. Without a limit it cancels the whole protection. The last number counts 80 assigned patients and 3 files an hour for 8 hours.', refs: ['saltzer'], Body: Blast },
  { id: 'overflow', lesson: '0.6', title: 'Seventeen bytes make an administrator, and nothing crashes', notes: 'Raise the number slowly. 16 is fine. At 17 the next variable changes. At 25 the canary dies. Switch the canary off and go to 48: now the return address belongs to the attacker. Compilers put arrays next to the canary and simple variables below them, which removes this particular layout.', refs: ['sok'], Body: Overflow },
  { id: 'memerrors', lesson: '0.6', title: 'Memory errors break bounds or lifetime, in C and in RTL', notes: 'The last column is for hardware people. The bug is the same, only the language changes. An assertion such as “write enable implies not full” costs one line, and a formal tool can prove it for each input.', refs: ['sok', 'bleed'], Body: MemErrors },
  { id: 'ladder', lesson: '0.6', title: 'Each defence removes a technique, and only a safe language removes the bug', notes: 'Each row was an answer to the way in the row before. A 4-bit tag stops 15 of 16 attempts: excellent to detect a campaign against a million phones, weak against one attacker who may try again. Google reports that memory errors fell below 20 % of the vulnerabilities of Android in 2025, mainly because new code is written in safe languages.', refs: ['sok', 'rop', 'rust'], Body: Ladder },
  { id: 'inject', lesson: '0.6', title: 'In an injection, the input moves the border of the command', notes: 'Try the honest user O’Brien first. The bug is visible long before an attacker comes. Then try the third input. A prepared statement sends the command first, so that its structure is fixed before any data arrive. No character in the data can change it.', Body: Inject },
  { id: 'breach', lesson: '0.7', title: 'A breach is a chain, and each link makes noise', notes: 'The attacker has to succeed at each stage, and entry has to work only once. With a click rate of 1 % and 500 employees, the chance that nobody clicks is 0.99 to the power 500, about 0.7 %. So plan for the click and work on the links behind it.', refs: ['cisa', 'ir'], Body: Breach },
  { id: 'malware', lesson: '0.7', title: 'Malware is classified by how it spreads and what it wants', notes: 'Real programs belong to several rows. A Trojan can install an infostealer, whose loot is sold to a ransomware group. The classic words virus and worm describe how it spreads, the others describe the goal or the hiding place.', Body: Malware },
  { id: 'tls', lesson: '0.7', title: 'TLS proves the name of the server, not its honesty', notes: 'The handshake does three jobs: a fresh key, a proof of the name, and protection of each record. The lock in the browser means that the connection is private. It never meant that the other side is good. Lesson 4.3 opens each of these parts.', refs: ['tls'], Body: Tls },
  { id: 'baserate', lesson: '0.7', title: 'When attacks are rare, most alarms are false', notes: 'Start: a million events, 10 attacks, 0.1 % false alarms. About 1,000 alarms and 1 % of them real. Then lower the false alarm rate, or ask for a second sign, and watch the share of red. A third way is an account that nobody uses: each login there is an alarm without a false rate.', refs: ['axelsson'], Body: BaseRate },
  { id: 'response', lesson: '0.7', title: 'The first hour is decided by answers written before', notes: 'A backup is a claim, a restore test is evidence. If the attacker reached the firmware, a clean disk does not help: then you need verified boot and attestation, which are lessons of module 6.', refs: ['ir'], Body: Response },
  { id: 'cases', title: 'Decide: five situations from daily work', notes: 'Answer first, then read the reason. If you miss one, go back to its lesson through the contents list.', Body: Quiz0 },
  { id: 'summary', title: 'What to take from this module', notes: 'Six sentences to say without looking, and six formulas to use without a calculator. Before you use any of them, ask first: what do you protect, and from whom?', Body: Sum0 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Simulated and illustrative parts are named as such on their slide or in its notes.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 0, refs, slides }
