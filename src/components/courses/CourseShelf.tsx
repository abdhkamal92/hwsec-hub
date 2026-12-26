import { BookOpen, ListVideo, Loader2, Newspaper, Plus, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ARTICLES, articlesToRead, type Course, clock, doneCount, isVideo, lastDone, manualDraft, nextLesson, nextLessons, readYoutube, saveCourse, secondsLeft, setDone, setHidden, shortTitles, useCourses, youtubeLink } from '../../lib/courses'
import { addDays, hours, showDay, today } from '../../pages/phdUtil'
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
          const n = doneCount(c), all = c.lessons.length, left = secondsLeft(c), titles = shortTitles(c.lessons.map((l) => l.title)), upNext = nextLessons(c, 3)
          const last = lastDone(c)
          return (
            <article key={c.id} className="card flex flex-col gap-3 p-4" aria-label={c.title}>
              <Link to={courseHref(c)} className="flex items-start gap-3 hover:text-indigo-300">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-500/20 text-indigo-300">{isVideo(c) ? <ListVideo size={22} /> : c.kind === 'articles' ? <Newspaper size={20} /> : <BookOpen size={20} />}</span>
                <span className="min-w-0"><b className="block leading-snug" dir="auto">{c.title}</b><span className="block text-xs text-ink-400" dir="auto">{c.author}</span></span>
              </Link>
              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm"><span>{n} of {all} {unit(c, all)} finished</span><b>{Math.round((n / all) * 100)}%</b></div>
                <Bar value={(n / all) * 100} className="h-2" />
                <div className="mt-1.5 text-xs text-ink-400">{[left > 0 && `${hours(Math.round(left / 60))} left`, last && `last finished ${showDay(last)}`].filter(Boolean).join(', ') || 'Tick each one when you finish it.'}</div>
              </div>
              {upNext.length ? (
                <ul className="-mx-2">
                  {upNext.map((l) => { const i = c.lessons.indexOf(l); return (
                    <li key={l.id} className="flex items-center rounded-xl hover:bg-white/[.04]">
                      <label className="grid h-11 w-10 shrink-0 cursor-pointer place-items-center"><input type="checkbox" className="h-5 w-5 cursor-pointer accent-indigo-400" checked={false} onChange={() => void setDone(c.id, [l.id], true)} aria-label={`Finished: ${l.title}`} /></label>
                      <Link to={`${courseHref(c)}?l=${encodeURIComponent(l.id)}`} className="min-w-0 flex-1 py-2 pr-2 text-sm hover:text-indigo-300"><span className="line-clamp-2 leading-snug" dir="auto">{i + 1}. {titles[i]}</span>{c.at[l.id] > 0 && <span className="block text-xs text-ink-400">stopped at {clock(c.at[l.id])}</span>}</Link>
                    </li>
                  ) })}
                </ul>
              ) : <p className="text-sm text-emerald-300">All finished.</p>}
              <Link to={courseHref(c)} className="btn-ghost mt-auto justify-center text-sm">See and track all {all} {unit(c, all)}</Link>
            </article>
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
  const open = courses.filter((c) => c.id !== ARTICLES && nextLesson(c)).sort((a, b) => b.touched.localeCompare(a.touched)).slice(0, 3)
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

/** On Home: the three magazine articles to read next, new ones first. */
export function ArticlePicks() {
  const { courses, loading } = useCourses(), open = articlesToRead(courses), recent = addDays(today(), -14)
  if (loading || !open.length) return null
  return (
    <section className="card p-4" aria-label="Magazine articles to read">
      <div className="flex items-center justify-between gap-3"><h2 className="font-bold">Magazine articles to read</h2><Link to={`/academy/course/${ARTICLES}`} className="shrink-0 text-sm text-indigo-300">All articles →</Link></div>
      <ul className="mt-1 divide-y divide-white/[.06]">
        {open.slice(0, 3).map((l) => (
          <li key={l.id} className="flex items-start gap-1 py-1.5">
            <label className="grid h-11 w-10 shrink-0 cursor-pointer place-items-center"><input type="checkbox" className="h-5 w-5 cursor-pointer accent-indigo-400" checked={false} onChange={() => void setDone(ARTICLES, [l.id], true)} aria-label={`Finished: ${l.title}`} /></label>
            <span className="min-w-0 flex-1 py-1"><b className="block text-sm leading-snug">{(l.added ?? '') > recent && <span className="mr-1.5 rounded bg-indigo-500/25 px-1.5 py-0.5 text-xs text-indigo-200">New</span>}{l.title}</b><span className="mt-0.5 block text-xs text-ink-400">{l.note}</span></span>
          </li>
        ))}
      </ul>
    </section>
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
