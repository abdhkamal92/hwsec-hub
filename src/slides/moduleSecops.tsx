import { useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, Dim, Key, Matrix, Num, Points, Range, Split, Stack, Steps, Summary, Table, Taxonomy, tint, Txt, tone } from './parts'
import type { Deck, Slide } from './types'

const Toggle = ({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: string }) => <Btn on={on} onClick={() => set(!on)}>{children}: {on ? 'yes' : 'no'}</Btn>
const Verdict = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => <div className="rounded-xl px-5 py-4" style={{ background: tint(ok ? 'green' : 'red', 20), fontSize: 20, lineHeight: 1.4 }}>{children}</div>

/* ---------------------------------------------------------------- overview */
const Life = () => <Chain items={[
  { name: '17.1 Design', note: 'decide what must hold', t: 'violet', facts: [['Question', 'What are we protecting, from whom?'], ['Output', 'Testable security requirements']] },
  { name: '17.2 Build', note: 'write and check code', t: 'blue', facts: [['Question', 'Did we write the flaw in?'], ['Output', 'Reviewed and tested code']] },
  { name: '17.3 Assemble', note: 'parts made by others', t: 'gold', facts: [['Question', 'What else is inside the product?'], ['Output', 'Known parts, trusted build']] },
  { name: '17.4 Test', note: 'try to break it', t: 'red', facts: [['Question', 'What did we miss?'], ['Output', 'Findings with fixes']] },
  { name: '17.5 Operate', note: 'watch and recover', t: 'green', facts: [['Question', 'Is it being attacked now?'], ['Output', 'Detection, response, restore']] },
]} />

/* ---------------------------------------------------------------- 17.1 */
const Why = () => <Steps steps={[
  ['Idea', 'A connected sensor that reports temperature and accepts updates.'],
  ['Design', 'Changing a decision here means editing a document.'],
  ['Implementation', 'Changing it here means rewriting code or RTL.'],
  ['Shipped', 'Changing it here means an update in the field, or a recall.'],
]} view={(i) => <Stack center gap={18}><Code size={22}>{['sensor → cloud → phone', 'decision: every update is signed', 'add signature check to the boot code', 'no check was built: every unit needs a fix'][i]}</Code><Verdict ok={i < 2}>{['Nothing is built yet, so every choice is still open.', 'Cheapest moment to ask "what can go wrong?".', 'Still fixable, with rework and new tests.', 'Hardware without a root of trust cannot gain one by software.'][i]}</Verdict></Stack>} />
const Words = () => <Table size={20} pad={12} cols="20% 44% 36%" head={['Word', 'Meaning', 'For a sensor']} rows={[
  ['Asset', 'Something worth protecting', 'The update signing key'],
  ['Threat', 'A way somebody could harm an asset', 'Install false firmware'],
  ['Vulnerability', 'A weakness that lets the threat work', 'Updates are not verified'],
  ['Risk', 'How likely, and how bad', 'Likely and severe'],
  ['Control', 'What reduces the risk', 'Signature check at boot'],
  ['Requirement', 'A testable statement the product must meet', 'Reject unsigned images'],
]} />
const FLOW: [string, string][] = [['Draw who and what', 'A phone, a cloud service, the device, and an update server.'], ['Draw the data', 'Arrows show what moves and in which direction.'], ['Draw trust boundaries', 'A dashed line where data passes from one owner or level of trust to another.'], ['Mark entry points', 'Every arrow crossing a line is a place to ask what can go wrong.']]
const Diagram = () => {
  const box = (x: number, y: number, n: string, t: 'blue' | 'violet' | 'gold' | 'green') => <g key={n}><rect x={x} y={y} width={170} height={64} rx={12} fill={tint(t, 24)} stroke={tone(t)} /><Txt x={x + 85} y={y + 38} size={19} b>{n}</Txt></g>
  const arrow = (x1: number, y1: number, x2: number, y2: number, n: string, dx = 0, dy = 0) => <g key={n}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--d-text)" strokeWidth={2} /><circle cx={x2} cy={y2} r={5} fill="var(--d-text)" /><Txt x={(x1 + x2) / 2 + dx} y={(y1 + y2) / 2 - (y1 === y2 ? 24 : 9) + dy} size={16}>{n}</Txt></g>
  return <Steps cols="400px minmax(0, 1fr)" steps={FLOW} view={(i) => (
    <svg viewBox="0 0 720 420" className="w-full" role="img" aria-label="Data flow diagram of a connected sensor">
      {[box(20, 60, 'Phone', 'violet'), box(300, 60, 'Cloud service', 'blue'), box(300, 300, 'Sensor', 'green'), box(540, 180, 'Update server', 'gold')]}
      {i >= 1 && [arrow(190, 92, 300, 92, 'commands'), arrow(385, 300, 385, 124, 'readings'), arrow(540, 225, 470, 320, 'firmware', 70, 22)]}
      {i >= 2 && <g stroke={tone('red')} strokeWidth={2.5} strokeDasharray="9 7" fill="none"><path d="M245 20V200" /><path d="M230 262H720" /></g>}
      {i >= 2 && <Txt x={120} y={250} c={tone('red')} size={17} b>trust boundary</Txt>}
      {i >= 3 && [[245, 92], [385, 262], [513, 262]].map(([x, y], n) => <g key={n}><circle cx={x} cy={y} r={15} fill={tone('red')} /><Txt x={x} y={y + 6} size={17} b c="#fff">{n + 1}</Txt></g>)}
    </svg>
  )} />
}
const FourQ = () => <Chain items={[
  { name: 'What are we working on?', note: 'draw it', t: 'blue', facts: [['Do', 'A data flow diagram'], ['Include', 'People, programs, stores, boundaries']] },
  { name: 'What can go wrong?', note: 'list threats', t: 'red', facts: [['Do', 'Walk each arrow and box'], ['Help', 'STRIDE, on the next slide']] },
  { name: 'What are we going to do about it?', note: 'choose', t: 'gold', facts: [['Do', 'Mitigate, remove, transfer or accept'], ['Record', 'Who decided, and why']] },
  { name: 'Did we do a good job?', note: 'check', t: 'green', facts: [['Do', 'Test the controls'], ['Repeat', 'When the design changes']] },
]} />
const Stride = () => <Table size={19} pad={11} cols="24% 22% 32% 22%" head={['STRIDE threat', 'Breaks', 'Sensor example', 'Usual control']} rows={[
  ['Spoofing', 'Authentication', 'A false cloud sends commands', 'Certificates'],
  ['Tampering', 'Integrity', 'Firmware changed on the way', 'Signatures'],
  ['Repudiation', 'Accountability', '"I never sent that command"', 'Protected logs'],
  ['Information disclosure', 'Confidentiality', 'Readings read on the network', 'Encryption'],
  ['Denial of service', 'Availability', 'Flooded until it stops reporting', 'Rate limits'],
  ['Elevation of privilege', 'Authorization', 'A viewer can change settings', 'Permission checks'],
]} />
function Risk() {
  const [l, setL] = useState(3)
  const [i, setI] = useState(4)
  const level = (a: number, b: number) => (a * b >= 15 ? 'High' : a * b >= 6 ? 'Medium' : 'Low')
  const t = (a: number, b: number) => (a * b >= 15 ? 'red' : a * b >= 6 ? 'gold' : 'green')
  return (
    <Split cols="420px minmax(0, 1fr)" gap={40}>
      <Stack center gap={22}><Range label="How likely" value={l} min={1} max={5} onChange={setL} /><Range label="How bad if it happens" value={i} min={1} max={5} onChange={setI} /><Num label="Risk level" value={level(l, i)} t={t(l, i)} /><Dim>A teaching scale invented for this slide. NIST SP 800-30 describes ratings by likelihood and impact; each organisation defines its own levels.</Dim></Stack>
      <Stack center gap={6}>
        {[5, 4, 3, 2, 1].map((a) => <div key={a} className="grid gap-1.5" style={{ gridTemplateColumns: '80px repeat(5, 1fr)' }}><span className="self-center" style={{ fontSize: 16, color: 'var(--d-mut)' }}>likely {a}</span>{[1, 2, 3, 4, 5].map((b) => <button key={b} onClick={() => { setL(a); setI(b) }} aria-label={`likelihood ${a}, impact ${b}`} className="h-14 rounded-lg border-2" style={{ background: tint(t(a, b), 34), borderColor: a === l && b === i ? 'var(--d-text)' : 'transparent' }} />)}</div>)}
        <div className="text-center" style={{ fontSize: 16, color: 'var(--d-mut)' }}>impact 1 → 5</div>
      </Stack>
    </Split>
  )
}
const Reqs = () => <Table size={20} pad={14} cols="34% 42% 24%" head={['A wish', 'A requirement somebody can test', 'Test']} rows={[
  ['"Updates are secure"', 'The device boots only images signed by the release key', 'Load an unsigned image'],
  ['"Passwords are strong"', 'No unit ships with a shared default password', 'Compare two units'],
  ['"Data is protected"', 'Readings travel only over TLS 1.3', 'Capture the traffic'],
  ['"Debug is closed"', 'The debug port is disabled in production units', 'Attach a probe'],
  ['"We log attacks"', 'Each failed login is logged with time and source', 'Fail a login, read the log'],
]} />
const PRINCIPLES = () => <Table size={20} pad={14} cols="28% 44% 28%" head={['Design principle', 'Meaning', 'Opposite']} rows={[
  ['Least privilege', 'Each part gets only the rights it needs', 'Everything runs as root'],
  ['Secure by default', 'Safe without the user changing settings', 'Open until configured'],
  ['Fail closed', 'On an error, refuse', 'On an error, let it through'],
  ['Defence in depth', 'Several independent walls', 'One firewall and nothing behind it'],
  ['Keep it small', 'Less code, fewer interfaces', 'Every feature switched on'],
]} />

/* ---------------------------------------------------------------- 17.2 */
const SrcToRun = () => <Chain items={[
  { name: 'Source code', note: 'text people write', t: 'violet', facts: [['Is', 'Instructions in a programming language'], ['Risk', 'A mistake in the logic']] },
  { name: 'Build', note: 'compiler, packager', t: 'blue', facts: [['Is', 'Turning text into something that runs'], ['Risk', 'A changed tool or setting']] },
  { name: 'Test', note: 'automatic checks', t: 'gold', facts: [['Is', 'Code that checks code'], ['Risk', 'Only tests what somebody thought of']] },
  { name: 'Deploy', note: 'put it to work', t: 'red', facts: [['Is', 'Copying it to servers or devices'], ['Risk', 'Wrong settings, leaked keys']] },
  { name: 'Run', note: 'users arrive', t: 'green', facts: [['Is', 'The program serving requests'], ['Risk', 'Attackers are users too']] },
]} />
const Devops = () => <Steps steps={[
  ['Commit', 'A developer saves a change and sends it to the shared repository.'],
  ['Continuous integration', 'A server builds it and runs the tests, on every change.'],
  ['Continuous delivery', 'A change that passes is packaged, ready to release.'],
  ['DevSecOps', 'Security checks run inside the same pipeline, not once before release.'],
]} view={(i) => <Code size={21}>{['git commit -m "add login"\ngit push', 'build ... ok\ntests ... ok', 'package app-1.4.2', 'build ... ok\ntests ... ok\nsecret scan ... ok\ndependency check ... FAIL\n→ merge blocked'][i]}</Code>} />
const Ssdf = () => <Chain items={[
  { name: 'PO', note: 'Prepare the organization', t: 'violet', facts: [['Means', 'Roles, training, tools, criteria'], ['Example', 'Decide what blocks a release']] },
  { name: 'PS', note: 'Protect the software', t: 'blue', facts: [['Means', 'Guard code and releases from change'], ['Example', 'Signed releases, limited access']] },
  { name: 'PW', note: 'Produce well-secured software', t: 'gold', facts: [['Means', 'Design, code, review, test'], ['Example', 'Lessons 17.1 and 17.2']] },
  { name: 'RV', note: 'Respond to vulnerabilities', t: 'red', facts: [['Means', 'Find, fix, learn the root cause'], ['Example', 'A way for outsiders to report']] },
]} />
function Inject() {
  const [safe, set] = useState(false)
  const [evil, setE] = useState(true)
  const name = evil ? "x' OR '1'='1" : 'nadia'
  return (
    <Split cols="330px minmax(0, 1fr)" gap={32}>
      <Stack center gap={16}><Toggle on={evil} set={setE}>Hostile input</Toggle><Toggle on={safe} set={set}>Prepared statement</Toggle></Stack>
      <Stack center gap={18}>
        <Code size={19}>{safe ? `query: SELECT * FROM users WHERE name = ?\nvalue: ${name}` : `query = "SELECT * FROM users WHERE name = '" + input + "'"\n      → SELECT * FROM users WHERE name = '${name}'`}</Code>
        <Verdict ok={safe || !evil}>{safe ? 'The database receives the command and the value separately, so the value stays data.' : evil ? 'The input became part of the command: every row matches.' : 'Works today, and hides the flaw until somebody types a quote.'}</Verdict>
      </Stack>
    </Split>
  )
}
const Testing = () => <Table size={20} pad={13} cols="17% 31% 26% 26%" head={['Tool', 'How it looks', 'Good at', 'Blind to']} rows={[
  ['SAST', 'Reads the source code without running it', 'Patterns, early, with the line number', 'Running configuration'],
  ['DAST', 'Sends requests to the running program', 'What really answers', 'Code it never reaches'],
  ['SCA', 'Lists third-party parts and their known flaws', 'Old libraries', 'Flaws in your own code'],
  ['Secret scan', 'Searches for keys and tokens', 'Leaked credentials', 'Anything else'],
  ['Fuzzing', 'Feeds huge numbers of odd inputs', 'Crashes in parsers', 'Wrong logic that does not crash'],
]} />
const Catches = () => <Matrix corner="Flaw" rows={['SQL injection', 'Password in the code', 'Missing owner check', 'Old library with a CVE', 'Debug page left on']} cols={['SAST', 'DAST', 'SCA', 'Human review']} start={[2, 0]}
  cells={[[2, 2, 0, 1], [2, 0, 0, 1], [0, 1, 0, 2], [0, 1, 2, 0], [1, 2, 0, 1]]}
  why={{ '0': 'Both kinds of tool know this pattern well.', '1': 'The text is in the source, so reading the source finds it.', '2': 'Only somebody who knows who may see what can judge it. This is a teaching simplification.', '3': 'A list of parts and versions is compared with known flaws.', '4': 'The page is visible to anyone who asks for it.' }} />
const Review = () => <Table size={20} pad={13} cols="32% 68%" head={['A reviewer asks', 'Because']} rows={[
  ['Who can call this, and who may?', 'Tools do not know your permission rules'],
  ['What input arrives from outside?', 'All of it is hostile until checked'],
  ['What happens when this fails?', 'Error paths are rarely tested'],
  ['Is a secret written anywhere?', 'Logs and error messages leak it'],
  ['Is the change small enough to read?', 'A 2,000 line change is approved, not reviewed'],
  ['Is a new dependency needed?', 'Each one brings code nobody here wrote'],
]} />
function Noise() {
  const [n, setN] = useState(200)
  const [p, setP] = useState(10)
  const real = Math.round(n * p / 100)
  return (
    <Split cols="420px minmax(0, 1fr)" gap={40}>
      <Stack center gap={22}><Range label="Warnings from the scanner" value={n} min={20} max={600} step={10} onChange={setN} /><Range label="Share that are real" value={p} min={5} max={90} step={5} onChange={setP} show={`${p} %`} /><Dim>Invented figures. Ten minutes to triage one warning is assumed.</Dim></Stack>
      <Stack center gap={26}><div className="grid grid-cols-3 gap-6"><Num label="Real flaws" value={real} t="green" /><Num label="False alarms" value={n - real} t="red" /><Num label="Triage time" value={`${Math.round(n * 10 / 60)} h`} /></div><Key>A tool nobody has time to read protects nothing. Start with a few high-confidence rules that block a merge, then widen.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 17.3 */
const Git = () => <Steps steps={[
  ['Repository', 'A folder whose whole history Git keeps.'],
  ['Commit', 'A saved snapshot with an author, a time and an identifier computed from its content.'],
  ['Branch', 'A separate line of work.'],
  ['Pull request', 'A request to merge a branch, where review happens.'],
  ['Remote', 'The shared copy, for example on GitHub. Every clone holds the history.'],
]} view={(i) => <Code size={20}>{['$ git init', '$ git log --oneline\n3f2a9c1 add update check\n8b10d4e first version', '$ git switch -c fix-login', 'fix-login  ──►  review  ──►  main', '$ git clone …   # the whole history comes too\n$ git push'][i]}</Code>} />
function Deps() {
  const [d, setD] = useState(10)
  const [f, setF] = useState(6)
  return (
    <Split cols="420px minmax(0, 1fr)" gap={40}>
      <Stack center gap={22}><Range label="Libraries you chose" value={d} min={1} max={40} onChange={setD} /><Range label="Each brings this many more" value={f} min={0} max={20} onChange={setF} /><Dim>A one-level illustration with invented numbers. Real trees have more levels and shared parts.</Dim></Stack>
      <Stack center gap={26}><div className="grid grid-cols-3 gap-6"><Num label="Direct" value={d} /><Num label="Transitive" value={d * f} t="red" /><Num label="Code you trust" value={d + d * f} t="gold" /></div><Key>A dependency is code written by others that runs with your program’s rights. A transitive one is a dependency of a dependency.</Key></Stack>
    </Split>
  )
}
const Attack = () => <Taxonomy root="Where can the chain be broken?" branches={[
  { name: 'Source', note: 'your repository', t: 'violet', leaves: [
    { name: 'Stolen account', facts: [['Does', 'Push code as a developer'], ['Defence', 'Strong sign-in, required review']] },
    { name: 'Committed secret', facts: [['Does', 'Hands over a key'], ['Defence', 'Secret scanning, rotation']] }] },
  { name: 'Parts', note: 'code from others', t: 'gold', leaves: [
    { name: 'Flawed library', facts: [['Does', 'Brings a bug with it'], ['Defence', 'SBOM and updates']] },
    { name: 'Look-alike name', facts: [['Does', 'A typo installs the attacker’s package'], ['Defence', 'Check names, lock file']] },
    { name: 'Hostile maintainer', facts: [['Does', 'Hides a back door in a release'], ['Defence', 'Fewer parts, watch changes']] }] },
  { name: 'Build and delivery', note: 'after review', t: 'red', leaves: [
    { name: 'Build system', facts: [['Does', 'Changes the product after the source was reviewed'], ['Defence', 'Hardened build, provenance']] },
    { name: 'Update channel', facts: [['Does', 'Delivers a false update'], ['Defence', 'Signatures checked by the receiver']] }] },
] as Branch[]} />
const Cases3 = () => <Table size={19} pad={14} cols="24% 52% 24%" head={['Case', 'What happened', 'Link that broke']} rows={[
  ['SolarWinds Orion, 2020', 'Malicious code was inserted into builds of a widely used product and shipped as normal updates', 'The build'],
  ['Log4Shell, CVE-2021-44228', 'A flaw in the Log4j logging library let crafted text make a server run code', 'A dependency'],
  ['XZ Utils, CVE-2024-3094', 'Malicious code was found in releases 5.6.0 and 5.6.1 of a compression library', 'A maintained release'],
]} />
function Sbom() {
  const [q, set] = useState('')
  const parts: [string, string, string][] = [['openssl', '3.0.2', 'OpenSSL'], ['xz-utils', '5.6.1', 'Tukaani'], ['log4j-core', '2.14.1', 'Apache'], ['busybox', '1.36.0', 'BusyBox'], ['zlib', '1.3', 'zlib']]
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={32}>
      <Stack center gap={10}>
        <div className="grid grid-cols-3 px-4" style={{ fontSize: 16, color: 'var(--d-mut)' }}><span>component</span><span>version</span><span>supplier</span></div>
        {parts.map(([n, v, s]) => <div key={n} className="grid grid-cols-3 rounded-lg px-4 py-2.5" style={{ fontSize: 19, background: n === q ? tint('red', 30) : 'var(--d-card)' }}><b>{n}</b><span>{v}</span><span>{s}</span></div>)}
        <div className="mt-2 flex gap-3">{['log4j-core', 'xz-utils'].map((n) => <Btn key={n} on={q === n} onClick={() => set(q === n ? '' : n)}>Advisory: {n}</Btn>)}</div>
      </Stack>
      <Stack center gap={16}><Key>An SBOM (software bill of materials) is the ingredient list of a product.</Key><Points size={18} items={['Minimum fields (NTIA): supplier, component, version, other identifiers, dependency relationship, author of the data, time', 'It answers "are we affected?" in minutes', 'It does not say whether a flaw can be reached']} /></Stack>
    </Split>
  )
}
const Slsa = () => <Chain start={1} items={[
  { name: 'Build L0', note: 'nothing', t: 'red', facts: [['Requires', 'Nothing'], ['Stops', 'Nothing']] },
  { name: 'Build L1', note: 'provenance exists', t: 'gold', facts: [['Requires', 'A record of how it was built'], ['Stops', 'Mistakes; easy to forge']] },
  { name: 'Build L2', note: 'hosted and signed', t: 'blue', facts: [['Requires', 'A hosted platform signs the record'], ['Stops', 'Tampering after the build']] },
  { name: 'Build L3', note: 'hardened', t: 'green', facts: [['Requires', 'Isolated runs; signing keys out of reach'], ['Stops', 'Tampering during the build']] },
]} />
const Leak = () => <Steps steps={[
  ['A key is committed', 'It was typed into a file "just to test".'],
  ['Revoke or rotate first', 'Make the old key useless. This is the step that protects you.'],
  ['Check what it did', 'Read the access logs for use you did not make.'],
  ['Clean up', 'Deleting the line is not enough: old commits, clones and forks may keep it.'],
  ['Prevent', 'Keep secrets in a secret manager or environment, and scan before pushing.'],
]} view={(i) => <Stack center gap={18}><Code size={21}>{['API_KEY = "sk_live_…"', 'old key: revoked\nnew key: issued', 'logs: 2 calls from an unknown address?', 'commit 8b10d4e still contains the old key', 'API_KEY = os.environ["API_KEY"]'][i]}</Code><Verdict ok={i !== 0 && i !== 3}>{['Treat it as public from this moment.', 'Nothing else matters if the old key still works.', 'A key that was used means an incident, lesson 17.5.', 'History rewriting is a supplement to rotation.', 'Short-lived credentials limit what any leak is worth.'][i]}</Verdict></Stack>} />

/* ---------------------------------------------------------------- 17.4 */
const Three = () => <Table size={19} pad={13} cols="20% 27% 27% 26%" head={['', 'Vulnerability assessment', 'Penetration test', 'Red team']} rows={[
  ['Question', 'What known weaknesses are here?', 'Can they be exploited, and how far?', 'Would we notice and stop a real intruder?'],
  ['Breadth', 'Wide', 'An agreed scope', 'One goal, any agreed path'],
  ['Method', 'Mostly scanners and checks', 'People, with tools', 'Stealth, like an adversary'],
  ['Do defenders know?', 'Usually', 'Usually', 'Often only a few'],
  ['Result', 'Ranked list', 'Proven attack paths and fixes', 'Gaps in detection and response'],
]} />
const Scanner = () => <Steps steps={[
  ['Find hosts', 'Which addresses answer?'], ['Find open ports', 'Which programs are listening?'], ['Identify versions', 'What software answers on each port?'], ['Match known flaws', 'Compare the versions with a vulnerability database.'], ['Verify', 'A person removes false matches: the version may have been patched without a new number.'],
]} view={(i) => <Code size={20}>{['192.168.1.10   up\n192.168.1.23   up', '192.168.1.23   22/tcp  open\n                80/tcp  open', '22  OpenSSH 8.2\n80  nginx 1.18', '80  nginx 1.18  → 3 possible CVEs (invented)', '1 applies, 1 patched by the distribution,\n1 needs a feature that is off'][i]}</Code>} />
function Scope() {
  const targets: [string, boolean, string][] = [
    ['The test copy of the web application', true, 'Named in the written scope.'],
    ['The live payment page', false, 'Excluded in writing. Ask for a change of scope; do not decide alone.'],
    ['A cloud service the client uses but does not own', false, 'The owner must allow it; the client cannot give away somebody else’s permission.'],
    ['A colleague’s laptop on the same network', false, 'Not in scope. Being reachable is not permission.'],
    ['Your own virtual machine at home', true, 'Yours. This is where to learn.'],
  ]
  const [i, set] = useState<number | null>(null)
  return (
    <Split cols="minmax(0, 1fr) 460px" gap={32}>
      <Stack center gap={10}>{targets.map(([n], j) => <Btn key={n} on={i === j} onClick={() => set(j)}>{n}</Btn>)}</Stack>
      <Stack center gap={18}>
        {i === null ? <Dim size={19}>Scope on this slide: "the test copy of the web application". Click a target.</Dim> : <Verdict ok={targets[i][1]}><b>{targets[i][1] ? 'Allowed. ' : 'Not allowed. '}</b>{targets[i][2]}</Verdict>}
        <Key>Written rules of engagement: targets, exclusions, times, allowed methods, data handling, emergency contact, signature of somebody who owns the system.</Key>
      </Stack>
    </Split>
  )
}
const Phases = () => <Chain items={[
  { name: 'Planning', note: 'agree first', t: 'violet', facts: [['Do', 'Goals, scope, permission'], ['No testing yet', 'Nothing is touched']] },
  { name: 'Discovery', note: 'look', t: 'blue', facts: [['Do', 'Map hosts and services, find weaknesses'], ['Loops with', 'Attack']] },
  { name: 'Attack', note: 'prove', t: 'red', facts: [['Do', 'Confirm a weakness by using it, carefully'], ['Then', 'What it reaches leads to new discovery']] },
  { name: 'Reporting', note: 'runs alongside', t: 'green', facts: [['Do', 'Findings, evidence, fixes'], ['Also', 'Warn at once about a critical finding']] },
]} />
const Names = () => <Table size={20} pad={15} cols="16% 46% 38%" head={['Name', 'What it is', 'Example']} rows={[
  ['CVE', 'An identifier for one publicly known vulnerability', 'CVE-2021-44228'],
  ['CWE', 'A type of weakness, many CVEs share one', 'SQL injection is CWE-89'],
  ['CVSS', 'A score for how severe a vulnerability is', '0.0 to 10.0'],
  ['Exploit', 'A method or program that uses the flaw', 'A crafted request'],
  ['Zero-day', 'A flaw with no fix available yet', 'Known to an attacker first'],
]} />
function Cvss() {
  const [s, set] = useState(75)
  const v = s / 10
  const band = v === 0 ? 'None' : v < 4 ? 'Low' : v < 7 ? 'Medium' : v < 9 ? 'High' : 'Critical'
  const [exposed, setE] = useState(false)
  return (
    <Split cols="460px minmax(0, 1fr)" gap={40}>
      <Stack center gap={22}><Range label="CVSS score" value={s} min={0} max={100} onChange={set} show={v.toFixed(1)} /><Num label="Severity rating" value={band} t={v >= 7 ? 'red' : v >= 4 ? 'gold' : 'green'} /><Dim>None 0.0, Low 0.1–3.9, Medium 4.0–6.9, High 7.0–8.9, Critical 9.0–10.0</Dim></Stack>
      <Stack center gap={18}><Toggle on={exposed} set={setE}>Exposed to the internet and being exploited</Toggle><Verdict ok={!exposed}>{exposed ? 'Fix this before a higher score that sits on an isolated test machine.' : 'The score alone does not give the order of work.'}</Verdict><Key>A base score measures severity, not your risk. Add what is known about exploitation and your own environment.</Key></Stack>
    </Split>
  )
}
const Finding = () => <Table size={20} pad={12} cols="26% 74%" test={false} head={['Part of a finding', 'Example (invented)']} rows={[
  ['Title', 'Any logged-in user can read another user’s reports'],
  ['Where', 'GET /api/reports/{id} on the test server'],
  ['Steps to reproduce', 'Log in as A, request report 1041, which belongs to B'],
  ['Evidence', 'Request and response, with personal data blanked'],
  ['Impact', 'All customer reports can be collected by counting upwards'],
  ['Severity', 'High, with the scoring vector'],
  ['Fix and retest', 'Check ownership on the server; retest the same request'],
]} />
const Teams = () => <Chain items={[
  { name: 'Red team', note: 'plays the intruder', t: 'red', facts: [['Goal', 'Reach an agreed target unnoticed'], ['Gives', 'Evidence of what got through']] },
  { name: 'Blue team', note: 'defends', t: 'blue', facts: [['Goal', 'Detect, contain, recover'], ['Gives', 'The real detection record']] },
  { name: 'Purple teaming', note: 'work together', t: 'violet', facts: [['Goal', 'Run an attack step, then check whether it was seen'], ['Gives', 'Better detections quickly']] },
  { name: 'Disclosure', note: 'outsiders report', t: 'green', facts: [['Goal', 'A safe channel to report a flaw'], ['Rule', 'Agree time to fix before publishing']] },
]} />

/* ---------------------------------------------------------------- 17.5 */
const LOG: [string, string, string][] = [
  ['09:14:02', 'sshd  Failed password for root from 203.0.113.9', 'Somebody outside tried the administrator account.'],
  ['09:14:03', 'sshd  Failed password for root from 203.0.113.9', 'One second later: a program is guessing.'],
  ['09:14:40', 'sshd  Accepted password for backup from 203.0.113.9', 'The same address got in, with another account.'],
  ['09:15:10', 'sudo  backup : COMMAND=/bin/bash', 'That account now has an administrator shell.'],
]
function Logs() {
  const [i, set] = useState(0)
  return (
    <Stack center gap={14}>
      <Dim>A log is a dated record a program writes about what it did. Invented lines; click one.</Dim>
      {LOG.map(([t, l], j) => <button key={t} onClick={() => set(j)} aria-pressed={i === j} className="rounded-lg border px-4 py-3 text-left font-mono" style={{ fontSize: 19, borderColor: i === j ? tone('hue') : 'var(--d-line)', background: i === j ? tint('hue', 18) : 'var(--d-card)' }}>{t}  {l}</button>)}
      <Key>{LOG[i][2]}</Key>
    </Stack>
  )
}
const Siem = () => <Steps steps={[
  ['Sources', 'Servers, firewalls, identity provider, endpoints and cloud.'],
  ['Collect', 'Send copies to a central store, so an intruder on one machine cannot erase them.'],
  ['Normalise', 'Turn different formats into the same fields, with synchronised clocks.'],
  ['Correlate', 'Rules join events: many failures, then a success, from one address.'],
  ['Alert and triage', 'A person decides whether it is real.'],
]} view={(i) => <Stack center gap={18}><Code size={21}>{['server  firewall  identity  laptop  cloud', '  └─ agent ─▶ central store', 'time, user, source, action, result', 'IF failures > 20 in 1 min AND then success\nTHEN alert', 'ALERT  account backup  from 203.0.113.9\nowner: on-call analyst'][i]}</Code><Dim size={18}>A SIEM (security information and event management) system does the middle three.</Dim></Stack>} />
function Alerts() {
  const [t, set] = useState(20)
  const attacks = [35, 60, 150, 12], normal = Array.from({ length: 200 }, (_, i) => 1 + (i * 7) % 9).concat([14, 18, 23, 31, 44])
  const caught = attacks.filter((a) => a >= t).length, noise = normal.filter((a) => a >= t).length
  return (
    <Split cols="440px minmax(0, 1fr)" gap={40}>
      <Stack center gap={22}><Range label="Alert when failed logins in a minute reach" value={t} min={5} max={100} onChange={set} /><Dim>Invented day: 4 real guessing attacks and 205 ordinary bursts of failures.</Dim></Stack>
      <Stack center gap={26}><div className="grid grid-cols-3 gap-6"><Num label="Attacks caught" value={`${caught} of 4`} t="green" /><Num label="Attacks missed" value={4 - caught} t="red" /><Num label="False alarms" value={noise} t="gold" /></div><Key>Every threshold trades missed attacks for false alarms. A slow attacker stays under any fixed count, so rules are combined.</Key></Stack>
    </Split>
  )
}
const Life61 = () => <Chain start={1} items={[
  { name: 'Prepare', note: 'Govern, Identify, Protect', t: 'blue', facts: [['Before', 'Owners, contacts, asset list, logs, backups'], ['Also', 'Reduces how often and how badly']] },
  { name: 'Detect', note: 'find and judge', t: 'gold', facts: [['Do', 'Confirm, classify, declare an incident']] },
  { name: 'Respond', note: 'manage and contain', t: 'red', facts: [['Do', 'Contain, remove the cause, communicate']] },
  { name: 'Recover', note: 'back to service', t: 'green', facts: [['Do', 'Restore, verify, watch closely']] },
  { name: 'Improve', note: 'feeds all of them', t: 'violet', facts: [['Do', 'Fix the cause, update the plan']] },
]} />
const First = () => <Steps steps={[
  ['Confirm and record', 'Is it real? Start a timeline: what was seen, when, by whom.'],
  ['Contain', 'Disconnect affected machines from the network. Powering off is a last resort: memory is lost.'],
  ['Preserve evidence', 'Copy memory and disks before changing them.'],
  ['Find the scope', 'Which accounts, machines and data? How did they get in?'],
  ['Remove and restore', 'Close the way in, reset credentials, rebuild from clean images.'],
]} view={(i) => <Stack center gap={18}><Verdict ok={i > 0}>{['The urge is to delete the suspicious file. Doing so loses the trail.', 'Use a phone or another channel: the intruder may read the company mail.', 'What you overwrite now cannot be asked for later.', 'Cleaning one machine while the intruder holds another achieves little.', 'Restoring the same flaw invites the same attack.'][i]}</Verdict></Stack>} />
const Forensics = () => <Table size={20} pad={10} cols="8% 52% 40%" head={['', 'Collect in this order (RFC 3227)', 'Lost when']} rows={[
  ['1', 'Registers and caches', 'Almost at once'],
  ['2', 'Routing and ARP tables, process table, memory', 'Power off or reboot'],
  ['3', 'Temporary file systems', 'Reboot'],
  ['4', 'Disk', 'Overwritten by use'],
  ['5', 'Remote logs and monitoring data', 'Rotated away'],
  ['6', 'Physical configuration and network layout', 'Rearranged'],
  ['7', 'Archive media', 'Rarely'],
]} />
const Custody = () => <Steps steps={[
  ['Acquire', 'Copy the disk without writing to it.'], ['Hash', 'Compute a hash of original and copy: they must match.'], ['Chain of custody', 'Record who held the evidence, when and why.'], ['Work on the copy', 'The original stays untouched.'],
]} view={(i) => <Code size={20}>{['disk  ── read only ──▶  image.raw', 'sha256(disk)      7c1e…a4\nsha256(image.raw) 7c1e…a4   match', '10:02 A. collected   (sealed)\n11:30 A. → B. for analysis', 'analysis runs on image-copy.raw'][i]}</Code>} />
function Backup() {
  const [every, setE] = useState(24)
  const [restore, setR] = useState(8)
  return (
    <Split cols="440px minmax(0, 1fr)" gap={40}>
      <Stack center gap={22}><Range label="A backup every (hours)" value={every} min={1} max={168} onChange={setE} /><Range label="Restoring takes (hours)" value={restore} min={1} max={72} onChange={setR} /></Stack>
      <Stack center gap={26}><div className="grid grid-cols-2 gap-6"><Num label="Worst case work lost" value={`${every} h`} t="red" sub="compare with the RPO: the loss you can accept" /><Num label="Time out of service" value={`${restore} h or more`} t="gold" sub="compare with the RTO: the outage you can accept" /></div><Key>Keep one copy offline or unchangeable, encrypted, and practise the restore. Ransomware looks for backups.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- closing */
const Terms = () => <Table size={19} pad={10} cols="30% 35% 35%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Threat / vulnerability', 'Who or what could harm', 'The weakness it uses'],
  ['SAST / DAST', 'Reads code', 'Attacks the running program'],
  ['Assessment / penetration test', 'Lists weaknesses', 'Proves what they allow'],
  ['CVE / CWE', 'One flaw in one product', 'A type of flaw'],
  ['Event / incident', 'Anything that happened', 'Harm, or a real threat of it'],
  ['RPO / RTO', 'Data you may lose', 'Time you may be down'],
]} />
const Quiz = () => <Cases cases={[
  { q: 'A team wants to add a security review one week before release. The design lets any device join with a shared password. Best advice?', options: ['Scan the code that week', 'Record the risk and fix the design; next time model threats at design', 'Add a warning to the manual', 'Hide the password in the binary'], answer: 1, why: 'A scanner does not judge a design choice, and a hidden shared password can be extracted from any unit.' },
  { q: 'A developer deletes an API key from a file and commits. What is still needed?', options: ['Nothing', 'Revoke the key and check its use', 'Rename the repository', 'Make the next commit message vague'], answer: 1, why: 'The old commit still holds the key.' },
  { q: 'During an agreed test you find a server that is outside the scope and clearly vulnerable. You should', options: ['Exploit it to prove the point', 'Stop, and report it to the contact', 'Ignore it', 'Post about it'], answer: 1, why: 'Permission covers only what was written. Reporting it is useful; touching it is not allowed.' },
  { q: 'Ransomware is encrypting a file server now. The first move is', options: ['Wipe and reinstall', 'Isolate it from the network and keep it powered', 'Pay', 'Delete the logs to save space'], answer: 1, why: 'Isolation stops the spread; power keeps the memory evidence.' },
  { q: 'A library you never chose has a critical flaw. How do you learn whether your product contains it?', options: ['Ask each developer', 'Search the SBOM of each release', 'Wait for a customer', 'Read the marketing page'], answer: 1, why: 'The list of parts includes dependencies of dependencies.' },
]} />
const Sum = () => <Summary points={[
  'Decide what must hold before building, and write it so that it can be tested.',
  'Put checks into the path every change takes; people review what tools cannot judge.',
  'Know every part in the product and protect the machine that builds it.',
  'Test only with written permission; report so that somebody can fix.',
  'Assume something will get through: log, detect, contain, restore.',
]} formulas={[['Risk', 'likelihood with impact'], ['Severity', 'CVSS, not your risk'], ['Worst data loss', 'the backup interval'], ['Order of evidence', 'most volatile first']]} />

const refs: Deck['refs'] = {
  tm: { short: 'OWASP threat modeling', text: 'OWASP Threat Modeling Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html' },
  risk: { short: 'NIST SP 800-30', text: 'NIST SP 800-30 Rev. 1: Guide for Conducting Risk Assessments', url: 'https://csrc.nist.gov/pubs/sp/800/30/r1/final' },
  eng: { short: 'NIST SP 800-160', text: 'NIST SP 800-160 Vol. 1 Rev. 1: Engineering Trustworthy Secure Systems', url: 'https://csrc.nist.gov/pubs/sp/800/160/v1/r1/final' },
  ssdf: { short: 'NIST SP 800-218', text: 'NIST SP 800-218: Secure Software Development Framework (SSDF)', url: 'https://csrc.nist.gov/pubs/sp/800/218/final' },
  top10: { short: 'OWASP Top 10:2025', text: 'OWASP Top 10:2025', url: 'https://top10.owasp.org/2025/0x00_2025-Introduction/' },
  git: { short: 'GitHub Docs', text: 'GitHub Docs: Removing sensitive data from a repository', url: 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository' },
  slsa: { short: 'SLSA v1.2', text: 'SLSA v1.2: Build track basics', url: 'https://slsa.dev/spec/v1.2/build-track-basics' },
  sbom: { short: 'NTIA SBOM elements', text: 'NTIA: The Minimum Elements For a Software Bill of Materials', url: 'https://www.ntia.gov/files/ntia/publications/sbom_minimum_elements_report.pdf' },
  solar: { short: 'CISA: SolarWinds', text: 'CISA: Supply chain compromise (SolarWinds Orion)', url: 'https://cisa.gov/supply-chain-compromise' },
  log4j: { short: 'NVD CVE-2021-44228', text: 'NVD: CVE-2021-44228 (Log4Shell)', url: 'https://nvd.nist.gov/vuln/detail/cve-2021-44228' },
  xz: { short: 'CISA: XZ Utils', text: 'CISA alert: XZ Utils supply chain compromise, CVE-2024-3094', url: 'https://www.cisa.gov/news-events/alerts/2024/03/29/reported-supply-chain-compromise-affecting-xz-utils-data-compression-library-cve-2024-3094' },
  test: { short: 'NIST SP 800-115', text: 'NIST SP 800-115: Technical Guide to Information Security Testing and Assessment', url: 'https://csrc.nist.gov/pubs/sp/800/115/final' },
  cvss: { short: 'FIRST CVSS 4.0', text: 'FIRST: CVSS v4.0 Specification Document', url: 'https://www.first.org/cvss/specification-document' },
  logs: { short: 'NIST SP 800-92', text: 'NIST SP 800-92: Guide to Computer Security Log Management', url: 'https://csrc.nist.gov/pubs/sp/800/92/final' },
  ir: { short: 'NIST SP 800-61r3', text: 'NIST SP 800-61 Rev. 3: Incident Response Recommendations', url: 'https://csrc.nist.gov/pubs/sp/800/61/r3/final' },
  rfc3227: { short: 'RFC 3227', text: 'RFC 3227: Guidelines for Evidence Collection and Archiving', url: 'https://datatracker.ietf.org/doc/html/rfc3227' },
  ransom: { short: 'CISA ransomware guide', text: 'CISA: #StopRansomware Guide', url: 'https://www.cisa.gov/stopransomware/ransomware-guide' },
}

const slides: Slide[] = [
  { id: 'cover', title: 'Secure engineering and security operations', kind: 'cover', notes: 'This module follows one product from the first drawing to the day something goes wrong. Nothing is assumed about software processes; each is explained before its weaknesses.', Body: () => <Cover num={17} title="Secure engineering and security operations" line="How a secure product is designed, built, assembled, tested, watched and recovered." topics={[['secdesign', 'Security by design', 'threats, risk, requirements'], ['devsecops', 'Secure development', 'pipelines, SAST, DAST, review'], ['supply', 'Software supply chain', 'Git, dependencies, SBOM, secrets'], ['pentest', 'Assessment and testing', 'scope, phases, scoring, reports'], ['secops', 'Monitoring and response', 'logs, incidents, forensics, backups']]} able={['model the threats of a small system', 'say what each testing tool can and cannot find', 'run the first hour of an incident']} /> },
  { id: 'life', title: 'Security is a job at every stage of a product', notes: 'Click each stage and read its question. The five lessons follow these boxes from left to right.', refs: ['ssdf'], Body: Life },

  { id: 'why', lesson: 'secdesign', title: 'A design decision is cheapest to change before it is built', notes: 'Step through the sensor. For a chip the difference is sharper than for software, because silicon cannot be patched.', refs: ['eng'], Body: Why },
  { id: 'words', lesson: 'secdesign', title: 'Six words carry the whole discussion', notes: 'Cover the answers and test yourself. Threat and vulnerability are the pair most often swapped.', refs: ['risk'], Body: Words },
  { id: 'dfd', lesson: 'secdesign', title: 'Draw the system, then draw where trust changes', notes: 'A data flow diagram is boxes for the parts and arrows for what moves between them. Step through and watch the three numbered crossings appear.', refs: ['tm'], Body: Diagram },
  { id: 'fourq', lesson: 'secdesign', title: 'Threat modeling is four questions, asked again after each change', notes: 'It needs a drawing and the people who know the system, not a special tool. Click each question in turn.', refs: ['tm'], Body: FourQ },
  { id: 'stride', lesson: 'secdesign', title: 'STRIDE is a checklist of six ways an arrow can be abused', notes: 'Walk each crossing on the diagram through the six rows. Not every row applies to every arrow.', refs: ['tm'], Body: Stride },
  { id: 'risk', lesson: 'secdesign', title: 'Risk sets the order of work: how likely, and how bad', notes: 'Move both sliders. Accepting a low risk is a decision; it should have a name and a date on it.', refs: ['risk'], Body: Risk },
  { id: 'reqs', lesson: 'secdesign', title: 'A requirement that cannot be tested is a wish', notes: 'Compare the two left columns. A verification engineer will recognise the habit: every requirement needs a check that can fail.', refs: ['eng'], Body: Reqs },
  { id: 'principles', lesson: 'secdesign', title: 'Five principles catch most weak designs early', notes: 'Read the right column and look for each opposite in a system you know. Cover the answers to test yourself.', refs: ['eng'], Body: PRINCIPLES },

  { id: 'src', lesson: 'devsecops', title: 'Software goes from text to a running service in steps', notes: 'Click each step. If you come from chip design, think of the flow from RTL to silicon: each stage has its own checks and its own ways to go wrong.', Body: SrcToRun },
  { id: 'cicd', lesson: 'devsecops', title: 'A pipeline runs the same checks on every change', notes: 'CI means continuous integration, CD continuous delivery. Step to DevSecOps and see the change refused by an automatic check.', refs: ['ssdf'], Body: Devops },
  { id: 'ssdf', lesson: 'devsecops', title: 'The NIST framework groups the practices in four', notes: 'SSDF does not prescribe tools. It lists outcomes that a team can meet with its own. It is a useful checklist when a customer asks how you develop.', refs: ['ssdf'], Body: Ssdf },
  { id: 'inject', lesson: 'devsecops', title: 'Secure coding keeps input as data, never as command', notes: 'Toggle both switches. A database is a program that stores tables; SQL is the language of the requests sent to it.', refs: ['top10'], Body: Inject },
  { id: 'tools', lesson: 'devsecops', title: 'SAST reads the code; DAST attacks the running program', notes: 'Cover the table and recall the blind column. It is the reason no single tool is enough.', refs: ['test', 'ssdf'], Body: Testing },
  { id: 'catches', lesson: 'devsecops', title: 'Different flaws are found by different checks', notes: 'Click any cell. The ratings are a teaching judgment about typical tools, not a measurement of a product.', refs: ['top10'], Body: Catches },
  { id: 'review', lesson: 'devsecops', title: 'A review finds flaws when it asks about behaviour, not style', notes: 'Leave style to automatic formatters. Keep changes small enough that a person can hold them in mind.', refs: ['ssdf'], Body: Review },
  { id: 'noise', lesson: 'devsecops', title: 'Too many warnings hide the real ones', notes: 'Move both sliders. The numbers are invented; the arithmetic is the point. A scanner that nobody reads gives a false sense of safety.', Body: Noise },

  { id: 'gitwords', lesson: 'supply', title: 'Git keeps every version, and every copy keeps them too', notes: 'Step through five words. This is also why a secret, once committed, is hard to take back.', refs: ['git'], Body: Git },
  { id: 'deps', lesson: 'supply', title: 'Most of a program is usually code its authors did not write', notes: 'Change the two numbers. A lock file records the exact versions and their hashes, so that tomorrow’s build uses the same parts.', refs: ['top10'], Body: Deps },
  { id: 'chainattack', lesson: 'supply', title: 'An attacker can enter at the source, the parts or the build', notes: 'Click each leaf. Review protects the source; it does not protect what happens after the review.', refs: ['top10', 'slsa'], Body: Attack },
  { id: 'cases3', lesson: 'supply', title: 'Three real cases, three different broken links', notes: 'Each reached organisations that had done nothing unusual: they installed an update or used a common library.', refs: ['solar', 'log4j', 'xz'], Body: Cases3 },
  { id: 'sbom', lesson: 'supply', title: 'An SBOM answers whether a new flaw is inside your product', notes: 'Press an advisory and find the part. The list is invented; the versions of XZ and Log4j shown are ones those advisories cover.', refs: ['sbom', 'xz', 'log4j'], Body: Sbom },
  { id: 'slsa', lesson: 'supply', title: 'Provenance says how a product was built, and by what', notes: 'Provenance is a record produced by the build system. SLSA levels say how hard it is to fake.', refs: ['slsa'], Body: Slsa },
  { id: 'leak', lesson: 'supply', title: 'A leaked secret is fixed by revoking it, not by deleting the line', notes: 'Step through the response. Do this once with a test key so that the routine is known before it is needed.', refs: ['git'], Body: Leak },

  { id: 'three', lesson: 'pentest', title: 'Assessment, penetration test and red team answer different questions', notes: 'Buyers often ask for one and mean another. Agree on the question first. A scan sold as a penetration test is a common disappointment.', refs: ['test'], Body: Three },
  { id: 'scanner', lesson: 'pentest', title: 'A scanner guesses from versions, so a person must verify', notes: 'A port is a numbered door on a machine behind which one program listens. Step through; the findings are invented.', refs: ['test'], Body: Scanner },
  { id: 'scope', lesson: 'pentest', title: 'Written permission from the owner comes before any test', notes: 'The same actions without permission are an offence in many countries. Practise only on machines and labs that allow it.', refs: ['test'], Body: Scope },
  { id: 'phases', lesson: 'pentest', title: 'A test moves from planning to discovery, attack and report', notes: 'Discovery and attack repeat: each new foothold shows things that could not be seen before.', refs: ['test'], Body: Phases },
  { id: 'names', lesson: 'pentest', title: 'Five names appear in every report', notes: 'Cover the answers and test yourself. Then say which of the five you can look up in a public database.', refs: ['cvss', 'log4j'], Body: Names },
  { id: 'cvss', lesson: 'pentest', title: 'A CVSS score measures severity, not your risk', notes: 'Slide the score across the bands, then switch the context on. Exposure and active exploitation often change the order of work.', refs: ['cvss'], Body: Cvss },
  { id: 'finding', lesson: 'pentest', title: 'A finding is useful when somebody else can reproduce and fix it', notes: 'Read it as the developer who has to act. Never paste real personal data into a report.', refs: ['test'], Body: Finding },
  { id: 'teams', lesson: 'pentest', title: 'Attack exercises pay off when the defenders learn from them', notes: 'A report that says only "we got in" teaches little. The record of what was and was not seen teaches much more.', refs: ['test'], Body: Teams },

  { id: 'logs', lesson: 'secops', title: 'Logs are how you learn what happened on a machine', notes: 'Click the lines in order and tell the story aloud. Without them the same break-in is invisible.', refs: ['logs'], Body: Logs },
  { id: 'siem', lesson: 'secops', title: 'A SIEM joins logs from many places and raises alerts', notes: 'The central copy matters as much as the rules: an intruder with administrator rights can edit local logs.', refs: ['logs'], Body: Siem },
  { id: 'alerts', lesson: 'secops', title: 'Every alert rule trades missed attacks for false alarms', notes: 'Move the threshold to both ends. The numbers are invented. Decide who receives the alarm and what they are expected to do.', Body: Alerts },
  { id: 'lifecycle', lesson: 'secops', title: 'Incident response is prepared long before the incident', notes: 'The current NIST publication arranges the work along the six functions of the Cybersecurity Framework. Lessons feed back into all of them.', refs: ['ir'], Body: Life61 },
  { id: 'firsthour', lesson: 'secops', title: 'In the first hour, contain without destroying the evidence', notes: 'Step through. Reporting duties to regulators or customers may have deadlines; know yours before the day.', refs: ['ir', 'ransom'], Body: First },
  { id: 'volatile', lesson: 'secops', title: 'Collect the evidence that disappears first', notes: 'Cover the table and reproduce the order. Memory may hold keys and processes that never touch the disk.', refs: ['rfc3227'], Body: Forensics },
  { id: 'custody', lesson: 'secops', title: 'Evidence must be shown to be unchanged', notes: 'Forensics is answering what happened in a way that others can check. A hash is a short fingerprint of data: any change alters it.', refs: ['rfc3227'], Body: Custody },
  { id: 'backup', lesson: 'secops', title: 'A backup is proven only by a restore', notes: 'Move both sliders. RPO is the recovery point objective, RTO the recovery time objective.', refs: ['ransom'], Body: Backup },

  { id: 'terms', title: 'Six pairs that are easy to mix up', notes: 'Cover the answers. If a pair is unclear, the contents list leads back to the lesson that explains it.', Body: Terms },
  { id: 'cases', title: 'Decide: five situations', notes: 'Answer first, then read the reason. The reason matters more than the letter you picked.', Body: Quiz },
  { id: 'summary', title: 'What to take from this module', notes: 'One exercise to carry away: draw one system of your own, mark its trust boundaries and write three requirements that a test could fail.', Body: Sum },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Figures marked as invented on the slides are for teaching and are not measurements.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 17, refs, slides }
