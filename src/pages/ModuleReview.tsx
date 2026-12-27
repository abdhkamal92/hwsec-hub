import { CheckCircle2, ChevronDown, GraduationCap, Lightbulb, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LESSONS, MODULES } from '../academy/plan'
import { saveProgress, useAcademyProgress } from '../academy/progress'
import { moduleQuestions } from '../academy/questions'
import { type Example, EXAMPLES } from '../academy/review'
import { QuizRun } from '../components/QuizRun'
import type { Mcq } from '../content/quizzes'
import { useOrder } from '../lib/shuffle'

/** One attack: choose first, then the solution opens step by step. */
function ExampleCard({ ex, n, hue, onSolved }: { ex: Example; n: number; hue: string; onSolved: () => void }) {
  const [pick, setPick] = useState<number | null>(null)
  const [shown, setShown] = useState(1)
  const [order] = useOrder(ex, [ex.options.length])
  const lesson = LESSONS.find((l) => l.id === ex.lesson)
  const next = () => { setShown(shown + 1); if (shown + 1 === ex.steps.length) onSolved() }
  return (
    <section className="card p-5" style={{ borderColor: hue + '55' }}>
      <div className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold" style={{ background: hue, color: '#120c07' }}>{n}</span><h3 className="text-lg font-bold leading-snug">{ex.attack}</h3></div>
      <p className="mt-3 text-ink-200">{ex.scene}</p>
      <p className="mt-3 font-semibold">{ex.ask}</p>
      <div className="mt-3 space-y-2">
        {order.map((i) => {
          const o = ex.options[i], done = pick !== null, right = i === ex.answer
          return (
            <button key={o} disabled={done} onClick={() => setPick(i)} className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm ${done ? (right ? 'border-emerald-400/60 bg-emerald-500/10' : i === pick ? 'border-rose-400/60 bg-rose-500/10' : 'border-white/[.06] opacity-60') : 'border-white/[.1] hover:bg-white/[.04]'}`}>
              <span className="flex-1">{o}</span>{done && right && <CheckCircle2 size={18} className="shrink-0 text-emerald-300" />}{done && i === pick && !right && <XCircle size={18} className="shrink-0 text-rose-300" />}
            </button>
          )
        })}
      </div>
      {pick !== null && (
        <div className="mt-4" aria-live="polite">
          <div className="mb-2 flex items-center gap-2 font-semibold"><Lightbulb size={18} className="text-amber-300" /> {pick === ex.answer ? 'Right. The solution, step by step' : 'Not this one. The solution, step by step'}</div>
          <ol className="space-y-2">
            {ex.steps.slice(0, shown).map((s, i) => <li key={s} className="flex gap-3 text-sm text-ink-200"><span className="mt-0.5 font-mono text-xs" style={{ color: hue }}>{i + 1}</span><span>{s}</span></li>)}
          </ol>
          {shown < ex.steps.length ? <button className="btn-ghost mt-3" onClick={next}><ChevronDown size={16} /> Next step</button>
            : lesson && <Link to={`/academy/${lesson.id}`} className="mt-3 inline-block text-sm text-indigo-300">Lesson {lesson.no}: {lesson.title}</Link>}
        </div>
      )}
    </section>
  )
}

export default function ModuleReviewPage() {
  const { num } = useParams()
  const m = MODULES.find((x) => String(x.num) === num)
  const progress = useAcademyProgress()
  const [qs, setQs] = useState<Mcq[]>([])
  const [quiz, setQuiz] = useState(false)
  const [solved, setSolved] = useState<number[]>([])
  useEffect(() => { let on = true; setQs([]); setQuiz(false); setSolved([]); moduleQuestions().then((q) => { if (on && m) setQs(q[m.key]) }); return () => { on = false } }, [m])
  if (!m) return <div className="card p-8">Module not found. <Link to="/academy" className="text-indigo-300">Back to the Academy</Link></div>
  const list = EXAMPLES[m.key] ?? [], key = `review:${m.key}`, best = progress[key]?.quiz, after = MODULES[MODULES.indexOf(m) + 1]
  const solve = (i: number) => { const s = [...new Set([...solved, i])]; setSolved(s); if (s.length === list.length) saveProgress(key, { done: true }) }
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to={`/academy#m-${m.num}`} className="text-sm text-ink-400 hover:text-ink-100">← Module {m.num}: {m.title}</Link>
      <div><h1 className="text-2xl font-bold tracking-tight md:text-3xl">Review: {m.title}</h1><p className="mt-2 text-ink-400">Attacks with their solutions, then the questions of the whole module.</p></div>
      <h2 className="text-xl font-bold">Attack and solution</h2>
      {list.map((ex, i) => <ExampleCard key={ex.lesson + ex.attack} ex={ex} n={i + 1} hue={m.hue} onSolved={() => solve(i)} />)}
      <h2 className="text-xl font-bold">Module questions</h2>
      {quiz ? <QuizRun quizId={`module:${m.key}`} questions={qs} onDone={(s) => { saveProgress(key, { quiz: Math.max(s, best ?? 0) }); setQuiz(false) }} />
        : <button disabled={!qs.length} className="btn-primary w-full py-3" onClick={() => setQuiz(true)}><GraduationCap size={18} /> {qs.length ? `Start, ${qs.length} questions` : 'Loading…'}{best !== undefined && `, best ${Math.round(best * 100)} %`}</button>}
      <Link to={after ? `/academy/${after.lessons[0].id}` : '/academy/final'} className="card card-hover block p-4 text-sm">{after ? <>Next: module {after.num}, <b>{after.title}</b></> : <>Last step: <b>cases, designs, tests and the final exam</b></>}</Link>
    </div>
  )
}
