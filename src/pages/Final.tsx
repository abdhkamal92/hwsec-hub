import { CheckCircle2, ExternalLink, GraduationCap } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CASES, type CaseStudy, TESTS, type UseCase, USES } from '../academy/capstone'
import { finalExam } from '../academy/questions'
import { LESSONS } from '../academy/plan'
import { saveProgress, useAcademyProgress } from '../academy/progress'
import { QuizRun } from '../components/QuizRun'
import { Segmented } from '../components/ui'
import type { Mcq } from '../content/quizzes'
import { useOrder } from '../lib/shuffle'

const lessonLink = (id: string) => { const l = LESSONS.find((x) => x.id === id)!; return <Link key={id} to={`/academy/${id}`} className="chip hover:border-indigo-400">{l.no} {l.title}</Link> }

function Case({ c }: { c: CaseStudy }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="card p-5">
      <div className="font-mono text-sm text-indigo-300">{c.year}</div>
      <h3 className="text-lg font-bold leading-snug">{c.title}</h3>
      <ol className="mt-3 space-y-3 border-l-2 border-indigo-400/40 pl-4">{c.story.map((s) => <li key={s} className="text-ink-200">{s}</li>)}</ol>
      <p className="mt-4 font-semibold">{c.ask}</p>
      {!open ? <button className="btn-primary mt-3" onClick={() => setOpen(true)}>Compare with the analysis</button> : (
        <div className="mt-3 space-y-3 text-sm">
          <p><b className="text-rose-300">Root cause. </b>{c.cause}</p>
          <div><b className="text-emerald-300">What would have stopped it</b><ul className="mt-2 space-y-1.5">{c.stops.map((s) => <li key={s} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" />{s}</li>)}</ul></div>
          <div className="flex flex-wrap gap-2">{c.lessons.map(lessonLink)}</div>
          <ul className="space-y-1">{c.sources.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noreferrer" className="inline-flex items-start gap-2 text-ink-400 hover:text-ink-100"><ExternalLink size={14} className="mt-1 shrink-0" />{t}</a></li>)}</ul>
        </div>
      )}
    </section>
  )
}

function Use({ u }: { u: UseCase }) {
  const [pick, setPick] = useState<Record<number, number>>({})
  const done = Object.keys(pick).length === u.choices.length
  const order = useOrder(u, u.choices.map((c) => c.options.length))
  return (
    <section className="card p-5">
      <h3 className="text-lg font-bold">{u.title}</h3>
      <p className="mt-1 text-ink-200">{u.brief}</p>
      <p className="mt-1 text-sm text-ink-400"><b>Attacker: </b>{u.attacker}</p>
      {u.choices.map((c, i) => (
        <div key={c.q} className="mt-4">
          <p className="font-semibold">{c.q}</p>
          <div className="mt-2 space-y-2">{order[i].map((k) => {
            const [label, comment] = c.options[k], on = pick[i] === k, good = k === c.best
            return (
              <button key={label} onClick={() => setPick({ ...pick, [i]: k })} aria-pressed={on} className={`block w-full rounded-xl border px-4 py-3 text-left text-sm ${on ? (good ? 'border-emerald-400/60 bg-emerald-500/10' : 'border-rose-400/60 bg-rose-500/10') : 'border-white/[.1] hover:bg-white/[.04]'}`}>
                {label}{on && <span className={`mt-1 block ${good ? 'text-emerald-200' : 'text-rose-200'}`}>{comment}</span>}
              </button>
            )
          })}</div>
        </div>
      ))}
      {done && <p className="mt-4 rounded-xl bg-amber-400/[.08] p-3 text-sm text-amber-100">{u.summary}</p>}
    </section>
  )
}

function Tests() {
  const areas = [...new Set(TESTS.map((t) => t.area))]
  return (
    <div className="space-y-5">
      <p className="text-ink-400">A security test plan to copy into your own project: what to try, how, and what counts as a pass. The numbers are starting points, so set them from your threat model.</p>
      {areas.map((a) => (
        <section key={a}><h3 className="mb-2 font-bold">{a}</h3><div className="grid gap-3 md:grid-cols-2">
          {TESTS.filter((t) => t.area === a).map((t) => (
            <div key={t.id} className="card p-4 text-sm">
              <div className="flex items-baseline justify-between gap-3"><b>{t.name}</b><span className="shrink-0 font-mono text-xs text-ink-400">{t.id}</span></div>
              <p className="mt-2 text-ink-200"><span className="text-ink-400">Do: </span>{t.how}</p>
              <p className="mt-2 text-ink-200"><span className="text-emerald-300">Pass: </span>{t.pass}</p>
              <Link to={`/academy/${t.lesson}`} className="mt-2 inline-block text-xs text-indigo-300">Lesson {LESSONS.find((l) => l.id === t.lesson)?.no}</Link>
            </div>
          ))}
        </div></section>
      ))}
    </div>
  )
}

export default function FinalPage() {
  const [tab, setTab] = useState<'cases' | 'designs' | 'tests' | 'exam'>('cases')
  const [exam, setExam] = useState<Mcq[] | null>(null)
  const best = useAcademyProgress().final?.quiz
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link to="/academy" className="text-sm text-ink-400 hover:text-ink-100">← Academy</Link>
      <div><h1 className="h1">Put it all together</h1><p className="mt-2 max-w-2xl text-ink-400">Real incidents, products to protect, a test plan and a final exam over all modules.</p></div>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'cases', label: 'Case studies' }, { value: 'designs', label: 'Use cases' }, { value: 'tests', label: 'Test cases' }, { value: 'exam', label: 'Final exam' }]} />
      {tab === 'cases' && <div className="space-y-4">{CASES.map((c) => <Case key={c.id} c={c} />)}</div>}
      {tab === 'designs' && <div className="space-y-4">{USES.map((u) => <Use key={u.id} u={u} />)}</div>}
      {tab === 'tests' && <Tests />}
      {tab === 'exam' && (exam ? <QuizRun quizId="final" questions={exam} onDone={(s) => { saveProgress('final', { quiz: Math.max(s, best ?? 0) }); setExam(null) }} />
        : <div className="card p-6"><p className="text-ink-200">Two questions from each module and six that join the four areas, drawn again each time.{best !== undefined && ` Best score so far: ${Math.round(best * 100)} %.`}</p><button className="btn-primary mt-4" onClick={() => void finalExam().then(setExam)}><GraduationCap size={18} /> Start the final exam</button></div>)}
    </div>
  )
}
