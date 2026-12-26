import builtin from '../content/courses.json'
import { today } from '../pages/phdUtil'
import { changeRecord, nowIso, uid, useCollection } from './store'
import type { CourseLesson, CourseRecord } from './types'
import { oembed, playlistVideos } from './youtube'

/** A course or book the user follows, with what they did in it. */
export interface Course {
  id: string
  kind: 'video' | 'book' | 'articles' | 'other'
  title: string
  author: string
  url: string
  lessons: CourseLesson[]
  done: Record<string, string>
  at: Record<string, number>
  last?: string
  own: boolean // added by the user, not built in
  touched: string // last change, '' if never opened
}

const playlistUrl = (id: string) => `https://www.youtube.com/playlist?list=${id}`
const isPlaylist = (c: { id: string; kind: string }) => c.kind === 'video' && c.id.length !== 11
const BUILTIN: Omit<Course, 'done' | 'at' | 'own' | 'touched'>[] = (builtin as unknown as { id: string; kind?: 'book' | 'articles'; url?: string; title: string; author: string; lessons: [string, string, number, string?][] }[])
  .map((c) => ({ id: c.id, kind: c.kind ?? 'video', title: c.title, author: c.author, url: c.url ?? (c.kind ? '' : playlistUrl(c.id)), lessons: c.lessons.map(([id, title, sec, note]) => ({ id, title, sec, note })) }))

/** Articles sent since this version was built. They arrive by sync in a record of their own, which the app never writes, so they cannot collide with ticks. */
export const ARTICLES = 'magazine-articles', PICKS = 'magazine-picks'
export function allCourses(records: CourseRecord[]): Course[] {
  const mine = new Map(records.map((r) => [r.id, r])), sent = mine.get(PICKS)?.lessons ?? []
  const withSent = (id: string, l: CourseLesson[]) => (id === ARTICLES ? [...l, ...sent.filter((s) => !l.some((x) => x.id === s.id))] : l)
  const state = (r?: CourseRecord) => ({ done: r?.done ?? {}, at: r?.at ?? {}, last: r?.last, touched: r?.updatedAt ?? '' })
  return [
    ...BUILTIN.filter((c) => !mine.get(c.id)?.hidden).map((c) => ({ ...c, lessons: withSent(c.id, mine.get(c.id)?.lessons ?? c.lessons), ...state(mine.get(c.id)), own: false })),
    ...records.filter((r) => r.title && r.lessons && !BUILTIN.some((c) => c.id === r.id)).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((r) => ({ id: r.id, kind: r.kind ?? 'other', title: r.title!, author: r.author ?? '', url: r.url ?? '', lessons: r.lessons!, ...state(r), own: true })),
  ]
}
export function useCourses() {
  const { items, loading } = useCollection('courses')
  return { courses: allCourses(items), hidden: BUILTIN.filter((c) => items.some((r) => r.id === c.id && r.hidden)), loading }
}

/** Articles still to read, the latest sent first. */
export const articlesToRead = (list: Course[]) => (list.find((c) => c.id === ARTICLES)?.lessons ?? []).filter((l) => !list.find((c) => c.id === ARTICLES)!.done[l.id]).sort((a, b) => (b.added ?? '').localeCompare(a.added ?? ''))
export const doneCount = (c: Course) => c.lessons.filter((l) => c.done[l.id]).length
/** The lesson to continue: the one opened last, else the first open one after it, else the first open one. */
export function nextLesson(c: Course): CourseLesson | undefined {
  const i = c.lessons.findIndex((l) => l.id === c.last), open = (l: CourseLesson) => !c.done[l.id]
  return c.lessons.slice(Math.max(i, 0)).find(open) ?? c.lessons.find(open)
}
/** The next few to do, in order, starting at the one to continue. */
export function nextLessons(c: Course, n: number): CourseLesson[] {
  const first = nextLesson(c), i = first ? c.lessons.indexOf(first) : 0
  return [...c.lessons.slice(i), ...c.lessons.slice(0, i)].filter((l) => !c.done[l.id]).slice(0, n)
}
export const lastDone = (c: Course) => c.lessons.map((l) => c.done[l.id] ?? '').sort().at(-1) || undefined
export const secondsLeft = (c: Course) => c.lessons.reduce((s, l) => s + (c.done[l.id] ? 0 : l.sec), 0)
export const isVideo = (c: Course) => c.kind === 'video'
export const lessonUrl = (c: Course, l: CourseLesson) => (isVideo(c) ? `https://www.youtube.com/watch?v=${l.id}${isPlaylist(c) ? `&list=${c.id}` : ''}` : c.url)
export function clock(sec: number) {
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = String(Math.floor(sec) % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** Titles without the words and numbers that every lesson repeats ("Learn Python in Arabic #001 - "). */
export function shortTitles(titles: string[]): string[] {
  if (titles.length < 2) return titles
  let p = titles[0]
  for (const t of titles) while (!t.startsWith(p)) p = p.slice(0, -1)
  p = p.replace(/[\p{L}\d]+$/u, '')
  if (p.length < 5) return titles
  const cut = titles.map((t) => t.slice(p.length).replace(/^#?\d+\s*[-–:.|]*\s*/, '').trim())
  return cut.every(Boolean) ? cut : titles
}

const change = (id: string, f: (r: CourseRecord) => Partial<CourseRecord>) => changeRecord('courses', id, (old) => {
  const now = nowIso(), r = old ?? { id, done: {}, at: {}, createdAt: now, updatedAt: now }
  return { ...r, ...f(r), updatedAt: now }
})
const without = <T,>(o: Record<string, T>, ids: string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => !ids.includes(k)))

/** Tick or untick lessons. A lesson that was ticked before keeps its day. */
export const setDone = (id: string, lessons: string[], on: boolean) => change(id, (r) => ({
  done: on ? { ...Object.fromEntries(lessons.map((l) => [l, today()])), ...r.done } : without(r.done, lessons),
  ...(on ? { at: without(r.at, lessons) } : {}),
}))
export const setLast = (id: string, lesson: string) => change(id, () => ({ last: lesson }))
export const setPosition = (id: string, lesson: string, sec: number) => change(id, (r) => (r.done[lesson] ? {} : { at: { ...r.at, [lesson]: Math.floor(sec) } }))
export const setHidden = (id: string, hidden: boolean) => change(id, () => ({ hidden }))

/** What a pasted link names on YouTube, or null for any other address. */
export function youtubeLink(text: string): { list?: string; video?: string } | null {
  let u: URL
  try { u = new URL(/^https?:/i.test(text.trim()) ? text.trim() : `https://${text.trim()}`) } catch { return null }
  const host = u.hostname.replace(/^(www|m|music)\./, ''), id = (s?: string | null) => (s && /^[\w-]{11}$/.test(s) ? s : undefined)
  if (host !== 'youtube.com' && host !== 'youtu.be') return null
  const list = u.searchParams.get('list') ?? undefined
  const video = host === 'youtu.be' ? id(u.pathname.slice(1)) : id(u.searchParams.get('v')) ?? id(/^\/(?:embed|shorts|live)\/([^/]+)/.exec(u.pathname)?.[1])
  // mixes (RD…) differ per viewer; Watch later and Liked videos are private
  return { list: list && /^[\w-]{12,}$/.test(list) && !list.startsWith('RD') ? list : undefined, video }
}

export type Draft = Pick<CourseRecord, 'id' | 'kind' | 'title' | 'author' | 'url' | 'lessons'>
/** Read a playlist or a single video from YouTube. Needs no key: the list comes from the player, the titles from oEmbed. */
export async function readYoutube(link: { list?: string; video?: string }, known: CourseLesson[] = [], onStep: (done: number, all: number) => void = () => {}): Promise<Draft> {
  if (!link.list && !link.video) throw new Error('This link has no playlist and no video in it. Open the playlist on YouTube and copy its address.')
  const url = link.list ? playlistUrl(link.list) : `https://www.youtube.com/watch?v=${link.video}`
  const head = await oembed(url)
  const ids = link.list ? await playlistVideos(link.list) : [link.video!]
  const old = new Map(known.map((l) => [l.id, l])), lessons: CourseLesson[] = []
  let next = 0, ready = 0
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < ids.length) {
      const i = next++, id = ids[i]
      lessons[i] = old.get(id) ?? { id, title: (await oembed(`https://www.youtube.com/watch?v=${id}`))?.title ?? `Video ${i + 1}`, sec: 0 }
      onStep(++ready, ids.length)
    }
  }))
  return { id: link.list ?? link.video!, kind: 'video', title: head?.title ?? 'YouTube course', author: head?.author ?? '', url, lessons }
}
export const saveCourse = (d: Draft) => change(d.id, () => ({ ...d, hidden: false }))
/** A course outside YouTube or a book: its lessons are typed or pasted, one per line. */
export const manualDraft = (kind: 'book' | 'other', title: string, author: string, url: string, lines: string): Draft => ({
  id: uid(), kind, title: title.trim(), author: author.trim(), url: url.trim(),
  lessons: lines.split('\n').map((t) => t.trim()).filter(Boolean).map((t, i) => ({ id: `n${i + 1}`, title: t, sec: 0 })),
})
/** Read a playlist again. Lessons that left it are dropped, new ones appear, ticks stay. */
export async function refreshCourse(c: Course) {
  const d = await readYoutube({ list: c.id }, c.lessons), seen = new Set(c.lessons.map((l) => l.id))
  await change(c.id, () => ({ lessons: d.lessons }))
  return d.lessons!.filter((l) => !seen.has(l.id)).length
}
export const canRefresh = isPlaylist
