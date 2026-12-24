import { BookOpen, FlaskConical, GraduationCap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Player } from '../academy/Player'
import { LESSONS, MODULES } from '../academy/plan'
import { getProgress, saveProgress } from '../academy/progress'
import type { LessonContent } from '../academy/types'
import { QuizRun } from '../components/QuizRun'
import { LABS } from '../labs'

export default function LessonPage() {
  const { id } = useParams()
  const l = LESSONS.find((x) => x.id === id)
  const mod = MODULES.find((m) => m.lessons.some((x) => x.id === id))
  const [content, setContent] = useState<LessonContent | null>(null)
  const [failed, setFailed] = useState(false)
  const [quiz, setQuiz] = useState(false)
  const quizBox = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    setContent(null); setFailed(false); setQuiz(false)
    l?.load?.().then((c) => { if (live) setContent(c) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [l])
  if (!l || !mod) return <div className="card p-8">Lesson not found. <Link to="/academy" className="text-indigo-300">Back to the Academy</Link></div>
  const labs = l.labs.map((x) => LABS.find((y) => y.id === x)).filter((x) => !!x)
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link to="/academy" className="text-sm text-ink-400 hover:text-ink-100">← Module {mod.num}: {mod.title}</Link>
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{l.title}</h1>
      {!l.load ? <div className="card p-6 text-ink-300">This video is planned but not produced yet. The book sections and labs below cover the same topic.</div>
        : failed ? <div className="card p-6 text-ink-300">The lesson could not be loaded. Check your connection and open it again.</div>
        : content ? <Player key={l.id} id={l.id} content={content} audio={l.audio} onDone={() => setTimeout(() => quizBox.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300)} />
        : <div className="aspect-video animate-pulse rounded-2xl bg-ink-900" />}
      {l.summary && <p className="text-ink-300">{l.summary}</p>}
      {content && (
        <div ref={quizBox} className="scroll-mt-24">
          {quiz ? <QuizRun quizId={`academy:${l.id}`} questions={content.script.quiz} onDone={(s) => { saveProgress(l.id, { quiz: Math.max(s, getProgress(l.id).quiz ?? 0) }); setQuiz(false) }} />
            : <button className="btn-primary w-full py-3" onClick={() => setQuiz(true)}><GraduationCap size={18} /> Lesson quiz, {content.script.quiz.length} questions</button>}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {labs.length > 0 && <section><h2 className="mb-2 font-semibold">Try it yourself</h2><div className="space-y-2">{labs.map((x) => <Link key={x.id} to={`/labs/${x.id}`} className="card card-hover flex items-center gap-3 p-3 text-sm"><FlaskConical size={18} className="shrink-0 text-indigo-300" />{x.title}</Link>)}</div></section>}
        <section><h2 className="mb-2 font-semibold">Read more</h2><div className="space-y-2">{l.sections.map((s) => <Link key={s} to={`/book/${s.split('.')[0]}#s-${s}`} className="card card-hover flex items-center gap-3 p-3 text-sm"><BookOpen size={18} className="shrink-0 text-indigo-300" />Book section {s}</Link>)}</div></section>
      </div>
    </div>
  )
}
