import { AlertTriangle, Check, ShieldCheck, X } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { Chart, LabShell, Segmented, Slider, Stat, Toggle } from '../components/ui'
import { humanTime } from '../lib/hw'
import { crackSeconds, falseAccept, falseReject, GENUINE, HASHES, IMPOSTOR } from '../lib/labmath'

/** Stage on the left (pinned on phones), controls on the right. */
export const Split = ({ stage, children }: { stage: ReactNode; children: ReactNode }) => (
  <div className="grid gap-4 lg:grid-cols-[1fr_290px]"><div className="lab-stage min-w-0">{stage}</div><div className="min-w-0 space-y-3">{children}</div></div>
)
/** One line of result: held or broken, and why. */
export const Verdict = ({ ok, children }: { ok: boolean; children: ReactNode }) => (
  <div role="status" className={`flex gap-3 rounded-xl border p-3 text-sm ${ok ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100' : 'border-rose-400/40 bg-rose-500/10 text-rose-100'}`}>
    {ok ? <ShieldCheck size={18} className="mt-0.5 shrink-0" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0" />}<span>{children}</span>
  </div>
)
export const Panel = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`rounded-2xl border border-white/[.06] bg-ink-950/60 p-4 ${className}`}>{children}</div>

/* ------------------------------------------------------------------ 0.1 */
const ALPHABETS = [{ value: '10', label: 'digits' }, { value: '26', label: 'a–z' }, { value: '62', label: 'letters + digits' }, { value: '95', label: 'all keys' }] as const
export function PasswordCracking() {
  const [len, setLen] = useState(8), [abc, setAbc] = useState<(typeof ALPHABETS)[number]['value']>('62')
  const [hash, setHash] = useState<(typeof HASHES)[number]['id']>('sha256')
  const [salt, setSalt] = useState(false), [human, setHuman] = useState(false)
  const space = human ? 1e9 : Number(abc) ** len, users = 1e6
  const bar = (h: (typeof HASHES)[number]) => Math.max(0, Math.min(1, (Math.log10(crackSeconds(space, h.rate, users, salt).one) + 3) / 16))
  const t = crackSeconds(space, HASHES.find((h) => h.id === hash)!.rate, users, salt)
  return (
    <LabShell title="Password cracking: a race against a graphics card" intro="A thief has the password file of a shop with one million customers. Choose the password and how the shop stored it, and see how long the race takes."
      takeaway="The guessing rates are round numbers for one graphics card and change with hardware. The ratio is the lesson: the slow hash costs the shop a fraction of a second and the thief a factor of a million. A password that people pick falls anyway.">
      <Split stage={<Panel>
        <div className="space-y-4">{HASHES.map((h) => { const s = crackSeconds(space, h.rate, users, salt).one, ok = s > 3.15e8; return (
          <div key={h.id} className={h.id === hash ? '' : 'opacity-45'}><div className="flex justify-between gap-2 text-sm"><span>{h.name}</span><b className={ok ? 'text-emerald-300' : 'text-rose-300'}>{humanTime(s)}</b></div>
            <div className="mt-1 h-3 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${bar(h) * 100}%`, background: ok ? '#34d399' : '#f87171' }} /></div></div>) })}</div>
        <div className="mt-4 grid grid-cols-2 gap-2"><Stat label="One customer" value={humanTime(t.one)} tone={t.one > 3.15e8 ? 'good' : 'bad'} sub="on average" /><Stat label="All million" value={humanTime(t.all)} tone={t.all > 3.15e8 ? 'good' : 'bad'} sub={salt ? 'each one alone' : 'all at once'} /></div>
      </Panel>}>
        <Segmented value={hash} onChange={setHash} options={HASHES.map((h) => ({ value: h.id, label: h.id }))} />
        <Toggle label="A salt for each customer" checked={salt} onChange={setSalt} hint="The same password no longer gives the same hash" />
        <Toggle label="A password a person picked" checked={human} onChange={setHuman} color="#f87171" hint="Ahmed2010! is in a list of about a billion guesses" />
        {!human && <><Slider label="Length" value={len} min={4} max={16} onChange={setLen} /><Segmented value={abc} onChange={setAbc} options={[...ALPHABETS]} /></>}
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ 0.2 */
const METHODS = [
  { id: 'pw', name: 'Password only', falls: { fake: 'The page has the password. The thief logs in.', sim: 'Not needed: the password is enough.', push: 'Not needed: the password is enough.', leak: 'The password is on a list from another site.' } },
  { id: 'sms', name: 'Code by SMS', falls: { fake: 'You type the code into the fake page, and it is used within seconds.', sim: 'The thief moved your number to their SIM card and receives the code.' } },
  { id: 'totp', name: 'App code', falls: { fake: 'The code is valid for 30 seconds. The page needs two.' } },
  { id: 'push', name: 'Push message', falls: { fake: 'The thief starts a login, and you approve “your” login.', push: 'After the twentieth message at 3 a.m. somebody presses yes.' } },
  { id: 'key', name: 'Passkey', falls: {} as Record<string, string> },
] as const
const ATTACKS = [['leak', 'Leaked list'], ['fake', 'Live phishing'], ['sim', 'SIM swap'], ['push', 'Push fatigue']] as const
export function PhishMethods() {
  const [m, setM] = useState<string>('sms'), [a, setA] = useState<string>('fake')
  const method = METHODS.find((x) => x.id === m)!, fall = (id: string, at: string) => (METHODS.find((x) => x.id === id)!.falls as Record<string, string>)[at]
  const hit = fall(m, a)
  return (
    <LabShell title="Phishing against every login method" intro="Pick a login method and an attack. In every case the thief already knows, or gets, the password."
      takeaway="A code can be typed into the wrong page, because a person decides where. A passkey signs the address of the page, so the wrong page has nothing to ask for. The remaining weak point is account recovery: an SMS reset brings the SMS back.">
      <Split stage={<div className="space-y-3"><Panel className="!p-2"><table className="w-full table-fixed text-[11px] sm:text-xs"><thead><tr><th />{ATTACKS.map(([id, n]) => <th key={id} className="px-0.5 py-1.5 font-medium text-ink-400">{n}</th>)}</tr></thead>
        <tbody>{METHODS.map((x) => <tr key={x.id}><th className={`p-1.5 text-left font-semibold ${x.id === m ? 'text-ink-100' : 'text-ink-400'}`}>{x.name}</th>{ATTACKS.map(([id, n]) => { const f = fall(x.id, id), on = x.id === m && id === a; return <td key={id} className="p-1"><button aria-label={`${x.name}, ${n}`} onClick={() => { setM(x.id); setA(id) }} className={`grid h-9 w-full place-items-center rounded-lg ${f ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'} ${on ? 'ring-2 ring-white/70' : ''}`}>{f ? <X size={16} /> : <Check size={16} />}</button></td> })}</tr>)}</tbody></table></Panel>
        <Verdict ok={!hit}>{hit ?? (m === 'key' ? (a === 'fake' ? 'The browser looks for a key for this address and finds none. Nothing is sent.' : 'There is no secret on the server and no code to send, so the attack has nothing to take.') : 'The second factor is still missing, so the login fails.')}</Verdict></div>}>
        <div className="label">Login method</div>
        <div className="grid grid-cols-2 gap-2">{METHODS.map((x) => <button key={x.id} aria-pressed={x.id === m} onClick={() => setM(x.id)} className={x.id === m ? 'btn-primary' : 'btn-ghost'}>{x.name}</button>)}</div>
        <p className="text-sm text-ink-300">Falls to <b>{Object.keys(method.falls).length}</b> of 4 attacks.</p>
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ 0.3 */
export function BiometricThreshold() {
  const [t, setT] = useState(0.58), [people, setPeople] = useState(1000)
  const far = falseAccept(t), frr = falseReject(t), n = 120
  const curve = (g: { mean: number; sd: number }) => Array.from({ length: n + 1 }, (_, i) => Math.exp(-(((i / n - g.mean) / g.sd) ** 2) / 2) / g.sd)
  const search = 1 - (1 - far) ** people, pct = (v: number) => (v < 1e-5 ? '< 0.001 %' : `${(v * 100).toPrecision(2)} %`)
  return (
    <LabShell title="Biometric threshold: which mistake do you prefer?" intro="Each reading gives a score between 0 and 1. The threshold decides from which score on it is “you”. Move it."
      takeaway="No threshold removes both mistakes. Unlocking your own phone compares you with one person; finding a face in a crowd compares it with everybody, and the false accepts add up. The curves are a model, not measurements of a product.">
      <Split stage={<Panel><Chart height={190} xLabel="score" series={[{ data: curve(IMPOSTOR), color: '#f87171', width: 2.5, label: 'strangers' }, { data: curve(GENUINE), color: '#34d399', width: 2.5, label: 'you' }]} markers={[{ x: t * n, color: '#fbbf24', label: 'threshold' }]} />
        <div className="mt-3 grid grid-cols-2 gap-2"><Stat label="A stranger gets in" value={pct(far)} tone={far < 1e-3 ? 'good' : 'bad'} sub="false accept" /><Stat label="You stay outside" value={pct(frr)} tone={frr < 0.03 ? 'good' : 'warn'} sub="false reject" /></div></Panel>}>
        <Slider label="Threshold" value={t} min={0.3} max={0.9} step={0.01} onChange={setT} />
        <Slider label="People in the database" value={people} min={1} max={5000} step={1} onChange={setPeople} />
        <Stat label="A stranger matches somebody" value={pct(search)} tone={search < 0.01 ? 'good' : 'bad'} sub={`compared with ${people.toLocaleString('en')} people`} />
        <div className="flex gap-2"><button className="btn-ghost" onClick={() => setT(0.5)}>Cinema card</button><button className="btn-ghost" onClick={() => setT(0.68)}>Bank vault</button></div>
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ 0.4 */
export function SessionTheft() {
  const [f, setF] = useState({ http: false, secure: false, same: false, short: false, bind: false })
  const set = (k: keyof typeof f) => (v: boolean) => setF({ ...f, [k]: v })
  const rows: [string, boolean, string, string][] = [
    ['A script injected into the page', f.http, 'HttpOnly: the script cannot read the cookie. It can still click in your name, so fix the injection too.', 'document.cookie is sent to the thief.'],
    ['A listener on open Wi-Fi', f.secure, 'Secure: the cookie is never sent without TLS.', 'One request over http, and the cookie is in the air.'],
    ['A form on another site', f.same, 'SameSite: the browser leaves the cookie out of requests from elsewhere.', 'The browser adds your cookie, and the transfer goes through.'],
    ['Malware copies the browser files', f.bind, 'Bound to a key in the device’s chip: the copied cookie is useless elsewhere.', f.short ? 'It works, until the short session ends.' : 'It works for weeks, with no password and no second factor.'],
  ]
  const held = rows.filter((r) => r[1]).length
  return (
    <LabShell title="Session theft and cookie flags" intro="After the login a small cookie is you. Four thieves want it. Turn the protections on one at a time."
      takeaway="Each flag closes one road, not all of them. The strong login at the door does not help if the string behind the door can be copied.">
      <Split stage={<div className="space-y-2">{rows.map(([n, ok, good, bad]) => <div key={n} className={`rounded-xl border p-3 text-sm transition ${ok ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-rose-400/40 bg-rose-500/10'}`}><b className="flex items-center gap-2">{ok ? <Check size={16} className="text-emerald-300" /> : <X size={16} className="text-rose-300" />}{n}</b><p className="mt-1 text-ink-300">{ok ? good : bad}</p></div>)}</div>}>
        <Panel className="break-all font-mono text-xs">Set-Cookie: id=9f3c…{f.http && '; HttpOnly'}{f.secure && '; Secure'}{f.same && '; SameSite=Lax'}{f.short && '; Max-Age=900'}</Panel>
        <Toggle label="HttpOnly" checked={f.http} onChange={set('http')} /><Toggle label="Secure" checked={f.secure} onChange={set('secure')} /><Toggle label="SameSite" checked={f.same} onChange={set('same')} />
        <Toggle label="Session ends after 15 minutes" checked={f.short} onChange={set('short')} /><Toggle label="Bound to a key in the device" checked={f.bind} onChange={set('bind')} />
        <Stat label="Thieves stopped" value={`${held} of 4`} tone={held === 4 ? 'good' : 'warn'} />
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ 0.5 */
const PEOPLE = ['Nurse', 'Doctor', 'Finance', 'IT admin'] as const
const THINGS = [['Patient files', 40], ['Drug orders', 25], ['Bills', 15], ['Server set-up', 20]] as const
const NEED = [[1, 0, 0, 0], [1, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
export function PermissionDamage() {
  const [g, setG] = useState(() => NEED.map((r) => r.map(() => 1))), [thief, setThief] = useState(3)
  const damage = (i: number) => THINGS.reduce((t, [, w], j) => t + (g[i][j] ? w : 0), 0)
  const blocked = NEED.flatMap((r, i) => r.map((n, j) => (n && !g[i][j] ? `${PEOPLE[i]}: ${THINGS[j][0].toLowerCase()}` : ''))).filter(Boolean)
  const minimal = NEED.every((r, i) => r.every((n, j) => n === g[i][j]))
  return (
    <LabShell title="Permissions and damage" intro="A small hospital gave everybody access to everything, because it was easier. Tap the cells to change that, then steal an account."
      takeaway="The stolen password was the same in every case. The damage was decided long before, in this table. The administrator does not need patient files to run the server.">
      <Split stage={<div className="space-y-3"><Panel className="!p-2"><table className="w-full table-fixed text-[11px] sm:text-xs"><thead><tr><th />{THINGS.map(([n]) => <th key={n} className="px-0.5 py-1.5 font-medium text-ink-400">{n}</th>)}</tr></thead><tbody>{PEOPLE.map((p, i) => <tr key={p}><th className={`p-1.5 text-left ${i === thief ? 'text-rose-300' : 'text-ink-200'}`}>{p}</th>{THINGS.map(([n], j) => <td key={n} className="p-1"><button aria-label={`${p}: ${n}`} aria-pressed={!!g[i][j]} onClick={() => setG(g.map((r, a) => r.map((v, b) => (a === i && b === j ? 1 - v : v))))} className={`grid h-9 w-full place-items-center rounded-lg ${g[i][j] ? (i === thief ? 'bg-rose-500/40 text-rose-100' : 'bg-indigo-500/30 text-indigo-100') : 'bg-white/[.04] text-ink-400'}`}>{g[i][j] ? <Check size={15} /> : '–'}</button></td>)}</tr>)}</tbody></table></Panel>
        <div className="grid grid-cols-2 gap-2"><Stat label={`Stolen: ${PEOPLE[thief]}`} value={`${damage(thief)} % exposed`} tone={damage(thief) > 65 ? 'bad' : damage(thief) > 30 ? 'warn' : 'good'} /><Stat label="Work blocked" value={blocked.length || 'nothing'} tone={blocked.length ? 'bad' : 'good'} sub={blocked[0]} /></div></div>}>
        <div className="label">Steal the account of</div>
        <div className="grid grid-cols-2 gap-2">{PEOPLE.map((p, i) => <button key={p} aria-pressed={i === thief} className={i === thief ? 'btn-primary' : 'btn-ghost'} onClick={() => setThief(i)}>{p}</button>)}</div>
        <button className="btn-ghost w-full" onClick={() => setG(NEED.map((r) => [...r]))}>Show the least privilege</button>
        {minimal && <Verdict ok>Everybody can work, and no single account opens everything.</Verdict>}
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ 0.6 */
const TARGET = 'open_admin'
export function BufferOverflow() {
  const [input, setInput] = useState('Sara'), [bounds, setBounds] = useState(false), [canary, setCanary] = useState(false), [nx, setNx] = useState(false)
  const mem = useMemo(() => {
    const cells = [...Array(8).fill(['', 'buf']), ...(canary ? Array(2).fill(['C7', 'canary']) : []), ...Array(4).fill(['', 'ret'])].map((c) => [...c, false] as [string, string, boolean])
    const data = bounds ? input.slice(0, 8) : input
    ;[...data].slice(0, cells.length).forEach((ch, i) => { cells[i] = [ch, cells[i][1], true] })
    return cells
  }, [input, bounds, canary])
  const hit = (k: string) => mem.some((c) => c[1] === k && c[2]), over = hit('ret'), smashed = hit('canary')
  const state = !over && !smashed ? (bounds && input.length > 8 ? ['The copy stops after 8 letters. The rest is refused.', true] : ['The name fits. The function returns to its caller.', true])
    : canary ? ['The canary changed. The program stops before it returns.', true]
    : nx ? ['The return address is overwritten. Injected code cannot run, but the jump can still go to code that already exists.', false]
    : ['The return address is overwritten. The program jumps where the input says.', false]
  return (
    <LabShell title="Buffer overflow, letter by letter" intro="The program keeps 8 letters for a name. Beside it, the stack holds the address to return to. Type more than 8 letters."
      takeaway="Canaries and non-executable memory catch or limit the mistake. A bounds check removes it, and memory-safe languages do that check for every access.">
      <Split stage={<div className="space-y-3"><Panel><div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">{mem.map(([ch, kind, w], i) => <div key={i} className={`rounded-lg border p-1.5 text-center font-mono transition ${kind === 'buf' ? (w ? 'border-emerald-400/60 bg-emerald-500/15' : 'border-white/10') : w ? 'border-rose-400 bg-rose-500/30' : kind === 'canary' ? 'border-amber-400/60 bg-amber-500/10' : 'border-indigo-400/60 bg-indigo-500/10'}`}><div className="h-6 text-base">{ch || (kind === 'ret' ? '·' : '')}</div><div className="text-[10px] text-ink-400">{kind === 'buf' ? 'name' : kind === 'ret' ? 'return' : 'canary'}</div></div>)}</div></Panel><Verdict ok={state[1] as boolean}>{state[0]}</Verdict></div>}>
        <label className="block"><span className="label">Name</span><input className="input w-full font-mono" value={input} maxLength={16} onChange={(e) => setInput(e.target.value)} /></label>
        <button className="btn-ghost w-full" onClick={() => setInput(`AAAAAAAA${canary ? 'AA' : ''}${TARGET.slice(0, 4)}`)}>Fill in the attack</button>
        <Toggle label="Canary" checked={canary} onChange={setCanary} hint="A secret value that is checked before returning" />
        <Toggle label="Non-executable stack" checked={nx} onChange={setNx} />
        <Toggle label="Bounds check" checked={bounds} onChange={setBounds} color="#22c55e" hint="Copy at most 8 letters" />
      </Split>
    </LabShell>
  )
}
