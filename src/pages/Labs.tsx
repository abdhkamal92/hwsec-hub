import { FlaskConical, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import AttackMap from '../components/AttackMap'
import { Segmented } from '../components/ui'
import { lessonOfLab, MODULES } from '../academy/plan'
import { KIND_LABEL, LABS, type LabMeta } from '../labs'

// In course order. A lab no lesson uses is a second entry of another one, for the reference book.
const PLACED = LABS.flatMap((lab) => { const at = lessonOfLab(lab); return at ? [{ lab, ...at }] : [] }).sort((a, b) => a.module.num - b.module.num || a.lesson.id.localeCompare(b.lesson.id, 'en', { numeric: true }))

export default function LabsPage() {
  const [mod, setMod] = useState<string>('all')
  const [kind, setKind] = useState<string>('all')
  const [q, setQ] = useState('')
  const list = PLACED.filter(({ lab, module }) => (mod === 'all' || String(module.num) === mod) && (kind === 'all' || lab.kind.includes(kind as LabMeta['kind'][number])) && (!q || lab.title.toLowerCase().includes(q.toLowerCase())))
  return (
    <div className="space-y-5">
      <div>
        <div className="eyebrow">Interactive labs</div>
        <h1 className="h1 mt-1">{PLACED.length} labs, all computed live</h1>
        <p className="mt-2 max-w-2xl text-ink-400">Real cryptography (WebCrypto AES, ECDSA, SHA-256, HMAC), exact big-integer maths, in-browser CPA and machine learning, and 3D scenes. Each lab links to the lesson that explains it.</p>
      </div>
      <div className="mx-auto max-w-xl"><AttackMap /></div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-ink-950/60 px-3"><Search size={16} className="text-ink-400" /><input className="w-full bg-transparent py-2 text-sm outline-none" placeholder="Search labs…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select className="input w-auto" value={mod} onChange={(e) => setMod(e.target.value)} aria-label="Module">
          <option value="all">All modules</option>
          {MODULES.map((m) => <option key={m.num} value={m.num}>{m.num}. {m.title}</option>)}
        </select>
      </div>
      <Segmented value={kind} onChange={setKind} options={[{ value: 'all', label: 'All' }, ...Object.entries(KIND_LABEL).map(([v, l]) => ({ value: v, label: l }))]} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(({ lab: l, lesson, module }) => (
          <Link key={l.id} to={`/labs/${l.id}`} className="card card-hover group relative overflow-hidden p-4">
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-70 transition group-hover:opacity-100" style={{ background: `radial-gradient(circle, ${module.hue}50, transparent 70%)` }} />
            <div className="relative">
              <div className="truncate text-[11px] text-ink-400">Lesson {lesson.id} · {module.title}</div>
              <div className="mt-2 flex items-start gap-2 font-semibold leading-snug"><FlaskConical size={16} className="mt-0.5 shrink-0 text-emerald-300" />{l.title}</div>
              <div className="mt-3 flex flex-wrap gap-1">{l.kind.map((k) => <span key={k} className="chip text-[10px]">{KIND_LABEL[k]}</span>)}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
