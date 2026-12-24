import { Suspense } from 'react'
import { Link, useParams } from 'react-router-dom'
import { lessonOfLab } from '../academy/plan'
import { LABS } from '../labs'

export default function LabPage() {
  const { id } = useParams()
  const i = LABS.findIndex((l) => l.id === id)
  const lab = LABS[i]
  if (!lab) return <div className="card p-8">Lab not found. <Link to="/labs" className="text-indigo-300">Back to labs</Link></div>
  const at = lessonOfLab(lab)
  const prev = LABS[i - 1], next = LABS[i + 1]
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link to="/labs" className="text-ink-400 hover:text-ink-100">← All labs</Link>
        {at && <Link to={`/academy/${at.lesson.id}`} className="chip hover:border-indigo-400">Lesson {at.lesson.id}: {at.lesson.title}</Link>}
      </div>
      <Suspense fallback={<div className="card h-96 animate-pulse" />}><lab.component /></Suspense>
      <div className="flex justify-between gap-2 text-sm">
        {prev ? <Link to={`/labs/${prev.id}`} className="btn-ghost">← {prev.title}</Link> : <span />}
        {next && <Link to={`/labs/${next.id}`} className="btn-ghost">{next.title} →</Link>}
      </div>
    </div>
  )
}
