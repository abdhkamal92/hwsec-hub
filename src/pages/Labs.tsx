import { FlaskConical, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import AttackMap from '../components/AttackMap'
import { Segmented } from '../components/ui'
import { BOOK, CHAPTER_ART } from '../content/book'
import { KIND_LABEL, LABS, type LabMeta } from '../labs'

export default function LabsPage() {
  const [ch, setCh] = useState<string>('all')
  const [kind, setKind] = useState<string>('all')
  const [q, setQ] = useState('')
  const list = LABS.filter((l) => (ch === 'all' || String(l.chapter) === ch) && (kind === 'all' || l.kind.includes(kind as LabMeta['kind'][number])) && (!q || l.title.toLowerCase().includes(q.toLowerCase())))
  return (
    <div className="space-y-5">
      <div>
        <div className="eyebrow">Interactive labs</div>
        <h1 className="h1 mt-1">{LABS.length} labs, all computed live</h1>
        <p className="mt-2 max-w-2xl text-ink-400">Real cryptography (WebCrypto AES, ECDSA, SHA-256, HMAC), exact big-integer maths, in-browser CPA and machine learning, and 3D scenes. Each lab links back to its book section.</p>
      </div>
      <div className="mx-auto max-w-xl"><AttackMap /></div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-ink-950/60 px-3"><Search size={16} className="text-ink-400" /><input className="w-full bg-transparent py-2 text-sm outline-none" placeholder="Search labs…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select className="input w-auto" value={ch} onChange={(e) => setCh(e.target.value)} aria-label="Chapter">
          <option value="all">All chapters</option>
          {BOOK.chapters.map((c) => <option key={c.num} value={c.num}>Ch {c.num}: {c.title.slice(0, 40)}</option>)}
        </select>
      </div>
      <Segmented value={kind} onChange={setKind} options={[{ value: 'all', label: 'All' }, ...Object.entries(KIND_LABEL).map(([v, l]) => ({ value: v, label: l }))]} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((l) => (
          <Link key={l.id} to={`/labs/${l.id}`} className="card card-hover group relative overflow-hidden p-4">
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-70 transition group-hover:opacity-100" style={{ background: `radial-gradient(circle, ${CHAPTER_ART[l.chapter].hue}50, transparent 70%)` }} />
            <div className="relative">
              <div className="flex items-center justify-between font-mono text-[11px] text-ink-400"><span>Ch {l.chapter} · §{l.section}</span>{l.anim && <span className="chip text-[10px]">{l.anim}</span>}</div>
              <div className="mt-2 flex items-start gap-2 font-semibold leading-snug"><FlaskConical size={16} className="mt-0.5 shrink-0 text-emerald-300" />{l.title}</div>
              <div className="mt-3 flex flex-wrap gap-1">{l.kind.map((k) => <span key={k} className="chip text-[10px]">{KIND_LABEL[k]}</span>)}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
