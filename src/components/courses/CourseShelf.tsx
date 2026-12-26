import { BookOpen, ListVideo, Loader2, Newspaper, Plus, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { type Course, clock, doneCount, isVideo, manualDraft, nextLesson, readYoutube, saveCourse, secondsLeft, setHidden, shortTitles, useCourses, youtubeLink } from '../../lib/courses'
import { hours } from '../../pages/phdUtil'
import { Modal } from '../Modal'
import { Bar } from '../ui'

export const courseHref = (c: Course) => `/academy/course/${encodeURIComponent(c.id)}`
export const unit = (c: Course, n: number) => `${isVideo(c) ? 'video' : c.kind === 'book' ? 'chapter' : c.kind === 'articles' ? 'article' : 'lesson'}${n === 1 ? '' : 's'}`
const nextTitle = (c: Course) => { const l = nextLesson(c); return l && { n: c.lessons.indexOf(l) + 1, title: shortTitles(c.lessons.map((x) => x.title))[c.lessons.indexOf(l)], at: c.at[l.id] } }

/** The courses and books from elsewhere that the user follows, on the Academy page. */
export function CourseShelf() {
  const { courses, hidden, loading } = useCourses(), [add, setAdd] = useState(false)
  if (loading) return null
  return (
    <section aria-label="Courses and books I follow">
      <div className="mb-2 flex items-center justify-between gap-3"><h2 className="text-lg font-bold">Courses and books I follow</h2><button className="btn-primary shrink-0" onClick={() => setAdd(true)}><Plus size={16} /> Add</button></div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {courses.map((c) => {
          const n = doneCount(c), next = nextTitle(c), left = secondsLeft(c)
          return (
            <Link key={c.id} to={courseHref(c)} className="card card-hover flex flex-col gap-3 p-4">
              <span className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-500/20 text-indigo-300">{isVideo(c) ? <ListVideo size={22} /> : c.kind === 'articles' ? <Newspaper size={20} /> : <BookOpen size={20} />}</span>
                <span className="min-w-0"><b className="block leading-snug" dir="auto">{c.title}</b><span className="block text-xs text-ink-400" dir="auto">{c.author}</span></span>
              </span>
              <span className="mt-auto block">
                <span className="mb-1.5 flex justify-between text-xs text-ink-400"><span>{n} of {c.lessons.length} {unit(c, c.lessons.length)}{left > 0 && `, ${hours(Math.round(left / 60))} left`}</span><b className="text-ink-200">{Math.round((n / c.lessons.length) * 100)}%</b></span>
                <Bar value={(n / c.lessons.length) * 100} />
                <span className="mt-2 block truncate text-sm" dir="auto">{next ? `${n || next.at ? 'Next' : 'Start'}: ${next.n}. ${next.title}` : 'Finished'}</span>
              </span>
            </Link>
          )
        })}
      </div>
      {hidden.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{hidden.map((c) => <button key={c.id} className="btn-ghost text-xs" onClick={() => void setHidden(c.id, false)}><RotateCcw size={13} /> Bring back {c.title}</button>)}</div>}
      <Modal open={add} onClose={() => setAdd(false)} title="Add a course or book"><AddCourse onDone={() => setAdd(false)} /></Modal>
    </section>
  )
}

/** On Home: the courses in progress, the most recent first. */
export function CourseLines() {
  const { courses, loading } = useCourses()
  const open = courses.filter((c) => nextLesson(c)).sort((a, b) => b.touched.localeCompare(a.touched)).slice(0, 3)
  if (loading || !open.length) return null
  return (
    <div>
      <div className="mb-1 text-xs text-ink-400">Courses and books I follow</div>
      {open.map((c) => {
        const next = nextTitle(c)!, pct = (doneCount(c) / c.lessons.length) * 100
        return (
          <Link key={c.id} to={courseHref(c)} className="block rounded-xl px-2 py-2 hover:bg-white/[.04]">
            <span className="flex items-baseline justify-between gap-3 text-sm"><b className="truncate" dir="auto">{c.title}</b><span className="shrink-0 text-xs text-ink-400">{doneCount(c)} of {c.lessons.length}</span></span>
            <span className="mb-1.5 block truncate text-xs text-ink-400" dir="auto">{next.n}. {next.title}{next.at ? `, from ${clock(next.at)}` : ''}</span>
            <Bar value={pct} className="h-1" />
          </Link>
        )
      })}
    </div>
  )
}

function AddCourse({ onDone }: { onDone: () => void }) {
  const nav = useNavigate(), { courses } = useCourses()
  const [url, setUrl] = useState(''), [title, setTitle] = useState(''), [author, setAuthor] = useState(''), [kind, setKind] = useState<'book' | 'other'>('book'), [lines, setLines] = useState('')
  const [busy, setBusy] = useState<string | null>(null), [error, setError] = useState<string | null>(null)
  const yt = youtubeLink(url), manual = !yt
  const save = async () => {
    setError(null)
    try {
      const old = yt && courses.find((c) => c.id === (yt.list ?? yt.video))
      if (old) { onDone(); nav(courseHref(old)); return }
      setBusy('Reading the list from YouTube…')
      const d = yt ? await readYoutube(yt, [], (n, all) => setBusy(`Reading titles, ${n} of ${all}…`)) : manualDraft(kind, title, author, url, lines)
      await saveCourse(d)
      onDone()
      nav(`/academy/course/${encodeURIComponent(d.id)}`)
    } catch (e) { setError(e instanceof Error ? e.message : String(e)) } finally { setBusy(null) }
  }
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save() }}>
      <label className="block"><span className="label">Link</span><input className="input" autoFocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder="YouTube playlist or video, or a page of a course or book" />
        <span className="mt-1 block text-xs text-ink-400">{yt ? 'Its videos are read from YouTube, one checkbox for each.' : 'For a YouTube playlist the link is enough. For anything else, fill in the fields below.'}</span></label>
      {manual && <>
        <div className="flex gap-4 text-sm">{(['book', 'other'] as const).map((k) => <label key={k} className="flex items-center gap-2"><input type="radio" name="kind" className="accent-indigo-400" checked={kind === k} onChange={() => setKind(k)} /> {k === 'book' ? 'Book' : 'Course'}</label>)}</div>
        <label className="block"><span className="label">Title</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="block"><span className="label">Author</span><input className="input" value={author} onChange={(e) => setAuthor(e.target.value)} /></label>
        <label className="block"><span className="label">{kind === 'book' ? 'Chapters' : 'Lessons'}, one per line</span><textarea className="input min-h-32" value={lines} onChange={(e) => setLines(e.target.value)} /></label>
      </>}
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <button className="btn-primary w-full" disabled={!!busy || (manual && (!title.trim() || !lines.trim()))}>{busy ? <><Loader2 size={16} className="animate-spin" /> {busy}</> : 'Add'}</button>
    </form>
  )
}
