import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronDown, ExternalLink, FlaskConical, GraduationCap, Lightbulb, ListChecks, PenLine, Play, Presentation } from 'lucide-react'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Player } from '../academy/Player'
import { LESSONS, MODULES, neighbours } from '../academy/plan'
import { getProgress, lessonDone, saveProgress, useAcademyProgress } from '../academy/progress'
import { hasArabic, loadReading, type Reading } from '../academy/reading'
import type { LessonContent, LessonMeta } from '../academy/types'
import { BlockView } from '../components/BookBlocks'
import { Prose } from '../components/Prose'
import { QuizRun } from '../components/QuizRun'
import type { Section } from '../content/book'
import { META as BOOK } from '../content/meta'
import { LABS } from '../labs'
import { deckOf } from '../slides'
import { getPrefs, getReadLang, savePrefs, saveReadLang, type ReadLang } from '../lib/readingPos'

const STEPS = [['watch', 'Watch', Play], ['read', 'Read', BookOpen], ['try', 'Try it yourself', FlaskConical]] as const
type Step = (typeof STEPS)[number][0]
const sectionTitle = (s: string) => BOOK.chapters.flatMap((c) => c.sections).find((x) => x.num === s)?.title ?? s

/** A section of the reference book, opened in place so the reader stays in the lesson. */
function BookSection({ num }: { num: string }) {
  const [open, setOpen] = useState(false)
  const [sec, setSec] = useState<Section | null>(null)
  const toggle = () => {
    setOpen(!open)
    if (!sec) void import('../content/book').then(({ BOOK: b }) => setSec(b.chapters.flatMap((c) => c.sections).find((s) => s.num === num) ?? null))
  }
  return (
    <div className="card overflow-hidden">
      <button onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-3 p-4 text-left hover:bg-white/[.03]"><BookOpen size={18} className="shrink-0 text-indigo-300" /><span className="min-w-0 flex-1"><span className="mr-2 font-mono text-sm text-ink-400">§{num}</span><b>{sectionTitle(num)}</b></span><ChevronDown size={18} className={`shrink-0 transition ${open ? 'rotate-180' : ''}`} /></button>
      {open && <div className="border-t border-white/[.06] px-4 pb-4">{sec ? sec.blocks.map((b, i) => <BlockView key={i} b={b} />) : <div className="h-24 animate-pulse" />}</div>}
    </div>
  )
}

interface LangProps { lang: ReadLang; onLang?: (l: ReadLang) => void }
/** English or Arabic text. Nothing is shown for a lesson that has no Arabic text yet. */
function LangSwitch({ lang, onLang }: LangProps) {
  if (!onLang) return null
  return (
    <div role="group" aria-label="Language of the text" className="inline-flex rounded-xl border border-white/10 p-0.5 text-sm font-semibold">
      {([['en', 'English'], ['ar', 'عربي']] as const).map(([k, label]) => <button key={k} lang={k} aria-pressed={lang === k} onClick={() => onLang(k)} className={`rounded-lg px-3 py-1.5 transition ${lang === k ? 'bg-indigo-500 text-onaccent' : 'text-ink-300 hover:bg-white/[.05]'}`}>{label}</button>)}
    </div>
  )
}

function ReadStep({ l, reading, done, onRead, lang, onLang }: { l: LessonMeta; reading: Reading | null | undefined; done: boolean; onRead: () => void } & LangProps) {
  const [prefs, setPrefs] = useState(getPrefs)
  const size = (d: number) => { const p = { ...prefs, size: Math.min(24, Math.max(14, prefs.size + d)) }; setPrefs(p); savePrefs(p) }
  return (
    <div className={`prose-book mx-auto max-w-3xl ${prefs.serif ? 'font-serif-read' : ''}`} style={{ ['--rf' as string]: `${prefs.size}px`, ['--rlh' as string]: String(prefs.spacing) }}>
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-400"><span className="flex-1 whitespace-nowrap">{reading && `${reading.minutes} min read`}</span><LangSwitch lang={lang} onLang={onLang} />
        <button className="btn-ghost px-3 py-1.5" onClick={() => size(-1)} aria-label="Smaller text">A−</button><button className="btn-ghost px-3 py-1.5" onClick={() => size(1)} aria-label="Larger text">A+</button></div>
      {reading === undefined ? <div className="mt-4 h-64 animate-pulse rounded-2xl bg-ink-900" /> : reading === null ? <p>The reading could not be loaded. Check your connection and open the lesson again.</p> : <Prose rtl={lang === 'ar'} text={reading.body} />}
      {l.sections.length > 0 && <section className="mt-10"><h3 className="mb-3 text-lg font-bold">The same topic in the book</h3><div className="space-y-2">{l.sections.map((s) => <BookSection key={s} num={s} />)}</div></section>}
      {l.sources && <section className="mt-10"><h3 className="mb-1 text-lg font-bold">Sources</h3><ul className="space-y-1">{l.sources.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noreferrer" className="inline-flex items-start gap-2 text-ink-300 hover:text-ink-100"><ExternalLink size={15} className="mt-1.5 shrink-0 text-indigo-300" />{t}</a></li>)}</ul></section>}
      <button className="btn-primary mt-8 w-full py-3" onClick={onRead}>{done ? <><FlaskConical size={18} /> Try it yourself</> : <><Check size={18} /> I have read it, let me try</>}</button>
    </div>
  )
}

function TryStep({ l, reading, content, quizScore, lang, onLang }: { l: LessonMeta; reading: Reading | null | undefined; content: LessonContent | null; quizScore?: number } & LangProps) {
  const labs = l.labs.map((x) => LABS.find((y) => y.id === x)).filter((x) => !!x)
  const [open, setOpen] = useState<string | null>(labs[0]?.id ?? null)
  const [quiz, setQuiz] = useState(false)
  const [shown, setShown] = useState(false)
  return (
    <div className="space-y-8">
      {labs.length > 0 && <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold"><FlaskConical size={19} className="text-indigo-300" /> {labs.length > 1 ? 'Labs' : 'Lab'}</h2>
        {labs.map((x) => (
          <div key={x.id}>
            {labs.length > 1 && <button onClick={() => setOpen(open === x.id ? null : x.id)} aria-expanded={open === x.id} className="card card-hover mb-2 flex w-full items-center gap-3 p-3 text-left text-sm font-semibold"><span className="flex-1">{x.title}</span><ChevronDown size={17} className={`transition ${open === x.id ? 'rotate-180' : ''}`} /></button>}
            {open === x.id && <Suspense fallback={<div className="card h-96 animate-pulse" />}><x.component /></Suspense>}
          </div>
        ))}
      </section>}
      {reading?.exercise && <section>
        <div className="mb-3 flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-lg font-bold"><PenLine size={19} className="text-indigo-300" /> Work it out</h2><LangSwitch lang={lang} onLang={onLang} /></div>
        <div className="card prose-book p-5"><Prose rtl={lang === 'ar'} text={reading.exercise} />
          <button className="btn-ghost mt-2" onClick={() => setShown(!shown)} aria-expanded={shown}><Lightbulb size={16} /> {shown ? 'Hide the solution' : 'Show the solution'}</button>
          {shown && <div className="mt-4 border-t border-white/[.07] pt-2"><Prose rtl={lang === 'ar'} text={reading.solution} /></div>}
        </div>
      </section>}
      {content && <section>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><GraduationCap size={19} className="text-indigo-300" /> Quiz</h2>
        {quiz ? <QuizRun quizId={`academy:${l.id}`} questions={content.script.quiz} onDone={(s) => { saveProgress(l.id, { quiz: Math.max(s, getProgress(l.id).quiz ?? 0) }); setQuiz(false) }} />
          : <button className="btn-primary w-full py-3" onClick={() => setQuiz(true)}>Start, {content.script.quiz.length} questions{quizScore !== undefined && `, best ${Math.round(quizScore * 100)} %`}</button>}
      </section>}
    </div>
  )
}

export default function LessonPage() {
  const { id } = useParams()
  const l = LESSONS.find((x) => x.id === id)
  const mod = MODULES.find((m) => m.lessons.some((x) => x.id === id))
  const p = useAcademyProgress()[id ?? '']
  const [params, setParams] = useSearchParams()
  const step: Step = STEPS.find(([s]) => s === params.get('step'))?.[0] ?? 'watch'
  const [content, setContent] = useState<LessonContent | null>(null)
  const [reading, setReading] = useState<Reading | null>()
  const [wanted, setWanted] = useState(getReadLang)
  const translated = !!l && hasArabic(l.name), lang: ReadLang = translated ? wanted : 'en'
  const onLang = translated ? (x: ReadLang) => { setWanted(x); saveReadLang(x) } : undefined
  const [failed, setFailed] = useState(false)
  const [ended, setEnded] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    setContent(null); setFailed(false); setEnded(false)
    l?.load?.().then((c) => { if (live) setContent(c) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [l])
  useEffect(() => {
    let live = true
    setReading(undefined)
    if (l) loadReading(l.name, lang).then((r) => { if (live) setReading(r) }, () => { if (live) setReading(null) })
    return () => { live = false }
  }, [l, lang])
  if (!l || !mod) return <div className="card p-8">Lesson not found. <Link to="/academy" className="text-indigo-300">Back to the Academy</Link></div>
  const go = (s: Step) => { setParams(s === 'watch' ? {} : { step: s }, { replace: true }); requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' })) }
  const { prev, next } = neighbours(l.id), last = l === mod.lessons.at(-1), complete = lessonDone(p)
  const ok: Record<Step, boolean> = { watch: !!p?.done, read: !!p?.read, try: p?.quiz !== undefined }
  return (
    <div ref={top} className="mx-auto max-w-4xl scroll-mt-24 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to={`/academy#m-${mod.num}`} className="text-sm text-ink-400 hover:text-ink-100">← Module {mod.num}: {mod.title}</Link>
        {deckOf(l.id, mod.key) && <Link to={`/academy/module/${MODULES.find((m) => m.key === deckOf(l.id, mod.key))!.num}/slides?lesson=${l.id}`} className="btn-ghost"><Presentation size={16} /> Slides of this lesson</Link>}
      </div>
      <div><h1 className="text-2xl font-bold tracking-tight md:text-3xl">{l.title}</h1>{complete && <div className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300"><CheckCircle2 size={17} /> Lesson finished</div>}</div>
      <nav aria-label="Steps of this lesson" className="grid grid-cols-[1fr_1fr_1.6fr] gap-1 rounded-2xl border border-white/[.07] bg-ink-900 p-1">
        {STEPS.map(([s, label, Icon]) => (
          <button key={s} onClick={() => go(s)} aria-current={step === s ? 'step' : undefined} className={`flex min-h-12 items-center justify-center gap-1.5 rounded-xl whitespace-nowrap px-1 text-sm font-semibold leading-tight transition ${step === s ? 'bg-indigo-500 text-onaccent' : 'text-ink-300 hover:bg-white/[.05]'}`}>
            {ok[s] ? <CheckCircle2 size={17} aria-label="done" className={`shrink-0 ${step === s ? '' : 'text-emerald-300'}`} /> : <Icon size={16} className="shrink-0" />}{label}
          </button>
        ))}
      </nav>

      {/* The player stays mounted, so it is still where you left it when you come back from the reading. */}
      <div className={step === 'watch' ? 'space-y-5' : 'hidden'}>
        {!l.load ? <div className="card p-6 text-ink-300">This video is planned but not produced yet. The reading and labs cover the same topic.</div>
          : failed ? <div className="card p-6 text-ink-300">The lesson could not be loaded. Check your connection and open it again.</div>
          : content ? <Player key={l.id} id={l.id} content={content} audio={l.audio} active={step === 'watch'} onDone={() => setEnded(true)} />
          : <div className="aspect-video animate-pulse rounded-2xl bg-ink-900" />}
        <p className="text-ink-300">{l.summary}</p>
        <button className={`${ended || p?.done ? 'btn-primary' : 'btn-ghost'} w-full py-3`} onClick={() => go('read')}><BookOpen size={18} /> {ended || p?.done ? 'Video finished. Now read it in depth' : 'Read it in depth'}{reading && `, ${reading.minutes} min`}</button>
      </div>
      {step === 'read' && <ReadStep key={l.id} l={l} reading={reading} lang={lang} onLang={onLang} done={!!p?.read} onRead={() => { saveProgress(l.id, { read: true }); go('try') }} />}
      {step === 'try' && <TryStep key={l.id} l={l} reading={reading} lang={lang} onLang={onLang} content={content} quizScore={p?.quiz} />}

      {last && step === 'try' && <Link to={`/academy/module/${mod.num}`} className="card card-hover flex items-center gap-3 p-4"><ListChecks size={20} className="shrink-0 text-indigo-300" /><span><b>Module review</b><span className="block text-sm text-ink-400">You reached the end of module {mod.num}. Solve its attack examples and questions.</span></span></Link>}
      <LessonNav prev={prev} next={next} />
    </div>
  )
}

/** Previous and next always mean the neighbouring video lesson, also across modules. */
export function LessonNav({ prev, next }: { prev?: LessonMeta; next?: LessonMeta }) {
  const box = 'card card-hover flex min-w-0 items-center gap-2 p-3 text-sm'
  return (
    <nav aria-label="Lessons" className="grid grid-cols-2 gap-2 border-t border-white/[.06] pt-5">
      {prev ? <Link to={`/academy/${prev.id}`} className={box}><ArrowLeft size={18} className="shrink-0 text-indigo-300" /><span className="min-w-0"><span className="block text-xs text-ink-400">Previous, {prev.no}</span><b className="line-clamp-2 leading-snug">{prev.title}</b></span></Link> : <span />}
      {next ? <Link to={`/academy/${next.id}`} className={`${box} justify-end text-right`}><span className="min-w-0"><span className="block text-xs text-ink-400">Next, {next.no}</span><b className="line-clamp-2 leading-snug">{next.title}</b></span><ArrowRight size={18} className="shrink-0 text-indigo-300" /></Link>
        : <Link to="/academy/final" className={`${box} justify-end text-right`}><span className="min-w-0"><span className="block text-xs text-ink-400">Next</span><b className="leading-snug">Put it all together</b></span><ArrowRight size={18} className="shrink-0 text-indigo-300" /></Link>}
    </nav>
  )
}
