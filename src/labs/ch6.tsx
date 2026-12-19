import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Actor, LabShell, Mono, Slider, Stat, Toggle } from '../components/ui'
import { sha256Hex } from '../lib/hw'

/* ------------------------------------------------------------------ A17: Needham–Schroeder and Lowe's attack */
interface Msg { from: 'A' | 'I' | 'B'; to: 'A' | 'I' | 'B'; as?: string; body: string; note: string; learns?: string[]; abort?: boolean }
const NS: Msg[] = [
  { from: 'A', to: 'I', body: '{Na, A}pk(I)', note: 'Alice starts an honest session with Mallory (I), a legitimate but dishonest party.', learns: ['Na'] },
  { from: 'I', to: 'B', as: 'A', body: '{Na, A}pk(B)', note: 'Mallory re-encrypts Alice’s message for Bob, posing as Alice.' },
  { from: 'B', to: 'I', body: '{Na, Nb}pk(A)', note: 'Bob answers “Alice” with her nonce and his. Mallory cannot read it…' },
  { from: 'I', to: 'A', body: '{Na, Nb}pk(A)', note: '…so she forwards it to Alice, who sees her own Na and is satisfied.' },
  { from: 'A', to: 'I', body: '{Nb}pk(I)', note: 'Alice, believing she talks to Mallory, decrypts Nb for her.', learns: ['Nb'] },
  { from: 'I', to: 'B', as: 'A', body: '{Nb}pk(B)', note: 'Mallory returns Nb to Bob. Bob now believes he shares (Na, Nb) with Alice. Authentication fails; Mallory knows both nonces.' },
]
const NSL: Msg[] = [
  NS[0], NS[1],
  { from: 'B', to: 'I', body: '{Na, Nb, B}pk(A)', note: 'Lowe’s fix: Bob includes his identity in message 2.' },
  { from: 'I', to: 'A', body: '{Na, Nb, B}pk(A)', note: 'Mallory cannot change the encrypted identity. Alice expected “I”, sees “B” → abort.', abort: true },
]
export function LoweAttack() {
  const [fix, setFix] = useState(false)
  const [step, setStep] = useState(0)
  const msgs = fix ? NSL : NS
  useEffect(() => setStep(0), [fix])
  const shown = msgs.slice(0, step)
  const know = ['pk(A)', 'pk(B)', 'sk(I)', ...shown.flatMap((m) => m.learns ?? [])]
  const X = { A: 12, I: 50, B: 88 }
  return (
    <LabShell title="Lowe’s attack on Needham–Schroeder, one message at a time" tag="Animation A17 · Lab 6.1" book="§6.2–6.3"
      intro={<>The 1978 public-key protocol was believed secure for 17 years. In 1995 Gavin Lowe used a model checker (FDR) to find a man-in-the-middle run. The Dolev–Yao attacker controls the network: she can read, block, replay and compose messages, but cannot break the encryption.</>}
      takeaway={<>The flaw is not cryptographic: message 2 did not say <i>who</i> sent it. Binding identities into every message (as SIGMA and EDHOC do, §6.5) is the cure. Tools like ProVerif and Tamarin find such attacks automatically — the book’s 90-line Python model checker reproduces this one by exhaustive search.</>}>
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="lab-stage">
          <div className="relative rounded-2xl border border-white/[.06] bg-ink-950/60 p-4" style={{ minHeight: 120 + msgs.length * 54 }}>
            <div className="flex justify-between px-2">
              <Actor id="alice" size={44} /><Actor id="mallory" size={44} label="I (insider)" /><Actor id="bob" size={44} />
            </div>
            {(['A', 'I', 'B'] as const).map((p) => <div key={p} className="absolute bottom-3 top-28 w-px bg-white/10" style={{ left: `${X[p]}%` }} />)}
            <AnimatePresence>
              {shown.map((m, i) => {
                const l = Math.min(X[m.from], X[m.to]), w = Math.abs(X[m.from] - X[m.to])
                const rtl = X[m.to] < X[m.from]
                return (
                  <motion.div key={i + String(fix)} initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: 1, scaleX: 1 }} style={{ left: `${l}%`, width: `${w}%`, top: 120 + i * 54, transformOrigin: rtl ? 'right' : 'left' }} className="absolute">
                    <div className={`relative h-0.5 ${m.abort ? 'bg-emerald-400' : m.from === 'I' ? 'bg-rose-400' : 'bg-indigo-400'}`}>
                      <span className={`absolute -top-[5px] ${rtl ? '-left-1 border-r-[8px]' : '-right-1 border-l-[8px]'} border-y-[6px] border-y-transparent ${m.abort ? 'border-emerald-400' : m.from === 'I' ? 'border-rose-400' : 'border-indigo-400'}`} />
                    </div>
                    <div className="mt-1 text-center font-mono text-[11px]"><span className="text-ink-400">{i + 1}{m.as ? ` I(${m.as})` : ''}.</span> {m.body}</div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
          <div className="mt-3 min-h-[48px] rounded-xl border border-white/[.07] p-3 text-sm">{step === 0 ? 'Press Next to send the first message.' : msgs[step - 1].note}</div>
          <div className="mt-2 flex gap-2">
            <button className="btn-ghost" onClick={() => setStep(Math.max(0, step - 1))}>Back</button>
            <button className="btn-primary" onClick={() => setStep(Math.min(msgs.length, step + 1))}>Next</button>
            <button className="btn-ghost" onClick={() => setStep(0)}>Restart</button>
          </div>
        </div>
        <div className="space-y-3">
          <Toggle label="Lowe’s fix (identity in msg 2)" checked={fix} onChange={setFix} color="#22c55e" />
          <div>
            <div className="label">Intruder knowledge (Dolev–Yao)</div>
            <div className="flex flex-wrap gap-1.5">{know.map((k) => <motion.span key={k} initial={{ scale: 0 }} animate={{ scale: 1 }} className={`chip ${k.startsWith('N') ? 'border-rose-400 text-rose-200' : ''}`}>{k}</motion.span>)}</div>
          </div>
          {step === msgs.length && <Stat label="Outcome" value={fix ? 'Attack detected' : 'Bob fooled'} tone={fix ? 'good' : 'bad'} sub={fix ? 'Alice aborts at msg 2' : 'Mallory knows Nb, Bob thinks it is Alice'} />}
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A18: Merkle anchoring + what a hash does not hide */
async function buildTree(leaves: string[]) {
  const levels: string[][] = [leaves]
  while (levels.at(-1)!.length > 1) {
    const prev = levels.at(-1)!, next: string[] = []
    for (let i = 0; i < prev.length; i += 2) next.push(await sha256Hex(prev[i] + (prev[i + 1] ?? prev[i])))
    levels.push(next)
  }
  return levels
}
export function MerkleAnchor() {
  const [logN, setLogN] = useState(3)
  const [sel, setSel] = useState(5)
  const [salt, setSalt] = useState(false)
  const [tampered, setTampered] = useState(false)
  const [levels, setLevels] = useState<string[][]>([])
  const [anchored, setAnchored] = useState('')
  const [brute, setBrute] = useState<string | null>(null)
  const N = 2 ** logN
  const readings = Array.from({ length: N }, (_, i) => (20 + ((i * 37) % 100) / 10).toFixed(1))
  const salts = Array.from({ length: N }, (_, i) => (salt ? `|salt=${((i + 1) * 2654435761 >>> 0).toString(16)}${((i + 7) * 40503 >>> 0).toString(16)}` : ''))
  useEffect(() => {
    (async () => {
      const leaves = await Promise.all(readings.map((r, i) => sha256Hex(`dev${i}|temp=${i === sel && tampered ? '99.9' : r}${salts[i]}`)))
      const lv = await buildTree(leaves)
      setLevels(lv)
      if (!tampered) setAnchored(lv.at(-1)![0])
    })()
    setBrute(null)
  }, [logN, salt, tampered, sel])
  useEffect(() => { setTampered(false); setSel((s) => Math.min(s, N - 1)) }, [logN])
  const root = levels.at(-1)?.[0] ?? ''
  const proofIdx = levels.slice(0, -1).map((_, l) => (sel >> l) ^ 1)
  const onPath = (l: number, i: number) => (sel >> l) === i
  const inProof = (l: number, i: number) => proofIdx[l] === i
  const doBrute = async () => {
    const target = levels[0][sel]
    for (let t = 200; t <= 300; t++) {
      const guess = (t / 10).toFixed(1)
      if ((await sha256Hex(`dev${sel}|temp=${guess}${salts[sel]}`)) === target) return setBrute(`Found temp=${guess} after ${t - 199} hashes`)
    }
    setBrute('Not found in 101 candidates: the salt makes the leaf unguessable.')
  }
  const short = (h: string) => h.slice(0, 6)
  return (
    <LabShell title="Anchoring a thousand devices in 32 bytes" tag="Animation A18 · Lab 6.3" book="§6.7"
      intro={<>Each device reading is hashed into a leaf; pairs are hashed up to a single Merkle root, and only that 32-byte root is written to the ledger. Any device can later prove its reading is included with log₂N sibling hashes. Then ask: does publishing a hash hide the reading?</>}
      takeaway={<>A ledger gives ordering and tamper-evidence of what was anchored — not truth of the data, and not confidentiality. A hash of a low-entropy value (a temperature, a PUF response from a small space) is reversible by guessing: add a random salt or commit with a keyed hash. This is the core of the PUFchain-style designs in your research.</>}>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="Devices" value={logN} min={1} max={10} onChange={setLogN} fmt={(v) => 2 ** v} />
          <Slider label="Prove device #" value={sel} min={0} max={N - 1} onChange={setSel} />
          <Toggle label="Salt each leaf" checked={salt} onChange={setSalt} color="#22c55e" />
          <Toggle label="Tamper: change this reading after anchoring" checked={tampered} onChange={setTampered} color="#ef4444" />
          <Stat label="Proof size" value={`${logN} hashes = ${logN * 32} B`} sub={`for ${N} devices`} />
          <Stat label="Root vs ledger" value={root === anchored ? 'match ✓' : 'MISMATCH'} tone={root === anchored ? 'good' : 'bad'} sub={`ledger: ${anchored.slice(0, 12)}…`} />
          <button className="btn-ghost w-full" onClick={doBrute}>Eve: recover reading #{sel} from its leaf hash</button>
          {brute && <div className={`text-sm ${brute.startsWith('Found') ? 'text-rose-300' : 'text-emerald-300'}`}>{brute}</div>}
        </div>
        <div className="lab-stage overflow-x-auto">
          {N <= 32 ? (
            <div className="flex min-w-[520px] flex-col-reverse gap-3">
              {levels.map((lv, l) => (
                <div key={l} className="flex justify-around gap-1">
                  {lv.map((h, i) => (
                    <motion.div key={i} layout className={`rounded-md border px-1 py-0.5 text-center font-mono text-[9px] ${l === levels.length - 1 ? (root === anchored ? 'border-emerald-400 bg-emerald-400/10 text-emerald-200' : 'border-rose-400 bg-rose-500/15 text-rose-200') : onPath(l, i) ? 'border-amber-400 bg-amber-400/10 text-amber-200' : inProof(l, i) ? 'border-indigo-400 bg-indigo-500/15 text-indigo-200' : 'border-white/10 text-ink-500'}`}>
                      {short(h)}
                      {l === 0 && <div className="text-[8px] text-ink-400">#{i} {i === sel && tampered ? '99.9' : readings[i]}</div>}
                    </motion.div>
                  ))}
                </div>
              ))}
              <div className="text-center text-xs text-ink-400">▲ root → ledger (32 bytes) · <span className="text-amber-300">amber = path</span> · <span className="text-indigo-300">indigo = proof siblings</span></div>
            </div>
          ) : (
            <div className="space-y-2 font-mono text-xs">
              <div className="text-ink-400">Tree too large to draw; inclusion proof for device #{sel}:</div>
              {proofIdx.map((idx, l) => <div key={l}>level {l}: sibling #{idx} = {levels[l]?.[idx]?.slice(0, 24)}…</div>)}
              <div className="text-emerald-300">root = {root.slice(0, 32)}…</div>
            </div>
          )}
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Misbinding and the SIGMA cure (Lab 6.2) */
export function SigmaMisbinding() {
  const [sigma, setSigma] = useState(false)
  const [step, setStep] = useState(0)
  const rows = sigma
    ? [
        ['A → B', 'g^x', 'Alice sends her DH share.'],
        ['B → A', 'g^y, B, Sig_B(g^x, g^y), MAC_Km(B)', 'Bob signs both shares and MACs his identity under the new key.'],
        ['A → B', 'A, Sig_A(g^y, g^x), MAC_Km(A)', 'Alice does the same. Mallory cannot replace A with M: she cannot produce MAC_Km(M) without the session key, and Sig_M would not match the MAC’d identity.'],
        ['result', 'Both agree on (key, A, B)', 'Identity misbinding prevented — this is the SIGMA design (used in IKEv2 and, in compact form, EDHOC).'],
      ]
    : [
        ['A → B', 'g^x', 'Alice sends her DH share.'],
        ['B → A', 'g^y, Sig_B(g^x, g^y)', 'Bob signs the two shares (no identity binding).'],
        ['A → M → B', 'Sig_A(g^y, g^x) replaced by Sig_M(g^y, g^x)', 'Mallory, a legitimate user, strips Alice’s signature and signs the same shares herself.'],
        ['result', 'Bob: “I share K with Mallory” · Alice: “I share K with Bob”', 'Mallory never learns K, yet Bob attributes Alice’s messages to Mallory: identity misbinding (e.g. credit for a sensor reading goes to the wrong device).'],
      ]
  useEffect(() => setStep(0), [sigma])
  return (
    <LabShell title="Misbinding, and the SIGMA cure" tag="Lab 6.2" book="§6.5"
      intro={<>Signed Diffie–Hellman looks safe: both parties sign the exchanged shares. But signatures alone do not bind the key to the identities, so an insider can claim someone else’s session.</>}
      takeaway={<>Authentication goals are subtle: secrecy of the key ≠ agreement on who holds it. “Sign-and-MAC” (SIGMA) binds the identity to the key; EDHOC brings the same structure to constrained IoT links (OSCORE/CoAP).</>}>
      <div className="space-y-2">
        <Toggle label="Use SIGMA (MAC the identity under the session key)" checked={sigma} onChange={setSigma} color="#22c55e" />
        {rows.map((r, i) => (
          <motion.div key={i + String(sigma)} initial={false} animate={{ opacity: i <= step ? 1 : 0.25 }} className={`grid gap-2 rounded-xl border p-3 md:grid-cols-[110px_1fr_1.4fr] ${i === 3 && i <= step ? (sigma ? 'border-emerald-400/30 bg-emerald-400/5' : 'border-rose-400/30 bg-rose-500/10') : 'border-white/[.06]'}`}>
            <div className="font-mono text-xs text-ink-400">{r[0]}</div>
            <div className="font-mono text-xs"><Mono>{r[1]}</Mono></div>
            <div className="text-sm text-ink-300">{r[2]}</div>
          </motion.div>
        ))}
        <div className="flex gap-2"><button className="btn-primary" onClick={() => setStep(Math.min(3, step + 1))}>Next</button><button className="btn-ghost" onClick={() => setStep(0)}>Restart</button></div>
      </div>
    </LabShell>
  )
}
