import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Actor, LabShell, Mono, Segmented, Slider, Stat, Toggle } from '../components/ui'
import { egcd, fmtSci, hexToBits, hmacHex, humanTime, modinv, modpow, sha256Hex } from '../lib/hw'

/* ------------------------------------------------------------------ A1: seven properties on one wire */
type Threat = 'read' | 'modify' | 'forge' | 'replay' | 'deny' | 'profile' | 'jam'
type Mech = 'enc' | 'mac' | 'fresh' | 'sig' | 'pad' | 'avail'
const THREATS: Record<Threat, { who: 'eve' | 'mallory'; label: string; prop: string; color: string; needs: Mech; win: string; lose: string }> = {
  read: { who: 'eve', label: 'Read the reading', prop: 'Confidentiality', color: '#3b82f6', needs: 'enc', win: 'Eve reads temp=24.5C in clear text.', lose: 'Eve sees only ciphertext: 9f3a…c1. Without the key it is noise.' },
  modify: { who: 'mallory', label: 'Change 24.5 → 99.9', prop: 'Integrity', color: '#22c55e', needs: 'mac', win: 'Bob accepts 99.9 °C and opens the cooling valve.', lose: 'The tag no longer matches. Bob drops the message.' },
  forge: { who: 'mallory', label: 'Forge a message as Alice', prop: 'Authenticity', color: '#a855f7', needs: 'mac', win: 'A laptop pretends to be Alice and Bob believes it.', lose: 'Mallory has no key, so she cannot produce a valid tag.' },
  replay: { who: 'mallory', label: 'Replay yesterday’s message', prop: 'Freshness', color: '#eab308', needs: 'fresh', win: 'A recorded, correctly-MACed “open” is accepted again.', lose: 'The counter/nonce is old. Bob rejects the replay.' },
  deny: { who: 'mallory', label: 'Alice’s owner denies sending', prop: 'Non-repudiation', color: '#ec4899', needs: 'sig', win: 'With a shared MAC key, Bob could have made the tag himself. A judge cannot decide.', lose: 'Only Alice’s private key could sign it. The judge verifies with her public key.' },
  profile: { who: 'eve', label: 'Profile behaviour from timing/size', prop: 'Privacy', color: '#14b8a6', needs: 'pad', win: 'Encrypted, yet message timing reveals when the house is empty.', lose: 'Constant-rate, padded messages: every hour looks the same.' },
  jam: { who: 'mallory', label: 'Jam / drain the node', prop: 'Availability', color: '#f59e0b', needs: 'avail', win: 'The node is kept awake until its battery dies. Crypto does not help.', lose: 'Rate limiting + watchdog + fallback channel keep the service alive.' },
}
const MECHS: Record<Mech, { label: string; hint: string; color: string }> = {
  enc: { label: 'Encryption (AES-CTR)', hint: 'confidentiality only', color: '#3b82f6' },
  mac: { label: 'MAC tag (HMAC / GCM)', hint: 'integrity + authenticity', color: '#22c55e' },
  fresh: { label: 'Counter / nonce', hint: 'freshness', color: '#eab308' },
  sig: { label: 'Digital signature', hint: 'non-repudiation', color: '#ec4899' },
  pad: { label: 'Padding + constant rate', hint: 'privacy (metadata)', color: '#14b8a6' },
  avail: { label: 'Rate limit + watchdog', hint: 'availability', color: '#f59e0b' },
}

export function PropertiesWire() {
  const [mech, setMech] = useState<Record<Mech, boolean>>({ enc: false, mac: false, fresh: false, sig: false, pad: false, avail: false })
  const [threat, setThreat] = useState<Threat | null>(null)
  const [run, setRun] = useState(0)
  const t = threat ? THREATS[threat] : null
  const blocked = t ? mech[t.needs] || (t.needs === 'mac' && mech.sig) : false
  const covered = (Object.keys(THREATS) as Threat[]).filter((k) => mech[THREATS[k].needs] || (THREATS[k].needs === 'mac' && mech.sig)).length
  const payload = `${mech.fresh ? '#4711 ' : ''}${mech.enc ? '9f3a…c1' : 'temp=24.5C'}${mech.mac ? ' ‖tag' : ''}${mech.sig ? ' ‖σ' : ''}`
  return (
    <LabShell title="One message, seven threats: the security properties on a single wire" tag="Animation A1" book="§1.2"
      intro={<>Alice (sensor) sends one reading to Bob (gateway). Pick an attack (step 1), then switch on mechanisms (step 2) until every attack fails. The book’s animation has six threats; availability (jamming) is added here as the seventh. The wire and the verdict stay in view while you change things. Each property needs <b>its own</b> mechanism — “we encrypt it, so it is secure” is the classic mistake.</>}
      takeaway={<>Encryption buys confidentiality and nothing else. A MAC adds integrity and authenticity, a counter adds freshness, only a signature gives non-repudiation, and availability needs engineering, not cryptography.</>}>
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="lab-stage lg:col-span-2">
          <div className="relative flex items-center justify-between rounded-2xl border border-white/[.06] bg-ink-950/60 px-3 pb-14 pt-5 sm:px-4">
            <Actor id="alice" active={run > 0} />
            <div className="relative mx-2 h-16 flex-1 sm:mx-3">
              <div className="absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 bg-gradient-to-r from-conf/60 via-white/20 to-integ/60" />
              <AnimatePresence mode="wait">
                <motion.div key={run + payload} initial={{ left: '0%', opacity: 0 }} animate={{ left: t && !blocked && threat === 'jam' ? '35%' : '50%', opacity: 1 }} transition={{ duration: 1.4, ease: 'easeInOut' }}
                  className="absolute top-1/2 max-w-full -translate-x-1/2 -translate-y-1/2 truncate whitespace-nowrap rounded-lg border border-white/20 bg-ink-800 px-2 py-1 font-mono text-[10px] shadow-glow sm:text-[11px]">
                  {threat === 'modify' && !blocked && run > 0 ? payload.replace('24.5', '99.9') : payload}
                </motion.div>
              </AnimatePresence>
              {t && (
                <motion.div key={'att' + run} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="absolute -bottom-14 left-1/2 -translate-x-1/2">
                  <Actor id={t.who} size={36} active />
                </motion.div>
              )}
            </div>
            <Actor id="bob" active={run > 0} />
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={(threat ?? 'none') + String(blocked) + run + covered} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className={`mt-2 rounded-xl border p-2.5 text-sm ${!t ? 'border-white/10 bg-white/[.03] text-ink-300' : blocked ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100' : 'border-rose-400/30 bg-rose-500/10 text-rose-100'}`}>
              {!t ? <>Pick an attack below. Mechanisms on: <b>{(Object.keys(MECHS) as Mech[]).filter((m) => mech[m]).length}</b> · threats covered <b>{covered} / 7</b></> : <>
                <b style={{ color: t.color }}>{t.prop}: </b><b>{blocked ? '✓ blocked. ' : '✗ succeeds. '}</b>{blocked ? t.lose : t.win}
                {!blocked && <span className="mt-0.5 block text-xs opacity-80">Missing: <b>{MECHS[t.needs].label}</b> · covered {covered} / 7</span>}
              </>}
            </motion.div>
          </AnimatePresence>
        </div>
        <div>
          <div className="label">Step 1 · choose the attack</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(THREATS) as Threat[]).map((k) => {
              const ok = mech[THREATS[k].needs] || (THREATS[k].needs === 'mac' && mech.sig)
              return (
                <button key={k} onClick={() => { setThreat(k); setRun((r) => r + 1) }}
                  className={`rounded-xl border px-2.5 py-2 text-left text-xs transition ${threat === k ? 'border-white/30 bg-white/10' : 'border-white/[.07] hover:bg-white/[.05]'}`}>
                  <div className="flex items-center justify-between font-semibold" style={{ color: THREATS[k].color }}>{THREATS[k].prop}<span className={ok ? 'text-emerald-300' : 'text-rose-300'}>{ok ? '✓' : '✗'}</span></div>
                  <div className="text-ink-300">{THREATS[k].label}</div>
                </button>
              )
            })}
          </div>
        </div>
        <div className="space-y-2">
          <div className="label">Step 2 · mechanisms on the wire</div>
          {(Object.keys(MECHS) as Mech[]).map((m) => (
            <Toggle key={m} label={MECHS[m].label} hint={MECHS[m].hint} color={MECHS[m].color} checked={mech[m]} onChange={(v) => { setMech({ ...mech, [m]: v }); if (threat) setRun((r) => r + 1) }} />
          ))}
          <Stat label="Threats covered" value={`${covered} / 7`} tone={covered === 7 ? 'good' : covered > 3 ? 'warn' : 'bad'} />
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A2: Diffie–Hellman */
const PRIMES = [23, 47, 101, 467, 2039, 7919, 65537, 1000003]
function primitiveRoot(p: number) {
  const phi = p - 1
  const fac: number[] = []
  let n = phi
  for (let d = 2; d * d <= n; d++) if (n % d === 0) { fac.push(d); while (n % d === 0) n /= d }
  if (n > 1) fac.push(n)
  for (let g = 2; g < p; g++) if (fac.every((f) => modpow(BigInt(g), BigInt(phi / f), BigInt(p)) !== 1n)) return g
  return 2
}
export function DiffieHellman() {
  const [p, setP] = useState(23)
  const g = useMemo(() => primitiveRoot(p), [p])
  const [a, setA] = useState(6)
  const [b, setB] = useState(15)
  const [mitm, setMitm] = useState(false)
  const [m, setM] = useState(9)
  const [crack, setCrack] = useState<{ tries: number; found: number; ms: number } | null>(null)
  const P = BigInt(p), G = BigInt(g)
  const A = modpow(G, BigInt(a), P), B = modpow(G, BigInt(b), P), M = modpow(G, BigInt(m), P)
  const kA = mitm ? modpow(M, BigInt(a), P) : modpow(B, BigInt(a), P)
  const kB = mitm ? modpow(M, BigInt(b), P) : modpow(A, BigInt(b), P)
  const doCrack = () => {
    const t0 = performance.now()
    let x = 1n, i = 0
    while (i < p) { if (x === A) break; x = (x * G) % P; i++ }
    setCrack({ tries: i + 1, found: i, ms: performance.now() - t0 })
  }
  useEffect(() => setCrack(null), [p, a])
  const bits = Math.log2(p)
  return (
    <LabShell title="Two strangers, one secret: Diffie–Hellman key agreement" tag="Animation A2" book="§1.7"
      intro={<>Alice and Bob agree on a public prime <Mono>p</Mono> and generator <Mono>g</Mono>, keep exponents secret, and exchange only <Mono>g^a</Mono> and <Mono>g^b</Mono>. Eve sees everything on the wire, yet must solve a discrete logarithm. Then let Mallory sit in the middle.</>}
      takeaway={<>DH alone gives secrecy against Eve, not authenticity. Without signatures or certificates binding A and B to identities, Mallory runs two DH exchanges and reads everything (§6.5: SIGMA binds the identities). Real systems use 3072-bit groups or X25519, where the brute force above would take longer than the universe.</>}>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-3">
          <div className="label">Public parameters</div>
          <div className="flex flex-wrap gap-1.5">{PRIMES.map((x) => <button key={x} onClick={() => { setP(x); setA(Math.min(a, x - 2)); setB(Math.min(b, x - 2)); setM(Math.min(m, x - 2)) }} className={`chip ${x === p ? 'border-indigo-400 text-white' : ''}`}>{x}</button>)}</div>
          <div className="text-sm">p = <Mono>{p}</Mono>, g = <Mono>{g}</Mono> <span className="text-ink-400">({bits.toFixed(1)}-bit)</span></div>
          <Slider label="Alice secret a" value={a} min={2} max={Math.min(p - 2, 5000)} onChange={setA} />
          <Slider label="Bob secret b" value={b} min={2} max={Math.min(p - 2, 5000)} onChange={setB} />
          <Toggle label="Mallory in the middle" hint="unauthenticated exchange" checked={mitm} onChange={setMitm} color="#ef4444" />
          {mitm && <Slider label="Mallory secret m" value={m} min={2} max={Math.min(p - 2, 5000)} onChange={setM} />}
        </div>
        <div className="lab-stage md:col-span-2">
          <div className="grid grid-cols-3 items-start gap-2 rounded-2xl border border-white/[.06] bg-ink-950/60 p-4">
            <div className="space-y-2 text-center">
              <Actor id="alice" />
              <div className="text-xs text-ink-400">secret</div><Mono>a = {a}</Mono>
              <div className="text-xs text-ink-400">sends A = g^a mod p</div><Mono>{A.toString()}</Mono>
            </div>
            <div className="flex flex-col items-center gap-2 pt-6">
              <motion.div key={'A' + A} initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="rounded-lg bg-conf/20 px-2 py-1 font-mono text-xs text-conf">A={A.toString()} →</motion.div>
              <motion.div key={'B' + B} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="rounded-lg bg-integ/20 px-2 py-1 font-mono text-xs text-integ">← B={B.toString()}</motion.div>
              {mitm ? <Actor id="mallory" size={40} label={`swaps in g^m=${M}`} active /> : <Actor id="eve" size={40} label="sees A, B" />}
            </div>
            <div className="space-y-2 text-center">
              <Actor id="bob" />
              <div className="text-xs text-ink-400">secret</div><Mono>b = {b}</Mono>
              <div className="text-xs text-ink-400">sends B = g^b mod p</div><Mono>{B.toString()}</Mono>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Stat label="Alice’s key" value={kA.toString()} tone={kA === kB ? 'good' : 'bad'} sub={mitm ? 'shared with Mallory!' : 'B^a mod p'} />
            <Stat label="Bob’s key" value={kB.toString()} tone={kA === kB ? 'good' : 'bad'} sub={mitm ? 'shared with Mallory!' : 'A^b mod p'} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-sm">
            <button className="btn-ghost" onClick={doCrack}>Eve: brute-force the discrete log of A</button>
            {crack && <span>Found a = <Mono>{crack.found}</Mono> after {crack.tries.toLocaleString()} tries ({crack.ms.toFixed(1)} ms). For a 3072-bit group, generic attacks need ≈2^128 work.</span>}
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A3: ECB vs CTR on a real image, real AES */
const IMG = 96 // px, grayscale; 96*96 = 9216 bytes = 576 AES blocks
function drawSource(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, IMG, IMG)
  ctx.fillStyle = '#000'
  // padlock pictogram with flat regions (what ECB cannot hide)
  ctx.lineWidth = 10; ctx.strokeStyle = '#000'
  ctx.beginPath(); ctx.arc(48, 40, 20, Math.PI, 0); ctx.stroke()
  ctx.fillRect(20, 40, 56, 44)
  ctx.fillStyle = '#fff'; ctx.fillRect(44, 54, 8, 18)
  ctx.fillStyle = '#888'; ctx.fillRect(0, 88, 96, 8)
}
async function aesBlocks(mode: 'ecb' | 'ctr', data: Uint8Array, key: CryptoKey, nonce: Uint8Array) {
  if (mode === 'ctr') return new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CTR', counter: nonce as BufferSource, length: 64 }, key, data as BufferSource))
  // ECB = each block alone. WebCrypto has no ECB, but CBC on a single block with IV = 0 is exactly E_K(block).
  const out = new Uint8Array(data.length)
  const iv = new Uint8Array(16)
  await Promise.all(Array.from({ length: data.length / 16 }, async (_, i) => {
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, data.slice(i * 16, i * 16 + 16) as BufferSource))
    out.set(c.subarray(0, 16), i * 16)
  }))
  return out
}
function toCanvas(c: HTMLCanvasElement | null, gray: Uint8Array) {
  if (!c) return
  const ctx = c.getContext('2d')!
  const im = ctx.createImageData(IMG, IMG)
  for (let i = 0; i < gray.length; i++) { im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = gray[i]; im.data[4 * i + 3] = 255 }
  ctx.putImageData(im, 0, 0)
}
export function EcbVsCtr() {
  const src = useRef<HTMLCanvasElement>(null), ecb = useRef<HTMLCanvasElement>(null), ctr = useRef<HTMLCanvasElement>(null), xr = useRef<HTMLCanvasElement>(null)
  const [reuse, setReuse] = useState(false)
  const [seed, setSeed] = useState(0)
  useEffect(() => {
    (async () => {
      const ctx = src.current!.getContext('2d')!
      drawSource(ctx)
      const rgba = ctx.getImageData(0, 0, IMG, IMG).data
      const gray = new Uint8Array(IMG * IMG)
      for (let i = 0; i < gray.length; i++) gray[i] = rgba[4 * i] > 127 ? 255 : rgba[4 * i] > 60 ? 136 : 0
      const key = await crypto.subtle.generateKey({ name: 'AES-CBC', length: 128 }, true, ['encrypt'])
      const raw = await crypto.subtle.exportKey('raw', key)
      const keyCtr = await crypto.subtle.importKey('raw', raw, 'AES-CTR', false, ['encrypt'])
      const nonce = crypto.getRandomValues(new Uint8Array(16)); nonce.fill(0, 8)
      toCanvas(ecb.current, await aesBlocks('ecb', gray, key, nonce))
      const c1 = await aesBlocks('ctr', gray, keyCtr, nonce)
      toCanvas(ctr.current, c1)
      // nonce reuse: a second image (text bars) encrypted with the SAME key stream
      const second = new Uint8Array(IMG * IMG).map((_, i) => ((Math.floor(i / IMG) % 24) < 6 ? 0 : 255))
      const nonce2 = reuse ? nonce : crypto.getRandomValues(new Uint8Array(16)).fill(0, 8)
      const c2 = await aesBlocks('ctr', second, keyCtr, nonce2)
      toCanvas(xr.current, c1.map((v, i) => v ^ c2[i]))
    })()
  }, [reuse, seed])
  const Pane = ({ r, title, sub, tone }: { r: React.RefObject<HTMLCanvasElement | null>; title: string; sub: string; tone: string }) => (
    <figure className="text-center">
      <canvas ref={r} width={IMG} height={IMG} className="mx-auto aspect-square w-full max-w-[180px] rounded-lg border border-white/10 [image-rendering:pixelated]" />
      <figcaption className="mt-2 text-sm font-semibold" style={{ color: tone }}>{title}</figcaption>
      <div className="text-xs text-ink-400">{sub}</div>
    </figure>
  )
  return (
    <LabShell title="Why patterns leak: ECB against counter mode (real AES-128)" tag="Animation A3" book="§1.5"
      intro={<>The image is encrypted in your browser with real AES-128 (WebCrypto). ECB encrypts each 16-byte block independently, so equal blocks give equal ciphertext. CTR XORs a key stream that never repeats. The fourth panel shows what happens when a CTR nonce is reused for a second image.</>}
      takeaway={<>Never ECB. And a CTR/GCM nonce must never repeat under one key: C₁ ⊕ C₂ = P₁ ⊕ P₂, the key stream cancels. In hardware this is the classic “counter reset at power-up” bug (CYU 1.8): store the counter in non-volatile memory or derive a fresh nonce per boot.</>}>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Pane r={src} title="Plaintext" sub="96×96, 576 blocks" tone="#cfd5ee" />
        <Pane r={ecb} title="AES-ECB" sub="the padlock survives" tone="#ef4444" />
        <Pane r={ctr} title="AES-CTR" sub="indistinguishable from noise" tone="#22c55e" />
        <Pane r={xr} title={reuse ? 'C₁ ⊕ C₂ (nonce reused!)' : 'C₁ ⊕ C₂ (fresh nonce)'} sub={reuse ? 'both images leak' : 'noise, as it should be'} tone={reuse ? '#ef4444' : '#22c55e'} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Toggle label="Reuse the CTR nonce for a second image" checked={reuse} onChange={setReuse} color="#ef4444" />
        <button className="btn-ghost" onClick={() => setSeed(seed + 1)}>New random key</button>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Avalanche + HMAC */
export function Avalanche() {
  const [msg, setMsg] = useState('temp=24.5C')
  const [bit, setBit] = useState(0)
  const [h1, setH1] = useState(''), [h2, setH2] = useState(''), [mac, setMac] = useState('')
  const [key, setKey] = useState('device-key-01')
  const flipped = useMemo(() => {
    const b = new TextEncoder().encode(msg)
    if (!b.length) return msg
    const i = Math.min(Math.floor(bit / 8), b.length - 1)
    b[i] ^= 1 << (bit % 8)
    return new TextDecoder('latin1').decode(b)
  }, [msg, bit])
  useEffect(() => {
    sha256Hex(msg).then(setH1)
    sha256Hex(new Uint8Array([...new TextEncoder().encode(msg)].map((x, i) => (i === Math.min(Math.floor(bit / 8), msg.length - 1) ? x ^ (1 << (bit % 8)) : x)))).then(setH2)
    hmacHex(key, msg).then(setMac)
  }, [msg, bit, key])
  const b1 = h1 ? hexToBits(h1) : [], b2 = h2 ? hexToBits(h2) : []
  const diff = b1.filter((v, i) => v !== b2[i]).length
  return (
    <LabShell title="The avalanche effect, and a MAC you can compute" book="§1.6"
      intro={<>Flip a single input bit and SHA-256 flips about half of its 256 output bits — that is what makes a hash useful for integrity. Below, each square is one output bit; red ones changed.</>}
      takeaway={<>A hash is keyless: anyone can recompute it, so it detects accidents, not Mallory. Integrity against an adversary needs a key: HMAC-SHA-256 (or a GCM tag). Never use H(key‖message) with SHA-256 — length extension lets Mallory append data (P1.8).</>}>
      <div className="grid gap-4 md:grid-cols-[1fr_260px]">
        <div className="lab-stage">
          <label className="label">Message</label>
          <input className="input font-mono" value={msg} onChange={(e) => setMsg(e.target.value)} />
          <div className="mt-3"><Slider label="Bit to flip" value={bit} min={0} max={Math.max(0, msg.length * 8 - 1)} onChange={setBit} fmt={(v) => `byte ${Math.floor(v / 8)}, bit ${v % 8} → “${flipped}”`} /></div>
          <div className="mt-4 grid grid-cols-32 gap-[2px]" style={{ gridTemplateColumns: 'repeat(32, minmax(0, 1fr))' }}>
            {b1.map((v, i) => (
              <motion.div key={i} layout animate={{ backgroundColor: v !== b2[i] ? '#ef4444' : v ? '#6366f1' : '#1c2546' }} className="aspect-square rounded-[2px]" />
            ))}
          </div>
          <div className="mt-3 break-all font-mono text-[11px] text-ink-400">H(m) = {h1}<br />H(m′) = {h2}</div>
        </div>
        <div className="space-y-3">
          <Stat label="Output bits changed" value={`${diff} / 256`} sub={`${((diff / 256) * 100).toFixed(1)} % (ideal ≈ 50 %)`} tone={Math.abs(diff - 128) < 24 ? 'good' : 'warn'} />
          <div>
            <label className="label">HMAC key</label>
            <input className="input font-mono" value={key} onChange={(e) => setKey(e.target.value)} />
            <div className="mt-2 break-all font-mono text-[11px] text-integ">HMAC = {mac.slice(0, 32)}…</div>
          </div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Security strength calculator */
export function StrengthCalc() {
  const [bits, setBits] = useState(128)
  const [rate, setRate] = useState(12) // log10 guesses per second
  const [tag, setTag] = useState(32)
  const [limit, setLimit] = useState(10)
  const [hashBits, setHashBits] = useState(64)
  const [records, setRecords] = useState(9)
  const brute = 2 ** (bits - 1) / 10 ** rate
  const grover = 2 ** (bits / 2) / 10 ** (rate - 6) // quantum ops are ~1e6 slower, ILLUSTRATIVE
  const forgery = (0.69 * 2 ** tag) / limit
  const n = 10 ** records
  const pColl = -Math.expm1(-(n * n) / 2 ** (hashBits + 1))
  return (
    <LabShell title="Security strength: bits, birthdays and tag lengths" book="§1.9 · P1.1, P1.6"
      intro={<>What does “128-bit security” buy? Three calculators from the chapter: exhaustive key search, the birthday bound on hash collisions, and online forgery against a truncated tag.</>}
      takeaway={<>Each extra bit doubles the attacker’s work. Collisions appear at 2^(n/2), so identifiers need twice the bits you think. Short tags are fine only if the device rate-limits: that is a hardware design decision (a counter and a timer), not a cryptographic one.</>}>
      <div className="grid gap-5 md:grid-cols-3">
        <div className="space-y-3 rounded-xl border border-white/[.06] p-3">
          <div className="font-semibold">Exhaustive key search</div>
          <Slider label="Key bits" value={bits} min={40} max={256} step={8} onChange={setBits} />
          <Slider label="Attacker guesses/s" value={rate} min={6} max={20} onChange={setRate} fmt={(v) => `10^${v}`} />
          <Stat label="Expected time (classical)" value={humanTime(brute)} tone={brute > 3e9 ? 'good' : 'bad'} />
          <Stat label="Grover (ILLUSTRATIVE)" value={humanTime(grover)} sub="√ speed-up, but serial and slow gates" tone={grover > 3e9 ? 'good' : 'warn'} />
        </div>
        <div className="space-y-3 rounded-xl border border-white/[.06] p-3">
          <div className="font-semibold">Birthday bound (P1.1)</div>
          <Slider label="Hash bits kept" value={hashBits} min={16} max={256} step={8} onChange={setHashBits} />
          <Slider label="Records" value={records} min={3} max={15} onChange={setRecords} fmt={(v) => `10^${v}`} />
          <Stat label="P(at least one collision)" value={pColl < 1e-6 ? fmtSci(pColl) : `${(pColl * 100).toFixed(2)} %`} tone={pColl < 1e-9 ? 'good' : pColl < 1e-3 ? 'warn' : 'bad'} sub="1 − exp(−n²/2^(b+1))" />
        </div>
        <div className="space-y-3 rounded-xl border border-white/[.06] p-3">
          <div className="font-semibold">Online tag forgery (P1.6)</div>
          <Slider label="Tag bits" value={tag} min={8} max={128} step={4} onChange={setTag} />
          <Slider label="Device rate limit (tries/s)" value={limit} min={1} max={100000} onChange={setLimit} />
          <Stat label="Time to 50 % forgery" value={humanTime(forgery)} tone={forgery > 3.15e7 ? 'good' : 'bad'} sub="0.69 · 2^t attempts" />
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Textbook RSA */
export function ToyRsa() {
  const [p, setP] = useState(61), [q, setQ] = useState(53), [e, setE] = useState(17), [m, setM] = useState(65)
  const isPrime = (n: number) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2).every((d) => n % d !== 0)
  const N = BigInt(p * q), phi = BigInt((p - 1) * (q - 1))
  const ok = isPrime(p) && isPrime(q) && p !== q && egcd(BigInt(e), phi)[0] === 1n && m < p * q
  const d = ok ? modinv(BigInt(e), phi) : 0n
  const c = ok ? modpow(BigInt(m), BigInt(e), N) : 0n
  const back = ok ? modpow(c, d, N) : 0n
  const [mode, setMode] = useState<'enc' | 'sign'>('enc')
  const sig = ok ? modpow(BigInt(m), d, N) : 0n
  return (
    <LabShell title="Textbook RSA by hand" book="§1.7 · P1.4"
      intro={<>Pick two primes, a public exponent, and a message. Everything is computed with exact big integers. Toy sizes are <b>ILLUSTRATIVE</b> and insecure by construction.</>}
      takeaway={<>Textbook RSA is deterministic and malleable (E(m₁)·E(m₂) = E(m₁m₂)): real systems use OAEP for encryption and PSS for signatures. In hardware, the square-and-multiply loop over d is exactly what timing and power attacks read (Chapter 2).</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-2">
          {[['p', p, setP], ['q', q, setQ], ['e', e, setE], ['m', m, setM]].map(([k, v, f]) => (
            <div key={k as string} className="flex items-center gap-2"><span className="w-6 font-mono">{k as string}</span><input type="number" className="input font-mono" value={v as number} onChange={(ev) => (f as (n: number) => void)(Number(ev.target.value))} /></div>
          ))}
          <Segmented value={mode} onChange={setMode} options={[{ value: 'enc', label: 'Encrypt' }, { value: 'sign', label: 'Sign' }]} />
        </div>
        {ok ? (
          <div className="space-y-2 font-mono text-sm">
            <div>n = p·q = <span className="text-indigo-300">{N.toString()}</span></div>
            <div>φ(n) = (p−1)(q−1) = <span className="text-indigo-300">{phi.toString()}</span></div>
            <div>d = e⁻¹ mod φ = <span className="text-secret">{d.toString()}</span> <span className="text-ink-500">(private)</span></div>
            {mode === 'enc' ? (<>
              <div>c = m^e mod n = <span className="text-conf">{c.toString()}</span></div>
              <div>c^d mod n = <span className={back === BigInt(m) ? 'text-integ' : 'text-attack'}>{back.toString()}</span> {back === BigInt(m) ? '✓ recovered' : ''}</div>
            </>) : (<>
              <div>σ = m^d mod n = <span className="text-nonrep">{sig.toString()}</span></div>
              <div>σ^e mod n = <span className="text-integ">{modpow(sig, BigInt(e), N).toString()}</span> = m ✓ anyone can verify with (n, e)</div>
            </>)}
          </div>
        ) : <div className="text-sm text-rose-300">Need distinct primes p, q; gcd(e, φ) = 1; and m &lt; n.</div>}
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Mosca's inequality (A14) */
export function Mosca() {
  const [x, setX] = useState(15), [y, setY] = useState(7), [z, setZ] = useState(15), [life, setLife] = useState(12)
  const exposed = x + y > z
  const max = Math.max(x + y + 2, z + 2, 30)
  const W = (v: number) => `${(v / max) * 100}%`
  return (
    <LabShell title="Harvest now, decrypt later: Mosca’s inequality" tag="Animation A14" book="§1.9 · §8.7"
      intro={<>Eve records encrypted traffic today and decrypts it once a cryptographically relevant quantum computer (CRQC) exists. If the time data must stay secret (x) plus the time to migrate (y) exceeds the time until a CRQC (z), you are already exposed. For chips, also add the product lifetime.</>}
      takeaway={<>z is unknown and estimates differ widely — so treat it as a range, not a date. Hardware with a 10–20 year field life that ships with only RSA/ECC boot keys is the worst case: plan PQC (ML-DSA, LMS/XMSS for boot) and crypto-agility now.</>}>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Slider label="x: data must stay secret (years)" value={x} min={0} max={40} onChange={setX} />
          <Slider label="y: time to migrate (years)" value={y} min={0} max={20} onChange={setY} />
          <Slider label="z: years until CRQC (assumption)" value={z} min={3} max={40} onChange={setZ} />
          <Slider label="Chip field lifetime (years)" value={life} min={0} max={25} onChange={setLife} />
        </div>
        <div className="lab-stage space-y-3">
          {[
            { label: 'y: migrate', from: 0, len: y, color: '#f59e0b' },
            { label: 'x: secrecy needed', from: y, len: x, color: '#3b82f6' },
            { label: 'device in the field', from: y, len: life, color: '#a855f7' },
          ].map((r) => (
            <div key={r.label}>
              <div className="mb-1 text-xs text-ink-400">{r.label}</div>
              <div className="relative h-7 rounded-lg bg-white/[.04]">
                <motion.div layout className="absolute inset-y-0 rounded-lg" style={{ left: W(r.from), width: W(r.len), background: r.color + 'aa' }} />
                <motion.div layout className="absolute inset-y-[-6px] w-0.5 bg-rose-400" style={{ left: W(z) }} />
              </div>
            </div>
          ))}
          <div className="flex justify-between font-mono text-[10px] text-ink-500"><span>today</span><span>CRQC at z = {z} y</span><span>+{max} y</span></div>
          <motion.div key={String(exposed)} initial={{ scale: 0.97 }} animate={{ scale: 1 }} className={`rounded-xl border p-3 text-sm ${exposed ? 'border-rose-400/30 bg-rose-500/10 text-rose-100' : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100'}`}>
            x + y = {x + y} {exposed ? '>' : '≤'} z = {z}: {exposed ? `data encrypted today is exposed for ${x + y - z} years.` : 'safe under this assumption.'}
            {y + life > z && <div className="mt-1 text-xs">Devices shipped at the end of migration are still in the field {y + life - z} years after a CRQC: their boot and identity keys must be post-quantum.</div>}
          </motion.div>
        </div>
      </div>
    </LabShell>
  )
}
