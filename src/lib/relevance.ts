/**
 * Ranks news for this researcher: a weighted profile built from the user's keywords, the tags, titles and
 * collections of their library, and their PhD task titles. An item scores by which profile terms it mentions
 * (title counts double), times a mild recency factor. Returns the matched terms so the UI can say why.
 */
import type { DocCollection, LibraryDoc, NewsItem, PhdItem } from './types'

const STOP = new Set('the a an and or of to in on for with by is are was were be this that it as at from we our their its can via using based towards toward new novel study analysis approach paper system systems method methods results use'.split(' '))
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+\- ]/g, ' ')
const words = (s: string) => norm(s).split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w))

const DEFAULT_KEYWORDS = 'PUF, side-channel, fault injection, hardware Trojan, Rowhammer, post-quantum hardware, TEE, IoT authentication'
export const loadKeywords = () => localStorage.getItem('hwsec.news.keywords') ?? DEFAULT_KEYWORDS
export const splitKeywords = (s: string) => s.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)

export type Profile = Map<string, number>
export function buildProfile(keywords: string[], docs: LibraryDoc[], phd: PhdItem[], colls: DocCollection[]): Profile {
  const p: Profile = new Map()
  const add = (term: string, w: number) => { const t = norm(term).trim().replace(/\s+/g, ' '); if (t.length > 2 && !STOP.has(t)) p.set(t, Math.min(6, (p.get(t) ?? 0) + w)) }
  keywords.forEach((k) => add(k, 4))
  colls.forEach((c) => add(c.name, 3))
  for (const d of docs) {
    d.tags.forEach((t) => add(t, 2))
    const w = words(d.title)
    w.forEach((x) => add(x, d.status === 'to-read' ? 0.3 : 0.6))
    for (let i = 0; i < w.length - 1; i++) add(`${w[i]} ${w[i + 1]}`, 0.8)
  }
  for (const t of phd) words(t.title).forEach((x) => add(x, 0.8))
  // single generic words from titles should not dominate
  for (const [k, v] of p) if (!k.includes(' ') && v < 1.2 && !keywords.some((x) => norm(x).trim() === k)) p.delete(k)
  return p
}

export function score(n: NewsItem, p: Profile, now = Date.now()) {
  const title = ` ${norm(n.title)} `, body = ` ${norm(n.summary + ' ' + n.tags.join(' '))} `
  let s = 0
  const why: [string, number][] = []
  for (const [term, w] of p) {
    const re = ` ${term}`
    const inT = title.includes(re), inB = body.includes(re)
    if (inT || inB) { const v = w * (inT ? 2 : 1); s += v; why.push([term, v]) }
  }
  const ageDays = Math.max(0, (now - Date.parse(n.published)) / 864e5)
  const recency = 1 / (1 + ageDays / 21)
  return { score: s * (0.5 + 0.5 * recency), why: why.sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t) }
}
