import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, RotateCcw, Shuffle, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Chart, Segmented, Stat } from '../components/ui'
import { BOOK, CHAPTER_ART } from '../content/book'
import { type Mcq, QUIZZES } from '../content/quizzes'
import { nowIso, uid, useCollection } from '../lib/store'

function shuffle<T>(a: T[]) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } return b }

function QuizRun({ quizId, questions, onDone }: { quizId: string; questions: Mcq[]; onDone: () => void }) {
  const [i, setI] = useState(0)
  const [sel, setSel] = useState<Record<string, number[]>>({})
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [finished, setFinished] = useState(false)
  const attempts = useCollection('quizAttempts')
  const q = questions[i]
  const isCorrect = (m: Mcq) => { const s = [...(sel[m.id] ?? [])].sort().join(); return s === [...m.answer].sort().join() }
  const score = questions.filter(isCorrect).length
  const multi = q && q.answer.length > 1
  const pick = (k: number) => {
    if (checked[q.id]) return
    const cur = sel[q.id] ?? []
    setSel({ ...sel, [q.id]: multi ? (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]) : [k] })
  }
  const finish = async () => {
    setFinished(true)
    await attempts.upsert({ id: uid(), quizId, score, total: questions.length, answers: sel, createdAt: nowIso() })
  }
  if (finished) return (
    <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="card p-8 text-center">
      <div className="text-6xl">{score / questions.length >= 0.8 ? '🏆' : score / questions.length >= 0.5 ? '💪' : '📚'}</div>
      <div className="mt-3 text-3xl font-bold">{score} / {questions.length}</div>
      <div className="text-ink-400">{Math.round((score / questions.length) * 100)} % correct · saved to your history</div>
      <div className="mt-5 flex justify-center gap-2"><button className="btn-primary" onClick={onDone}><RotateCcw size={16} /> Back</button></div>
    </motion.div>
  )
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between text-sm text-ink-400"><span>Question {i + 1} / {questions.length}</span><span>{multi ? 'Select all that apply' : 'One answer'}</span></div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/[.06]"><motion.div animate={{ width: `${((i + 1) / questions.length) * 100}%` }} className="h-full bg-indigo-400" /></div>
      <AnimatePresence mode="wait">
        <motion.div key={q.id} initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }}>
          <div className="text-lg font-semibold">{q.q}</div>
          <div className="mt-4 space-y-2">
            {q.options.map((o, k) => {
              const s = (sel[q.id] ?? []).includes(k), c = checked[q.id], right = q.answer.includes(k)
              return (
                <button key={k} onClick={() => pick(k)} className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${c ? (right ? 'border-emerald-400/60 bg-emerald-500/10' : s ? 'border-rose-400/60 bg-rose-500/10' : 'border-white/[.06]') : s ? 'border-indigo-400/60 bg-indigo-500/10' : 'border-white/[.07] hover:bg-white/[.04]'}`}>
                  <span className={`grid h-6 w-6 shrink-0 place-items-center ${multi ? 'rounded-md' : 'rounded-full'} border text-xs ${s ? 'border-indigo-300 bg-indigo-500 text-[#fff]' : 'border-white/20'}`}>{String.fromCharCode(65 + k)}</span>
                  <span className="flex-1">{o}</span>
                  {c && right && <CheckCircle2 size={18} className="text-emerald-300" />}{c && s && !right && <XCircle size={18} className="text-rose-300" />}
                </button>
              )
            })}
          </div>
          {checked[q.id] && <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`mt-4 rounded-xl p-3 text-sm ${isCorrect(q) ? 'bg-emerald-500/10 text-emerald-100' : 'bg-amber-500/10 text-amber-100'}`}><b>{isCorrect(q) ? 'Correct. ' : 'Not quite. '}</b>{q.why}</motion.div>}
        </motion.div>
      </AnimatePresence>
      <div className="mt-5 flex justify-between">
        <button className="btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
        {!checked[q.id] ? <button className="btn-primary" disabled={!(sel[q.id]?.length)} onClick={() => setChecked({ ...checked, [q.id]: true })}>Check</button>
          : i < questions.length - 1 ? <button className="btn-primary" onClick={() => setI(i + 1)}>Next</button> : <button className="btn-primary" onClick={finish}>Finish</button>}
      </div>
    </div>
  )
}

function Flashcards({ chapter }: { chapter: number }) {
  const c = BOOK.chapters.find((x) => x.num === chapter)!
  const cards = [...c.cyu.map((q) => ({ id: q.id, front: q.text, back: q.answer })), ...c.problems.filter((p) => p.level === 1 && p.solution).map((p) => ({ id: p.id, front: p.text, back: p.solution }))]
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  if (!cards.length) return <div className="card p-6 text-ink-400">No flashcards for this chapter.</div>
  const card = cards[i % cards.length]
  return (
    <div className="space-y-3">
      <div className="text-sm text-ink-400">Card {(i % cards.length) + 1} / {cards.length} · from the book’s self-checks and ★ problems. Tap to flip.</div>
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
        <h1 className="h1">Chapter {n}: {c.title}</h1>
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
        <button className="card card-hover flex items-center justify-center gap-2 p-4 font-semibold" onClick={() => setRunning({ id: 'mixed', qs: shuffle(Object.values(QUIZZES).flat()).slice(0, 12) })}><Shuffle size={18} /> Mixed exam (12 random)</button>
      </div>
      {history.length > 1 && <div className="card p-4"><div className="label">Score history</div><Chart height={120} yMin={0} yMax={1} series={[{ data: history.map((h) => h.score / h.total), color: '#818cf8', width: 2.2 }]} /></div>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {BOOK.chapters.map((c) => {
          const b = best(`ch${c.num}`)
          return (
            <button key={c.num} onClick={() => navigate(`/quiz/${c.num}`)} className="card card-hover p-4 text-left">
              <div className="flex items-center justify-between"><span className="text-2xl">{CHAPTER_ART[c.num].icon}</span>{b !== null && <span className={`chip ${b >= 0.8 ? 'text-emerald-300' : 'text-amber-300'}`}>best {Math.round(b * 100)}%</span>}</div>
              <div className="mt-2 font-mono text-xs text-ink-400">Chapter {c.num}</div>
              <div className="font-semibold leading-snug">{c.title}</div>
              <div className="mt-2 text-xs text-ink-400">{QUIZZES[c.num]?.length ?? 0} MCQs · {c.cyu.length + c.problems.filter((p) => p.level === 1).length} flashcards</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
