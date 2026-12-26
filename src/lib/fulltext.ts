/**
 * Full-text index of library PDFs, kept on the device (IndexedDB), one entry per document with the text
 * of every page. Built when a PDF is added and in the background for older items. Used by global search,
 * by "find in library", and by the AI to pick the pages relevant to a question (retrieval) with page numbers.
 */
import { createStore, del, get, keys, set } from 'idb-keyval'
import { useSyncExternalStore } from 'react'
import { backend } from './store'
import type { LibraryDoc } from './types'

const db = createStore('hwsec-fulltext', 'pages')
export interface DocText { docId: string; pages: string[]; at: string }

let pdfjsP: Promise<typeof import('pdfjs-dist')> | null = null
async function pdfjs() {
  if (!pdfjsP) pdfjsP = (async () => {
    const m = await import('pdfjs-dist')
    const w = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
    m.GlobalWorkerOptions.workerSrc = w
    return m
  })()
  return pdfjsP
}

export const openPdf = async (blob: Blob) => (await pdfjs()).getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise

/** Text of every page (or the first `maxPages`). */
export async function extractPages(blob: Blob, maxPages = Infinity): Promise<string[]> {
  const doc = await openPdf(blob)
  try {
    const out: string[] = []
    for (let p = 1; p <= Math.min(doc.numPages, maxPages); p++) {
      const tc = await (await doc.getPage(p)).getTextContent()
      out.push(tc.items.map((it) => ('str' in it ? it.str + (it.hasEOL ? '\n' : ' ') : '')).join('').replace(/[ \t]+/g, ' ').replace(/-\n(\w)/g, '$1').trim())
    }
    return out
  } finally { void doc.loadingTask.destroy() }
}

const cache = new Map<string, DocText>()
export async function getDocText(docId: string): Promise<DocText | null> {
  if (cache.has(docId)) return cache.get(docId)!
  const t = (await get(docId, db)) as DocText | undefined
  if (t) cache.set(docId, t)
  return t ?? null
}
export async function dropDocText(docId: string) { cache.delete(docId); await del(docId, db) }
export async function indexedIds() { return new Set((await keys(db)) as string[]) }

// progress of the background indexer, for the Library header
let status = { running: false, done: 0, total: 0, current: '' }
const subs = new Set<() => void>()
const emit = (s: Partial<typeof status>) => { status = { ...status, ...s }; subs.forEach((f) => f()) }
export const useIndexStatus = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => status)

export async function indexDoc(d: LibraryDoc, blob?: Blob | null) {
  if (!d.filePath) return null
  const b = blob ?? await backend().getFileBlob(d.filePath)
  if (!b) return null
  const pages = await extractPages(b)
  const t: DocText = { docId: d.id, pages, at: new Date().toISOString() }
  await set(d.id, t, db)
  cache.set(d.id, t)
  return t
}

/** Index every library PDF that has no text yet, one at a time. */
export async function indexMissing(docs: LibraryDoc[]) {
  if (status.running) return
  const have = await indexedIds()
  const todo = docs.filter((d) => d.filePath && !have.has(d.id))
  if (!todo.length) return
  emit({ running: true, done: 0, total: todo.length })
  for (const [i, d] of todo.entries()) {
    emit({ current: d.title })
    try { await indexDoc(d) } catch { /* unreadable PDF: skip */ }
    emit({ done: i + 1 })
    await new Promise((r) => setTimeout(r, 30))
  }
  emit({ running: false, current: '' })
}

export interface TextHit { docId: string; page: number; snippet: string; score: number }
const snippet = (t: string, i: number, n: number) => (i > 60 ? '…' : '') + t.slice(Math.max(0, i - 60), i + n + 90).replace(/\s+/g, ' ') + '…'

/** Phrase-or-all-words search over the indexed pages. */
export async function searchText(q: string, docIds?: string[], limit = 40): Promise<TextHit[]> {
  const needle = q.trim().toLowerCase()
  if (needle.length < 2) return []
  const words = needle.split(/\s+/).filter((w) => w.length > 1)
  const ids = docIds ?? [...await indexedIds()]
  const out: TextHit[] = []
  for (const id of ids) {
    const t = await getDocText(id)
    if (!t) continue
    t.pages.forEach((p, k) => {
      const low = p.toLowerCase()
      const at = low.indexOf(needle)
      if (at >= 0) out.push({ docId: id, page: k + 1, snippet: snippet(p, at, needle.length), score: 10 + (low.split(needle).length - 1) })
      else if (words.length > 1 && words.every((w) => low.includes(w))) out.push({ docId: id, page: k + 1, snippet: snippet(p, low.indexOf(words[0]), words[0].length), score: 1 })
    })
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit)
}

/* ---- retrieval for the AI: BM25 over pages ---- */
const STOP = new Set('the a an and or of to in on for with by is are was were be this that it as at from we our their its can which these those not into using use used than also such how what why when where who'.split(' '))
const tokens = (s: string) => s.toLowerCase().match(/[a-z0-9][a-z0-9\-]+/g)?.filter((w) => !STOP.has(w)) ?? []

/** The most relevant pages of one document for a question, plus page 1 (title/abstract), within `budget` characters. */
export function selectPages(pages: string[], question: string, budget: number): { page: number; text: string }[] {
  const q = [...new Set(tokens(question))]
  const N = pages.length
  const toks = pages.map(tokens)
  const avg = toks.reduce((a, t) => a + t.length, 0) / Math.max(1, N)
  const df = new Map<string, number>()
  for (const w of q) df.set(w, toks.filter((t) => t.includes(w)).length)
  const score = toks.map((t, i) => {
    if (!q.length) return i === 0 ? 1 : 0
    let s = 0
    for (const w of q) {
      const f = t.filter((x) => x === w).length
      if (!f) continue
      const idf = Math.log(1 + (N - df.get(w)! + 0.5) / (df.get(w)! + 0.5))
      s += idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * t.length / Math.max(1, avg)))
    }
    return s
  })
  const order = [0, ...score.map((s, i) => [s, i] as const).filter(([, i]) => i !== 0).sort((a, b) => b[0] - a[0]).map(([, i]) => i)]
  const picked: number[] = []
  let used = 0
  for (const i of order) {
    if (used + pages[i].length > budget && picked.length) continue
    picked.push(i); used += pages[i].length
    if (used >= budget) break
  }
  return picked.sort((a, b) => a - b).map((i) => ({ page: i + 1, text: pages[i] }))
}
