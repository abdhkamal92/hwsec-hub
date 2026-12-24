import { useEffect, useState } from 'react'
import { LabShell, Segmented, Slider, Stat, Toggle } from '../components/ui'
import { rng, sha256Hex } from '../lib/hw'
import { combine, gcd, mod, P, powmod, RSA, rsaCrt, split } from '../lib/labmath'
import { Panel, Split, Verdict } from './foundations'

/* ------------------------------------------------------------------ 11.1 */
const STAGES = ['Firmware', 'Bootloader', 'Kernel']
export function TpmSealing() {
  const [bad, setBad] = useState([false, false, false]), [pin, setPin] = useState(false), [probe, setProbe] = useState(false), [inside, setInside] = useState(false), [owner, setOwner] = useState(true)
  const [pcr, setPcr] = useState<{ now: string[]; good: string }>({ now: [], good: '' })
  useEffect(() => {
    let on = true
    const chain = async (b: boolean[]) => { const out: string[] = []; let v = '0'.repeat(64); for (let i = 0; i < 3; i++) { v = await sha256Hex(v + (await sha256Hex(STAGES[i] + (b[i] ? ' changed' : ' v1')))); out.push(v) } return out }
    void Promise.all([chain(bad), chain([false, false, false])]).then(([now, g]) => { if (on) setPcr({ now, good: g[2] }) })
    return () => { on = false }
  }, [bad])
  const match = pcr.now[2] === pcr.good, released = match && (!pin || owner), stolen = released && !owner && probe && !inside
  return (
    <LabShell title="TPM sealing: a key that waits for the right measurements" intro="Each stage measures the next one into a register (PCR). The disk key was sealed to the final value. Change a stage, or steal the laptop, and watch the key."
      takeaway="A register can only be extended, never set, so one changed stage changes every value after it. But the design releases the key to a healthy machine, whoever holds it. That is why the PIN matters.">
      <Split stage={<div className="space-y-3"><Panel>{STAGES.map((s, i) => <div key={s} className="flex items-center gap-3 border-l-2 py-2 pl-3" style={{ borderColor: pcr.now[i] && bad.slice(0, i + 1).some(Boolean) ? '#f87171' : '#34d399' }}><span className="w-24 shrink-0 text-sm font-semibold">{s}</span><span className="truncate font-mono text-xs text-ink-300">{pcr.now[i]?.slice(0, 24)}…</span></div>)}
        <div className="mt-3 border-t border-white/10 pt-3 font-mono text-xs text-ink-400">sealed to {pcr.good.slice(0, 24)}…</div></Panel>
        <Verdict ok={!stolen && (released || !match || !owner)}>{!match ? 'The final value is different. The TPM keeps the key, and the disk stays encrypted.' : !released ? 'The measurements are right, but nobody typed the PIN. No key leaves the TPM.' : stolen ? 'The laptop is healthy, so the TPM sent the key, and the probe read it from the bus.' : owner ? 'The values match. The key is released and the laptop starts.' : 'The key was released, and the thief now sits at the login screen of a running machine. It holds as long as that screen does.'}</Verdict></div>}>
        {STAGES.map((s, i) => <Toggle key={s} label={`Change the ${s.toLowerCase()}`} checked={bad[i]} color="#f87171" onChange={(v) => setBad(bad.map((b, j) => (j === i ? v : b)))} />)}
        <Segmented value={owner ? 'owner' : 'thief'} onChange={(v) => setOwner(v === 'owner')} options={[{ value: 'owner', label: 'The owner starts it' }, { value: 'thief', label: 'A thief starts it' }]} />
        <Toggle label="Probe on the TPM bus" checked={probe} onChange={setProbe} color="#f87171" />
        <Toggle label="PIN before boot" checked={pin} onChange={setPin} /><Toggle label="TPM inside the processor" checked={inside} onChange={setInside} hint="No bus to probe, though attacks on these exist too" />
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ 11.2 */
export function ShamirCards() {
  const [secret, setSecret] = useState(123), [k, setK] = useState(3), [seed, setSeed] = useState(1), [held, setHeld] = useState<number[]>([0, 2])
  const r = rng(seed * 97 + k), shares = split(secret, Array.from({ length: k - 1 }, () => 1 + r.int(P - 1)), 5)
  const mine = held.map((i) => shares[i]), enough = mine.length >= k, got = mine.length ? combine(mine) : null
  return (
    <LabShell title="Shamir: five cards, any three open the safe" intro={`The master key is a number from 0 to 256. Five people each hold one card. Any ${k} cards rebuild the key.`}
      takeaway="With one card too few, the holders learn nothing at all: for each possible key there is a missing card that fits. A real system splits a 256-bit key in the same way, with a larger field.">
      <Split stage={<div className="space-y-3"><Panel><div className="grid grid-cols-5 gap-1.5 sm:gap-2">{shares.map(([x, y], i) => { const on = held.includes(i); return <button key={x} aria-pressed={on} onClick={() => setHeld(on ? held.filter((h) => h !== i) : [...held, i])} className={`rounded-xl border p-2 text-center transition ${on ? '-translate-y-1 border-amber-400 bg-amber-400/15' : 'border-white/10 bg-white/[.03]'}`}><span className="block text-xs text-ink-400">card {x}</span><span className="block font-mono text-lg font-bold">{on ? y : '?'}</span></button> })}</div>
        <div className="mt-4 text-center"><div className="text-xs text-ink-400">calculated from these cards</div><div className={`font-mono text-4xl font-bold ${enough ? 'text-emerald-300' : 'text-rose-300'}`}>{got ?? '–'}</div></div></Panel>
        <Verdict ok={enough}>{enough ? `${mine.length} cards: this is the key.` : `${mine.length} of ${k} cards. The number above is wrong, and all 257 keys are still equally possible.`}</Verdict></div>}>
        <Slider label="The secret key" value={secret} min={0} max={256} onChange={setSecret} /><Slider label="Cards needed" value={k} min={2} max={5} onChange={setK} />
        <button className="btn-ghost w-full" onClick={() => setSeed(seed + 1)}>New ceremony, new cards</button>
        <p className="text-sm text-ink-400">Tap the cards to collect them. After a new ceremony the old cards are worthless, although the key is the same.</p>
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ 11.5 */
const CHEATS = { replay: ['Replay last week’s report', 'nonce'], honest: ['Hacked, and honest about it', 'list'], relay: ['Ask a healthy machine', 'bind'] } as const
export function AttestationRelay() {
  const [a, setA] = useState<keyof typeof CHEATS>('relay'), [c, setC] = useState({ nonce: true, list: true, bind: false })
  const caught = c[CHEATS[a][1]], box = 'rounded-xl border px-3 py-2 text-center text-xs font-semibold'
  const evidence: [string, string, boolean][] = [
    ['Signature', 'genuine chip', true],
    ['Nonce', a === 'replay' ? 'from last week' : 'fresh', a !== 'replay' || !c.nonce],
    ['Software hash', a === 'honest' ? 'unknown version' : 'known good version', a !== 'honest' || !c.list],
    ['Channel key', a === 'relay' ? 'key of another machine' : 'this connection', a !== 'relay' || !c.bind],
  ]
  return (
    <LabShell title="Attestation relay: who is really answering?" intro="A server admits only healthy machines. A hacked machine wants to get in. Choose its trick and the checks that the server makes."
      takeaway="The signature was genuine in all three cases. Evidence is useful only with a fresh question, a list of good versions, and a tie to the connection that you are about to trust.">
      <Split stage={<div className="space-y-3"><Panel><div className="flex items-center justify-between gap-1"><div className={`${box} border-indigo-400/60 bg-indigo-500/15`}>server</div><div className="h-0.5 flex-1 bg-white/20" /><div className={`${box} border-rose-400/60 bg-rose-500/20`}>hacked machine</div>{a === 'relay' && <><div className="am-pulse h-0.5 flex-1 bg-rose-400" /><div className={`${box} border-emerald-400/60 bg-emerald-500/15`}>healthy machine</div></>}</div>
        <div className="mt-4 space-y-1.5">{evidence.map(([n, v, ok], i) => { const checked = i === 0 || c[(['nonce', 'list', 'bind'] as const)[i - 1]]; return <div key={n} className={`flex justify-between gap-2 rounded-lg px-3 py-2 text-sm ${!checked ? 'bg-white/[.03] text-ink-400' : ok ? 'bg-emerald-500/10' : 'bg-rose-500/20'}`}><span>{n}</span><span className="text-right">{checked ? v : 'not checked'}</span></div> })}</div></Panel>
        <Verdict ok={caught}>{caught ? 'Refused. The hacked machine stays outside.' : 'Admitted. The hacked machine now receives the secrets.'}</Verdict></div>}>
        <div className="label">The trick</div>{(Object.keys(CHEATS) as (keyof typeof CHEATS)[]).map((k) => <button key={k} aria-pressed={a === k} onClick={() => setA(k)} className={`${a === k ? 'btn-primary' : 'btn-ghost'} w-full`}>{CHEATS[k][0]}</button>)}
        <div className="label">The server checks</div>
        <Toggle label="A fresh nonce" checked={c.nonce} onChange={(v) => setC({ ...c, nonce: v })} /><Toggle label="A list of good versions" checked={c.list} onChange={(v) => setC({ ...c, list: v })} /><Toggle label="The key of this connection" checked={c.bind} onChange={(v) => setC({ ...c, bind: v })} />
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ 12.1 */
const LIFE = ['Test', 'Provisioned', 'Field', 'Repair', 'Scrap'] as const
export function ChipLifecycle() {
  const [at, setAt] = useState(0), [erase, setErase] = useState(false), [token, setToken] = useState(false), [forged, setForged] = useState(false)
  const keys = at === 1 || at === 2 || ((at === 3 || at === 4) && !erase), debug = at === 0 || at === 3, leak = keys && debug
  const go = (i: number, attacker = false) => { setForged(false); if (attacker && token) setForged(true); else setAt(i) }
  return (
    <LabShell title="Chip lifecycle: one way only" intro="A chip moves through its life by burning fuses. Move it forward, then try to abuse the repair state as a thief who bought it in the market."
      takeaway="The states go one way because fuses do. The dangerous moment is any state in which debug is open and keys are present. The order must be: erase, check that it is erased, open.">
      <Split stage={<div className="space-y-3"><Panel><div className="flex flex-wrap items-center gap-1.5">{LIFE.map((s, i) => <span key={s} className={`rounded-lg border px-2.5 py-2 text-xs font-semibold ${i === at ? 'border-amber-400 bg-amber-400/20 text-amber-100' : i < at ? 'border-white/5 text-ink-400 line-through' : 'border-white/10 text-ink-300'}`}>{s}</span>)}</div>
        <div className="mt-4 grid grid-cols-2 gap-2"><Stat label="Customer keys" value={keys ? 'present' : 'none'} tone={leak ? 'bad' : keys ? 'good' : 'info'} /><Stat label="Debug port" value={debug ? 'open' : 'closed'} tone={leak ? 'bad' : debug ? 'warn' : 'good'} /></div></Panel>
        <Verdict ok={!leak}>{forged ? 'The thief has no signed token for this chip. It stays in the field state.' : leak ? 'Debug is open and the keys are still there. The thief reads them with a cable.' : ['Factory tests need debug. No keys have been loaded yet.', 'Keys are loaded and debug is closed for good.', 'Normal life at the customer.', 'The keys were erased first. The engineers can look at everything else.', keys ? 'The keys are still in the scrapped chip. A patient lab may find them.' : 'Nothing is left to find in the bin.'][at]}</Verdict></div>}>
        <button className="btn-primary w-full" disabled={at === 4 || at === 2} onClick={() => go(at + 1)}>{at < 4 ? `Move on to: ${LIFE[at + 1]}` : 'End of life'}</button>
        {at === 2 && <><button className="btn-ghost w-full" onClick={() => go(3)}>Return to the maker for repair</button><button className="btn-ghost w-full text-rose-300" onClick={() => go(3, true)}>Thief: switch to repair</button></>}
        <Toggle label="Erase the keys before debug opens" checked={erase} onChange={setErase} /><Toggle label="Repair needs a signed token" checked={token} onChange={setToken} hint="Valid for this chip’s number only" />
        <button className="btn-ghost w-full" onClick={() => { setAt(0); setForged(false) }}>Take a new chip</button>
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ 12.2 */
const MASTERS = ['Secure CPU', 'App CPU', 'DMA', 'USB'] as const, REGIONS = ['Keys', 'Boot code', 'App RAM'] as const
export function BusFirewall() {
  const [p, setP] = useState([[1, 1, 1], [0, 0, 1], [1, 0, 1], [0, 0, 1]]), [who, setWho] = useState(1), [what, setWhat] = useState(0), [deputy, setDeputy] = useState(false), [identity, setIdentity] = useState(false)
  const via = deputy && who !== 2, seen = via && !identity ? 2 : who, ok = !!p[seen][what], wanted = !(what === 0 && who !== 0) && !(what === 1 && who !== 0)
  return (
    <LabShell title="SoC bus firewall: who is asking?" intro="Each block that can start a transfer is a bus master. The table says who may touch which memory. Try to steal the keys from the App CPU."
      takeaway="A firewall decides on the identity that it sees. If the DMA engine asks in its own name for somebody else, the rule is followed and the keys are gone. The identity of the one who asked has to travel with the transfer.">
      <Split stage={<div className="space-y-3"><Panel className="!p-2"><table className="w-full table-fixed text-xs"><thead><tr><th />{REGIONS.map((r, j) => <th key={r} className={`p-1.5 font-medium ${j === what ? 'text-ink-100' : 'text-ink-400'}`}>{r}</th>)}</tr></thead><tbody>{MASTERS.map((m, i) => <tr key={m}><th className={`p-1.5 text-left ${i === seen ? 'text-amber-300' : 'text-ink-300'}`}>{m}</th>{REGIONS.map((r, j) => <td key={r} className="p-1"><button aria-label={`${m} may use ${r}`} aria-pressed={!!p[i][j]} onClick={() => setP(p.map((x, a) => x.map((v, b) => (a === i && b === j ? 1 - v : v))))} className={`h-9 w-full rounded-lg ${p[i][j] ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/[.04] text-ink-400'} ${i === seen && j === what ? 'ring-2 ring-amber-300' : ''}`}>{p[i][j] ? 'allow' : 'deny'}</button></td>)}</tr>)}</tbody></table></Panel>
        <div className="flex flex-wrap items-center gap-2 text-sm"><b>{MASTERS[who]}</b>{via && <>→ <b>DMA</b></>} → firewall sees <b className="text-amber-300">{MASTERS[seen]}</b> → {REGIONS[what]}</div>
        <Verdict ok={ok === wanted}>{ok ? (wanted ? 'Allowed, as intended.' : `${MASTERS[who]} has reached: ${REGIONS[what].toLowerCase()}. The rule was followed, and the secret is gone.`) : wanted ? 'Denied, although this block needs it. The product will not work.' : 'Denied, and an error goes to the log.'}</Verdict></div>}>
        <div className="label">Who starts it</div><div className="grid grid-cols-2 gap-2">{MASTERS.map((m, i) => <button key={m} aria-pressed={who === i} onClick={() => setWho(i)} className={who === i ? 'btn-primary' : 'btn-ghost'}>{m}</button>)}</div>
        <div className="label">What it wants</div><div className="grid grid-cols-3 gap-2">{REGIONS.map((m, i) => <button key={m} aria-pressed={what === i} onClick={() => setWhat(i)} className={`${what === i ? 'btn-primary' : 'btn-ghost'} !px-2`}>{m}</button>)}</div>
        <Toggle label="Ask the DMA engine to do it" checked={deputy} onChange={setDeputy} color="#f87171" /><Toggle label="Transfers carry the asker’s identity" checked={identity} onChange={setIdentity} />
      </Split>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ 12.3 */
export function UndervoltRsa() {
  const [drop, setDrop] = useState(0), [check, setCheck] = useState(false), [run, setRun] = useState(0), [out, setOut] = useState<{ s: number; bad: boolean } | null>(null)
  const m = 65, chance = drop < 120 ? 0 : drop > 230 ? 1 : (drop - 120) / 110, crash = drop > 260
  const go = () => { const r = rng(run * 31 + 7), bad = r.next() < chance; setRun(run + 1); setOut(crash ? null : { s: rsaCrt(m, bad ? 1 + r.int(RSA.q - 1) : 0), bad }) }
  const good = rsaCrt(m), leaked = !!out?.bad && !check, f = out ? gcd(out.s - good, RSA.n) : 0
  return (
    <LabShell title="Undervolting RSA: one wrong signature" intro={`A toy key: N = ${RSA.n}, e = ${RSA.e}. The chip signs the message ${m} with the fast CRT method. Privileged software may lower the core voltage. How far do you go?`}
      takeaway="The mistake hits only one half of the calculation, so the wrong signature is still right modulo one of the two primes. The voltage figures are invented for this toy; on real processors the unsafe region depends on chip and frequency.">
      <Split stage={<div className="space-y-3"><Panel><div className="grid grid-cols-2 gap-2"><Stat label="Correct signature" value={good} tone="good" /><Stat label="What came out" value={!out ? '–' : out.bad && check ? 'refused' : out.s} tone={leaked ? 'bad' : 'info'} /></div>
        <div className="mt-4 space-y-1 break-words font-mono text-sm">{leaked && out ? <><div>{out.s}^{RSA.e} mod {RSA.n} = {powmod(out.s, RSA.e, RSA.n)} ≠ {m}</div><div>gcd(|{out.s} − {good}|, {RSA.n}) = <b className="text-rose-300">{f}</b></div><div>{RSA.n} ÷ {f} = <b className="text-rose-300">{RSA.n / f}</b></div></> : <div className="text-ink-400">{out ? `${good}^${RSA.e} mod ${RSA.n} = ${mod(m, RSA.n)}` : 'Lower the voltage and sign.'}</div>}</div></Panel>
        <Verdict ok={!leaked}>{crash && !out ? 'Too low. The processor crashed, and nothing was signed.' : !out ? 'Nothing signed yet.' : leaked ? `The modulus is factored: ${RSA.n} = ${f} × ${RSA.n / f}. The private key follows.` : out.bad ? 'The chip checked its own signature, found the mistake and kept it inside.' : 'A correct signature. It tells the attacker nothing.'}</Verdict></div>}>
        <Slider label="Voltage lowered by" value={drop} min={0} max={300} step={10} onChange={(v) => { setDrop(v); setOut(null) }} fmt={(v) => `${v} mV`} />
        <Stat label="Chance of a wrong result" value={crash ? 'crash' : `${Math.round(chance * 100)} %`} tone={chance ? 'bad' : 'good'} />
        <button className="btn-primary w-full" onClick={go}>Sign</button>
        <Toggle label="Verify before release" checked={check} onChange={setCheck} hint="The chip checks each signature with the public key" />
      </Split>
    </LabShell>
  )
}
