import type { DocCategory, ReadStatus } from './types'

export const CATEGORIES: { value: DocCategory; label: string; icon: string }[] = [
  { value: 'paper', label: 'Papers', icon: '📄' }, { value: 'magazine', label: 'Magazines', icon: '📰' }, { value: 'article', label: 'Articles', icon: '📝' },
  { value: 'thesis', label: 'Theses', icon: '🎓' }, { value: 'standard', label: 'Standards', icon: '📏' }, { value: 'book', label: 'Books', icon: '📚' },
  { value: 'slides', label: 'Slides', icon: '🖥️' }, { value: 'other', label: 'Other', icon: '📦' },
]
export const STATUS: { value: ReadStatus; label: string; color: string }[] = [
  { value: 'to-read', label: 'To read', color: '#94a3b8' }, { value: 'reading', label: 'Reading', color: '#f59e0b' }, { value: 'done', label: 'Done', color: '#22c55e' },
]
export const COLL_COLORS = ['#d6954d', '#ef4444', '#22c55e', '#14b8a6', '#a855f7', '#3b82f6', '#f59e0b', '#ec4899']
