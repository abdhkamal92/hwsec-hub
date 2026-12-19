import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

/** Home hero: one chip, six classic attacks around it. The active attack's path animates into the
 *  die; tap any attack to pin it and open its lab. Pure SVG + CSS, no WebGL, cheap on phones. */
const ATTACKS = [
  { id: 'cpa', name: 'Power analysis', x: 46, y: 70, color: '#f1cf9f', what: 'The supply current leaks which bits flip. Correlate a few thousand traces with a key guess and the AES key falls out byte by byte.' },
  { id: 'puf-model', name: 'PUF modelling', x: 354, y: 70, color: '#e9a27c', what: 'An arbiter PUF is a linear classifier in disguise. Collect challenge–response pairs, train a model, and clone the "unclonable" chip.' },
  { id: 'glitch', name: 'Clock glitch', x: 372, y: 160, color: '#d8c37a', what: 'Shorten one clock cycle so a register latches before the logic settles. The branch that checks the signature is simply skipped.' },
  { id: 'shield', name: 'Laser fault', x: 320, y: 252, color: '#ff8a65', what: 'A focused laser flips a single transistor through the backside. Active shields and sensors exist to notice exactly this.' },
  { id: 'rowhammer', name: 'Rowhammer', x: 80, y: 252, color: '#e6b273', what: 'Hammer two DRAM rows fast enough and charge leaks into the row between them: bits flip in memory you never wrote.' },
  { id: 'a2', name: 'Analog Trojan', x: 28, y: 160, color: '#dc8458', what: 'A single capacitor added at the foundry charges on a rare toggle pattern and silently grants privilege. No test vector finds it.' },
]
const CX = 200, CY = 160
const pillW = (name: string) => name.length * 6.4 + 18
// keep every pill inside the 400-unit-wide canvas
const px = (t: (typeof ATTACKS)[number]) => Math.min(Math.max(t.x, pillW(t.name) / 2 + 4), 400 - pillW(t.name) / 2 - 4)

export default function AttackMap() {
  const [active, setActive] = useState(0)
  const [pinned, setPinned] = useState(false)
  useEffect(() => {
    if (pinned) return
    const t = setInterval(() => setActive((a) => (a + 1) % ATTACKS.length), 2800)
    return () => clearInterval(t)
  }, [pinned])
  const a = ATTACKS[active]
  return (
    <div className="card overflow-hidden p-3 sm:p-4">
      <svg viewBox="0 48 400 222" className="w-full" role="img" aria-label="Attacks on a chip">
        <defs>
          <linearGradient id="am-die" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3a2212" /><stop offset="1" stopColor="#0b0806" /></linearGradient>
          <radialGradient id="am-hit"><stop offset="0" stopColor={a.color} stopOpacity=".55" /><stop offset="1" stopColor={a.color} stopOpacity="0" /></radialGradient>
        </defs>
        {/* attack paths */}
        {ATTACKS.map((t, i) => {
          const on = i === active
          const x0 = px(t), mx = (x0 + CX) / 2, my = (t.y + CY) / 2 - 18
          return (
            <path key={t.id} d={`M${x0} ${t.y} Q ${mx} ${my} ${CX} ${CY}`} fill="none" stroke={t.color} strokeWidth={on ? 2.4 : 1}
              strokeOpacity={on ? 1 : 0.18} strokeDasharray="5 6" className={on ? 'am-flow' : ''} />
          )
        })}
        {/* chip */}
        <circle cx={CX} cy={CY} r="78" fill="url(#am-hit)" className="am-pulse" />
        {[-30, -10, 10, 30].map((o) => (
          <g key={o} stroke="#b97a37" strokeWidth="3" strokeLinecap="round">
            <line x1={CX + o} y1={CY - 46} x2={CX + o} y2={CY - 58} /><line x1={CX + o} y1={CY + 46} x2={CX + o} y2={CY + 58} />
            <line x1={CX - 46} y1={CY + o} x2={CX - 58} y2={CY + o} /><line x1={CX + 46} y1={CY + o} x2={CX + 58} y2={CY + o} />
          </g>
        ))}
        <rect x={CX - 46} y={CY - 46} width="92" height="92" rx="12" fill="url(#am-die)" stroke="#d6954d" strokeWidth="2.5" />
        <rect x={CX - 34} y={CY - 34} width="68" height="68" rx="6" fill="none" stroke="#d6954d" strokeOpacity=".3" />
        {[[-16, -12], [16, -12], [0, 14]].map(([dx, dy], i, arr) => arr.slice(i + 1).map(([ex, ey], k) => (
          <line key={`${i}${k}`} x1={CX + dx} y1={CY + dy} x2={CX + ex} y2={CY + ey} stroke="#f1cf9f" strokeOpacity=".6" strokeWidth="1.5" />
        )))}
        {[[-16, -12], [16, -12], [0, 14]].map(([dx, dy], i) => <circle key={i} cx={CX + dx} cy={CY + dy} r="5" fill="#fff1d6" />)}
        <circle cx={CX} cy={CY} r="4" fill="none" stroke={a.color} strokeWidth="2" className="am-ping" />
        {/* attack nodes */}
        {ATTACKS.map((t, i) => {
          const on = i === active
          const w = pillW(t.name), x = px(t)
          return (
            <g key={t.id} onClick={() => { setActive(i); setPinned(true) }} className="cursor-pointer" role="button" aria-label={t.name}>
              <rect x={x - w / 2} y={t.y - 13} width={w} height="26" rx="13" fill={on ? t.color : '#15100c'} stroke={t.color} strokeOpacity={on ? 1 : 0.5} />
              <text x={x} y={t.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={on ? '#1c140e' : t.color}>{t.name}</text>
            </g>
          )
        })}
      </svg>
      <AnimatePresence mode="wait">
        <motion.div key={a.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="mt-1 flex flex-col gap-3 px-1 pb-1 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <div className="font-display text-base font-bold" style={{ color: a.color }}>{a.name}</div>
            <p className="mt-0.5 text-sm leading-relaxed text-ink-300">{a.what}</p>
          </div>
          <Link to={`/labs/${a.id}`} className="btn-primary shrink-0">Try the lab <ArrowRight size={15} /></Link>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
