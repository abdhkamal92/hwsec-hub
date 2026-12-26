/**
 * Paper intake: recognise identifiers in pasted/shared text, fetch metadata and an open-access PDF,
 * and detect duplicates. Sources (all free, no key): Crossref, DataCite, OpenAlex, arXiv, and the
 * citation_* meta tags that most publishers, IACR ePrint and arXiv put in their HTML pages.
 * In the Android and macOS apps requests skip the browser (no CORS); in a browser some PDF hosts refuse, and the
 * link is kept instead.
 */
import { hasNativeHttp, nativeRequest } from './http'
import { nowIso, uid } from './store'
import type { LibraryDoc, NewsItem } from './types'

export const native = hasNativeHttp

export interface PaperRef { doi?: string; arxivId?: string; eprint?: string; url?: string }

export const normDoi = (s?: string) => s?.trim().replace(/^(https?:\/\/)?(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').replace(/[.,;)\]]+$/, '').toLowerCase() || undefined

/** Find the first DOI, arXiv id, ePrint id or URL in free text (a shared link, an email body, a citation). */
export function parseRef(text: string): PaperRef | null {
  const t = text.trim()
  const arx = t.match(/arxiv\.org\/(?:abs|pdf|html)\/(\d{4}\.\d{4,5})/i) ?? t.match(/\barxiv:\s*(\d{4}\.\d{4,5})/i) ?? t.match(/^(\d{4}\.\d{4,5})(v\d+)?$/)
  if (arx) return { arxivId: arx[1] }
  const doi = t.match(/\b(10\.\d{4,9}\/[^\s"<>]+)/i)
  if (doi) {
    const d = normDoi(doi[1])!
    const a = d.match(/^10\.48550\/arxiv\.(\d{4}\.\d{4,5})/)
    return a ? { arxivId: a[1], doi: d } : { doi: d }
  }
  const ep = t.match(/eprint\.iacr\.org\/(\d{4}\/\d{3,5})/i)
  if (ep) return { eprint: ep[1], url: `https://eprint.iacr.org/${ep[1]}` }
  const url = t.match(/https?:\/\/[^\s"<>]+/)
  return url ? { url: url[0].replace(/[.,;)\]]+$/, '') } : null
}

async function getText(url: string, accept = 'application/json'): Promise<{ status: number; text: string }> {
  if (native) {
    const r = await nativeRequest({ url, headers: { accept } })
    return { status: r.status, text: r.data }
  }
  const r = await fetch(url, { headers: { accept }, signal: AbortSignal.timeout(12_000) })
  return { status: r.status, text: await r.text() }
}
const getJson = async (url: string) => { const r = await getText(url); if (r.status >= 400) throw new Error(`${r.status}`); return JSON.parse(r.text) }

/** Download a PDF. Returns null when the host refuses or answers with HTML (paywall/landing page). */
export async function downloadPdf(url: string): Promise<Blob | null> {
  try {
    if (native) {
      const r = await nativeRequest({ url, binary: true, headers: { accept: 'application/pdf' } })
      if (r.status >= 400) return null
      const bin = atob(r.data)
      const bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
      return isPdf(bytes) ? new Blob([bytes], { type: 'application/pdf' }) : null
    }
    const r = await fetch(url)
    if (!r.ok) return null
    const b = new Uint8Array(await r.arrayBuffer())
    return isPdf(b) ? new Blob([b], { type: 'application/pdf' }) : null
  } catch { return null }
}
const isPdf = (b: Uint8Array) => b.length > 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 // %PDF

export type Meta = Partial<LibraryDoc> & { pdfUrl?: string; sources: string[] }

const invertAbstract = (inv?: Record<string, number[]>) => {
  if (!inv) return undefined
  const words: string[] = []
  for (const [w, pos] of Object.entries(inv)) for (const p of pos) words[p] = w
  return words.join(' ')
}

export const words = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N} ]+/gu, ' ').split(/\s+/).filter((w) => w.length > 2)
/** 0 to 1: how alike two titles are, by shared words. */
export function titleLike(a: string, b: string) {
  const x = new Set(words(a)); const y = new Set(words(b))
  const both = [...x].filter((w) => y.has(w)).length
  return both ? (2 * both) / (x.size + y.size) : 0
}

interface CrossrefWork {
  DOI?: string; title?: string[]; subtitle?: string[]; author?: { given?: string; family?: string; name?: string }[]; issued?: { 'date-parts'?: number[][] }
  'container-title'?: string[]; publisher?: string; abstract?: string; type?: string
}
const fromCrossref = (m: CrossrefWork, doi?: string): Meta => ({
      title: m.title?.[0], authors: (m.author ?? []).map((a) => a.name ?? `${a.given ?? ''} ${a.family ?? ''}`.trim()).filter(Boolean).join(', '),
      year: m.issued?.['date-parts']?.[0]?.[0], venue: m['container-title']?.[0] ?? m.publisher, doi,
      abstract: m.abstract?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      category: m.type === 'dissertation' ? 'thesis' : m.type === 'standard' ? 'standard' : /^(book|monograph|edited-book|reference-book|book-set)$/.test(m.type ?? '') ? 'book' : 'paper',
      sources: ['Crossref'],
})
async function crossref(doi: string): Promise<Meta | null> {
  try { return fromCrossref((await getJson(`https://api.crossref.org/works/${encodeURIComponent(doi)}`)).message, doi) } catch { return null }
}
/** The Crossref record with (nearly) this title, or null. Among equals, a paper beats a chapter or a thesis. */
export async function byTitle(title: string, book = false): Promise<Meta | null> {
  try {
    const q = `query.bibliographic=${encodeURIComponent(title.slice(0, 250))}&rows=8${book ? '&filter=type:book,type:monograph,type:edited-book' : ''}`
    const items = (await getJson(`https://api.crossref.org/works?${q}`)).message.items as CrossrefWork[]
    const rank = (w: CrossrefWork) => titleLike(w.title?.[0] ?? '', title) + (/journal-article|proceedings-article|^book$|monograph/.test(w.type ?? '') ? 0.02 : 0) + (w.author?.length ? 0.01 : 0)
    const w = items.filter((x) => titleLike(x.title?.[0] ?? '', title) >= 0.9).sort((x, y) => rank(y) - rank(x))[0]
    if (!w) return null
    const doi = normDoi(w.DOI)
    return merge(fromCrossref(w, doi), doi ? { doi, url: `https://doi.org/${doi}`, sources: [] } : null)
  } catch { return null }
}
/** A book by ISBN-13: Open Library, completed by Crossref. */
export async function byIsbn(isbn: string): Promise<Meta | null> {
  let ol: Meta | null = null
  try {
    const b = (await getJson(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`))[`ISBN:${isbn}`]
    if (b) ol = { title: b.subtitle ? `${b.title}: ${b.subtitle}` : b.title, authors: (b.authors ?? []).map((a: { name: string }) => a.name).join(', '), year: Number(String(b.publish_date ?? '').match(/\d{4}/)?.[0]) || undefined, venue: b.publishers?.[0]?.name, url: b.url?.replace(/^http:/, 'https:'), sources: ['Open Library'] }
  } catch { /* not there or offline */ }
  let cr: Meta | null = null
  try {
    const w = (await getJson(`https://api.crossref.org/works?filter=isbn:${isbn},type:book,type:monograph,type:edited-book&rows=1`)).message.items?.[0] as CrossrefWork | undefined
    if (w) cr = { ...fromCrossref(w, normDoi(w.DOI)), venue: w.publisher }
  } catch { /* same */ }
  const m = merge(ol, cr)
  return m.title ? { ...m, isbn, category: 'book' } : null
}
async function datacite(doi: string): Promise<Meta | null> {
  try {
    const a = (await getJson(`https://api.datacite.org/dois/${encodeURIComponent(doi)}`)).data.attributes
    return { title: a.titles?.[0]?.title, authors: (a.creators ?? []).map((c: { name: string }) => c.name).join('; '), year: a.publicationYear, venue: a.publisher, doi, abstract: a.descriptions?.[0]?.description, category: 'paper', sources: ['DataCite'] }
  } catch { return null }
}
async function openalex(doi: string): Promise<Meta | null> {
  try {
    const w = await getJson(`https://api.openalex.org/works/doi:${encodeURIComponent(doi)}`)
    return {
      title: w.title, year: w.publication_year, venue: w.primary_location?.source?.display_name,
      authors: (w.authorships ?? []).map((a: { author: { display_name: string } }) => a.author.display_name).join(', '),
      abstract: invertAbstract(w.abstract_inverted_index), pdfUrl: w.best_oa_location?.pdf_url ?? w.open_access?.oa_url ?? undefined,
      url: w.open_access?.oa_url ?? undefined, sources: ['OpenAlex'],
    }
  } catch { return null }
}
/** citation_* meta tags (Google Scholar convention) from a landing page. */
async function pageMeta(url: string): Promise<Meta | null> {
  try {
    const r = await getText(url, 'text/html')
    if (r.status >= 400) return null
    const doc = new DOMParser().parseFromString(r.text, 'text/html')
    const all = (n: string) => [...doc.querySelectorAll(`meta[name="${n}"]`)].map((m) => m.getAttribute('content') ?? '').filter(Boolean)
    const one = (n: string) => all(n)[0]
    const title = one('citation_title') ?? one('dc.title') ?? doc.querySelector('title')?.textContent?.trim()
    if (!title) return null
    const date = one('citation_publication_date') ?? one('citation_date') ?? ''
    return {
      title, authors: all('citation_author').join(', '), year: Number(date.slice(0, 4)) || undefined,
      venue: one('citation_journal_title') ?? one('citation_conference_title') ?? one('citation_publisher'),
      doi: normDoi(one('citation_doi')), abstract: one('citation_abstract') ?? one('description'), pdfUrl: one('citation_pdf_url'), url, sources: ['page metadata'],
    }
  } catch { return null }
}

const merge = (...ms: (Meta | null)[]): Meta => {
  const out: Meta = { sources: [] }
  for (const m of ms) {
    if (!m) continue
    for (const [k, v] of Object.entries(m)) {
      if (k === 'sources') out.sources.push(...(v as string[]))
      else if (v !== undefined && v !== null && v !== '' && (out as Record<string, unknown>)[k] === undefined) (out as Record<string, unknown>)[k] = v
    }
  }
  return out
}

/** Everything we can learn about a reference. Throws only when nothing at all is found. */
export async function lookup(ref: PaperRef): Promise<Meta> {
  let m: Meta
  if (ref.arxivId) {
    const doi = `10.48550/arxiv.${ref.arxivId}`
    m = merge(await datacite(doi), await openalex(doi), native ? await pageMeta(`https://arxiv.org/abs/${ref.arxivId}`) : null)
    m = { ...m, arxivId: ref.arxivId, doi: m.doi && !m.doi.startsWith('10.48550') ? m.doi : doi, url: `https://arxiv.org/abs/${ref.arxivId}`, pdfUrl: `https://arxiv.org/pdf/${ref.arxivId}`, venue: m.venue ?? 'arXiv', category: 'paper' }
  } else if (ref.doi) {
    m = merge(await crossref(ref.doi), await openalex(ref.doi))
    if (!m.title) m = merge(m, await datacite(ref.doi))
    m = { ...m, doi: ref.doi, url: m.url ?? `https://doi.org/${ref.doi}` }
  } else if (ref.eprint) {
    m = merge(await pageMeta(ref.url!))
    m = { ...m, url: ref.url, pdfUrl: m.pdfUrl ?? `${ref.url}.pdf`, venue: m.venue ?? 'IACR ePrint', category: 'paper' }
  } else if (ref.url) {
    m = merge(await pageMeta(ref.url))
    if (m.doi) m = merge(m, await openalex(m.doi))
    m = { ...m, url: ref.url }
  } else throw new Error('Nothing to look up')
  if (!m.title) throw new Error('No metadata found for this identifier')
  return m
}

const normTitle = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
/** An existing library item for the same paper: same DOI, same arXiv id, same ISBN, or the same normalised title. */
export function findDuplicate(docs: LibraryDoc[], m: { doi?: string; arxivId?: string; isbn?: string; title?: string }, exceptId?: string) {
  const t = m.title ? normTitle(m.title) : ''
  return docs.find((d) => d.id !== exceptId && (
    (m.doi && normDoi(d.doi) === normDoi(m.doi)) ||
    (m.arxivId && d.arxivId === m.arxivId) ||
    (m.isbn && d.isbn === m.isbn) ||
    (t.length > 20 && normTitle(d.title) === t)))
}

/** A library item made from a news item. The PDF is fetched from the Library when the user wants it. */
export function docFromNews(n: NewsItem): LibraryDoc {
  const ref = parseRef(n.url) ?? {}
  return { id: uid(), title: n.title, authors: n.authors ?? '', category: n.sourceKind === 'blog' ? 'article' : 'paper', tags: n.tags, url: n.url, arxivId: ref.arxivId, doi: ref.doi, abstract: n.summary, notes: '', status: 'to-read', chapterLinks: [], createdAt: nowIso(), updatedAt: nowIso() }
}
