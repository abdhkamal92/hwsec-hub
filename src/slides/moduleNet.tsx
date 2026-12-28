import { useState } from 'react'
import { apiCall, certCheck, type Cert, firewall, type Rules, sameOrigin, stolenCan, type Policy, THEFT } from '../lib/netlab'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, Dim, Key, Lanes, Matrix, type Msg, Num, Points, Range, Split, Stack, Steps, Summary, Table, Taxonomy, tint, type Tone, tone, Txt, V } from './parts'
import type { Deck, Slide } from './types'

const Toggle = ({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: string }) => <Btn on={on} onClick={() => set(!on)}>{children}: {on ? 'on' : 'off'}</Btn>
const Verdict = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => <div className="rounded-xl px-5 py-4" style={{ background: tint(ok ? 'green' : 'red', 20), fontSize: 20, lineHeight: 1.4 }}>{children}</div>

/* ---------------------------------------------------------------- overview */
const WHO: Branch[] = [
  { name: 'On the path', note: 'sees your packets', t: 'red', leaves: [
    { name: 'Same Wi-Fi', facts: [['Can', 'Pose as the router with ARP'], ['Defence', 'TLS end to end; separate networks']] },
    { name: 'Provider or route', facts: [['Can', 'Drop, delay, watch, misroute'], ['Defence', 'TLS; route origin validation']] },
    { name: 'False DNS', facts: [['Can', 'Send you elsewhere'], ['Defence', 'DNSSEC, and certificate checks']] }] },
  { name: 'At your door', note: 'talks to your services', t: 'gold', leaves: [
    { name: 'Open port', facts: [['Can', 'Attack whatever program listens'], ['Defence', 'Firewall, VPN, patching']] },
    { name: 'API caller', facts: [['Can', 'Ask for somebody else’s object'], ['Defence', 'Ownership check on every request']] },
    { name: 'Web input', facts: [['Can', 'Turn data into code'], ['Defence', 'Encoding, prepared statements']] }] },
  { name: 'Holding your keys', note: 'is you, for the system', t: 'violet', leaves: [
    { name: 'Stolen password', facts: [['Can', 'Log in to VPN or cloud'], ['Defence', 'Second factor, passkeys']] },
    { name: 'Leaked key', facts: [['Can', 'Use every right of the key'], ['Defence', 'Narrow, short-lived credentials']] }] },
]
const Who = () => <Taxonomy root="Where can an attacker stand?" branches={WHO} start={[0, 0]} />
const Terms = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['MAC / IP address', 'Reaches the direct neighbour', 'Reaches across the internet'],
  ['TCP / UDP', 'Connection, ordered, resent', 'Just send; easy to forge the sender'],
  ['Encryption / authentication', 'Nobody else can read', 'You know who is on the other end'],
  ['Authentication / authorization', 'Who are you?', 'May you do this to that object?'],
  ['NAT / firewall', 'Rewrites addresses', 'Decides what may pass'],
  ['VPN / Zero Trust', 'Puts you inside a network', 'Trusts no location; checks each request'],
  ['XSS / CSRF', 'Attacker’s code runs as the site', 'Your browser sends a request for another site'],
  ['Provider / customer duty', 'Buildings, hardware, hypervisor', 'Identities, data, configuration'],
]} />

/* ---------------------------------------------------------------- from zero: how things work, before anything is attacked */
type Node = [step: number, label: string, sub: string, x: number, y: number, t: Tone]
/** A diagram that grows: a node or a link is drawn once its step is reached. */
const Grow = ({ i, nodes, links }: { i: number; nodes: Node[]; links: [step: number, a: number, b: number][] }) => (
  <svg viewBox="0 0 760 420" className="w-full" role="img" aria-label={nodes.filter((n) => n[0] <= i).map((n) => n[1]).join(', ')}>
    {links.filter((l) => l[0] <= i).map(([, a, b]) => <line key={`${a}-${b}`} x1={nodes[a][3]} y1={nodes[a][4]} x2={nodes[b][3]} y2={nodes[b][4]} stroke="var(--d-line)" strokeWidth={5} />)}
    {nodes.filter((n) => n[0] <= i).map(([st, label, sub, x, y, t]) => <g key={label}><rect x={x - 92} y={y - 40} width={184} height={80} rx={12} fill="var(--d-bg)" /><rect x={x - 92} y={y - 40} width={184} height={80} rx={12} fill={tint(t, st === i ? 34 : 18)} stroke={tone(t)} strokeWidth={st === i ? 3 : 1.5} /><Txt x={x} y={y - 4} size={20} b>{label}</Txt><Txt x={x} y={y + 22} size={15} c="var(--d-mut)">{sub}</Txt></g>)}
  </svg>
)
/** Envelopes inside envelopes; `n` of them are drawn around the message. */
const Nest = ({ n, layers, core }: { n: number; layers: [name: string, says: string, t: Tone][]; core: string }) => layers.slice(0, n).reduce<React.ReactNode>(
  (inner, [name, says, t]) => <div className="rounded-xl border-2 px-4 py-2.5" style={{ borderColor: tone(t), background: tint(t, 10) }}><div style={{ fontSize: 17 }}><b style={{ color: tone(t) }}>{name}</b> — {says}</div><div className="mt-2">{inner}</div></div>,
  <div className="rounded-lg px-4 py-3 font-mono" style={{ background: 'var(--d-card)', fontSize: 18 }}>{core}</div>)

const Build = () => <Steps cols="380px minmax(0, 1fr)" steps={[['Two machines', 'A cable joins them. Each can send bits to the other.'], ['A home network', 'A switch or Wi-Fi access point lets many machines share. Your address here is a local one.'], ['A router', 'It joins your network to other networks, and passes each packet one hop further.'], ['The internet', 'Thousands of networks joined by routers. No single owner.'], ['Client and server', 'The client asks. The server is a program that waits to be asked.']]} view={(i) => <Grow i={i} nodes={[[0, 'your laptop', 'client', 110, 90, 'blue'], [0, 'your phone', 'client', 110, 320, 'blue'], [1, 'switch / Wi-Fi', 'local network', 330, 205, 'green'], [2, 'router', 'the door out', 500, 205, 'gold'], [3, 'the internet', 'many routers', 650, 90, 'violet'], [4, 'web server', 'waits for requests', 650, 320, 'red']]} links={[[0, 0, 1], [1, 0, 2], [1, 1, 2], [2, 2, 3], [3, 3, 4], [4, 4, 5]]} />} />
const Envelope = () => <Steps cols="380px minmax(0, 1fr)" steps={[['The message', 'What the program wants to say.'], ['Add the port (TCP or UDP)', 'Which program at the other end.'], ['Add the IP address', 'Which machine in the world. It stays the same along the way, unless NAT rewrites it.'], ['Add the MAC address', 'Which neighbour takes it next. Replaced at every router.']]} view={(i) => <Stack center gap={14}><Nest n={i} core="“please send me the home page”" layers={[['TCP', 'to port 443', 'gold'], ['IP', 'from 192.168.1.20 to 203.0.113.80', 'blue'], ['Link', 'to the router’s MAC', 'green']]} /><Dim>A packet is this whole bundle. The receiver opens it from the outside in.</Dim></Stack>} />
const Visit = () => <Steps cols="380px minmax(0, 1fr)" steps={[['Ask for the address', 'You typed a name. Machines need a number, so you ask DNS, the internet’s directory.'], ['Get the number', 'The answer is an IP address.'], ['Open a connection', 'TCP: hello, hello back, agreed.'], ['Ask for the page', 'An HTTP request, protected by TLS (next lesson).'], ['Receive it', 'The server answers and the browser draws the page.']]} view={(i) => <Lanes w={720} gap={48} actors={[['your browser', 'blue'], ['DNS', 'violet'], ['web server', 'gold']]} upto={[1, 2, 5, 6, 7][i]} msgs={[[0, 1, 'where is example.com?', 'violet'], [1, 0, '203.0.113.80', 'violet'], [0, 2, 'SYN', 'blue'], [2, 0, 'SYN-ACK', 'gold'], [0, 2, 'ACK', 'blue'], [0, 2, 'GET /', 'blue'], [2, 0, '200 OK + the page', 'gold']]} />} />

const HTTPX: [string, string, string, string][] = [
  ['Read the home page', 'GET / HTTP/1.1\nHost: shop.example', 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Welcome</h1>', 'GET asks to read. 200 means it worked.'],
  ['Ask for a missing page', 'GET /nothing HTTP/1.1\nHost: shop.example', 'HTTP/1.1 404 Not Found', 'The server is there; that page is not.'],
  ['Send a login form', 'POST /login HTTP/1.1\nHost: shop.example\n\nuser=ali&password=…', 'HTTP/1.1 200 OK\nSet-Cookie: session=7f3a…', 'POST sends data. The cookie is how the server remembers you afterwards.'],
]
function Http() {
  const [k, set] = useState(0)
  const [name, req, res, say] = HTTPX[k]
  return <Stack center gap={18}><div className="flex gap-3">{HTTPX.map((x, i) => <Btn key={x[0]} on={k === i} onClick={() => set(i)}>{x[0]}</Btn>)}</div><Split><Stack gap={8}><Dim>{name}: the browser sends</Dim><Code size={18}>{req}</Code></Stack><Stack gap={8}><Dim>The server answers</Dim><Code size={18}>{res}</Code></Stack></Split><Key>{say}</Key></Stack>
}
const Locks = () => <Table size={20} pad={14} cols="24% 40% 36%" head={['Tool', 'What it does', 'Everyday picture']} rows={[
  ['Symmetric key', 'One secret locks and unlocks. Fast.', 'One house key, two copies. How do you hand over the copy?'], ['Public and private key', 'A pair: one half is published, one half never leaves its owner.', 'An open padlock anyone can close; only you can open it.'], ['Digital signature', 'Made with the private half, checked with the public half.', 'A seal only you can stamp and anyone can inspect.'], ['Certificate', 'A signed statement: this public key belongs to this name.', 'An identity card issued by an office you already trust.'],
]} />
const Paint = () => <Steps cols="380px minmax(0, 1fr)" steps={[['Agree in public', 'Both use p = 23 and g = 5. Anyone may see them.'], ['Each picks a secret', 'Browser: a = 6. Server: b = 15. Neither is ever sent.'], ['Each sends a mixture', 'gᵃ mod p and gᵇ mod p go over the network.'], ['Each mixes again', 'Both reach the same number. A listener saw 23, 5, 8 and 19 only.']]} view={(i) => <Stack center gap={18}><Split><Num label="browser keeps" value={i > 0 ? 'a = 6' : '—'} t="blue" /><Num label="server keeps" value={i > 0 ? 'b = 15' : '—'} t="gold" /></Split><Code size={20}>{['public:  p = 23,  g = 5', 'secrets stay at home', 'browser → 5⁶ mod 23 = 8\nserver  → 5¹⁵ mod 23 = 19', 'browser: 19⁶ mod 23 = 2\nserver:  8¹⁵ mod 23 = 2'][i]}</Code><Dim>Toy numbers. Real ones are so large, or use elliptic curves, that nobody can work backwards from what was sent.</Dim></Stack>} />

const PKTS: [string, string, number, number][] = [['a visitor reads your website', 'from the internet, port 443', 0, 0], ['a stranger tries to log in', 'from the internet, port 22 (SSH)', 0, 1], ['you log in from your laptop', 'from your laptop, port 22 (SSH)', 1, 1]]
function Doorman() {
  const [k, set] = useState(0)
  const hit = k === 0 ? 0 : k === 2 ? 1 : 2
  return (
    <Split cols="330px minmax(0, 1fr)" gap={30}>
      <Stack center gap={12}><Dim>Send a packet to your server</Dim>{PKTS.map((x, i) => <div key={x[0]}><Btn on={k === i} onClick={() => set(i)}>{x[0]}</Btn></div>)}</Stack>
      <Stack center gap={18}><Code size={19}>{`packet: ${PKTS[k][1]}`}</Code><Table test={false} size={19} cols="12% 40% 22% 26%" head={['#', 'From', 'Port', 'Action']} rows={[['1', 'anyone', '443', 'allow'], ['2', 'your laptop', '22', 'allow'], ['3', 'anyone', 'any', 'deny']].map((r, i) => (i === hit ? r.map((c) => <b key={c} style={{ color: tone(i === 2 ? 'red' : 'green') }}>{c}</b>) : r))} /><Key>Read from the top; the first rule that matches decides. Here: rule {hit + 1}.</Key></Stack>
    </Split>
  )
}
const Tunnel = () => <Steps cols="380px minmax(0, 1fr)" steps={[['Your normal packet', 'Addressed to a machine inside your home.'], ['Encrypt it', 'The whole packet, addresses included, becomes unreadable bytes.'], ['Wrap it', 'A new outer packet is addressed to your home’s public address.'], ['Unwrap at home', 'The gateway removes the wrapper, decrypts and delivers.']]} view={(i) => <Stack center gap={16}><Nest n={i === 0 || i === 3 ? 0 : i} core={i === 1 || i === 2 ? '▓▓ encrypted: inner packet ▓▓' : 'to 192.168.1.10 (your server): “show the files”'} layers={[['Sealed', 'only your gateway has the key', 'green'], ['Outer packet', 'from the café to your home’s public address', 'blue']]} /><Dim>Someone in the café sees only the outer packet.</Dim></Stack>} />
const Words = () => <Table size={20} pad={12} cols="24% 76%" head={['Word', 'Meaning, before we use it']} rows={[
  ['Identity', 'The account a person or a device is known by.'], ['Authentication', 'Proving you are that identity: password, key, fingerprint.'], ['MFA', 'Two different kinds of proof, such as a password and a phone or security key.'], ['Authorization', 'What that identity is allowed to do, decided after authentication.'], ['Policy', 'The written rules that the decision follows.'], ['Log', 'The record of who asked for what, and the answer.'],
]} />

const Page = () => <Steps cols="380px minmax(0, 1fr)" steps={[['HTML: the content', 'Headings, text, forms. The structure of the page.'], ['CSS: the look', 'Colours, sizes, positions.'], ['JavaScript: the behaviour', 'A real program that runs on your machine and can change the page or send requests.']]} view={(i) => <Split><Code size={18}>{['<h1>My lab</h1>\n<button>Count</button>', '<h1>My lab</h1>\n<button>Count</button>\n\nbutton { background: gold }', '<h1>My lab</h1>\n<button>Count</button>\n\nbutton { background: gold }\n\nbutton.onclick =\n  () => n = n + 1'][i]}</Code><Stack center gap={14}><div className="rounded-xl px-6 py-5 text-center" style={{ background: 'var(--d-card)' }}><b style={{ fontSize: 26 }}>My lab</b><div className="mt-3"><Counter styled={i > 0} live={i > 1} /></div></div><Dim>{i < 2 ? 'The button does nothing yet.' : 'Press it: code in your own browser answers, with no server involved.'}</Dim></Stack></Split>} />
function Counter({ styled, live }: { styled: boolean; live: boolean }) {
  const [n, set] = useState(0)
  return <button onClick={() => live && set(n + 1)} className="rounded-lg border px-5 py-2 font-semibold" style={{ fontSize: 18, borderColor: 'var(--d-line)', background: styled ? tint('gold', 40) : 'transparent' }}>Count{live ? `: ${n}` : ''}</button>
}
const Ticket = () => <Steps cols="380px minmax(0, 1fr)" steps={[['You log in', 'You prove who you are once.'], ['The server hands out a ticket', 'A random session number, kept in a list on the server.'], ['The browser stores it', 'This small stored value is the cookie.'], ['It comes back by itself', 'The browser attaches it to later requests to that site, like a cloakroom ticket.']]} view={(i) => <Lanes w={700} gap={70} actors={[['browser', 'blue'], ['server', 'gold']]} upto={[1, 2, 3, 4][i]} msgs={[[0, 1, 'name + password', 'blue'], [1, 0, 'Set-Cookie: session=7f3a', 'gold'], [0, 0, 'cookie stored', 'blue'], [0, 1, 'GET /orders + session=7f3a', 'blue']]} />} />
const USERS: [string, string, string][] = [['1', 'ali', 'Cairo'], ['2', 'mona', 'Mansoura'], ['3', 'sara', 'Giza']]
function Db() {
  const [id, set] = useState('2')
  return <Split cols="minmax(0, 1fr) 460px" gap={32}><Stack center gap={16}><Table test={false} size={20} cols="20% 40% 40%" head={['id', 'name', 'city']} rows={USERS.map((r) => (r[0] === id ? r.map((c) => <b key={c} style={{ color: tone('green') }}>{c}</b>) : r))} /><div className="flex gap-3">{USERS.map((r) => <Btn key={r[0]} on={id === r[0]} onClick={() => set(r[0])}>id {r[0]}</Btn>)}</div></Stack><Stack center gap={18}><Code size={19}>{`SELECT name, city\nFROM users\nWHERE id = ${id};`}</Code><Key>A database keeps tables. The server program asks it questions written as text, in a language called SQL.</Key></Stack></Split>
}

const METHODS: [string, string, string][] = [['GET /invoices/1041', '200\n{ "id": 1041,\n  "total": 250,\n  "paid": false }', 'Read one thing.'], ['POST /invoices', '201 Created\n{ "id": 1042 }', 'Create a new thing.'], ['PATCH /invoices/1041', '200\n{ "id": 1041,\n  "paid": true }', 'Change part of a thing.'], ['DELETE /invoices/1041', '204 No Content', 'Remove it.']]
function Menu() {
  const [k, set] = useState(0)
  return <Split cols="minmax(0, 1fr) 420px" gap={32}><Stack center gap={12}><Dim>A program orders from the menu. The path names the thing, the method names the action.</Dim>{METHODS.map((m, i) => <div key={m[0]}><Btn on={k === i} onClick={() => set(i)}>{m[0]}</Btn></div>)}</Stack><Stack center gap={18}><Code size={19}>{METHODS[k][1]}</Code><Key>{METHODS[k][2]} The reply is data in JSON: names and values, for a program to read, not a page for a person.</Key></Stack></Split>
}
const Badge = () => <Steps cols="380px minmax(0, 1fr)" steps={[['Log in once', 'The program presents a password or a key.'], ['Receive a token', 'A signed text saying who you are and until when, like a visitor badge with an expiry time.'], ['Show it every time', 'Each request carries the token.'], ['The server decides', 'Is the badge genuine and in date? May this person do this to that thing?']]} view={(i) => <Lanes w={700} gap={70} actors={[['app', 'blue'], ['API', 'gold']]} upto={[1, 2, 3, 4][i]} msgs={[[0, 1, 'log in', 'blue'], [1, 0, 'token, valid 15 minutes', 'gold'], [0, 1, 'GET /invoices/1041 + token', 'blue'], [1, 0, '200, or 401, or 403', 'green']]} />} />
const Codes = () => <Table size={20} pad={14} cols="14% 30% 56%" head={['Code', 'Name', 'What the server is telling you']} rows={[
  ['200', 'OK', 'Done, here is the answer'], ['401', 'Unauthorized', 'I do not know who you are: no valid proof'], ['403', 'Forbidden', 'I know who you are, and you may not do this'], ['404', 'Not Found', 'No such thing (or I will not say it exists)'], ['429', 'Too Many Requests', 'Slow down: you reached a limit'], ['500', 'Internal Server Error', 'My own program failed'],
]} />

function Slice() {
  const [n, set] = useState(3)
  const names = ['web', 'database', 'test', 'AI job', 'build', 'backup']
  return <Split cols="minmax(0, 1fr) 420px" gap={32}><Stack center gap={14}><div className="grid grid-cols-3 gap-3">{names.slice(0, n).map((x, i) => <div key={x} className="rounded-xl px-3 py-4 text-center" style={{ background: tint(i % 2 ? 'gold' : 'blue', 22), fontSize: 18 }}><b>{x}</b><div style={{ fontSize: 15, color: 'var(--d-mut)' }}>virtual machine</div></div>)}</div><div className="rounded-xl px-5 py-3 text-center" style={{ background: tint('violet', 25), fontSize: 19 }}>hypervisor: the program that shares the hardware out</div><div className="rounded-xl px-5 py-3 text-center" style={{ background: 'var(--d-card)', fontSize: 19 }}>one physical server in the provider’s building</div></Stack><Stack center gap={22}><Range label="Virtual machines on it" value={n} min={1} max={6} onChange={set} /><Key>Each behaves like its own computer, created in minutes and deleted when done. You rent the slice, not the box.</Key></Stack></Split>
}
const Parts = () => <Chain items={[
  { name: 'Compute', note: 'where programs run', t: 'blue', facts: [['Forms', 'Virtual machine, container, function'], ['Picture', 'A rented workstation']] },
  { name: 'Storage', note: 'where data rests', t: 'green', facts: [['Forms', 'Object storage in “buckets”, disks, databases'], ['Picture', 'A rented warehouse']] },
  { name: 'Network', note: 'who can reach what', t: 'gold', facts: [['Forms', 'Private networks, firewall rules, public addresses'], ['Picture', 'Corridors and doors']] },
  { name: 'Identity (IAM)', note: 'who may do what', t: 'violet', facts: [['Forms', 'Users, roles, policies, keys'], ['Picture', 'The badge office']] },
]} />
const Order = () => <Steps cols="380px minmax(0, 1fr)" steps={[['You ask', 'A web console, a command or a script sends an API request: “create a server”.'], ['Identity is checked', 'The request is signed with your credential.'], ['Policy decides', 'May this identity do this action on this resource?'], ['It happens and is logged', 'The resource appears, the meter starts, the log records it.']]} view={(i) => <Lanes w={720} gap={66} actors={[['you / script', 'blue'], ['cloud API', 'violet'], ['server', 'green']]} upto={[1, 2, 3, 5][i]} msgs={[[0, 1, 'create a server', 'blue'], [1, 1, 'who signed this?', 'violet'], [1, 1, 'allowed by policy?', 'violet'], [1, 2, 'create', 'green'], [1, 0, 'ready, billing started', 'violet']]} />} />

/* ---------------------------------------------------------------- 1.1 */
const Layers = () => <Chain items={[
  { name: 'Application', note: 'HTTP, DNS, SSH', t: 'violet', facts: [['Address', 'Names and URLs'], ['Job', 'What the user wants']] },
  { name: 'Transport', note: 'TCP, UDP', t: 'gold', facts: [['Address', 'Port, 16 bits'], ['Job', 'Reach the right program']] },
  { name: 'Internet', note: 'IP', t: 'blue', facts: [['Address', 'IP, 32 or 128 bits'], ['Job', 'Reach any machine, hop by hop']] },
  { name: 'Link', note: 'Ethernet, Wi-Fi', t: 'green', facts: [['Address', 'MAC, 48 bits'], ['Job', 'Reach the direct neighbour']] },
]} />
const PATH: [string, string, string][] = [
  ['Name to address', 'DNS answers', 'a forged answer sends you elsewhere'], ['Local hop', 'ARP finds the router', 'anyone on the link may claim to be it'], ['Translation', 'NAT rewrites address and port', 'not a filter for what you start'],
  ['Routing', 'each router picks the next hop', 'a false announcement steals traffic'], ['Connection', 'TCP: SYN, SYN-ACK, ACK', 'a flood of half-open connections'], ['Application', 'the request is sent', 'readable and changeable unless TLS protects it'],
]
const Request = () => <Steps cols="420px minmax(0, 1fr)" steps={PATH.map(([a, b]) => [a, b] as [string, string])} view={(i) => <Stack center gap={20}><Num label={`Step ${i + 1} of 6 trusts somebody`} value={PATH[i][0]} t="gold" /><Verdict ok={false}>{PATH[i][2]}</Verdict><Dim>None of the first five steps asks for proof by design.</Dim></Stack>} />
function Nat() {
  const [n, set] = useState(0)
  const rows = ([['laptop', '192.168.1.20:50211', '203.0.113.7:40001'], ['phone', '192.168.1.21:50211', '203.0.113.7:40002'], ['camera', '192.168.1.30:1883', '203.0.113.7:40003']] as const).slice(0, n)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={32}>
      <Stack center gap={18}>
        <div className="flex gap-3">{['laptop', 'phone', 'camera'].map((x, i) => <Btn key={x} on={n > i} disabled={n !== i} onClick={() => set(i + 1)}>{x} sends</Btn>)}<Btn onClick={() => set(0)}>Clear</Btn></div>
        <Table test={false} size={19} cols="24% 40% 36%" head={['Device', 'Inside', 'Seen outside']} rows={n ? rows.map((r) => [...r]) : [['—', 'no entry yet', '—']]} />
        <Dim>A packet from outside with no matching line has nowhere to go and is dropped.</Dim>
      </Stack>
      <Stack center gap={20}><Num label="Entries in the router’s table" value={String(n)} /><Key>NAT hides your devices from uninvited callers. It does nothing about the calls your devices make.</Key></Stack>
    </Split>
  )
}
const Trust = () => <Table size={18} pad={10} cols="11% 30% 24% 35%" head={['Step', 'Trust assumed, and the attack', 'Defence', 'What the defence does not do']} rows={[
  ['DNS', 'The answer is genuine: poisoned cache', 'DNSSEC signatures', 'Does not hide the question'],
  ['ARP', 'The replier owns the address: spoofing', 'Switch checks, separate networks', 'Useless on a network you do not control'],
  ['BGP', 'A network announces only its own: hijack', 'Route origin validation', 'Does not check the whole path'],
  ['TCP', 'A SYN means a real client: flood', 'SYN cookies', 'Not against a flood that fills the link'],
  ['UDP', 'The source is true: amplification', 'Providers filter forged sources', 'Only if many providers do it'],
]} />
function Amplify() {
  const [f, set] = useState(50), [rate, setR] = useState(100)
  const out = (f * rate) / 1000
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={26}><Range label="Answer size ÷ query size" value={f} min={1} max={100} onChange={set} show={`${f} ×`} /><Range label="Attacker’s own bandwidth, Mbit/s" value={rate} min={10} max={1000} step={10} onChange={setR} /><Code size={19}>{`query  (source = victim)  ──►  open DNS server
answer (${f} × larger)      ──►  victim`}</Code></Stack>
      <Stack center gap={20}><Num label="Arrives at the victim" value={`${out.toFixed(1)} Gbit/s`} t="red" /><Key>It works because UDP needs no handshake, so the sender address can be forged.</Key><Dim>Headers are ignored.</Dim></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 1.2 */
const HS: Msg[] = [[0, 1, 'ClientHello + DH value', 'blue'], [1, 0, 'DH value', 'gold'], [1, 0, 'certificate + signature', 'gold'], [0, 0, 'check chain, name, dates, signature', 'green'], [0, 1, 'Finished, then encrypted data', 'blue']]
const Handshake = () => <Steps cols="330px minmax(0, 1fr)" steps={[['Hello', 'The browser offers a fresh Diffie-Hellman value.'], ['Server’s value', 'Both sides can now compute the same key.'], ['Proof of identity', 'DH alone does not say who answered.'], ['Check', 'Any failure ends the connection.'], ['Data', 'Encrypted with an AEAD cipher: a changed bit is rejected.']]} view={(i) => <Stack center><Lanes actors={[['browser', 'blue'], ['server', 'gold']]} msgs={HS} upto={i + 1} gap={70} w={700} /></Stack>} />
function CertCheck() {
  const [c, set] = useState<Cert>({ trustedCA: true, nameOk: true, inDate: true, hasKey: true })
  const r = certCheck(c)
  return (
    <Split cols="minmax(0, 1fr) 460px" gap={32}>
      <Stack center gap={16}>{([['trustedCA', 'Chain ends at a trusted root'], ['nameOk', 'Name matches the address'], ['inDate', 'Within its dates'], ['hasKey', 'Server holds the private key']] as [keyof Cert, string][]).map(([k, t]) => <div key={k}><Btn on={c[k]} t={c[k] ? 'green' : 'red'} onClick={() => set({ ...c, [k]: !c[k] })}>{c[k] ? '✓' : '✗'} {t}</Btn></div>)}</Stack>
      <Stack center gap={20}><Verdict ok={r.ok}>{r.why}</Verdict><Key>A padlock means: an encrypted channel to the holder of a key for this name. It does not mean the owner is honest.</Key></Stack>
    </Split>
  )
}
const Chainpki = () => <Chain start={2} items={[
  { name: 'Root CA', note: 'shipped with your system', t: 'violet', facts: [['Trust', 'Because it is in your root store'], ['Risk', 'A rogue root makes any name look right']] },
  { name: 'Intermediate', note: 'signed by the root', t: 'blue', facts: [['Job', 'Issues site certificates, so the root key stays offline']] },
  { name: 'Site certificate', note: 'name, public key, dates', t: 'green', facts: [['Usually', 'Domain validated: the requester controls the name'], ['Proof', 'The server signs the handshake with the private key']] },
]} />
const Limits = () => <Table size={18} pad={10} cols="23% 29% 22% 26%" head={['Weak point', 'Attack', 'Defence', 'Limit of the defence']} rows={[
  ['First visit over HTTP', 'Keep the victim on HTTP', 'HSTS and preload', 'First visit without preload'],
  ['The authority', 'Mis-issued certificate', 'Transparency logs', 'Detects after issuing'],
  ['The user', 'Look-alike name, valid certificate', 'Passkeys', 'People do not read addresses'],
  ['The device', 'Rogue root installed', 'Device management', 'Malware with admin rights'],
  ['The client code', 'Check disabled “for testing”', 'Test with a bad certificate', 'Only if the test exists'],
  ['The endpoints', 'Malware on either side', 'Endpoint security', 'TLS protects the wire, not the ends'],
]} />

/* ---------------------------------------------------------------- 1.3 */
function Fw() {
  const [r, set] = useState<Rules>({ denyByDefault: true, stateful: true, web: true, sshFromHome: true, sshFromAnywhere: false, segmentGuests: true })
  const P2 = [['Internet → web, 443', { from: 'internet', to: 'server', port: 443 }], ['Internet → SSH, 22', { from: 'internet', to: 'server', port: 22 }], ['Home → SSH, 22', { from: 'home', to: 'server', port: 22 }], ['Guest → laptop, 445', { from: 'guest', to: 'laptop', port: 445 }], ['Reply to your own request', { from: 'internet', to: 'laptop', port: 50211, reply: true }]] as const
  return (
    <Split cols="330px minmax(0, 1fr)" gap={30}>
      <Stack center gap={10}>{([['denyByDefault', 'Deny by default'], ['stateful', 'Stateful'], ['web', 'Allow web 443'], ['sshFromHome', 'SSH from home'], ['sshFromAnywhere', 'SSH from anywhere'], ['segmentGuests', 'Separate guests']] as [keyof Rules, string][]).map(([k, t]) => <div key={k}><Toggle on={r[k]} set={(v) => set({ ...r, [k]: v })}>{t}</Toggle></div>)}</Stack>
      <Stack center gap={8}>{P2.map(([name, p]) => { const x = firewall(r, p); return <div key={name} className="flex items-center gap-4 rounded-xl px-5 py-3" style={{ background: tint(x.pass ? 'green' : 'red', 18), fontSize: 18 }}><b style={{ width: 250 }}>{name}</b><b style={{ width: 62, color: tone(x.pass ? 'green' : 'red') }}>{x.pass ? 'PASS' : 'DROP'}</b><span style={{ color: 'var(--d-mut)', fontSize: 16 }}>{x.why}</span></div> })}</Stack>
    </Split>
  )
}
function Segments() {
  const [flat, set] = useState(true)
  const nodes: [string, number, number][] = [['camera', 120, 90], ['laptop', 640, 90], ['server', 640, 300], ['instrument', 120, 300]]
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={32}>
      <Stack center gap={16}>
        <svg viewBox="0 0 760 390" className="w-full" role="img" aria-label="A flat network and a segmented one">
          {nodes.slice(1).map(([n, x, y]) => <line key={n} x1={120} y1={90} x2={x} y2={y} stroke={flat ? tone('red') : 'var(--d-line)'} strokeWidth={4} strokeDasharray={flat ? undefined : '8 8'} />)}
          {!flat && <line x1={380} y1={20} x2={380} y2={370} stroke={tone('green')} strokeWidth={8} />}
          {nodes.map(([n, x, y], i) => <g key={n}><rect x={x - 100} y={y - 34} width={200} height={68} rx={12} fill="var(--d-bg)" /><rect x={x - 100} y={y - 34} width={200} height={68} rx={12} fill={tint(i === 0 ? 'red' : flat ? 'red' : x > 380 ? 'green' : 'gold', 28)} stroke={tone(i === 0 ? 'red' : flat ? 'red' : x > 380 ? 'green' : 'gold')} /><Txt x={x} y={y + 7} size={20} b>{i === 0 ? 'hacked camera' : n}</Txt></g>)}
        </svg>
        <div className="flex gap-3"><Btn on={flat} onClick={() => set(true)}>One flat network</Btn><Btn on={!flat} onClick={() => set(false)}>Two segments</Btn></div>
      </Stack>
      <Stack center gap={20}><Num label="Machines the camera can reach" value={flat ? '3' : '1'} t={flat ? 'red' : 'green'} /><Key>Segmentation does not stop the first break-in. It limits what that break-in reaches.</Key><Dim>It fails quietly through exceptions: an any-to-any rule, a machine with two network cards, one admin password on both sides.</Dim></Stack>
    </Split>
  )
}
const Vpn = () => <Steps cols="380px minmax(0, 1fr)" steps={[['Without a VPN', 'To reach home you must open a port to the whole world.'], ['Tunnel', 'The packet is encrypted and carried inside another packet.'], ['At the gateway', 'It is unwrapped and continues as if you sat there.'], ['Stolen login', 'The thief gets the same seat you had.']]} view={(i) => <Stack center gap={20}><Code size={19}>{['internet ──► router:22 ──► server\n   anyone may knock', 'outer: café → home gateway\n  [ encrypted: laptop → server ]', 'gateway decrypts\n  laptop → server  (inside the home network)', 'stolen password, no second factor\n  → the intruder is "inside"'][i]}</Code><Verdict ok={i === 1 || i === 2}>{['An exposed service must be perfect for ever.', 'The café sees that you talk to home, not what you say.', 'A VPN protects the path to the gateway, not the laptop.', 'Colonial Pipeline, 2021: a VPN account with a leaked password and no second factor.'][i]}</Verdict></Stack>} />
const Zero = () => <Table size={20} pad={14} cols="30% 34% 36%" head={['Question', 'Castle model', 'Zero Trust']} rows={[
  ['What earns trust?', 'Being inside', 'Identity, device and need, each time'], ['A stolen laptop inside', 'Reaches most things', 'Only what that identity may, if checks pass'], ['Main cost', 'A wall to maintain', 'Identity, inventory, logging, policy'], ['What must not fall', 'The wall', 'The identity and policy systems'],
]} />

/* ---------------------------------------------------------------- 1.4 */
const Runs = () => <Chain items={[
  { name: 'Browser', note: 'runs HTML, CSS, JavaScript', t: 'blue', facts: [['Controlled by', 'Its user, who may be the attacker'], ['Sends', 'Cookies automatically']] },
  { name: 'Server program', note: 'answers requests', t: 'gold', facts: [['Must', 'Check every decision again'], ['Builds', 'The page, from data']] },
  { name: 'Database', note: 'keeps the data', t: 'green', facts: [['Risk', 'Text joined into a query becomes a command']] },
]} />
function Origin() {
  const urls = ['https://bank.example/account', 'https://bank.example:443/x', 'http://bank.example/', 'https://bank.example:8443/', 'https://api.bank.example/', 'https://bank.example.evil.io/']
  const [u, set] = useState(1)
  const same = sameOrigin(urls[0], urls[u])
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={32}>
      <Stack center gap={10}><Dim>The page is at <b>{urls[0]}</b>. Click another address.</Dim>{urls.slice(1).map((x, i) => <div key={x}><Btn on={u === i + 1} onClick={() => set(i + 1)}>{x}</Btn></div>)}</Stack>
      <Stack center gap={20}><Num label="Same origin?" value={same ? 'Yes' : 'No'} t={same ? 'green' : 'red'} /><Key>Origin = scheme, host and port. Script of one origin cannot read the answers of another, unless that server allows it (CORS). It may still send requests.</Key></Stack>
    </Split>
  )
}
const Four = () => <Matrix corner="Fix that helps" first={250} rows={['Cross-site scripting', 'Request forgery (CSRF)', 'Injection (SQL, shell)', 'Broken access control']} cols={['encode output', 'SameSite / token', 'prepared statements', 'server check']} start={[0, 0]} cells={[[2, 0, 0, 0], [0, 2, 0, 1], [0, 0, 2, 0], [0, 0, 0, 2]]} why={{ 0: 'The attacker’s script runs as the site. Encode user text so it stays text; CSP is a second layer.', 1: 'Cookies are sent automatically. SameSite cookies or an anti-forgery token stop the foreign page.', 2: 'Data must never be joined into a command.', 3: 'The server must check this user against this object, on every request. First item of the OWASP Top 10.' }} />
function Xss() {
  const [enc, set] = useState(false)
  const text = '<img src=x onerror=alert(1)>'
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={32}>
      <Stack center gap={16}><Dim>A comment typed by a stranger:</Dim><Code size={19}>{text}</Code><Dim>What the server writes into the page:</Dim><Code size={19}>{enc ? '&lt;img src=x onerror=alert(1)&gt;' : text}</Code><Toggle on={enc} set={set}>Encode on output</Toggle></Stack>
      <Stack center gap={20}><Verdict ok={enc}>{enc ? 'The browser shows the characters. Nothing runs.' : 'The browser builds an element and runs the handler, with the reader’s session.'}</Verdict><Key>HttpOnly stops script from reading the cookie, not from acting inside your session.</Key></Stack>
    </Split>
  )
}
const Embedded = () => (
  <Split cols="minmax(0, 1fr) 420px" gap={34}>
    <Stack center gap={16}><Code size={19}>{`# a "ping" page on a router
system("ping " + address)

address = 8.8.8.8; cat /etc/shadow`}</Code><Verdict ok={false}>Typed text became part of a shell command, running with full rights.</Verdict></Stack>
    <Stack center gap={18}><Points size={19} items={['Routers, cameras and instruments have web pages, often written quickly and rarely updated.', 'Fix in the code: no shell; pass the address as one argument after checking its form.', 'Fix around it: update, change the default password, keep the page off the internet.']} /></Stack>
  </Split>
)

/* ---------------------------------------------------------------- 1.5 */
const Callers = () => <Table size={19} pad={12} cols="17% 33% 22% 28%" head={['Method', 'What it is', 'Strength', 'Weakness']} rows={[
  ['API key', 'A long static secret', 'Simple', 'Rarely expires; leaks from code and apps'], ['Session cookie', 'A reference to server state', 'Easy to revoke', 'Made for browsers'], ['JWT access token', 'Signed claims: who, for whom, until when', 'No lookup needed', 'Readable; hard to revoke early'], ['Mutual TLS', 'Each client has a certificate', 'Strong device identity', 'Certificates to issue and renew'],
]} />
function Bola() {
  const [g, set] = useState({ login: true, owner: false, allowList: false })
  const [req, setR] = useState<{ user: string | null; invoice: number; setRole?: boolean }>({ user: 'ali', invoice: 1042 })
  const r = apiCall(g, req)
  return (
    <Split cols="minmax(0, 1fr) 430px" gap={30}>
      <Stack center gap={14}>
        <div className="flex gap-3">{([['ali asks own 1041', { user: 'ali', invoice: 1041 }], ['ali asks 1042', { user: 'ali', invoice: 1042 }], ['no login', { user: null, invoice: 1041 }], ['adds "role": "admin"', { user: 'ali', invoice: 1041, setRole: true }]] as const).map(([t, q]) => <Btn key={t} on={JSON.stringify(q) === JSON.stringify(req)} onClick={() => setR(q)}>{t}</Btn>)}</div>
        <Code size={19}>{`GET /api/invoices/${req.invoice}\nAuthorization: ${req.user ?? '(none)'}${req.setRole ? '\n{ "role": "admin" }' : ''}`}</Code>
        <div className="flex gap-3"><Toggle on={g.login} set={(v) => set({ ...g, login: v })}>Login check</Toggle><Toggle on={g.owner} set={(v) => set({ ...g, owner: v })}>Owner check</Toggle><Toggle on={g.allowList} set={(v) => set({ ...g, allowList: v })}>Listed fields only</Toggle></div>
      </Stack>
      <Stack center gap={20}><Verdict ok={!r.bad}><b>{r.status}</b> — {r.text}</Verdict><Key>Login says who you are. Only the owner check says this invoice is yours, and only the application knows that.</Key></Stack>
    </Split>
  )
}
const Top = () => <Table size={20} pad={14} cols="42% 58%" head={['OWASP API risk (2023)', 'In one line']} rows={[
  ['Broken object level authorization', 'Another user’s identifier is accepted. First on the list'], ['Broken object property level authorization', 'Fields read or written that should not be, such as role'], ['Unrestricted resource consumption', 'No limit on rate, size or cost'], ['Improper inventory management', 'Old versions and test hosts still answer'],
]} />
function Limit() {
  const [rate, set] = useState(50), [digits, setD] = useState(6)
  const s = 10 ** digits / 2 / rate
  const fmt = s < 120 ? `${s.toFixed(0)} s` : s < 7200 ? `${(s / 60).toFixed(0)} min` : s < 172800 ? `${(s / 3600).toFixed(1)} hours` : `${(s / 86400).toFixed(0)} days`
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={26}><Range label="Digits of the reset code" value={digits} min={4} max={8} onChange={setD} /><Range label="Tries accepted per second" value={rate} min={1} max={500} onChange={set} /></Stack>
      <Stack center gap={20}><Num label="Average time to guess the code" value={fmt} t={s < 86400 ? 'red' : 'green'} sub="half of all codes" /><Key>A short secret is safe only where somebody limits the guesses.</Key></Stack>
    </Split>
  )
}
const Gateway = () => <Chain start={1} items={[
  { name: 'Client', note: 'app, site, sensor, or attacker', t: 'blue', facts: [['Truth', 'The attacker writes their own client']] },
  { name: 'Gateway', note: 'TLS, tokens, limits, logs', t: 'gold', facts: [['Can', 'Say who you are and how often'], ['Cannot', 'Know that invoice 1042 is not yours']] },
  { name: 'Application', note: 'owns the rules', t: 'green', facts: [['Must', 'Check ownership for each object'], ['Devices', 'One identity per device, revocable alone']] },
]} />

/* ---------------------------------------------------------------- 1.6 */
const Levels = () => <Table size={20} pad={14} cols="30% 40% 30%" head={['Level', 'You manage', 'Example']} rows={[
  ['Infrastructure (IaaS)', 'Operating system and everything above', 'A virtual machine'], ['Platform (PaaS)', 'Code and data', 'A managed database'], ['Software (SaaS)', 'Users and data', 'Web mail, a code host'],
]} />
const Share = () => <Matrix corner="Whose job?" first={260} rows={['Data and who may see it', 'Identities and permissions', 'Guest operating system', 'Hypervisor', 'Buildings and hardware']} cols={['IaaS', 'PaaS', 'SaaS']} words={['provider', 'shared', 'you']} start={[0, 0]} cells={[[2, 2, 2], [2, 2, 2], [2, 0, 0], [0, 0, 0], [0, 0, 0]]} why={{ 0: 'Data and access are always yours, at every level.', 1: 'You decide who may do what.', 2: 'On a virtual machine you patch the system; on a platform the provider does.', 3: 'The provider keeps the virtual machines apart.', 4: 'Physical security is the provider’s.' }} />
function Iam() {
  const [p, set] = useState<Policy>({ actions: 'all', buckets: 'all', temporary: false })
  return (
    <Split cols="330px minmax(0, 1fr)" gap={30}>
      <Stack center gap={14}><Dim>Rights of the upload script’s credential</Dim>
        <div className="flex gap-2">{(['upload', 'storage', 'all'] as const).map((a) => <Btn key={a} on={p.actions === a} onClick={() => set({ ...p, actions: a })}>{a}</Btn>)}</div>
        <div className="flex gap-2">{(['results', 'all'] as const).map((a) => <Btn key={a} on={p.buckets === a} onClick={() => set({ ...p, buckets: a })}>{a === 'all' ? 'all buckets' : 'results only'}</Btn>)}</div>
        <div><Toggle on={p.temporary} set={(v) => set({ ...p, temporary: v })}>Temporary key</Toggle></div>
        <Dim>{p.temporary ? 'A stolen copy stops working when it expires.' : 'A stolen copy works until somebody notices.'}</Dim></Stack>
      <Stack center gap={10}>{THEFT.map(([t, a, b]) => { const can = stolenCan(p, a, b); return <div key={t} className="flex justify-between rounded-xl px-5 py-3.5" style={{ fontSize: 19, background: tint(can ? (a === 'upload' ? 'gold' : 'red') : 'green', 20) }}><b>Thief: {t.toLowerCase()}</b><b>{can ? 'allowed' : 'refused'}</b></div> })}<Key>Grant one action on one resource. A leaked key can then do only that.</Key></Stack>
    </Split>
  )
}
const Capital = () => <Steps cols="400px minmax(0, 1fr)" steps={[['The flaw', 'A misconfigured web firewall could be made to send requests.'], ['The metadata service', 'An address reachable only from inside hands out the server role’s keys.'], ['The wide role', 'The role could list and read many storage buckets.'], ['The result', 'Data of about 106 million people, by the company’s figure.']]} view={(i) => <Stack center gap={20}><Lanes w={700} gap={62} actors={[['attacker', 'red'], ['server', 'gold'], ['metadata', 'blue'], ['storage', 'green']]} msgs={[[0, 1, 'crafted request', 'red'], [1, 2, 'fetch role keys', 'gold'], [2, 0, 'temporary keys', 'red'], [0, 3, 'list and read buckets', 'red']]} upto={i + 1} />{i === 3 && <Key>Two weaknesses were needed. Fixing either one would have limited it.</Key>}</Stack>} />
const Mistakes = () => <Table size={20} pad={12} cols="40% 60%" head={['Common failure', 'First move']} rows={[
  ['A public bucket', 'Block public access as an account setting'], ['A key in a repository', 'Disable it, issue a new one, read the logs, then clean up'], ['Wildcard permissions', 'Narrow to the actions and resources used'], ['Management port open to the internet', 'Close it; reach it through a VPN'], ['Logging off', 'Turn it on before you need it'], ['No spending limit', 'Set a budget alarm: stolen keys mine coins'],
]} />

/* ---------------------------------------------------------------- close */
const Quiz = () => <Cases cases={[
  { q: 'Your lab board has a web page and someone wants to reach it from home.', options: ['Forward its port in the router', 'Reach it through a VPN', 'Change the port number', 'Rely on NAT'], answer: 1, why: 'A forwarded port lets the whole internet knock on a device that is rarely patched.' },
  { q: 'A browser shows a padlock on a site that asks for your university password.', options: ['The site is the university', 'The channel is encrypted to whoever owns that name', 'The site is free of malware', 'The DNS answer was signed'], answer: 1, why: 'Read the name. A look-alike domain can have a valid certificate.' },
  { q: 'GET /api/runs/88 returns another student’s measurement run.', options: ['Add rate limiting', 'Use longer identifiers', 'Check the owner on the server', 'Hide the link in the app'], answer: 2, why: 'Unguessable identifiers help a little; the ownership check is the fix.' },
  { q: 'A cloud key was pushed to a public repository ten minutes ago.', options: ['Delete the commit', 'Make the repository private', 'Disable the key and read the logs', 'Wait and watch the bill'], answer: 2, why: 'Assume it was copied within minutes. Removing the file does not remove the copy.' },
  { q: 'A sensor only has to send readings to one cloud address.', options: ['Allow all outbound traffic', 'Allow that address and port, deny the rest', 'Deny inbound only', 'Put it on the office network'], answer: 1, why: 'Outbound filtering stops an implant from calling home.' },
]} />
const Sum = () => <Summary points={[
  <><b>The path is hostile</b>: DNS, ARP and BGP were built on trust.</>, <><b>TLS</b> protects the wire between two ends, not the ends.</>, <><b>Deny by default</b> and split the network.</>, <><b>The browser belongs to its user</b>: decide on the server.</>, <><b>Check the object’s owner</b> on every API call.</>, <><b>In the cloud identity is the perimeter</b>: narrow, temporary rights.</>,
]} formulas={[['Usable hosts in a /24', <>2<sup>8</sup> − 2 = 254</>], ['Amplification', <><V>reply</V> / <V>query</V></>], ['Origin', <>scheme + host + port</>], ['Guessing time', <><V>N</V> / (2 · <V>rate</V>)</>], ['Policy', <>principal, action, resource</>]]} />

const refs: Deck['refs'] = {
  rfc9293: { short: 'RFC 9293', text: 'IETF RFC 9293: Transmission Control Protocol.', url: 'https://www.rfc-editor.org/rfc/rfc9293' },
  rfc3022: { short: 'RFC 3022', text: 'IETF RFC 3022: Traditional IP Network Address Translator.', url: 'https://www.rfc-editor.org/rfc/rfc3022' },
  ripe: { short: 'RIPE NCC 2008', text: 'RIPE NCC. YouTube Hijacking: A RIPE NCC RIS case study.', url: 'https://www.ripe.net/about-us/news/youtube-hijacking-a-ripe-ncc-ris-case-study/' },
  tls: { short: 'RFC 8446', text: 'IETF RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3.', url: 'https://www.rfc-editor.org/rfc/rfc8446' },
  x509: { short: 'RFC 5280', text: 'IETF RFC 5280: X.509 Public Key Infrastructure Certificate and CRL Profile.', url: 'https://www.rfc-editor.org/rfc/rfc5280' },
  fw: { short: 'SP 800-41', text: 'NIST SP 800-41r1: Guidelines on Firewalls and Firewall Policy.', url: 'https://csrc.nist.gov/pubs/sp/800/41/r1/final' },
  zt: { short: 'SP 800-207', text: 'NIST SP 800-207: Zero Trust Architecture.', url: 'https://csrc.nist.gov/pubs/sp/800/207/final' },
  wg: { short: 'WireGuard', text: 'J. Donenfeld. WireGuard: Next Generation Kernel Network Tunnel (whitepaper).', url: 'https://www.wireguard.com/papers/wireguard.pdf' },
  cisa: { short: 'CISA 2023', text: 'CISA. The Attack on Colonial Pipeline: What We’ve Learned.', url: 'https://www.cisa.gov/news-events/news/attack-colonial-pipeline-what-weve-learned-what-weve-done-over-past-two-years' },
  sop: { short: 'MDN', text: 'MDN Web Docs: Same-origin policy.', url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy' },
  owasp: { short: 'OWASP Top 10', text: 'OWASP Top 10: web application security risks.', url: 'https://owasp.org/www-project-top-ten/' },
  api: { short: 'OWASP API 2023', text: 'OWASP API Security Top 10, 2023 edition.', url: 'https://owasp.org/API-Security/editions/2023/en/0x11-t10/' },
  jwt: { short: 'RFC 7519', text: 'IETF RFC 7519: JSON Web Token (JWT).', url: 'https://www.rfc-editor.org/rfc/rfc7519' },
  cloud: { short: 'SP 800-145', text: 'NIST SP 800-145: The NIST Definition of Cloud Computing.', url: 'https://csrc.nist.gov/pubs/sp/800/145/final' },
  share: { short: 'AWS', text: 'Amazon Web Services: Shared Responsibility Model.', url: 'https://aws.amazon.com/compliance/shared-responsibility-model/' },
  capone: { short: 'Capital One 2019', text: 'Capital One. Information on the Capital One Cyber Incident.', url: 'https://www.capitalone.com/digital/facts2019/' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Networks, web and cloud', notes: 'Six lessons. Each starts with how the thing normally works, then asks: who is trusted here, and why? The breach lesson that closes this module keeps its slides in the deck of module 0. Arrow keys turn pages, F is full screen.', Body: () => <Cover num={1} title="Networks, web and cloud" line="How machines talk, how services are built, and where each can be attacked." able={['follow one web request and name what it trusts', 'say what a padlock proves', 'write firewall rules that deny by default', 'find a broken authorization check', 'limit what a stolen cloud key can do']} topics={[['netarch', 'The network', 'Addresses, ports, NAT, routing'], ['https', 'TLS and certificates', 'What the padlock proves'], ['perimeter', 'Walls and tunnels', 'Firewall, VPN, Zero Trust'], ['websec', 'The web', 'Origins and four flaw families'], ['apisec', 'APIs', 'Callers and object rights'], ['cloud', 'The cloud', 'Identity is the perimeter']]} /> },
  { id: 'z-build', lesson: 'netarch', title: 'A network is machines that can send each other data', notes: 'Start here with no assumed knowledge. Build it one box at a time and name each thing as it appears: client, switch, router, server.', Body: Build },
  { id: 'z-envelope', lesson: 'netarch', title: 'Data travels in envelopes, one address for each distance', notes: 'A packet is the message wrapped several times. Each wrapper answers one question: which program, which machine, which neighbour next.', refs: ['rfc9293'], Body: Envelope },
  { id: 'z-visit', lesson: 'netarch', title: 'Opening a page is a short conversation', notes: 'Walk through the normal case once, slowly, before anyone talks about attacking any step of it.', Body: Visit },
  { id: 'layers', lesson: 'netarch', title: 'Each layer does one job and trusts the layer below', notes: 'Compare with a chip design hierarchy: each level relies on the guarantees of the one underneath, and a flaw below is invisible from above.', refs: ['rfc9293'], Body: Layers },
  { id: 'request', lesson: 'netarch', title: 'One web request trusts somebody at almost every step', notes: 'Step through the six stages. The point is not to memorise protocols, it is to see that none of them was designed to ask for proof.', Body: Request },
  { id: 'nat', lesson: 'netarch', title: 'A NAT router shares one public address by keeping a table', notes: 'Send from the three devices. The same inside port on two devices becomes two different outside ports. NAT is not a firewall.', refs: ['rfc3022'], Body: Nat },
  { id: 'trust', lesson: 'netarch', title: 'Each defence closes one assumption and leaves another open', notes: 'Read the last column. In 2008 Pakistan Telecom announced YouTube’s addresses and much of the internet believed it: no password was stolen.', refs: ['ripe'], Body: Trust },
  { id: 'amplify', lesson: 'netarch', title: 'A forged sender turns a small query into a large flood', notes: 'With a factor of 50, 100 Mbit per second of queries become about 5 Gbit per second at the victim. This is why providers should filter forged source addresses.', Body: Amplify },
  { id: 'z-http', lesson: 'https', title: 'The web speaks in requests and responses', notes: 'HTTP is plain text with a method, a path and a status code. Let the class guess what each reply means before clicking.', Body: Http },
  { id: 'z-locks', lesson: 'https', title: 'Four tools of cryptography, in everyday terms', notes: 'These four words carry the whole lesson. Module 4 explains how they work inside; here only what each one is for.', Body: Locks },
  { id: 'z-paint', lesson: 'https', title: 'Two strangers can agree a secret while everyone listens', notes: 'Work the small numbers by hand. It is like mixing paint: easy to mix, very hard to separate, except that here the mixing is arithmetic.', refs: ['tls'], Body: Paint },
  { id: 'handshake', lesson: 'https', title: 'TLS agrees a key and then proves who answered', notes: 'The order matters: the key exchange alone would happily agree a key with an attacker. The signature over the handshake, checked against the certificate, ties it to a name.', refs: ['tls'], Body: Handshake },
  { id: 'chain', lesson: 'https', title: 'Trust comes from a short chain of signatures', notes: 'Your device decides what is trusted through its root store. Company laptops often carry an extra root so traffic can be inspected, which is the attack used with permission.', refs: ['x509'], Body: Chainpki },
  { id: 'certcheck', lesson: 'https', title: 'A certificate passes only if every check passes', notes: 'Switch one check off at a time. In embedded products the two that get disabled are the date, because there is no clock, and the chain, because it was inconvenient in testing.', refs: ['x509', 'tls'], Body: CertCheck },
  { id: 'tlslimits', lesson: 'https', title: 'TLS protects the wire, so attackers move to the ends and the names', notes: 'Every row is an attack that leaves the cryptography intact. The fourth column is the honest part of a security review.', refs: ['tls'], Body: Limits },
  { id: 'z-doorman', lesson: 'perimeter', title: 'A firewall is a doorman holding an ordered list', notes: 'Send the three packets. The doorman reads addresses and port numbers, not what you intend, which is where the analogy stops.', refs: ['fw'], Body: Doorman },
  { id: 'z-tunnel', lesson: 'perimeter', title: 'A tunnel is a sealed packet inside another packet', notes: 'Step through the wrapping. Nothing is dug: the word tunnel only means that one packet is carried inside another, encrypted.', refs: ['wg'], Body: Tunnel },
  { id: 'z-words', lesson: 'perimeter', title: 'Six words to know before Zero Trust', notes: 'Read them aloud and ask for an example of each from the university or the office before going on.', refs: ['zt'], Body: Words },
  { id: 'firewall', lesson: 'perimeter', title: 'A firewall is an ordered list of rules that ends in deny', notes: 'Turn off deny by default, then turn off state tracking. Watch which packets change. A port filter cannot see an injection inside an allowed HTTPS request.', refs: ['fw'], Body: Fw },
  { id: 'segments', lesson: 'perimeter', title: 'Segmentation limits how far one break-in travels', notes: 'A cheap camera on the same network as the instruments reaches all of them. Separate networks with a filter between them make the camera a small problem.', refs: ['fw'], Body: Segments },
  { id: 'vpn', lesson: 'perimeter', title: 'A VPN moves your trust to the gateway and the login', notes: 'Step through. The Colonial Pipeline intrusion used a leaked VPN password with no second factor, so protect the login as much as the tunnel.', refs: ['wg', 'cisa'], Body: Vpn },
  { id: 'zerotrust', lesson: 'perimeter', title: 'Zero Trust removes “inside” as a reason to trust', notes: 'It is not a product. It needs identities, a device inventory, logs and a policy, and the decision point becomes the thing to protect.', refs: ['zt'], Body: Zero },
  { id: 'z-page', lesson: 'websec', title: 'A web page is content, looks and a program', notes: 'The third file is a program, running on the visitor’s own machine. Everything in this lesson follows from that sentence.', Body: Page },
  { id: 'z-cookie', lesson: 'websec', title: 'A cookie is the ticket that says “it is me again”', notes: 'HTTP forgets each request. The cookie is how a site remembers a login, and the browser attaches it without being asked.', Body: Ticket },
  { id: 'z-db', lesson: 'websec', title: 'Behind the server sits a database that answers questions', notes: 'Pick a row and read the question that fetches it. Keep this shape in mind: a fixed question with one value from the user.', Body: Db },
  { id: 'runs', lesson: 'websec', title: 'Part of every web application runs on the user’s machine', notes: 'This is the reason behind the one rule of web security: anything checked only in the browser is usability, not security.', Body: Runs },
  { id: 'origin', lesson: 'websec', title: 'The same-origin policy keeps one tab from reading another', notes: 'Try each address. A different scheme, host or port is a different origin, and a longer host name that merely starts the same way is a stranger.', refs: ['sop'], Body: Origin },
  { id: 'four', lesson: 'websec', title: 'Four flaw families, each with its own main fix', notes: 'Click the cells for the reason. No single fix covers two families, which is why a review has to ask about each one.', refs: ['owasp'], Body: Four },
  { id: 'xss', lesson: 'websec', title: 'Cross-site scripting is user text treated as code', notes: 'The same characters are harmless or dangerous depending on one encoding step. The example is inert here: the slide only shows the text.', refs: ['owasp'], Body: Xss },
  { id: 'devices', lesson: 'websec', title: 'Your instruments and routers run web applications too', notes: 'Relevant for a hardware team: the diagnostic page written in an afternoon is often the weakest part of the product.', refs: ['owasp'], Body: Embedded },
  { id: 'z-menu', lesson: 'apisec', title: 'An API is a menu for programs', notes: 'Like a restaurant menu: fixed orders, fixed replies. Unlike a menu, a client can send anything it likes, as the next slides show.', Body: Menu },
  { id: 'z-badge', lesson: 'apisec', title: 'A token is a visitor badge for a program', notes: 'Log in once, then show the badge. The server still has to decide, request by request, what the badge holder may do.', refs: ['jwt'], Body: Badge },
  { id: 'z-codes', lesson: 'apisec', title: 'The status code says what happened', notes: 'Learn these six. The difference between 401 and 403 is the difference between authentication and authorization.', Body: Codes },
  { id: 'callers', lesson: 'apisec', title: 'An API has to know who is calling, and every method has a weakness', notes: 'A token must be checked for signature with an algorithm the server chose, expiry, issuer and audience. Readable does not mean changeable.', refs: ['jwt'], Body: Callers },
  { id: 'bola', lesson: 'apisec', title: 'Logging in does not make somebody else’s object yours', notes: 'Ask for invoice 1042 as Ali with the owner check off, then on. Then add the role field. These two are the first and third risks in the OWASP API list.', refs: ['api'], Body: Bola },
  { id: 'apirisks', lesson: 'apisec', title: 'Most API failures are missing checks, not broken cryptography', notes: 'Keep an inventory of every published endpoint. An old test version with no owner check is a common way in.', refs: ['api'], Body: Top },
  { id: 'ratelimit', lesson: 'apisec', title: 'Without a limit a six-digit code falls within hours', notes: 'Six digits at 50 tries a second: about 2.8 hours on average. Lower the accepted rate to one a second and it takes days.', refs: ['api'], Body: Limit },
  { id: 'gateway', lesson: 'apisec', title: 'A gateway checks tokens; only the application knows the owner', notes: 'For device fleets give each device its own key or certificate. A shared key in all firmware images is one extraction away from worthless.', refs: ['api'], Body: Gateway },
  { id: 'z-slice', lesson: 'cloud', title: 'One physical server becomes many virtual computers', notes: 'Move the slider. A virtual machine looks like a whole computer to what runs inside it; the hypervisor keeps them apart.', refs: ['cloud'], Body: Slice },
  { id: 'z-parts', lesson: 'cloud', title: 'A cloud account is made of four kinds of parts', notes: 'Click each box. Most services in a provider’s long catalogue are a variation of one of these four.', refs: ['cloud'], Body: Parts },
  { id: 'z-order', lesson: 'cloud', title: 'Everything in a cloud is done by a signed request', notes: 'There is no screwdriver. A script with a credential can do what a person can, which is why lesson 1.6 ends on credentials.', refs: ['share'], Body: Order },
  { id: 'levels', lesson: 'cloud', title: 'Cloud is rented computing, and you manage more the lower you rent', notes: 'The provider divides physical servers into virtual machines; lesson 2.3 explains how. Everything is created and removed through an API.', refs: ['cloud'], Body: Levels },
  { id: 'share', lesson: 'cloud', title: 'Data and permissions are yours at every level', notes: 'Click the cells. The line moves with the level of service, but never for the data and the identities.', refs: ['share'], Body: Share },
  { id: 'iam', lesson: 'cloud', title: 'The rights on a credential decide how bad its theft is', notes: 'Start with everything allowed, then narrow action and resource. Temporary credentials add a time limit to the damage.', refs: ['share'], Body: Iam },
  { id: 'capital', lesson: 'cloud', title: 'Capital One, 2019: a forged request met a wide role', notes: 'Providers now offer a metadata service that requires a session token, which blocks the simple form of this request. The role should also have been narrow.', refs: ['capone'], Body: Capital },
  { id: 'mistakes', lesson: 'cloud', title: 'Most cloud incidents start with a setting', notes: 'Pick your own account and check the six rows this week. The spending alarm is often the first sign that a key was stolen.', refs: ['share'], Body: Mistakes },
  { id: 'who', title: 'An attacker stands on the path, at your door, or holds your keys', notes: 'Use this map to look back over the module. Each attack you have seen sits in one of the three places, and each place has a different family of defences.', Body: Who },
  { id: 'terms', title: 'Eight pairs of terms that are easy to confuse', notes: 'Cover the answers and let the class fill them. Authentication against authorization is the pair that causes the most real breaches.', Body: Terms },
  { id: 'cases', title: 'Decide: five situations from a lab and a startup', notes: 'Answer first, then read the reason. A wrong answer points back to its lesson through the contents list.', Body: Quiz },
  { id: 'summary', title: 'What to take from this module', notes: 'One question to keep: who is trusted here, and what happens if that trust is wrong?', Body: Sum },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Example addresses and names on the slides are invented and belong to no real system.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 1, refs, slides }
