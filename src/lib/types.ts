// Shared domain types. The Supabase schema in supabase/migrations mirrors these.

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
  createdAt: string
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

export interface CollectionMap {
  docs: LibraryDoc
  phd: PhdItem
  quizAttempts: QuizAttempt
  reading: ReadingMark
  bookmarks: Bookmark
}
export type CollectionName = keyof CollectionMap
