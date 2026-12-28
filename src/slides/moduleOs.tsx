import { useState } from 'react'
import { may, mayDelete, octal, type Right, symbolic, type Who } from '../lib/permlab'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, Dim, Key, Lanes, Matrix, type Msg, Num, P, Points, Range, Split, Stack, Steps, Summary, Table, Taxonomy, tint, tone, Txt } from './parts'
import type { Deck, Slide } from './types'

const Toggle = ({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: string }) => <Btn on={on} onClick={() => set(!on)}>{children}: {on ? 'yes' : 'no'}</Btn>
const Verdict = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => <div className="rounded-xl px-5 py-4" style={{ background: tint(ok ? 'green' : 'red', 20), fontSize: 20, lineHeight: 1.4 }}>{children}</div>

/* ---------------------------------------------------------------- overview */
const WHERE: Branch[] = [
  { name: 'As a program', note: 'runs with somebody’s rights', t: 'red', leaves: [
    { name: 'Trojan', facts: [['Can', 'Do all the user may do'], ['Defence', 'Trusted sources, allow lists']] },
    { name: 'Worm', facts: [['Can', 'Spread through an exposed service'], ['Defence', 'Patching, separate networks']] }] },
  { name: 'Under the programs', note: 'below the walls', t: 'gold', leaves: [
    { name: 'Kernel bug', facts: [['Can', 'Remove every other wall'], ['Defence', 'Updates, fewer system calls']] },
    { name: 'Bad driver', facts: [['Can', 'Run with full kernel rights'], ['Defence', 'Driver block lists, fewer drivers']] },
    { name: 'Guest escape', facts: [['Can', 'Reach the host and other guests'], ['Defence', 'Patched hypervisor, few devices']] }] },
  { name: 'With a key or a hand', note: 'looks like the owner', t: 'violet', leaves: [
    { name: 'Stolen SSH key', facts: [['Can', 'Log in as you'], ['Defence', 'Passphrase, revoke quickly']] },
    { name: 'Taken disk', facts: [['Can', 'Read it elsewhere'], ['Defence', 'Disk encryption']] }] },
]
const Where = () => <Taxonomy root="How does an attacker get onto a machine?" branches={WHERE} start={[0, 0]} />
const Terms = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Program / process', 'A file on disk', 'A running copy with memory and an owner'],
  ['User mode / root', 'CPU mode: what instructions may run', 'Account: what the kernel allows'],
  ['Root / kernel', 'A user with almost every right', 'The code that enforces the rights'],
  ['Antivirus / EDR', 'Judges a file', 'Watches a chain of actions'],
  ['Trojan / worm', 'Waits to be run', 'Spreads by itself'],
  ['Virtual machine / container', 'Own kernel', 'Shares the host kernel'],
  ['Authentication / encryption at rest', 'Who is logging in', 'What a removed disk shows'],
  ['Backup / sync', 'Keeps an older copy', 'Copies the damage too'],
]} />

/* ---------------------------------------------------------------- 2.1 */
const Parts = () => <Chain items={[
  { name: 'Programs', note: 'user mode', t: 'violet', facts: [['May', 'Compute in their own memory'], ['May not', 'Touch hardware or other processes']] },
  { name: 'System calls', note: 'the entry points', t: 'gold', facts: [['Job', 'The defined way into the kernel'], ['Security', 'The main trust boundary in a machine']] },
  { name: 'Kernel and drivers', note: 'kernel mode', t: 'red', facts: [['May', 'Everything'], ['So', 'One bug here defeats the rest']] },
  { name: 'Hardware', note: 'CPU, MMU, devices', t: 'blue', facts: [['Gives', 'Privilege modes and address translation'], ['Flaws', 'Can leak across the walls']] },
]} />
const Modes = () => <Chain start={1} items={[
  { name: 'EL0', note: 'applications', t: 'violet', facts: [['Runs', 'Your programs'], ['Privilege', 'Lowest']] },
  { name: 'EL1', note: 'operating system', t: 'gold', facts: [['Runs', 'Kernel and drivers'], ['Controls', 'Page tables of processes']] },
  { name: 'EL2', note: 'hypervisor', t: 'green', facts: [['Runs', 'The layer that hosts virtual machines'], ['Controls', 'What each guest kernel sees']] },
  { name: 'EL3', note: 'secure monitor', t: 'red', facts: [['Runs', 'Firmware that switches secure and normal worlds'], ['Privilege', 'Highest']] },
]} />
const READ: [string, string][] = [['Call', 'The program asks to read a file.'], ['Switch', 'The CPU enters kernel mode at a fixed point.'], ['Check', 'Arguments and permission are checked.'], ['Work', 'A driver fetches the data.'], ['Return', 'Back to user mode with a copy.']]
const Syscall = () => {
  const msgs: Msg[] = [[0, 1, 'read(file, buffer, n)', 'violet'], [1, 1, 'kernel mode', 'gold'], [1, 1, 'may this owner read? is the buffer yours?', 'red'], [1, 2, 'driver: fetch blocks', 'gold'], [1, 0, 'data copied, user mode', 'green']]
  return <Steps cols="380px minmax(0, 1fr)" steps={READ} view={(i) => <Lanes actors={[['program', 'violet'], ['kernel', 'gold'], ['disk', 'blue']]} msgs={msgs} upto={i + 1} gap={62} />} />
}
function Vmem() {
  const [p, set] = useState(0)
  const [bits, setBits] = useState(32)
  const map = [['0x4000 → frame 17', 'its own data'], ['0x4000 → frame 92', 'its own, different data']]
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={32}>
      <Stack center gap={18}>
        <div className="flex gap-3">{['Process A', 'Process B'].map((x, i) => <Btn key={x} on={p === i} onClick={() => set(i)}>{x} reads 0x4000</Btn>)}</div>
        <Code size={22}>{`page table of ${p ? 'B' : 'A'}\n  ${map[p][0]}   (${map[p][1]})`}</Code>
        <Dim>Neither process has any address that means the other one’s memory. The kernel owns the tables; the MMU applies them on every access.</Dim>
      </Stack>
      <Stack center gap={20}>
        <Range label="Address width, bits" value={bits} min={20} max={32} step={1} onChange={setBits} />
        <Num label="Pages of 4 KiB" value={(2 ** (bits - 12)).toLocaleString('en-US')} t="blue" />
      </Stack>
    </Split>
  )
}
const Cracks = () => <Chain items={[
  { name: 'System call bug', note: 'trusted argument', t: 'red', facts: [['Cause', 'A length or address believed too readily'], ['Gain', 'Kernel mode']] },
  { name: 'Vulnerable driver', note: 'signed, still flawed', t: 'red', facts: [['Cause', 'The intruder loads a genuine old driver'], ['Gain', 'Kernel rights despite signature checks']] },
  { name: 'Too much privilege', note: 'service runs as root', t: 'gold', facts: [['Cause', 'Convenience'], ['Gain', 'A small bug does large damage']] },
  { name: 'Meltdown, 2018', note: 'hardware behaviour', t: 'violet', facts: [['Cause', 'Work ran before the permission check ended and left a cache trace'], ['Fix', 'Unmap the kernel from user page tables, at some cost in speed']] },
]} />
const OsDef = () => <Table size={20} pad={12} cols="28% 34% 38%" head={['Defence', 'What it stops', 'What it does not']} rows={[
  ['Non-executable data pages', 'Running injected bytes', 'Reusing code already there'], ['ASLR', 'Guessing addresses', 'An attacker who first leaks one'], ['Least privilege', 'A small program doing large damage', 'Theft of what that user may read'], ['Signed drivers', 'Unknown code in the kernel', 'A signed driver with a flaw'],
]} />
const Mcu = () => (
  <Split cols="minmax(0, 1fr) 460px" gap={32}>
    <Code size={20}>{'network packet\n      ▼\nparser  (overflow)\n      │  one address space,\n      │  no MMU, MPU unused\n      ▼\nkey storage'}</Code>
    <Points items={['Many microcontrollers have no MMU.', 'Some have a memory protection unit that many firmware builds leave unused.', 'Put keys in a hardware block that software can use but not read.']} />
  </Split>
)

/* ---------------------------------------------------------------- 2.2 */
const Kinds = () => <Table size={20} pad={14} cols="24% 46% 30%" head={['Name', 'Behaviour', 'First question']} rows={[
  ['Trojan', 'Poses as something useful and waits to be run', 'Where did it come from?'], ['Worm', 'Spreads by itself, nobody clicks', 'Which service is exposed?'], ['Ransomware', 'Encrypts and demands payment, often after copying', 'Is a backup out of reach?'], ['Rootkit', 'Hides from inspection tools', 'Can I trust what the machine says?'],
]} />
const STAGES: [string, string, string][] = [
  ['Delivery', 'Phishing, cracked program, USB stick, poisoned update', 'Filtering, trusted sources'], ['Execution', 'Code runs with the user’s rights', 'Allow list, blocked macros'], ['Escalation', 'Kernel or driver bug, wrong setting, false password box', 'Patches, no daily administrator'],
  ['Persistence', 'Startup entry, service, task, account, firmware', 'Monitoring, secure boot'], ['Command', 'The machine calls out to the attacker', 'Outgoing traffic filtering'], ['Action', 'Move on, copy data, encrypt', 'Separate networks, offline backups'],
]
const Kill = () => <Steps cols="340px minmax(0, 1fr)" steps={STAGES.map(([a, b]) => [a, b] as [string, string])} view={(i) => <Stack center gap={20}><Num label={`Stage ${i + 1} of 6`} value={STAGES[i][0]} t="red" /><Verdict ok={false}>{STAGES[i][1]}</Verdict><Verdict ok>A way to break it: {STAGES[i][2]}</Verdict></Stack>} />
const CHAIN = ['word processor opens a document', 'it starts a shell', 'the shell downloads a file', 'the file contacts an unknown address']
function Edr() {
  const [n, set] = useState(1)
  const [known, setK] = useState(false)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={32}>
      <Stack center gap={12}>
        {CHAIN.map((c, i) => <div key={c} className="rounded-xl px-5 py-3" style={{ fontSize: 20, background: i < n ? tint('gold', 22) : 'var(--d-card)', opacity: i < n ? 1 : 0.4 }}>{c}</div>)}
        <div className="flex gap-3"><Btn disabled={n === 4} onClick={() => set(n + 1)}>Next event</Btn><Btn onClick={() => set(1)}>Restart</Btn><Toggle on={known} set={setK}>File is known malware</Toggle></div>
      </Stack>
      <Stack center gap={16}>
        <Verdict ok={known && n >= 3}>Antivirus: {known && n >= 3 ? 'blocks the downloaded file by its signature' : 'sees nothing it recognises'}</Verdict>
        <Verdict ok={n >= 3}>EDR: {n >= 3 ? 'the chain is suspicious; stop it and isolate' : 'each step alone is normal'}</Verdict>
        <Dim>A teaching sketch: real products differ.</Dim>
      </Stack>
    </Split>
  )
}
const Limits = () => <Table size={20} pad={14} cols="48% 52%" head={['Where detection fails', 'What still helps']} rows={[
  ['Attackers use tools already on the system', 'Least privilege and logs of command use'], ['A signed, vulnerable driver disables the EDR agent', 'Driver block lists; alerts from outside the machine'], ['An alert that nobody reads', 'A named person and a response plan'], ['A trusted vendor’s own update is poisoned', 'Staged rollout, separated networks, backups'],
]} />
const RealCases = () => <Chain items={[
  { name: 'WannaCry, 2017', note: 'a worm', t: 'red', facts: [['How', 'Spread through a flaw in Windows file sharing'], ['Lesson', 'The patch, MS17-010, had been out since March; the worm came in May']] },
  { name: 'Stuxnet, found 2010', note: 'crossed an air gap', t: 'violet', facts: [['How', 'USB drives and stolen signing certificates; altered Siemens PLC programs'], ['Lesson', 'Isolation raises the cost; it does not make attack impossible']] },
]} />
function Ransom() {
  const [plugged, setP] = useState(true)
  const [immutable, setI] = useState(false)
  const safe = !plugged || immutable
  return (
    <Stack center gap={20}>
      <div className="flex gap-3"><Toggle on={plugged} set={setP}>Backup disk always attached</Toggle><Toggle on={immutable} set={setI}>Old copies cannot be changed</Toggle></div>
      <Code size={21}>{`ransomware runs under your account\n  your files   → encrypted\n  the backup   → ${safe ? 'untouched' : 'encrypted too: your account can write to it'}`}</Code>
      <Verdict ok={safe}>{safe ? 'You can restore. Test that you can, before you need to.' : 'A copy the attacker can write to is not a backup against this attacker.'}</Verdict>
    </Stack>
  )
}

/* ---------------------------------------------------------------- 2.3 */
const Boxes = () => <Table size={20} pad={14} cols="19% 27% 27% 27%" head={['', 'Virtual machine', 'Container', 'Sandbox']} rows={[
  ['What it is', 'A whole computer in software', 'A process with a private view', 'Any restriction on a program'], ['Kernel', 'Its own', 'The host’s', 'The host’s'], ['Built by', 'Hypervisor and CPU features', 'Namespaces and cgroups', 'seccomp, browser rules'], ['Weight', 'Tens of seconds to start', 'About a second', 'Very light'],
]} />
const Stacks = () => <Chain items={[
  { name: 'Type 1 hypervisor', note: 'on the hardware', t: 'blue', facts: [['Stack', 'hardware, hypervisor, guests'], ['Typical', 'Servers and clouds']] },
  { name: 'Type 2 hypervisor', note: 'a program', t: 'green', facts: [['Stack', 'hardware, host OS, hypervisor, guests'], ['Example', 'VirtualBox']] },
  { name: 'CPU support', note: 'VT-x, AMD-V, EL2', t: 'gold', facts: [['Gives', 'A level above the guest kernel'], ['So', 'The guest kernel cannot reach the host']] },
]} />
const DOCKER: [string, string][] = [['Dockerfile', 'A base image and steps that add your software.'], ['Image', 'A stack of read-only layers.'], ['Container', 'A writable layer, namespaces and cgroups.'], ['Daemon', 'A service, usually root, does the work.'], ['Registry', 'Where images are shared.']]
const Docker = () => <Steps cols="380px minmax(0, 1fr)" steps={DOCKER} view={(i) => <Stack center gap={20}><Code size={20}>{['FROM debian:stable\nCOPY app /opt/app\nUSER 1000', 'docker build -t app .', 'docker run --user 1000 app', 'docker  ──►  daemon (root)  ──►  kernel', 'docker pull somebody/image'][i]}</Code><Verdict ok={i < 3}>{['Choose the base image with care: you inherit its flaws.', 'Layers keep what was added, so never copy a secret into an image.', 'It is still a process on the host kernel.', 'Whoever can command the daemon can act as root on the host.', 'Pulling an image means running code that somebody else assembled.'][i]}</Verdict></Stack>} />
function Escape() {
  const [priv, setP] = useState(false)
  const [sock, setS] = useState(false)
  const [mount, setM] = useState(false)
  const full = priv || sock
  const reach: [string, boolean][] = [['Its own files', true], ['Your home folder', mount || full], ['Host devices', priv || sock], ['Start new containers', sock || priv], ['Take over the host', full]]
  return (
    <Split cols="400px minmax(0, 1fr)" gap={32}>
      <Stack center gap={16}>
        <Toggle on={priv} set={setP}>--privileged</Toggle><Toggle on={sock} set={setS}>Docker socket mounted</Toggle><Toggle on={mount} set={setM}>Home folder mounted</Toggle>
      </Stack>
      <Stack center gap={10}>
        {reach.map(([n, yes]) => <div key={n} className="flex justify-between rounded-xl px-5 py-3" style={{ fontSize: 20, background: tint(yes && n !== 'Its own files' ? 'red' : 'green', 20) }}><span>{n}</span><b>{yes ? 'reachable' : 'blocked'}</b></div>)}
        <Dim>What an intruder inside the container can reach, assuming root in the container and no kernel bug.</Dim>
      </Stack>
    </Split>
  )
}
const Escapes = () => <Table size={20} pad={14} cols="26% 46% 28%" head={['Case', 'What happened', 'Wall crossed']} rows={[
  ['CVE-2019-5736', 'A root process in a container could overwrite the runc binary on the host', 'Container to host'], ['VENOM, CVE-2015-3456', 'A flaw in QEMU’s virtual floppy controller let a guest write into the host process', 'Guest to host'], ['Kernel bugs', 'One kernel serves every container', 'All containers'], ['Spectre family', 'Guests on one processor share caches', 'Boundaries software enforces'],
]} />
const Choose = () => <Table size={20} pad={14} cols="34% 36% 30%" head={['Defence', 'Effect', 'Limit']} rows={[
  ['Ordinary user in the container', 'A break-in has fewer rights', 'A kernel flaw may still give root'], ['Drop capabilities, keep seccomp', 'Fewer doors into the kernel', 'Some programs need the doors'], ['Read-only files, no socket', 'Less to change', 'Data can still be read'], ['Trusted, updated images', 'Fewer known flaws', 'Unknown flaws remain'], ['Virtual machine for unknown code', 'Separate kernel', 'Heavier; the hypervisor can have flaws'],
]} />

/* ---------------------------------------------------------------- 2.4 */
function Perms() {
  const [mode, set] = useState(0o640)
  const whos: Who[] = ['owner', 'group', 'other']
  const rights: Right[] = ['read', 'write', 'run']
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={32}>
      <Stack center gap={14}>
        {whos.map((w, i) => <div key={w} className="flex items-center gap-4" style={{ fontSize: 20 }}><span style={{ width: 90 }}>{w}</span>{rights.map((r) => <Btn key={r} on={may(mode, w, r)} onClick={() => set(mode ^ ({ read: 4, write: 2, run: 1 }[r] << (6 - 3 * i)))}>{r}</Btn>)}</div>)}
        <div className="flex gap-3">{[0o600, 0o644, 0o750, 0o777].map((m) => <Btn key={m} on={mode === m} onClick={() => set(m)}>{octal(m)}</Btn>)}</div>
      </Stack>
      <Stack center gap={20}><Num label="Mode" value={octal(mode)} /><Code size={24}>{`-${symbolic(mode)}`}</Code><Dim>r = 4, w = 2, x = 1. The kernel uses one class only: for the owner, the owner bits decide.</Dim></Stack>
    </Split>
  )
}
function Delete() {
  const [dir, set] = useState(true)
  const folder = dir ? 0o700 : 0o500
  const file = 0o400
  const rows: [string, boolean][] = [['Read the file', may(file, 'owner', 'read')], ['Change its content', may(file, 'owner', 'write')], ['Delete it', mayDelete(folder, 'owner')]]
  return (
    <Stack center gap={16}>
      <Toggle on={dir} set={set}>You can write to the folder</Toggle>
      <Code size={21}>{`folder ${symbolic(folder)}\n  file ${symbolic(file)}  (yours)`}</Code>
      {rows.map(([n, ok]) => <div key={n} className="flex justify-between rounded-xl px-5 py-3" style={{ fontSize: 20, background: tint(ok ? 'gold' : 'green', 20) }}><span>{n}</span><b>{ok ? 'yes' : 'no'}</b></div>)}
      <Dim>Deleting is a change to the folder, whatever the file’s own bits say.</Dim>
    </Stack>
  )
}
const Root = () => <Chain items={[
  { name: 'root', note: 'user ID 0', t: 'red', facts: [['May', 'Pass almost every check'], ['Rule', 'Work as an ordinary user; sudo for one command']] },
  { name: 'setuid program', note: 'runs as its owner', t: 'gold', facts: [['Example', 'passwd updates the password file'], ['Risk', 'A flaw in a setuid-root program gives root']] },
  { name: 'capability', note: 'one slice of root', t: 'green', facts: [['Example', 'Bind a low port'], ['Gain', 'The service need not be root']] },
  { name: 'service account', note: 'one per service', t: 'blue', facts: [['Gain', 'A broken web server has only its own rights']] },
]} />
const Ssh = () => {
  const msgs: Msg[] = [[1, 0, 'server’s host key', 'gold'], [0, 0, 'compare the fingerprint', 'violet'], [0, 1, 'signature made with your private key', 'violet'], [1, 0, 'key is in authorized_keys: welcome', 'green']]
  return <Steps cols="380px minmax(0, 1fr)" steps={[['Server proves itself', 'It shows its host key.'], ['You check it', 'Compare once; the client stores it in known_hosts.'], ['You prove yourself', 'The private key never leaves your machine.'], ['Then harden', 'Test key login, then set PasswordAuthentication no.']]} view={(i) => <Stack center gap={16}><Lanes actors={[['laptop', 'violet'], ['server', 'gold']]} msgs={msgs} upto={i + 1} gap={62} /><Dim>Keys do not help if the laptop is infected while the key is unlocked.</Dim></Stack>} />
}
const STATES: [string, boolean, string][] = [
  ['Powered off', true, 'Without the passphrase the disk is noise.'], ['Disk removed', true, 'The same: the volume key is locked.'], ['Running, unlocked', false, 'Files are readable to whoever runs on the system.'], ['TPM unlock, no PIN, machine stolen', false, 'It boots unlocked; only the login stands in the way.'],
]
function Luks() {
  const [i, set] = useState(0)
  return (
    <Split cols="420px minmax(0, 1fr)" gap={32}>
      <Stack center gap={12}>{STATES.map(([n], k) => <Btn key={n} on={i === k} onClick={() => set(k)}>{n}</Btn>)}</Stack>
      <Stack center gap={20}><Num label="Does disk encryption protect the data?" value={STATES[i][1] ? 'Yes' : 'No'} t={STATES[i][1] ? 'green' : 'red'} /><Verdict ok={STATES[i][1]}>{STATES[i][2]}</Verdict><Dim>Back up the LUKS header and keep a recovery passphrase elsewhere.</Dim></Stack>
    </Split>
  )
}
const Routine = () => <Table size={20} pad={12} cols="32% 68%" head={['Job', 'Concretely']} rows={[
  ['Patch', 'Automatic security updates; restart after kernel updates; leave old releases in time'], ['Fewer services', 'ss -tlnp lists listeners; remove what you do not need; deny incoming by default'], ['Secrets', 'Keep them out of code and Git; a committed secret must be revoked'], ['Backups', 'One copy disconnected, and a restore that you have tested'],
]} />
const Cover4 = () => <Matrix corner="Does it cover?" rows={['Least privilege', 'SSH keys', 'Disk encryption', 'Updates', 'Offline backup']} cols={['broken service', 'password guess', 'stolen powered-off disk', 'ransomware']} cells={[[2, 0, 0, 1], [0, 2, 0, 0], [0, 0, 2, 0], [1, 0, 0, 1], [0, 0, 0, 2]]} words={['no', 'partly', 'yes']} why={{ '0': 'Limits what a broken service or malware under another account can touch; it cannot undo a kernel flaw that gives root.', '1': 'Ends password guessing once password login is off. A stolen unlocked key still works.', '2': 'Protects data only while the machine is off.', '3': 'Closes known flaws. Unknown flaws remain.', '4': 'Brings data back after encryption or disk death. It does not stop theft.' }} />

/* ---------------------------------------------------------------- from zero: shared */
const Words = ({ rows }: { rows: [string, string][] }) => <Table size={19} pad={9} cols="24% 76%" head={['Word', 'In plain language']} rows={rows} />
const Case2 = ({ ok, title, children }: { ok: boolean; title: string; children: React.ReactNode }) => <div className="flex justify-between gap-4 rounded-xl px-5 py-3" style={{ fontSize: 20, background: tint(ok ? 'green' : 'red', 20) }}><span>{title}</span><b>{children}</b></div>

/* ---------------------------------------------------------------- 2.1 from zero */
function NoOs() {
  const [os, set] = useState(false)
  const apps = ['browser', 'editor', 'music']
  return (
    <Stack center gap={20}>
      <div className="flex gap-3"><Btn on={!os} onClick={() => set(false)}>No operating system</Btn><Btn on={os} onClick={() => set(true)}>With an operating system</Btn></div>
      <svg viewBox="0 0 1100 320" className="w-full" role="img" aria-label="Programs and hardware, with and without an operating system">
        {apps.map((a, i) => <g key={a}><rect x={120 + i * 310} y={10} width={240} height={60} rx={12} fill={tint('violet', 24)} stroke={tone('violet')} /><Txt x={240 + i * 310} y={47} size={21} b>{a}</Txt>
          <line x1={240 + i * 310} x2={os ? 550 : 240 + i * 310} y1={70} y2={os ? 130 : 240} stroke={tone(os ? 'green' : 'red')} strokeWidth={3} /></g>)}
        {os && <g><rect x={170} y={130} width={760} height={60} rx={12} fill={tint('gold', 28)} stroke={tone('gold')} /><Txt x={550} y={167} size={21} b>operating system: takes requests, takes turns, says no</Txt><line x1={550} x2={550} y1={190} y2={240} stroke={tone('green')} strokeWidth={3} /></g>}
        <rect x={60} y={240} width={980} height={70} rx={14} fill={tint('blue', 24)} stroke={tone('blue')} /><Txt x={550} y={282} size={21} b>processor, memory, disk, network card, screen</Txt>
      </svg>
      <Verdict ok={os}>{os ? 'Each program asks. One program’s mistake stays its own.' : 'Each program drives the hardware itself. They overwrite each other, and each must know every device.'}</Verdict>
    </Stack>
  )
}
const BOOT: [string, string][] = [['Power on', 'The processor starts at a fixed address and runs firmware stored on the board.'], ['Firmware', 'On a PC this is UEFI. It tests memory and finds a disk to start from.'], ['Boot loader', 'A small program that copies the kernel into memory.'], ['Kernel', 'Takes control of the hardware and sets up the walls.'], ['First process', 'The kernel starts one program; it starts the services.'], ['You', 'You log in. Everything you open is started by another process.']]
const Boot = () => <Steps cols="420px minmax(0, 1fr)" steps={BOOT} view={(i) => <Stack center gap={12}>{['firmware on the board', 'boot loader', 'kernel', 'services', 'your programs'].map((x, k) => <div key={x} className="rounded-xl px-5 py-3" style={{ fontSize: 20, background: tint(k < i ? 'green' : 'blue', k < i ? 28 : 10), opacity: k < i ? 1 : 0.45 }}>{x}</div>)}<Dim>Each stage starts the next, so a changed early stage controls all later ones.</Dim></Stack>} />
function Running() {
  const [list, set] = useState<string[]>(['browser'])
  const names = ['browser', 'editor', 'terminal']
  return (
    <Split cols="minmax(0, 1fr) 520px" gap={32}>
      <Stack center gap={14}>
        <Dim>On the disk: three files, doing nothing.</Dim>
        <div className="flex flex-wrap gap-3">{names.map((n) => <Btn key={n} disabled={list.length >= 6} onClick={() => set([...list, n])}>Start {n}</Btn>)}<Btn onClick={() => set([])}>Close all</Btn></div>
        <Key>Analogy: a program is a recipe in a book, a process is somebody cooking it. It breaks here: two cooks share one kitchen, two processes cannot see each other’s memory.</Key>
      </Stack>
      <Stack center gap={8}>
        <div style={{ fontSize: 16, color: 'var(--d-mut)' }}>Running processes: {list.length}</div>
        {list.map((n, k) => <div key={k} className="flex justify-between rounded-xl px-5 py-2.5" style={{ fontSize: 19, background: 'var(--d-card)' }}><span>{n}</span><span className="font-mono">PID {101 + k} · owner: you</span></div>)}
      </Stack>
    </Split>
  )
}
function Turns() {
  const [t, set] = useState(0)
  const [hog, setH] = useState(false)
  const who = ['browser', 'music', 'editor']
  const at = (i: number) => (hog ? 0 : i % 3)
  return (
    <Stack center gap={20}>
      <Range label="Move through time" value={t} min={0} max={11} step={1} onChange={set} show={`slice ${t + 1} of 12`} />
      <div className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>{Array.from({ length: 12 }, (_, i) => <div key={i} className="rounded-lg py-5 text-center font-semibold" style={{ fontSize: 15, background: tint((['violet', 'gold', 'blue'] as const)[at(i)], i <= t ? 40 : 10) }}>{who[at(i)]}</div>)}</div>
      <Toggle on={hog} set={setH}>No timer: the browser never gives the core back</Toggle>
      <Verdict ok={!hog}>{hog ? 'Music and editor freeze. Nothing can take the core away.' : 'A hardware timer interrupts, the kernel saves where the process was and picks the next one.'}</Verdict>
    </Stack>
  )
}
const WordsOs = () => <Words rows={[['Operating system', 'The software that shares one machine among many programs'], ['Kernel', 'Its core; the only part that commands the hardware'], ['Process', 'A program while it is running, with its own memory'], ['PID', 'Process identifier: the number of a running process'], ['Driver', 'Code that knows how to talk to one kind of device'], ['System call', 'The request a program makes to the kernel'], ['MMU', 'Memory management unit: hardware that translates addresses'], ['File system', 'The scheme that turns disk blocks into named files']]} />

/* ---------------------------------------------------------------- 2.2 from zero */
function Endpoint() {
  const [i, set] = useState(0)
  const states: [string, string, boolean][] = [['On your laptop, open', 'The report is readable text in memory. A program running as you can read it.', false], ['Travelling over TLS', 'Encrypted. Somebody on the network sees scrambled bytes.', true], ['On the server, being used', 'Decrypted again, so the server’s programs can read it.', false]]
  return (
    <Split cols="420px minmax(0, 1fr)" gap={32}>
      <Stack center gap={12}>{states.map(([n], k) => <Btn key={n} on={i === k} onClick={() => set(k)}>{n}</Btn>)}</Stack>
      <Stack center gap={20}><Code size={22}>{['your laptop  [ report ]', 'laptop  ──  #%9f!x7  ──►  server', 'server  [ report ]'][i]}</Code><Verdict ok={states[i][2]}>{states[i][1]}</Verdict><Dim>An endpoint is a machine at one end of the conversation: laptop, phone, server, lab computer.</Dim></Stack>
    </Split>
  )
}
const OPEN: [string, string][] = [['A file is bytes', 'On disk it is only data.'], ['The system picks a program', 'By the file type, a double-click starts a viewer or editor.'], ['The program reads the bytes', 'It trusts the format to be sensible.'], ['Two ways it goes wrong', 'The file contains instructions the program runs (a macro), or malformed data that breaks the program.'], ['Whose rights?', 'The program runs as you, so anything it was tricked into runs as you.']]
const Opening = () => <Steps cols="420px minmax(0, 1fr)" steps={OPEN} view={(i) => <Stack center gap={20}><Code size={21}>{['invoice.docm   (bytes on disk)', 'double-click\n  └─► word processor starts', 'word processor\n  └─► reads invoice.docm', 'macro inside the file\n  └─► "start a command shell"', 'owner of the new process: you'][i]}</Code><Verdict ok={i < 3}>{['A file cannot act by itself.', 'The choice of program follows the name’s ending, which can mislead.', 'Now data steers a running program.', 'Data has become action.', 'No password was asked for.'][i]}</Verdict></Stack>} />
function Rights() {
  const [admin, set] = useState(false)
  const rows: [string, boolean][] = [['Read and delete your documents', true], ['Use your logged-in browser sessions', true], ['Change system programs', admin], ['Install a driver into the kernel', admin], ['Switch off protection tools', admin]]
  return (
    <Stack center gap={10}>
      <div className="mb-2 flex gap-3"><Btn on={!admin} onClick={() => set(false)}>Run as an ordinary user</Btn><Btn on={admin} onClick={() => set(true)}>Run as administrator</Btn></div>
      {rows.map(([n, yes]) => <Case2 key={n} ok={!yes} title={n}>{yes ? 'can' : 'cannot'}</Case2>)}
      <Dim>“Escalation” means getting from the first column to the second without being allowed to. Protection products may still object to some rows.</Dim>
    </Stack>
  )
}
const WordsEnd = () => <Words rows={[['Malware', 'Any program that does what the owner does not want'], ['Phishing', 'A message that tricks a person into acting'], ['Macro', 'A small program stored inside a document'], ['Administrator, root', 'The account allowed to change the whole machine'], ['Persistence', 'Arranging to start again after a restart'], ['Signature', 'A recognisable mark of a known malicious file'], ['EDR', 'Endpoint detection and response: records events and reacts'], ['Patch', 'An update that closes a flaw']]} />

/* ---------------------------------------------------------------- 2.3 from zero */
function WhySplit() {
  const [split, set] = useState(false)
  const svc = ['web server', 'database', 'test script']
  return (
    <Stack center gap={20}>
      <div className="flex gap-3"><Btn on={!split} onClick={() => set(false)}>Three services, one system</Btn><Btn on={split} onClick={() => set(true)}>Three boxes on one machine</Btn></div>
      <Code size={21}>{split ? '[ web page ✗ ]   [ database ✓ ]   [ test script ✓ ]\n\n              one physical machine' : '[ web page ✗    database ✗    test script ✗ ]\n\n              one physical machine'}</Code>
      {svc.map((n, i) => <Case2 key={n} ok={split && i > 0} title={`${n}, once the web server is broken into`}>{split && i > 0 ? 'behind a wall' : 'exposed'}</Case2>)}
    </Stack>
  )
}
const VM: [string, string][] = [['A hypervisor is installed', 'The layer that creates and runs virtual machines.'], ['You define a machine', 'So many processor cores, so much memory, a disk that is really a file.'], ['A guest system boots', 'It is a complete operating system and believes it has its own computer.'], ['It touches “hardware”', 'The processor hands sensitive operations to the hypervisor.'], ['The hypervisor answers', 'It plays the disk or the network card, inside the limits you set.']]
const MakeVm = () => <Steps cols="420px minmax(0, 1fr)" steps={VM} view={(i) => <Stack center gap={10}>{[['guest programs', 2], ['guest kernel', 2], ['virtual CPU, memory, disk', 1], ['hypervisor', 0], ['real hardware', 0]].map(([n, from]) => <div key={n as string} className="rounded-xl px-5 py-3 text-center" style={{ fontSize: 20, background: tint(i >= (from as number) ? 'green' : 'blue', i >= (from as number) ? 26 : 8), opacity: i >= (from as number) ? 1 : 0.35 }}>{n}</div>)}<Dim>Analogy: flats in one building. It breaks here: all flats share the processor’s caches, so some traces can cross.</Dim></Stack>} />
function SmallWorld() {
  const [ns, set] = useState(false)
  const rows: [string, string, string][] = [['Processes it sees', 'all of the host', 'only its own'], ['Root folder it sees', 'the host’s files', 'files from its image'], ['Network it sees', 'the host’s interfaces', 'its own virtual interface'], ['Kernel it uses', 'the host kernel', 'the host kernel']]
  return (
    <Stack center gap={12}>
      <Toggle on={ns} set={set}>Put the process in a container</Toggle>
      {rows.map(([n, a, b], i) => <Case2 key={n} ok={ns && i < 3} title={n}>{ns ? b : a}</Case2>)}
      <Key>Same process, smaller view. The last row does not change, and that is the weak point.</Key>
    </Stack>
  )
}
const WordsVirt = () => <Words rows={[['Host / guest', 'The real system / the system running inside it'], ['Hypervisor', 'The layer that runs virtual machines'], ['Image', 'A frozen package of files used to start containers'], ['Container', 'A running process with a private view, made from an image'], ['Namespace', 'The Linux feature that limits what a process sees'], ['cgroup', 'The Linux feature that limits how much it may use'], ['Daemon / socket', 'A background service / the local door used to command it'], ['Registry', 'A server from which images are downloaded']]} />

/* ---------------------------------------------------------------- 2.4 from zero */
const Server = () => {
  const msgs: Msg[] = [[0, 1, 'request to port 443: give me a page', 'violet'], [1, 0, 'here is the page', 'green'], [0, 1, 'request to port 22: log me in', 'gold'], [1, 0, 'prove who you are', 'gold']]
  return <Steps cols="380px minmax(0, 1fr)" steps={[['A server waits', 'A computer with a program listening for requests.'], ['It answers', 'The web server program sends the page.'], ['Another door', 'A port number says which program the request is for.'], ['Administration', 'SSH listens too, so that you can type commands from far away.']]} view={(i) => <Stack center gap={16}><Lanes actors={[['your laptop', 'violet'], ['your server', 'gold']]} msgs={msgs} upto={i + 1} gap={62} /><Dim>Every listening program is a door that a stranger can knock on.</Dim></Stack>} />
}
const CMDS: [string, string][] = [['ls -l', 'List the files here, with owners and permissions.'], ['cd /var/log', 'Move into the folder that holds the logs.'], ['cat notes.txt', 'Print the contents of a file.'], ['sudo apt update', 'With root rights, refresh the list of available updates.']]
const Terminal = () => <Steps cols="420px minmax(0, 1fr)" steps={CMDS} view={(i) => <Stack center gap={20}><Code size={22}>{`$ ${CMDS[i][0]}`}</Code><Code size={19}>{'you type ─► shell reads the line ─► starts a program\n        ─► program asks the kernel ─► text comes back'}</Code><Verdict ok={i < 3}>{i < 3 ? 'The program runs with your rights.' : 'sudo runs this one command as root, after checking that you may.'}</Verdict></Stack>} />
const DIRS: [string, string, string][] = [['/home/you', 'Your own files and settings, including ~/.ssh with your keys.', 'you'], ['/etc', 'Settings of the whole system and its services.', 'root'], ['/usr', 'Installed programs and libraries.', 'root'], ['/var/log', 'Records of what happened: logins, errors.', 'root and services'], ['/tmp', 'Scratch space any user may write to.', 'everyone']]
function Tree() {
  const [i, set] = useState(0)
  return (
    <Split cols="380px minmax(0, 1fr)" gap={32}>
      <Stack center gap={10}><div className="font-mono" style={{ fontSize: 22 }}>/</div>{DIRS.map(([d], k) => <div key={d} className="pl-8"><Btn on={i === k} onClick={() => set(k)}>{d}</Btn></div>)}</Stack>
      <Stack center gap={20}><Num label="Folder" value={DIRS[i][0]} /><P size={23}>{DIRS[i][1]}</P><Verdict ok={i === 0 || i === 4}>Usually written by: {DIRS[i][2]}</Verdict></Stack>
    </Split>
  )
}
function KeyPair() {
  const [who, set] = useState(true)
  const msgs: Msg[] = [[1, 0, 'here is a fresh challenge', 'gold'], [0, 0, who ? 'sign it with the private key' : 'no private key to sign with', who ? 'violet' : 'red'], [0, 1, who ? 'the signature' : 'a guess', who ? 'violet' : 'red'], [1, 1, who ? 'check with the public key: yes' : 'check with the public key: no', who ? 'green' : 'red']]
  return (
    <Split cols="380px minmax(0, 1fr)" gap={32}>
      <Stack center gap={16}><Toggle on={who} set={set}>Caller holds the private key</Toggle><Points items={['Private key: a secret file that stays with you.', 'Public key: may be copied to every server.', 'The public one checks; it cannot sign.']} /></Stack>
      <Stack center gap={14}><Lanes actors={[['your laptop', 'violet'], ['server', 'gold']]} msgs={msgs} gap={62} /><Dim>Simplified: real SSH signs data tied to this one connection.</Dim></Stack>
    </Split>
  )
}
const WordsHard = () => <Words rows={[['Server', 'A computer running programs that wait for requests'], ['Port', 'A number that says which program a connection is for'], ['Terminal, shell', 'The text window, and the program that reads your commands'], ['root, sudo', 'The all-powerful account, and the way to borrow it once'], ['SSH', 'Secure Shell: an encrypted way to command another computer'], ['Firewall', 'A filter that decides which connections may pass'], ['Encryption at rest', 'Data stored scrambled on the disk'], ['Secret', 'Anything that grants access: password, key, token']]} />

/* ---------------------------------------------------------------- close */
const Quiz = () => <Cases cases={[
  { q: 'A downloaded analysis script wants to run on your workstation. It asks for no administrator rights.', options: ['Harmless without administrator', 'It can read and change everything you can', 'It can only read'], answer: 1, why: 'Your own files, sessions and network access are all within your rights.' },
  { q: 'A colleague runs an unknown tool in a container with the Docker socket mounted, “so it is isolated”.', options: ['Safe: it is a container', 'It can get full access to the host', 'Only slower'], answer: 1, why: 'The socket lets it ask the root daemon for a new container with the host mounted.' },
  { q: 'EDR reports a spreadsheet that started a shell which called an unknown address. First action?', options: ['Delete the spreadsheet', 'Isolate the machine, keep it powered', 'Reinstall now'], answer: 1, why: 'Stop the spread and keep the evidence in memory; then investigate and change passwords from a clean machine.' },
  { q: 'You removed an API key from the repository last week.', options: ['Done', 'Rewrite history and move on', 'Revoke the key, issue a new one, check the logs'], answer: 2, why: 'Clones and history keep the old value.' },
  { q: 'An old instrument PC cannot be patched.', options: ['Put it on its own segment and limit access', 'Add a second antivirus', 'Trust it: it has no browser'], answer: 0, why: 'Control what reaches it, restrict USB, and keep backups it cannot write to.' },
]} />
const Sum = () => <Summary points={[<><b>The kernel keeps programs apart</b>: a kernel bug removes the walls.</>, <><b>A program has your rights</b>, even without administrator.</>, <><b>Detection fails sometimes</b>: plan the next layer.</>, <><b>A container shares the kernel</b>; a virtual machine does not.</>, <><b>Least privilege, keys, updates</b>, encryption and offline backup cover different losses.</>]} formulas={[['Pages', 'address space / page size'], ['Permission digit', 'r 4 + w 2 + x 1'], ['Delete right', 'w and x on the folder']]} />
function Boundary() {
  const box = (y: number, label: string, t: 'violet' | 'gold' | 'blue') => <g><rect x={60} y={y} width={640} height={70} rx={14} fill={tint(t, 24)} stroke={tone(t)} /><Txt x={380} y={y + 43} size={21} b>{label}</Txt></g>
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={32}>
      <svg viewBox="0 0 760 330" className="w-full" role="img" aria-label="One server holds several walls">
        {box(20, 'containers: services kept apart', 'violet')}{box(120, 'one kernel: enforces every wall', 'gold')}{box(220, 'hardware: disk, keys, network', 'blue')}
      </svg>
      <Stack center gap={20}><Key>Ask of every wall: who enforces it, and what happens when that enforcer is broken?</Key></Stack>
    </Split>
  )
}

const refs: Deck['refs'] = {
  ostep: { short: 'OSTEP', text: 'Arpaci-Dusseau. Operating Systems: Three Easy Pieces.', url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/' },
  syscalls: { short: 'man7', text: 'Linux man-pages: syscalls(2).', url: 'https://man7.org/linux/man-pages/man2/syscalls.2.html' },
  meltdown: { short: 'Meltdown 2018', text: 'Lipp et al. Meltdown: Reading Kernel Memory from User Space (2018).', url: 'https://meltdownattack.com/' },
  attack: { short: 'ATT&CK', text: 'MITRE ATT&CK knowledge base.', url: 'https://attack.mitre.org/' },
  malware: { short: 'SP 800-83', text: 'NIST SP 800-83r1: Guide to Malware Incident Prevention and Handling.', url: 'https://csrc.nist.gov/pubs/sp/800/83/r1/final' },
  ms17: { short: 'MS17-010', text: 'Microsoft. MS17-010: security update for Windows SMB Server.', url: 'https://support.microsoft.com/help/4013389' },
  stux: { short: 'CISA', text: 'CISA ICSA-10-272-01: Primary Stuxnet advisory.', url: 'https://cisa.gov/uscert/ics/advisories/ICSA-10-272-01' },
  cont: { short: 'SP 800-190', text: 'NIST SP 800-190: Application Container Security Guide.', url: 'https://csrc.nist.gov/pubs/sp/800/190/final' },
  docker: { short: 'Docker', text: 'Docker: Engine security.', url: 'https://docs.docker.com/engine/security/' },
  runc: { short: 'CVE-2019-5736', text: 'NVD: CVE-2019-5736 (runc).', url: 'https://nvd.nist.gov/vuln/detail/CVE-2019-5736' },
  venom: { short: 'CVE-2015-3456', text: 'NVD: CVE-2015-3456 (VENOM).', url: 'https://nvd.nist.gov/vuln/detail/CVE-2015-3456' },
  caps: { short: 'man7', text: 'Linux man-pages: capabilities(7).', url: 'https://man7.org/linux/man-pages/man7/capabilities.7.html' },
  ssh: { short: 'OpenSSH', text: 'OpenSSH manual pages.', url: 'https://www.openssh.com/manual.html' },
  luks: { short: 'cryptsetup', text: 'cryptsetup and LUKS.', url: 'https://gitlab.com/cryptsetup/cryptsetup' },
}

const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Operating systems and platforms', notes: 'Four lessons: what an operating system protects, how malware gets past it, how machines are divided, and how to secure your own. Every screen can be clicked.', Body: () => <Cover num={2} title="Operating systems and platforms" line="Where programs run, what keeps them apart, and how those walls are broken and kept." topics={[['osarch', 'Inside an OS', 'Processes, memory, system calls'], ['endpoint', 'Endpoint security', 'Malware, antivirus, EDR'], ['virt', 'VMs and containers', 'What is shared, how escapes happen'], ['harden', 'Your own server', 'Permissions, SSH, encryption, backups']]} able={['say what the kernel enforces', 'place a defence on each stage of an intrusion', 'choose a virtual machine or a container', 'harden a Linux server', 'plan a backup that survives ransomware']} /> },
  { id: 'who', title: 'An attacker runs as a program, gets under the programs, or looks like you', notes: 'Click a branch before reading it. The same three positions return in every lesson of this module, with a different defence for each.', refs: ['attack'], Body: Where },
  { id: 'terms', title: 'Eight pairs of terms that are easy to confuse', notes: 'Cover the answers and say each difference aloud. Root and kernel mode are the pair people mix up most.', Body: Terms },
  { id: 'z-noos', lesson: 'osarch', title: 'Without an operating system every program would have to run the whole machine', notes: 'Switch between the two pictures. The operating system exists to share the hardware and to keep one program from harming another.', refs: ['ostep'], Body: NoOs },
  { id: 'z-boot', lesson: 'osarch', title: 'From power button to your program, each stage starts the next', notes: 'Press Next step. This chain returns in the secure boot lessons, where every stage is checked before it is allowed to start.', Body: Boot },
  { id: 'z-run', lesson: 'osarch', title: 'A program is a file; a process is that program running', notes: 'Start the same program twice and compare the process numbers. Each copy has its own memory, even though the file on disk is one.', refs: ['ostep'], Body: Running },
  { id: 'z-turns', lesson: 'osarch', title: 'One core runs one thing at a time and switches very fast', notes: 'Drag the slider, then remove the timer. Real machines have several cores, and each one takes turns in this same way.', refs: ['ostep'], Body: Turns },
  { id: 'z-words-os', lesson: 'osarch', title: 'Eight words used in the rest of this lesson', notes: 'Read them once, then cover the answers and say each meaning aloud before moving on to how the walls work.', Body: WordsOs },
  { id: 'parts', lesson: 'osarch', title: 'The kernel is the only software that controls the hardware', notes: 'It has two jobs: make programming easy, and stop one program from harming another. Security rests on the second.', refs: ['ostep'], Body: Parts },
  { id: 'modes', lesson: 'osarch', title: 'The CPU itself refuses privileged work in user mode', notes: 'These are the ARM names. The same idea appears on other processors under other names, so do not memorise the labels only.', refs: ['ostep'], Body: Modes },
  { id: 'syscall', lesson: 'osarch', title: 'Every file read is a checked request to the kernel', notes: 'Step three is where many kernel flaws live: an argument chosen by the program is trusted too much.', refs: ['syscalls', 'ostep'], Body: Syscall },
  { id: 'vmem', lesson: 'osarch', title: 'Virtual memory means one process cannot even name another’s data', notes: 'Both processes use the same number for an address and reach different memory. A 32-bit space with 4 KiB pages has about a million pages.', refs: ['ostep'], Body: Vmem },
  { id: 'cracks', lesson: 'osarch', title: 'The walls break at the kernel, the driver, the setting or the silicon', notes: 'Meltdown matters to hardware engineers: the permission check was right and the timing of work around it leaked anyway.', refs: ['meltdown'], Body: Cracks },
  { id: 'osdef', lesson: 'osarch', title: 'Each operating system defence raises the cost and leaves a way round', notes: 'Cover the last column and ask what each defence misses before showing it. Real systems use all of these together.', refs: ['ostep'], Body: OsDef },
  { id: 'mcu', lesson: 'osarch', title: 'On a small device one overflow may reach the keys', notes: 'For embedded products, do not assume the walls of a desktop system exist. Check the MPU configuration and where keys live.', Body: Mcu },
  { id: 'z-end', lesson: 'endpoint', title: 'An endpoint is where data is finally readable', notes: 'Click the three places the same report passes through. Encryption protects the road between the ends, not what happens at them.', Body: Endpoint },
  { id: 'z-open', lesson: 'endpoint', title: 'Opening a file starts a program that obeys what it reads', notes: 'Step through a double-click. This is the whole idea behind a malicious document: data that a program turns into action.', refs: ['attack'], Body: Opening },
  { id: 'z-rights', lesson: 'endpoint', title: 'A program can do what its account can do', notes: 'Compare the two accounts. Notice how much damage is possible without administrator rights, and what only administrator adds.', Body: Rights },
  { id: 'z-words-end', lesson: 'endpoint', title: 'Eight words used in the rest of this lesson', notes: 'Cover the answers and test yourself. Antivirus and EDR are compared in detail a few slides further on.', Body: WordsEnd },
  { id: 'kinds', lesson: 'endpoint', title: 'Malware is a normal process doing what the owner does not want', notes: 'It has somebody’s rights and no more, unless it escalates. That is why rights matter before detection does.', refs: ['malware'], Body: Kinds },
  { id: 'kill', lesson: 'endpoint', title: 'An intrusion has stages, and each one can be broken', notes: 'No stage has a perfect defence. The aim is that one failure does not complete the whole chain.', refs: ['attack'], Body: Kill },
  { id: 'edr', lesson: 'endpoint', title: 'Antivirus judges a file; EDR judges a chain of actions', notes: 'Add the events one at a time. Then mark the file as known malware and see which tool changes its answer.', refs: ['malware', 'attack'], Body: Edr },
  { id: 'limits', lesson: 'endpoint', title: 'Detection tools can be avoided, disabled or ignored', notes: 'The third row is organisational, not technical. A tool without somebody who reads its alerts is a log file.', refs: ['attack'], Body: Limits },
  { id: 'realcases', lesson: 'endpoint', title: 'A late patch and a USB stick were each enough', notes: 'Both cases are old and both failure patterns are still common in laboratories with instruments that run old systems.', refs: ['ms17', 'stux'], Body: RealCases },
  { id: 'ransom', lesson: 'endpoint', title: 'Ransomware reaches every copy that your account can write to', notes: 'Change the two switches. Synchronised folders count as attached copies, because the encrypted version is synchronised too.', refs: ['malware'], Body: Ransom },
  { id: 'z-split', lesson: 'virt', title: 'Separate boxes stop one broken service from taking the others', notes: 'Switch between the two layouts. Buying three computers would also separate them; virtualisation does it on one.', Body: WhySplit },
  { id: 'z-vm', lesson: 'virt', title: 'A virtual machine is a computer imitated in software', notes: 'Step through how one is made. The guest is a full operating system of its own, which is why it takes longer to start.', refs: ['cont'], Body: MakeVm },
  { id: 'z-small', lesson: 'virt', title: 'A container is an ordinary process shown a smaller world', notes: 'Put the process in a container and read which rows change. The kernel row stays the same, and the escapes later use that.', refs: ['cont', 'docker'], Body: SmallWorld },
  { id: 'z-words-virt', lesson: 'virt', title: 'Eight words used in the rest of this lesson', notes: 'Cover the answers and test yourself. Image and container are the pair most often mixed up by newcomers.', Body: WordsVirt },
  { id: 'boxes', lesson: 'virt', title: 'A virtual machine has its own kernel; a container borrows yours', notes: 'This one row decides how strong the wall is. Everything else on the table follows from it.', refs: ['cont'], Body: Boxes },
  { id: 'hyper', lesson: 'virt', title: 'A hypervisor sits under the guest kernels', notes: 'With hardware support the guest kernel believes it is in charge while a more privileged layer decides what it really reaches.', refs: ['cont'], Body: Stacks },
  { id: 'docker', lesson: 'virt', title: 'Docker builds an image, then runs it as a restricted process', notes: 'On Windows and macOS, Docker Desktop runs Linux containers inside a virtual machine.', refs: ['docker'], Body: Docker },
  { id: 'escape', lesson: 'virt', title: 'One convenient option can remove the whole wall', notes: 'Turn each option on and read what changes. These settings appear in many copied run commands.', refs: ['docker', 'cont'], Body: Escape },
  { id: 'escapes', lesson: 'virt', title: 'Walls built in software have been crossed through real bugs', notes: 'Two named cases show both directions: out of a container and out of a virtual machine. Both were fixed by updates.', refs: ['runc', 'venom', 'cont'], Body: Escapes },
  { id: 'choose', lesson: 'virt', title: 'For code you do not trust, use a machine you can throw away', notes: 'An AI agent that runs commands belongs in this class: a virtual machine that holds no keys and no research data.', refs: ['docker', 'cont'], Body: Choose },
  { id: 'z-server', lesson: 'harden', title: 'A server is a computer that waits for requests', notes: 'Step through the four messages. Nothing about a server is special hardware; it is a role that a program plays on a machine.', Body: Server },
  { id: 'z-term', lesson: 'harden', title: 'On a server you work by typing commands', notes: 'Step through four common commands. You only need to recognise them here; try them on a machine that you own.', Body: Terminal },
  { id: 'z-tree', lesson: 'harden', title: 'Linux keeps everything in one tree of folders', notes: 'Click each folder. Who may write to a folder matters as much as who may read it, because programs and settings live there.', Body: Tree },
  { id: 'z-keys', lesson: 'harden', title: 'A key pair proves who you are without sending the secret', notes: 'Remove the private key and watch the check fail. The server only ever needs the public half, so stealing it from there gains nothing.', refs: ['ssh'], Body: KeyPair },
  { id: 'z-words-hard', lesson: 'harden', title: 'Eight words used in the rest of this lesson', notes: 'Cover the answers and test yourself before the lesson turns to permissions, login and encryption.', Body: WordsHard },
  { id: 'perms', lesson: 'harden', title: 'Nine bits say who may read, write and run a file', notes: 'Toggle the bits and read the number. Private keys are 600. A mode of 777 is almost always a mistake.', Body: Perms },
  { id: 'delete', lesson: 'harden', title: 'You can delete a read-only file if the folder lets you', notes: 'This surprises almost everybody. Removing a name from a folder is a write to the folder, not to the file.', Body: Delete },
  { id: 'rootparts', lesson: 'harden', title: 'Give each service the smallest slice of root that works', notes: 'Keep setuid programs few, run each service under its own account, and use a capability where one is enough.', refs: ['caps'], Body: Root },
  { id: 'ssh', lesson: 'harden', title: 'SSH keys authenticate both ends without sending a password', notes: 'Keep a second session open while you disable password login, so that a mistake does not lock you out.', refs: ['ssh'], Body: Ssh },
  { id: 'luks', lesson: 'harden', title: 'Disk encryption protects a machine that is off', notes: 'Click the four states. TPM unlock without a PIN is convenient for a headless server, and this is its price.', refs: ['luks'], Body: Luks },
  { id: 'routine', lesson: 'harden', title: 'Four routine jobs close most of the easy ways in', notes: 'Do them once on your own server this week and put a date on the next restore test.', refs: ['ssh', 'malware'], Body: Routine },
  { id: 'covers', lesson: 'harden', title: 'No single measure covers every loss', notes: 'Click a row for the reason. The empty cells are why the measures are used together.', Body: Cover4 },
  { id: 'boundary', title: 'Every wall has an enforcer, and the enforcer is the target', notes: 'Containers are enforced by the kernel, the kernel by the processor. Follow the chain down and you reach the hardware modules of this Academy.', Body: Boundary },
  { id: 'cases', title: 'Decide: five situations on a lab machine', notes: 'Answer first, then read the reason. A wrong answer points back to its lesson through the contents list.', Body: Quiz },
  { id: 'summary', title: 'What to take from this module', notes: 'One exercise to carry away: list what runs on your own machine and say which account each thing runs under.', Body: Sum },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. File names and commands on the slides are examples; run them only on machines you are allowed to administer.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 2, refs, slides }
