import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { LabShell, Segmented, Stat, Toggle } from '../components/ui'
import { apiCall, type ApiGuard, certCheck, firewall, type Packet, type Policy, type Rules, sameOrigin, stolenCan, THEFT } from '../lib/netlab'
import { Panel, Split, Verdict } from './foundations'

const Row = ({ good, title, text }: { good: boolean; title: string; text: string }) => (
  <div className={`rounded-xl border p-3 text-sm ${good ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-rose-400/40 bg-rose-500/10'}`}>
    <b className="flex items-center gap-2">{good ? <Check size={16} className="shrink-0 text-emerald-300" /> : <X size={16} className="shrink-0 text-rose-300" />}{title}</b><p className="mt-1 text-ink-300">{text}</p>
  </div>
)

/* ------------------------------------------------------------------ netarch: NAT */
const HOSTS = [['laptop', '192.168.1.10', 51000], ['phone', '192.168.1.11', 51000], ['camera', '192.168.1.20', 4000]] as const
export function NatWalk() {
  const [sent, setSent] = useState<number[]>([])
  const [inbound, setInbound] = useState(false)
  return (
    <LabShell title="NAT: three devices behind one address" intro="Your router has one public address. Let each device open a connection and watch the table it keeps. Then let a stranger knock."
      takeaway="The router can deliver a reply only because an entry was made when the device asked. A stranger finds no entry. That is a side effect, not a firewall: a port forward or a device that opens the door itself removes it.">
      <Split stage={<div className="space-y-3"><Panel className="!p-2"><table className="w-full table-fixed text-[11px] sm:text-xs"><thead><tr className="text-ink-400"><th className="p-1.5 text-left">inside</th><th className="p-1.5 text-left">outside (public)</th></tr></thead>
        <tbody>{sent.length === 0 && <tr><td colSpan={2} className="p-2 text-ink-400">The table is empty.</td></tr>}{sent.map((i, n) => <tr key={i} className="font-mono"><td className="p-1.5">{HOSTS[i][1]}:{HOSTS[i][2]}</td><td className="p-1.5 text-emerald-300">203.0.113.5:{40001 + n}</td></tr>)}</tbody></table></Panel>
        {inbound && <Verdict ok>A packet from a stranger to 203.0.113.5:8080 matches no entry, so the router has nowhere to send it and drops it.</Verdict>}</div>}>
        {HOSTS.map(([n], i) => <button key={n} className="btn-ghost w-full" disabled={sent.includes(i)} onClick={() => setSent([...sent, i])}>The {n} opens a web page</button>)}
        <button className="btn-primary w-full" onClick={() => setInbound(true)}>A stranger knocks</button>
        <button className="btn-ghost w-full" onClick={() => { setSent([]); setInbound(false) }}>Reset</button>
        <p className="text-xs text-ink-400">203.0.113.0/24 is reserved for examples (RFC 5737).</p>
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ https */
export function CertificateCheck() {
  const [c, setC] = useState({ nameOk: true, inDate: true, trustedCA: false, hasKey: false })
  const v = certCheck(c)
  return (
    <LabShell title="Would the browser accept this server?" intro="Someone on the café Wi-Fi answers instead of your bank. Choose what they managed to obtain."
      takeaway="An attacker needs all four: a trusted signature, the right name, valid dates and the private key. A padlock says who holds the key for the name in the address bar, not that the owner is honest.">
      <Split stage={<div className="space-y-2"><Verdict ok={!v.ok}>{v.ok ? 'The attacker is accepted. ' : 'The attacker is refused. '}{v.why}</Verdict></div>}>
        <Toggle label="Signed by a trusted authority" checked={c.trustedCA} onChange={(trustedCA) => setC({ ...c, trustedCA })} />
        <Toggle label="Name matches the address" checked={c.nameOk} onChange={(nameOk) => setC({ ...c, nameOk })} />
        <Toggle label="Dates are valid" checked={c.inDate} onChange={(inDate) => setC({ ...c, inDate })} />
        <Toggle label="Holds the private key" checked={c.hasKey} onChange={(hasKey) => setC({ ...c, hasKey })} />
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ perimeter */
const PACKETS: [string, Packet][] = [
  ['A visitor opens your web page', { from: 'internet', to: 'server', port: 443 }],
  ['A scanner tries SSH from the internet', { from: 'internet', to: 'server', port: 22 }],
  ['You use SSH from the sofa', { from: 'home', to: 'server', port: 22 }],
  ['A guest’s phone probes your laptop', { from: 'guest', to: 'laptop', port: 445 }],
  ['The answer to a page you asked for', { from: 'internet', to: 'laptop', port: 51000, reply: true }],
]
export function FirewallRules() {
  const [r, setR] = useState<Rules>({ denyByDefault: false, stateful: false, web: true, sshFromHome: true, sshFromAnywhere: true, segmentGuests: false })
  const set = (k: keyof Rules) => (v: boolean) => setR({ ...r, [k]: v })
  const want = [true, false, true, false, true], got = PACKETS.map(([, p]) => firewall(r, p)), right = got.filter((g, i) => g.pass === want[i]).length
  return (
    <LabShell title="Write the firewall policy" intro="Five packets arrive. Change the rules until the three you want get through and the two you do not are dropped."
      takeaway="Default deny with a few narrow rules, memory of connections you opened yourself, and guests in their own segment. A firewall judges addresses and ports: it does not read the request inside the allowed one.">
      <Split stage={<div className="space-y-2">{PACKETS.map(([n], i) => <Row key={n} good={got[i].pass === want[i]} title={`${n}: ${got[i].pass ? 'passes' : 'dropped'}`} text={got[i].why} />)}</div>}>
        <Toggle label="Deny anything not allowed" checked={r.denyByDefault} onChange={set('denyByDefault')} />
        <Toggle label="Remember open connections" checked={r.stateful} onChange={set('stateful')} />
        <Toggle label="Allow web, port 443" checked={r.web} onChange={set('web')} />
        <Toggle label="Allow SSH from home" checked={r.sshFromHome} onChange={set('sshFromHome')} />
        <Toggle label="Allow SSH from anywhere" checked={r.sshFromAnywhere} onChange={set('sshFromAnywhere')} />
        <Toggle label="Guests in a separate segment" checked={r.segmentGuests} onChange={set('segmentGuests')} />
        <Stat label="Decided as you wanted" value={`${right} of 5`} tone={right === 5 ? 'good' : 'warn'} />
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ websec */
const BASE = 'https://bank.example/account'
const OTHERS = ['https://bank.example/help', 'http://bank.example/account', 'https://shop.bank.example/account', 'https://bank.example:8443/account', 'https://bank.example.evil.test/account']
export function SameOriginLab() {
  const [open, setOpen] = useState<string[]>([])
  return (
    <LabShell title="Which page may read your bank page?" intro={`Your tab shows ${BASE}. Guess for each address whether its script may read that page, then tap it.`}
      takeaway="Origin means scheme, host and port, all three. The path does not matter. A look-alike or a subdomain is a different origin. Cross-site scripting defeats the rule because the attacker's code then runs inside the bank's own origin.">
      <div className="space-y-2">{OTHERS.map((u) => open.includes(u)
        ? <Row key={u} good={sameOrigin(BASE, u)} title={u} text={sameOrigin(BASE, u) ? 'Same origin: it may read the page.' : 'Different origin: it may not read the page.'} />
        : <button key={u} className="btn-ghost w-full break-all font-mono text-xs" onClick={() => setOpen([...open, u])}>{u}</button>)}</div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ apisec */
export function ApiAuthz() {
  const [g, setG] = useState<ApiGuard>({ login: true, owner: false, allowList: false })
  const calls = [
    ['A stranger asks for invoice 1041', { user: null, invoice: 1041 }],
    ['Ali asks for his invoice 1041', { user: 'ali', invoice: 1041 }],
    ['Ali changes the number to 1042', { user: 'ali', invoice: 1042 }],
    ['Ali saves his profile with "role": "admin"', { user: 'ali', invoice: 1041, setRole: true }],
  ] as const
  return (
    <LabShell title="Three checks of an API" intro="The same four requests reach your practice server. Switch its checks on one by one."
      takeaway="Login answers who is asking. It does not answer whether this object is theirs, or which fields they may write. Those two checks live in your own code, because only it knows who owns what.">
      <Split stage={<div className="space-y-2">{calls.map(([n, q]) => { const a = apiCall(g, q); return <Row key={n} good={!a.bad} title={`${n} → ${a.status}`} text={a.text} /> })}</div>}>
        <Toggle label="Require login" checked={g.login} onChange={(login) => setG({ ...g, login })} />
        <Toggle label="Check who owns the object" checked={g.owner} onChange={(owner) => setG({ ...g, owner })} />
        <Toggle label="Accept only listed fields" checked={g.allowList} onChange={(allowList) => setG({ ...g, allowList })} />
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ cloud */
export function IamBlastRadius() {
  const [p, setP] = useState<Policy>({ actions: 'all', buckets: 'all', temporary: false })
  const done = THEFT.filter(([, a, t]) => stolenCan(p, a, t)).length
  return (
    <LabShell title="A leaked key: how far does it reach?" intro="The script that uploads your results has a credential, and it leaks. Choose what the policy granted."
      takeaway="The script needs one action on one bucket. Everything beyond that is a gift to whoever steals the credential. A temporary credential does not narrow the rights, it limits how long they can be used.">
      <Split stage={<div className="space-y-2">{THEFT.map(([n, a, t]) => { const can = stolenCan(p, a, t); return <Row key={n} good={!can} title={n} text={can ? 'The thief can do this.' : 'Refused.'} /> })}
        <Verdict ok={p.temporary}>{p.temporary ? 'The stolen credential stops working when it expires.' : 'A long-lived key works until somebody notices and disables it.'}</Verdict></div>}>
        <div className="label">Actions allowed</div><Segmented value={p.actions} onChange={(actions) => setP({ ...p, actions })} options={[{ value: 'upload', label: 'upload' }, { value: 'storage', label: 'all storage' }, { value: 'all', label: 'everything' }]} />
        <div className="label">Resources</div><Segmented value={p.buckets} onChange={(buckets) => setP({ ...p, buckets })} options={[{ value: 'results', label: 'results only' }, { value: 'all', label: 'all' }]} />
        <Toggle label="Temporary credential (role)" checked={p.temporary} onChange={(temporary) => setP({ ...p, temporary })} />
        <Stat label="Thefts possible" value={`${done} of 4`} tone={done <= 1 ? 'good' : 'bad'} />
      </Split>
    </LabShell>
  )
}
