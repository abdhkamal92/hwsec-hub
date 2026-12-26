import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import { useState } from 'react'
import type { Mcq } from '../content/quizzes'
import { useOrder } from '../lib/shuffle'
import { nowIso, uid, useCollection } from '../lib/store'

export function QuizRun({ quizId, questions, onDone }: { quizId: string; questions: Mcq[]; onDone: (score: number) => void }) {
  const [i, setI] = useState(0)
  const [sel, setSel] = useState<Record<string, number[]>>({})
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [finished, setFinished] = useState(false)
  const attempts = useCollection('quizAttempts')
  const q = questions[i]
  const order = useOrder(questions, questions.map((m) => m.options.length))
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
      <div className="mt-5 flex justify-center gap-2"><button className="btn-primary" onClick={() => onDone(score / questions.length)}><RotateCcw size={16} /> Back</button></div>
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
            {order[i].map((k, at) => {
              const o = q.options[k], s = (sel[q.id] ?? []).includes(k), c = checked[q.id], right = q.answer.includes(k)
              return (
                <button key={k} onClick={() => pick(k)} className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${c ? (right ? 'border-emerald-400/60 bg-emerald-500/10' : s ? 'border-rose-400/60 bg-rose-500/10' : 'border-white/[.06]') : s ? 'border-indigo-400/60 bg-indigo-500/10' : 'border-white/[.07] hover:bg-white/[.04]'}`}>
                  <span className={`grid h-6 w-6 shrink-0 place-items-center ${multi ? 'rounded-md' : 'rounded-full'} border text-xs ${s ? 'border-indigo-300 bg-indigo-500 text-onaccent' : 'border-white/20'}`}>{String.fromCharCode(65 + at)}</span>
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
