/** Where the reader stopped: per chapter (section + pixel offset inside it) and per library PDF (page). */
export interface BookPos { chapter: number; section: string; title: string; offset: number; at: string }
const BOOK_KEY = 'hwsec.pos.book'
export function getBookPos(chapter?: number): BookPos | null {
  try {
    const all = JSON.parse(localStorage.getItem(BOOK_KEY) || '{}') as Record<string, BookPos>
    if (chapter !== undefined) return all[chapter] ?? null
    return Object.values(all).sort((a, b) => b.at.localeCompare(a.at))[0] ?? null
  } catch { return null }
}
export function setBookPos(p: BookPos) {
  const all = JSON.parse(localStorage.getItem(BOOK_KEY) || '{}') as Record<string, BookPos>
  all[p.chapter] = p
  localStorage.setItem(BOOK_KEY, JSON.stringify(all))
}

export interface DocPos { docId: string; title: string; page: number; pages: number; at: string }
const DOC_KEY = 'hwsec.pos.docs'
export function getDocPos(docId?: string): DocPos | null {
  try {
    const all = JSON.parse(localStorage.getItem(DOC_KEY) || '{}') as Record<string, DocPos>
    if (docId) return all[docId] ?? null
    return Object.values(all).sort((a, b) => b.at.localeCompare(a.at))[0] ?? null
  } catch { return null }
}
export function setDocPos(p: DocPos) {
  const all = JSON.parse(localStorage.getItem(DOC_KEY) || '{}') as Record<string, DocPos>
  all[p.docId] = p
  localStorage.setItem(DOC_KEY, JSON.stringify(all))
}

/** Reading comfort settings shared by the book and the PDF reader. */
export interface ReadPrefs { size: number; spacing: number; serif: boolean }
const PREF_KEY = 'hwsec.read.prefs'
export const defaultPrefs: ReadPrefs = { size: 17, spacing: 1.75, serif: false }
export function getPrefs(): ReadPrefs {
  try { return { ...defaultPrefs, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') } } catch { return defaultPrefs }
}
export function savePrefs(p: ReadPrefs) { localStorage.setItem(PREF_KEY, JSON.stringify(p)) }

/** Language of the lesson readings. It has its own key, so saving the text size cannot overwrite it. */
export type ReadLang = 'en' | 'ar'
const LANG_KEY = 'hwsec.read.lang'
export const getReadLang = (): ReadLang => (localStorage.getItem(LANG_KEY) === 'ar' ? 'ar' : 'en')
export const saveReadLang = (l: ReadLang) => localStorage.setItem(LANG_KEY, l)
