import { motion } from 'framer-motion'
import { Shuffle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MODULES } from '../academy/plan'
import { moduleQuestions } from '../academy/questions'
import { QuizRun } from '../components/QuizRun'
import { Chart, Segmented, Stat } from '../components/ui'
import { BOOK, CHAPTER_ART } from '../content/book'
import { type Mcq, QUIZZES } from '../content/quizzes'
import { useCollection } from '../lib/store'

function shuffle<T>(a: T[]) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } return b }

function Flashcards({ chapter }: { chapter: number }) {
  const c = BOOK.chapters.find((x) => x.num === chapter)!
  const cards = [...c.cyu.map((q) => ({ id: q.id, front: q.text, back: q.answer })), ...c.problems.filter((p) => p.level === 1 && p.solution).map((p) => ({ id: p.id, front: p.text, back: p.solution }))]
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  if (!cards.length) return <div className="card p-6 text-ink-400">No flashcards for this chapter.</div>
  const card = cards[i % cards.length]
  return (
    <div className="space-y-3">
      <div className="text-sm text-ink-400">Card {(i % cards.length) + 1} / {cards.length} · from the self-checks and ★ problems. Tap to flip.</div>
      <div className="[perspective:1200px]">
        <motion.button onClick={() => setFlip(!flip)} animate={{ rotateY: flip ? 180 : 0 }} transition={{ duration: 0.5 }} className="relative h-72 w-full [transform-style:preserve-3d]">
          <div className="card absolute inset-0 grid place-items-center overflow-auto p-6 text-lg [backface-visibility:hidden]"><div><div className="mb-2 font-mono text-sm text-indigo-300">{card.id}</div>{card.front}</div></div>
          <div className="card absolute inset-0 grid place-items-center overflow-auto bg-emerald-500/[.06] p-6 text-sm [backface-visibility:hidden] [transform:rotateY(180deg)]">{card.back || '—'}</div>
        </motion.button>
      </div>
      <div className="flex justify-center gap-2">
        <button className="btn-ghost" onClick={() => { setFlip(false); setI(i + cards.length - 1) }}>Previous</button>
        <button className="btn-primary" onClick={() => { setFlip(false); setI(i + 1) }}>Next card</button>
      </div>
    </div>
  )
}

export default function QuizPage() {
  const { num } = useParams()
  const navigate = useNavigate()
  const attempts = useCollection('quizAttempts')
  const [mode, setMode] = useState<'quiz' | 'cards'>('quiz')
  const [running, setRunning] = useState<{ id: string; qs: Mcq[] } | null>(null)
  const [byModule, setByModule] = useState<Record<number, Mcq[]>>({})
  useEffect(() => { let on = true; moduleQuestions().then((q) => { if (on) setByModule(q) }); return () => { on = false } }, [])
  const all = Object.values(byModule).flat()
  const n = num ? Number(num) : null
  const best = (id: string) => { const a = attempts.items.filter((x) => x.quizId === id); return a.length ? Math.max(...a.map((x) => x.score / x.total)) : null }
  const history = useMemo(() => [...attempts.items].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [attempts.items])
  if (running) return <div className="mx-auto max-w-3xl"><QuizRun quizId={running.id} questions={running.qs} onDone={() => setRunning(null)} /></div>
  if (n) {
    const c = BOOK.chapters.find((x) => x.num === n)
    if (!c) return null
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link to="/quiz" className="text-sm text-ink-400">← All quizzes</Link>
        <h1 className="h1">{c.title}</h1>
        <p className="text-sm text-ink-400">Extra practice from chapter {n} of the reference book</p>
        <Segmented value={mode} onChange={setMode} options={[{ value: 'quiz', label: `Quiz (${QUIZZES[n]?.length ?? 0})` }, { value: 'cards', label: 'Flashcards' }]} />
        {mode === 'quiz' ? (
          <div className="card p-6">
            <p className="text-ink-300">{QUIZZES[n]?.length} questions with explanations. Best score: {best(`ch${n}`) === null ? 'none yet' : `${Math.round(best(`ch${n}`)! * 100)} %`}</p>
            <button className="btn-primary mt-4" onClick={() => setRunning({ id: `ch${n}`, qs: shuffle(QUIZZES[n] ?? []) })}>Start quiz</button>
          </div>
        ) : <Flashcards chapter={n} />}
      </div>
    )
  }
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Quizzes & self-assessment</div>
        <h1 className="h1 mt-1">Test yourself</h1>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Stat label="Attempts" value={attempts.items.length} />
        <Stat label="Average" value={attempts.items.length ? `${Math.round((attempts.items.reduce((a, x) => a + x.score / x.total, 0) / attempts.items.length) * 100)} %` : '—'} />
        <button disabled={!all.length} className="card card-hover flex items-center justify-center gap-2 p-4 font-semibold" onClick={() => setRunning({ id: 'mixed', qs: shuffle(all).slice(0, 12) })}><Shuffle size={18} /> Mixed exam (12 random)</button>
      </div>
      {history.length > 1 && <div className="card p-4"><div className="label">Score history</div><Chart height={120} yMin={0} yMax={1} series={[{ data: history.map((h) => h.score / h.total), color: '#818cf8', width: 2.2 }]} /></div>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.filter((m) => m.lessons.some((l) => l.load)).map((m) => {
          const b = best(`module:${m.num}`), qs = byModule[m.num] ?? []
          return (
            <button key={m.num} disabled={!qs.length} onClick={() => setRunning({ id: `module:${m.num}`, qs: shuffle(qs) })} className="card card-hover p-4 text-left">
              <div className="flex items-center justify-between"><span className="text-2xl" aria-hidden>{m.icon}</span>{b !== null && <span className={`chip ${b >= 0.8 ? 'text-emerald-300' : 'text-amber-300'}`}>best {Math.round(b * 100)}%</span>}</div>
              <div className="mt-2 text-xs text-ink-400">Module {m.num}</div>
              <div className="font-semibold leading-snug">{m.title}</div>
              <div className="mt-2 text-xs text-ink-400">{qs.length ? `${qs.length} questions` : 'Loading…'}</div>
            </button>
          )
        })}
      </div>
      <details className="card p-4">
        <summary className="cursor-pointer font-semibold">Extra practice: quizzes and flashcards from the reference book</summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {BOOK.chapters.map((c) => {
            const b = best(`ch${c.num}`)
            return (
              <button key={c.num} onClick={() => navigate(`/quiz/${c.num}`)} className="flex items-center gap-3 rounded-xl border border-white/[.08] px-3 py-2 text-left text-sm hover:bg-white/[.04]">
                <span className="text-lg" aria-hidden>{CHAPTER_ART[c.num].icon}</span><span className="min-w-0 flex-1">{c.title}</span>{b !== null && <span className="chip">{Math.round(b * 100)}%</span>}
              </button>
            )
          })}
        </div>
      </details>
    </div>
  )
}
