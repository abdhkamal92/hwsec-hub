// Shared domain types. Synced as JSON (src/lib/sync.ts), so a new field needs no database change.

export type DocCategory = 'paper' | 'magazine' | 'article' | 'thesis' | 'standard' | 'book' | 'slides' | 'other'
export type ReadStatus = 'to-read' | 'reading' | 'done'

export interface LibraryDoc {
  id: string
  title: string
  authors: string
  year?: number
  venue?: string
  category: DocCategory
  tags: string[]
  url?: string // external open-access link (arXiv, ePrint, DOI ...)
  filePath?: string // key of an uploaded PDF in storage
  fileName?: string
  fileSize?: number
  notes: string
  status: ReadStatus
  rating?: number
  chapterLinks: number[] // which book chapters it relates to
  doi?: string // normalised, lower case, no https://doi.org/
  arxivId?: string // e.g. 2401.01234 (no version)
  isbn?: string // ISBN-13, digits only
  pageCount?: number
  abstract?: string
  collectionIds?: string[]
  structured?: PaperNotes
  zoteroKey?: string
  zoteroVersion?: number
  createdAt: string
  updatedAt: string
}

/** Structured reading notes for a paper (free notes stay in LibraryDoc.notes). */
export interface PaperNotes { problem: string; method: string; results: string; limitations: string; idea: string }
export const PAPER_NOTE_FIELDS: { key: keyof PaperNotes; label: string; hint: string }[] = [
  { key: 'problem', label: 'Problem', hint: 'What gap or threat does it address?' },
  { key: 'method', label: 'Method', hint: 'Design, threat model, experimental setup' },
  { key: 'results', label: 'Results', hint: 'Key numbers and what they show' },
  { key: 'limitations', label: 'Limitations', hint: 'Assumptions, weak evaluation, what is missing' },
  { key: 'idea', label: 'My idea', hint: 'How it connects to my PhD, what to try' },
]

export interface DocCollection { id: string; name: string; color: string; createdAt: string; updatedAt: string }

/** A highlighted passage with an optional note, in the book or in a library PDF. */
export interface Highlight {
  id: string
  kind: 'book' | 'doc'
  chapter?: number
  section?: string
  docId?: string
  page?: number
  text: string
  note: string
  color: string
  createdAt: string
  updatedAt: string
}

export type PhdStatus = 'todo' | 'in-progress' | 'done' | 'blocked'
export type PhdKind = 'task' | 'milestone'

export interface PhdItem {
  id: string
  title: string
  description: string
  kind: PhdKind
  phase: string // e.g. "Literature review", "PUF design", "Publication"
  status: PhdStatus
  start: string // ISO date (yyyy-mm-dd)
  due: string // ISO date
  progress: number // 0..100
  dependsOn: string[]
  steps?: PhdStep[] // when present, they set `progress`
  docIds?: string[] // papers in the library
  doneAt?: string // ISO date
  createdAt: string
  updatedAt: string
}

export interface PhdStep { id: string; text: string; done: boolean }

export type LogKind = 'work' | 'idea' | 'decision' | 'blocker' | 'meeting'
/** One line of the PhD journal. */
export interface LogEntry { id: string; date: string; kind: LogKind; text: string; minutes?: number; itemId?: string; createdAt: string; updatedAt: string }

/** The daily check: one record per day, so devices that answer on the same day share it. */
export interface DailyRecord {
  id: string // yyyy-mm-dd
  qs: string[] // question references, see lib/daily.ts
  answers: Record<string, number[]>
  right: Record<string, boolean>
  doneAt?: string
  updatedAt: string
}

export interface QuizAttempt {
  id: string
  quizId: string // e.g. "ch3"
  score: number
  total: number
  answers: Record<string, number[]>
  createdAt: string
}

export interface ReadingMark {
  id: string // `${chapter}:${section}`
  chapter: number
  section: string
  doneAt: string
}

export interface NewsItem {
  id: string
  source: string
  sourceKind: 'arxiv' | 'eprint' | 'cve' | 'blog' | 'conference' | 'video'
  title: string
  url: string
  summary: string
  authors?: string
  published: string
  tags: string[]
  severity?: string // for CVEs
  thumb?: string // video thumbnail
}

export interface Bookmark {
  id: string
  newsId: string
  item: NewsItem
  createdAt: string
}

export interface CourseLesson { id: string; title: string; sec: number; note?: string; added?: string } // YouTube id for a video; sec 0: length unknown; note: where an article is and why to read it; added: the day it was sent
/**
 * What the user did in a course or book they follow. For one they added, also what it consists of; the built-in ones
 * are in content/courses.json. `done` and `at` are keyed by lesson, so ticks made on two devices are all kept.
 */
export interface CourseRecord {
  id: string // YouTube playlist or video id, or a random id
  kind?: 'video' | 'book' | 'other'
  title?: string
  author?: string
  url?: string
  lessons?: CourseLesson[] // also set when a built-in playlist was read again
  done: Record<string, string> // lesson id -> day it was finished
  at: Record<string, number> // lesson id -> second reached
  last?: string // lesson opened last
  hidden?: boolean // a built-in course the user removed
  createdAt: string
  updatedAt: string
}

export interface CollectionMap {
  docs: LibraryDoc
  phd: PhdItem
  quizAttempts: QuizAttempt
  reading: ReadingMark
  bookmarks: Bookmark
  collections: DocCollection
  highlights: Highlight
  journal: LogEntry
  daily: DailyRecord
  courses: CourseRecord
}
export type CollectionName = keyof CollectionMap
export const COLLECTION_NAMES: CollectionName[] = ['docs', 'phd', 'quizAttempts', 'reading', 'bookmarks', 'collections', 'highlights', 'journal', 'daily', 'courses']
