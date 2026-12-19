import { Html, Line, OrbitControls, RoundedBox } from '@react-three/drei'
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ComponentProps, type RefObject } from 'react'
import * as THREE from 'three'
import { LabShell, Slider, Stat, Toggle } from '../components/ui'
import { rng } from '../lib/hw'

/* Html labels are portalled into a stable wrapper div that React removes as a whole.
   drei's default target (the canvas parent) can be detached first on route change,
   which made its cleanup throw "removeChild: not a child of this node". */
const LabelRoot = createContext<RefObject<HTMLDivElement | null> | null>(null)
function Label(props: ComponentProps<typeof Html>) {
  const root = useContext(LabelRoot)
  return <Html {...props} portal={root ? (root as RefObject<HTMLElement>) : undefined} />
}

/* ------------------------------------------------------------------ The stack of trust, in 3D */
const LAYERS = [
  { name: 'Applications', color: '#60a5fa', attacks: 'injection, logic errors' },
  { name: 'OS / hypervisor', color: '#818cf8', attacks: 'privilege escalation' },
  { name: 'Firmware & boot', color: '#a78bfa', attacks: 'unsigned updates, boot-chain bypass' },
  { name: 'Micro-architecture', color: '#f472b6', attacks: 'Spectre, Meltdown (2018) and successors' },
  { name: 'Logic & RTL', color: '#fb923c', attacks: 'hardware Trojans, leftover debug logic, weak RNGs' },
  { name: 'Physics & circuits', color: '#fbbf24', attacks: 'power analysis (1999), Rowhammer (2014), glitching' },
]
function Slab({ i, sel, onSel }: { i: number; sel: number | null; onSel: (i: number) => void }) {
  const ref = useRef<THREE.Group>(null)
  const [hover, setHover] = useState(false)
  const compromised = sel !== null && i <= sel
  const target = (LAYERS.length - 1 - i) * 0.55 + (hover ? 0.12 : 0)
  useFrame((_, dt) => { if (ref.current) ref.current.position.y += (target - ref.current.position.y) * Math.min(1, dt * 8) })
  const L = LAYERS[i]
  return (
    <group ref={ref} position={[0, target, 0]}>
      <RoundedBox args={[3.2 - i * 0.08, 0.4, 2.2 - i * 0.05]} radius={0.06} smoothness={4}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHover(true) }} onPointerOut={() => setHover(false)}
        onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSel(i) }}>
        <meshStandardMaterial color={compromised ? (i === sel ? '#ef4444' : '#7f1d1d') : L.color} metalness={0.3} roughness={0.35} emissive={compromised ? '#ef4444' : L.color} emissiveIntensity={hover ? 0.5 : compromised ? 0.35 : 0.12} transparent opacity={0.92} />
      </RoundedBox>
      <Label position={[1.75, 0, 0]} center={false} style={{ pointerEvents: 'none' }}>
        <div className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ${compromised ? 'bg-rose-600/80 text-white' : 'bg-black/60 text-ink-100'}`}>{L.name}</div>
      </Label>
    </group>
  )
}
export function StackOfTrust3D({ compact = false }: { compact?: boolean }) {
  const [sel, setSel] = useState<number | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const narrow = typeof window !== 'undefined' && window.innerWidth < 640
  const canvas = (
    <div ref={wrap} className={`relative overflow-hidden rounded-2xl border border-white/[.06] bg-gradient-to-b from-ink-900 to-ink-950 ${compact ? 'h-[340px]' : 'h-[420px]'}`}>
      <LabelRoot.Provider value={wrap}>
      <Canvas camera={{ position: narrow ? [7.6, 5.6, 8.4] : [5.5, 4.2, 6], fov: 38 }} dpr={[1, 2]}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 8, 5]} intensity={1.2} />
        <pointLight position={[-4, 2, -3]} intensity={30} color="#6366f1" />
        <group position={[narrow ? -0.8 : 0, -1.4, 0]}>{LAYERS.map((_, i) => <Slab key={i} i={i} sel={sel} onSel={(j) => setSel(sel === j ? null : j)} />)}</group>
        <OrbitControls enablePan={false} autoRotate={sel === null} autoRotateSpeed={0.8} minDistance={5} maxDistance={14} />
      </Canvas>
      </LabelRoot.Provider>
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 rounded-xl bg-black/50 p-3 text-sm backdrop-blur">
        {sel === null ? 'Click a layer to attack it. Each layer trusts everything below it.' : <><b className="text-rose-300">{LAYERS[sel].name} compromised</b> — e.g. {LAYERS[sel].attacks}. Every layer above it loses its guarantees, and nothing above can detect it.</>}
      </div>
    </div>
  )
  if (compact) return canvas
  return (
    <LabShell title="The stack of trust" tag="3D" book="§1.1 · Figure 1.1" intro={<>Software assumes the layers below behave as documented. Nothing checks that assumption from above: an operating system cannot tell that the processor under it is lying. Rotate the stack and attack a layer.</>}
      takeaway={<>A flaw low in the stack silently breaks the guarantees of every layer above it — that is why hardware security is the foundation, and why a mask-set flaw stays for the 10–20 year life of an industrial part.</>}>
      {canvas}
    </LabShell>
  )
}

/* ------------------------------------------------------------------ Rowhammer: DRAM rows in 3D */
const ROWS = 16, COLS = 32
function DramBank({ charge, aggressors, hammering, onRow }: { charge: Float32Array; aggressors: number[]; hammering: boolean; onRow: (r: number) => void }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const col = useMemo(() => new THREE.Color(), [])
  const t = useRef(0)
  useFrame((_, dt) => {
    t.current += dt
    const m = mesh.current
    if (!m) return
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c
      const agg = aggressors.includes(r)
      const h = agg ? 0.25 + (hammering ? Math.abs(Math.sin(t.current * 18 + c * 0.2)) * 0.25 : 0.1) : 0.08 + charge[i] * 0.32
      dummy.position.set((c - COLS / 2) * 0.22, h / 2, (r - ROWS / 2) * 0.32)
      dummy.scale.set(0.18, h, 0.24)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      if (agg) col.set('#ef4444')
      else if (charge[i] < 0) col.set('#fbbf24')
      else col.setHSL(0.62, 0.75, 0.25 + charge[i] * 0.4)
      m.setColorAt(i, col)
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, ROWS * COLS]} onClick={(e) => { e.stopPropagation(); if (e.instanceId !== undefined) onRow(Math.floor(e.instanceId / COLS)) }}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial metalness={0.2} roughness={0.5} />
    </instancedMesh>
  )
}
export function Rowhammer3D() {
  const [aggr, setAggr] = useState<number[]>([6, 8])
  const [rateM, setRateM] = useState(10) // million activations per second per aggressor (ILLUSTRATIVE)
  const [refresh, setRefresh] = useState(64) // ms
  const [trr, setTrr] = useState(false)
  const [trrEntries, setTrrEntries] = useState(4)
  const [hammering, setHammering] = useState(false)
  const thresholds = useMemo(() => { const R = rng(4); return Float32Array.from({ length: ROWS * COLS }, () => 4.6e4 * Math.exp(R.gauss() * 0.6)) }, [])
  const [charge, setCharge] = useState(() => new Float32Array(ROWS * COLS).fill(1))
  const acts = rateM * 1e6 * (refresh / 1000) / Math.max(1, aggr.length) // activations per aggressor per refresh window (bus shared)
  const run = () => {
    setHammering(true)
    const ch = new Float32Array(ROWS * COLS).fill(1)
    const bypass = aggr.length > trrEntries // many-sided pattern overflows the TRR tracker (TRRespass)
    for (let r = 0; r < ROWS; r++) {
      if (aggr.includes(r)) continue
      let d = 0
      if (aggr.includes(r - 1)) d += acts
      if (aggr.includes(r + 1)) d += acts
      if (trr && !bypass) d = Math.min(d, 2e4) // victims refreshed before the disturbance accumulates
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c
        ch[i] = d === 0 ? 1 : d >= thresholds[i] ? -1 : 1 - d / thresholds[i] * 0.8
      }
    }
    setTimeout(() => setCharge(ch), 700)
    setTimeout(() => setHammering(false), 1600)
  }
  useEffect(() => setCharge(new Float32Array(ROWS * COLS).fill(1)), [aggr, rateM, refresh, trr, trrEntries])
  const flips = charge.reduce((a, v) => a + (v < 0 ? 1 : 0), 0)
  return (
    <LabShell title="Rowhammer: faults from software" tag="3D" book="§2.5"
      intro={<>Repeatedly activating “aggressor” DRAM rows disturbs the cells of neighbouring “victim” rows; if enough activations happen between two refreshes, charge leaks past the sense threshold and bits flip — from unprivileged code. Click rows to choose aggressors (red), then hammer.</>}
      takeaway={<>Double-sided hammering (aggressors on both sides of a victim) is far more effective. Target Row Refresh (TRR) tracks a few hot rows; many-sided patterns that overflow its tracker bypass it (TRRespass, 2020). Robust fixes are in-DRAM: per-row activation counters (PRAC in DDR5), ECC as a last line, and refresh-management commands. ILLUSTRATIVE thresholds; real HC_first values vary per chip generation.</>}>
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="lab-stage h-[300px] md:h-[380px] overflow-hidden rounded-2xl border border-white/[.06] bg-gradient-to-b from-ink-900 to-ink-950">
          <Canvas camera={{ position: [0, 6.5, 6.5], fov: 45 }} dpr={[1, 2]}>
            <ambientLight intensity={0.6} />
            <directionalLight position={[4, 10, 3]} intensity={1.1} />
            <DramBank charge={charge} aggressors={aggr} hammering={hammering} onRow={(r) => setAggr((a) => (a.includes(r) ? a.filter((x) => x !== r) : [...a, r]))} />
            <OrbitControls enablePan={false} maxPolarAngle={1.3} />
          </Canvas>
        </div>
        <div className="space-y-3">
          <Slider label="Activation rate (total)" value={rateM} min={1} max={40} onChange={setRateM} fmt={(v) => `${v} M/s`} />
          <Slider label="Refresh window" value={refresh} min={8} max={128} step={8} onChange={setRefresh} fmt={(v) => `${v} ms`} />
          <Toggle label="Target Row Refresh (TRR)" checked={trr} onChange={setTrr} color="#22c55e" />
          {trr && <Slider label="TRR tracker entries" value={trrEntries} min={1} max={16} onChange={setTrrEntries} />}
          <button className="btn-primary w-full" onClick={run}>Hammer!</button>
          <Stat label="Activations / aggressor / window" value={Math.round(acts).toLocaleString()} />
          <Stat label="Bit flips" value={flips} tone={flips ? 'bad' : 'good'} sub={trr && aggr.length > trrEntries ? 'TRR bypassed: too many aggressors' : ''} />
          <div className="text-xs text-ink-400">Aggressor rows: {aggr.join(', ') || 'none'} · yellow = flipped bit</div>
        </div>
      </div>
    </LabShell>
  )
}

/* ------------------------------------------------------------------ A22: active shield versus a laser */
function ShieldScene({ lines, pitch, hits, onHit, spot, alarm }: { lines: number; pitch: number; hits: number[]; onHit: (p: THREE.Vector3) => void; spot: THREE.Vector3 | null; alarm: boolean }) {
  const w = lines * pitch
  const paths = useMemo(() => Array.from({ length: lines }, (_, i) => {
    const x = -w / 2 + i * pitch + pitch / 2
    const pts: [number, number, number][] = []
    for (let k = 0; k <= 12; k++) pts.push([x + (k % 2 ? pitch * 0.25 : -pitch * 0.25), 0.21, -1.6 + (k * 3.2) / 12])
    return pts
  }), [lines, pitch, w])
  const glow = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { if (glow.current) (glow.current.material as THREE.MeshBasicMaterial).opacity = 0.4 + 0.3 * Math.sin(clock.elapsedTime * 8) })
  return (
    <group>
      <mesh position={[0, 0, 0]} onClick={(e) => { e.stopPropagation(); onHit(e.point) }}>
        <boxGeometry args={[Math.max(3.6, w + 0.4), 0.4, 3.6]} />
        <meshStandardMaterial color={alarm ? '#3f1d1d' : '#1e293b'} metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.205, 0]}><boxGeometry args={[1.6, 0.01, 1.2]} /><meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.3} /></mesh>
      <Label position={[0, 0.3, 0.75]} center style={{ pointerEvents: 'none' }}><div className="rounded bg-black/60 px-1.5 text-[10px] text-amber-200">key register</div></Label>
      {paths.map((p, i) => <Line key={i} points={p} color={hits.includes(i) ? '#ef4444' : '#22d3ee'} lineWidth={hits.includes(i) ? 3 : 1.6} dashed={hits.includes(i)} dashSize={0.08} gapSize={0.08} />)}
      {spot && (
        <group position={[spot.x, 0, spot.z]}>
          <mesh position={[0, 1.5, 0]}><cylinderGeometry args={[0.01, 0.06, 2.6, 12]} /><meshBasicMaterial color="#f43f5e" transparent opacity={0.7} /></mesh>
          <mesh ref={glow} position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.12, 24]} /><meshBasicMaterial color="#f43f5e" transparent /></mesh>
        </group>
      )}
    </group>
  )
}
export function ActiveShield3D() {
  const [lines, setLines] = useState(14)
  const [pitch, setPitch] = useState(0.22)
  const [spotR, setSpotR] = useState(0.15)
  const [dynamic, setDynamic] = useState(true)
  const [bridge, setBridge] = useState(false)
  const [spot, setSpot] = useState<THREE.Vector3 | null>(null)
  const w = lines * pitch
  const hits = useMemo(() => {
    if (!spot) return []
    const out: number[] = []
    for (let i = 0; i < lines; i++) { const x = -w / 2 + i * pitch + pitch / 2; if (Math.abs(x - spot.x) < spotR + pitch * 0.25) out.push(i) }
    return out
  }, [spot, lines, pitch, spotR, w])
  const overKey = spot ? Math.abs(spot.x) < 0.8 && Math.abs(spot.z) < 0.6 : false
  // static (DC) shield: a FIB bridge across the cut keeps continuity → undetected. Dynamic random signals per line + comparison catch it unless the bridge reconnects exactly the same line.
  const alarm = hits.length > 0 && !(bridge && (!dynamic || hits.length === 1))
  const reached = overKey && (hits.length === 0 || !alarm)
  const wrap = useRef<HTMLDivElement>(null)
  return (
    <LabShell title="Active shield versus a laser" tag="Animation A22 · 3D" book="§9.2"
      intro={<>A mesh of top-metal lines covers the sensitive logic; each line carries a signal that is checked at the far end. Click the die to aim a laser or FIB at the key register. A spot wider than the line pitch must cut a line, which the shield detects.</>}
      takeaway={<>Static shields are bypassed with a FIB bridge; dynamic shields drive random sequences and compare them, so a bridge must reconnect exactly the right line. Pitch below the attacker’s spot size, plus light/laser sensors and backside protection (backside power delivery changes this picture, §9.6), are what certified secure elements use.</>}>
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div ref={wrap} className="lab-stage relative h-[300px] md:h-[380px] overflow-hidden rounded-2xl border border-white/[.06] bg-gradient-to-b from-ink-900 to-ink-950">
          <LabelRoot.Provider value={wrap}>
          <Canvas camera={{ position: [3.2, 4.2, 4.2], fov: 42 }} dpr={[1, 2]}>
            <ambientLight intensity={0.6} /><directionalLight position={[3, 8, 4]} intensity={1.2} />
            <ShieldScene lines={lines} pitch={pitch} hits={hits} onHit={(p) => setSpot(p.clone())} spot={spot} alarm={alarm} />
            <OrbitControls enablePan={false} maxPolarAngle={1.35} />
          </Canvas>
          </LabelRoot.Provider>
        </div>
        <div className="space-y-3">
          <Slider label="Shield lines" value={lines} min={4} max={24} onChange={setLines} />
          <Slider label="Line pitch" value={pitch} min={0.1} max={0.4} step={0.01} onChange={setPitch} fmt={(v) => `${(v * 10).toFixed(1)} µm*`} />
          <Slider label="Laser/FIB spot radius" value={spotR} min={0.02} max={0.3} step={0.01} onChange={setSpotR} fmt={(v) => `${(v * 10).toFixed(1)} µm*`} />
          <Toggle label="Dynamic (random) shield signals" checked={dynamic} onChange={setDynamic} color="#22c55e" />
          <Toggle label="Attacker places a FIB bridge" checked={bridge} onChange={setBridge} color="#ef4444" />
          <Stat label="Lines cut" value={hits.length} />
          <Stat label="Outcome" value={!spot ? 'aim at the die' : alarm ? 'ALARM → zeroise keys' : reached ? 'key register exposed' : 'missed the target'} tone={alarm ? 'good' : reached ? 'bad' : 'info'} />
          <div className="text-[10px] text-ink-500">* scene units, ILLUSTRATIVE</div>
        </div>
      </div>
    </LabShell>
  )
}
