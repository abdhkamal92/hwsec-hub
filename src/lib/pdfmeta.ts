/**
 * What a PDF says about itself: identifiers, title, authors, year, abstract, keywords, publisher.
 * `analysePdf` is pure (tested in src/test/pdfmeta.test.ts); `describePdf` opens the file, analyses it, and completes the
 * record online (Crossref, DataCite, OpenAlex, arXiv, Open Library). The file itself never leaves the device for this:
 * only an identifier or the title is sent.
 */
import { openPdf } from './fulltext'
import { byIsbn, byTitle, lookup, type Meta, normDoi, type PaperRef } from './papers'
import type { DocCategory } from './types'

/** One printed line of a page: its text, font size and distance from the top, as a fraction of the page height. */
export interface Line { text: string; size: number; top: number }
export interface PdfInput { pages: Line[][]; last?: Line[]; info?: Record<string, unknown>; xmp?: Record<string, string>; pageCount: number; fileName?: string }
export interface PdfFacts {
  title?: string; authors?: string; year?: number; venue?: string; abstract?: string; keywords: string[]
  doi?: string; arxivId?: string; eprint?: string; isbn?: string; category: DocCategory; pageCount: number; hasText: boolean
}

const squash = (s: string) => s.replace(/\s+/g, ' ').trim()
const words = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N} ]+/gu, ' ').split(/\s+/).filter((w) => w.length > 2)

/** Share of the words of `title` that occur in `text`. Guards against a DOI that belongs to a cited paper. */
export function titleInText(title: string, text: string) {
  const w = words(title)
  if (!w.length) return 0
  const all = new Set(words(text))
  return w.filter((x) => all.has(x)).length / w.length
}
/** 0 to 1: how alike two titles are, by shared words. */
export function titleLike(a: string, b: string) {
  const x = new Set(words(a)); const y = new Set(words(b))
  const both = [...x].filter((w) => y.has(w)).length
  return both ? (2 * both) / (x.size + y.size) : 0
}

/** The valid ISBN-13 for an ISBN-10 or ISBN-13 (check digit verified), or undefined. */
export function toIsbn13(raw: string): string | undefined {
  const s = raw.replace(/[^\dXx]/g, '').toUpperCase()
  const check13 = (d: string) => String((10 - ([...d.slice(0, 12)].reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0) % 10)) % 10)
  if (/^97[89]\d{10}$/.test(s)) return check13(s) === s[12] ? s : undefined
  if (/^\d{9}[\dX]$/.test(s)) {
    const sum = [...s].reduce((n, c, i) => n + (c === 'X' ? 10 : Number(c)) * (10 - i), 0)
    return sum % 11 === 0 ? `978${s.slice(0, 9)}${check13(`978${s.slice(0, 9)}`)}` : undefined
  }
}
export function findIsbn(text: string) {
  for (const m of text.matchAll(/ISBN(?:[-\s]*1[03])?[^\d]{0,24}((?:97[89][-\s]?)?\d[\d\s-]{7,14}[\dXx])/gi)) { const i = toIsbn13(m[1]); if (i) return i }
}

/** Names that a PDF writer leaves behind in the title field. */
const junkTitle = (t: string) => t.length < 6 || !/[a-z]{3}/i.test(t) || (!t.includes(' ') && /[\d_:]/.test(t)) || /^(untitled|microsoft word|microsoft powerpoint|powerpoint presentation|slide 1|document\d*|paper|main|title|layout 1|book|contents|preface)\b\s*[-–]?\s*$/i.test(t) || /\.(docx?|dvi|tex|pdf|indd|pptx?|qxd|ps)\b/i.test(t) || /^[\w-]+\d{3,}[\w-]*$/.test(t)
const junkAuthor = (a: string) => !/\p{L}{2,}\s+\S*\p{L}/u.test(a) || /\b(admin|user|owner|microsoft|adobe|latex|unknown|printer|prepared (for|by))\b/i.test(a)
const AFFILIATION = /universi|institut|departm|laborator|school|college|faculty|\binc\b|\bltd\b|corporation|research cent|\bcenter\b|academy|\bieee\b|\bacm\b|@|https?:|www\.|\bgmbh\b|street|avenue|\busa\b|china|germany|egypt|france/i

/** The people in a list such as "Ada Lovelace¹, Alan Turing* and Grace Hopper". */
export function names(s: string): string[] {
  return s.replace(/,?\s*(?:(?:senior|student|graduate|life)\s+)*(?:member|fellow),?\s*(?:ieee|acm)\b/gi, '').replace(/[\d*†‡§¶∗⋆+$#,]+(?=\s|$|,)/g, (m) => (m.includes(',') ? ',' : ' ')).split(/,|;|·|•|\band\b|&|\s{3,}/i).map((x) => squash(x.replace(/[\d*†‡§¶∗⋆+$#()[\]{}]/g, '').replace(/(\s+\p{Ll})+\s*$/u, '')))
    .filter((x) => { const p = x.split(' '); return p.length >= 2 && p.length <= 5 && p.every((w) => /^(\p{Lu}[\p{L}'’.-]*|de|da|del|della|van|von|der|den|di|el|al|bin|ibn|la|le|dos|ten)$/u.test(w)) && !AFFILIATION.test(x) })
}

/** The largest text near the top of the first page (or first three, for a book cover), joined over its lines. */
function printedTitle(pages: Line[][], depth: number) {
  let best: { text: string; size: number; page: number; after: Line[] } | undefined
  for (const [page, all] of pages.slice(0, depth).entries()) {
    // the banner of a journal can be set larger than the title of the paper
    const banner = all.filter((l) => /journal homepage|contents lists available|sciencedirect/i.test(l.text)).map((l) => l.top)
    const lines = banner.length ? all.filter((l) => l.top > Math.max(...banner) + 0.005) : all
    const usable = lines.filter((l) => l.top < 0.7 && /\p{L}{3}/u.test(l.text) && !/^arxiv:/i.test(l.text))
    const size = Math.max(0, ...usable.map((l) => l.size))
    // a page set in one size has no title on it
    if (!size || !lines.some((l) => l.size < size * 0.93)) continue
    const from = lines.findIndex((l) => usable.includes(l) && l.size > size * 0.97)
    let end = from
    while (end + 1 < lines.length && Math.abs(lines[end + 1].size - size) < size * 0.04 && lines[end + 1].top - lines[end].top < 0.09) end++
    const text = squash(lines.slice(from, end + 1).map((l) => l.text).join(' '))
    if (text.length < 6 || text.length > 260) continue
    if (!best || size > best.size * 1.1) best = { text, size, page, after: lines.slice(end + 1, end + 14) }
  }
  return best
}

export function analysePdf(p: PdfInput): PdfFacts {
  const text = p.pages.map((ls) => ls.map((l) => l.text).join('\n'))
  const lastText = (p.last ?? []).map((l) => l.text).join('\n')
  const all = text.join('\n')
  const hasText = all.replace(/\s/g, '').length > 40
  const info = Object.fromEntries(Object.entries(p.info ?? {}).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, squash(v as string)]))
  const x = p.xmp ?? {}
  // identifiers: the file's own fields first, then the first page, then the next ones; never the reference list
  const front = text.map((t) => t.split(/\n\s*(?:\d+\.?\s*)?(?:references|bibliography)\s*\n/i)[0])
  const doiIn = (s?: string) => normDoi(s?.match(/\b10\.\d{4,9}\/[^\s"<>{}]+/)?.[0])
  const isbn = findIsbn(text.slice(0, 12).join('\n')) ?? findIsbn(lastText) ?? toIsbn13(x['prism:isbn'] ?? '')
  let doi = doiIn(x['prism:doi'] ?? x['pdfx:doi'] ?? x['crossmark:doi']) ?? doiIn(info.doi ?? info.Subject) ?? doiIn(front[0]) ?? doiIn(front[1])
  let arxivId = front[0]?.match(/arxiv:\s*(\d{4}\.\d{4,5})/i)?.[1]
  const viaDoi = doi?.match(/^10\.48550\/arxiv\.(\d{4}\.\d{4,5})/)
  if (viaDoi) arxivId = viaDoi[1]
  const eprint = (front[0]?.match(/eprint\.iacr\.org\/(\d{4}\/\d{2,5})/i) ?? front[0]?.match(/eprint archive[^\d]{0,30}(\d{4}\/\d{2,5})/i))?.[1]
  if (arxivId || eprint) doi = undefined // on a preprint, a DOI in the text is usually someone else's

  const isBook = !arxivId && !eprint && (p.pageCount >= 120 && (!!isbn || /table of contents|\bcontents\b/i.test(text.slice(0, 20).join('\n'))))
  const thesis = /\b(ph\.?\s?d\.?|doctoral|master'?s?)\s+(thesis|dissertation)|(thesis|dissertation) submitted|in partial fulfil?lment/i.test(text.slice(0, 4).join('\n'))
  const standard = !isBook && /\b(NIST (SP|FIPS|Special Publication)|FIPS PUB|ISO\/IEC \d|IEEE Std)\b/i.test(text[0] ?? '')
  const category: DocCategory = thesis ? 'thesis' : isBook ? 'book' : standard ? 'standard' : 'paper'

  const printed = printedTitle(p.pages, isBook || thesis ? 4 : 1)
  const stated = [x['dc:title'], info.Title].map((t) => squash(t ?? '')).find((t) => t && !junkTitle(t) && (!hasText || titleInText(t, all) > 0.7))
  const title = stated ?? (printed && !junkTitle(printed.text) ? printed.text : undefined)

  const byline = printed?.after ?? []
  const stop = byline.findIndex((l) => /^(abstract|summary|keywords|index terms|1\.?\s+introduction)\b/i.test(l.text.trim()))
  const printedNames = (stop >= 0 ? byline.slice(0, stop) : byline.slice(0, 6)).flatMap((l) => (AFFILIATION.test(l.text.replace(/(member|fellow),?\s*(ieee|acm)/gi, '')) ? [] : names(l.text)))
  const statedAuthor = [x['dc:creator'], info.Author].map((a) => squash(a ?? '')).find((a) => a && !junkAuthor(a))
  const statedNames = statedAuthor ? statedAuthor.split(/;|\band\b|,(?=\s*\p{Lu}\S*\s+\p{L})/u).map(squash).filter(Boolean) : []
  // some writers store only the first author
  const people = [...new Set(printedNames.length > statedNames.length ? printedNames : statedNames)].slice(0, 40)

  const thisYear = new Date().getFullYear()
  const okYear = (y?: string) => { const n = Number(y); return n >= 1950 && n <= thisYear + 1 ? n : undefined }
  const head = text.slice(0, isBook ? 8 : 1).join('\n')
  const year = okYear((arxivId ? `20${arxivId.slice(0, 2)}` : eprint?.slice(0, 4)) ?? undefined)
    ?? okYear(head.match(/(?:©|\(c\)|copyright)[^\d\n]{0,80}((?:19|20)\d{2})/i)?.[1])
    ?? okYear(head.match(/\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+(?:\d{1,2},?\s+)?((?:19|20)\d{2})/i)?.[1])
    ?? okYear((p.pages[0] ?? []).filter((l) => l.top < 0.08 || l.top > 0.92).map((l) => l.text).join(' ').match(/\b((?:19|20)\d{2})\b/)?.[1])
    ?? okYear((x['prism:coverdate'] ?? x['dc:date'])?.slice(0, 4))
    ?? (hasText ? okYear(info.CreationDate?.match(/^D:(\d{4})/)?.[1]) : undefined)

  const body = front.slice(0, 2).join('\n')
  const abs = body.match(/\ba ?b ?s ?t ?r ?a ?c ?t\b\s*[.:—–-]*\s*([\s\S]{80,4000}?)(?=\n\s*(?:(?:ccs concepts|keywords|key words|index terms|acm reference|categories and subject)\b|(?:1|I)\.?\s*\n?\s*introduction\b))/i)?.[1]
  const kw = body.match(/\b(?:keywords|key words|index terms)\b\s*[:.—–-]*\s*([\s\S]{3,400}?)(?=\n\s*\n|\n\s*(?:1|I)\.?\s|\n\s*(?:acm reference|introduction)|\.\s*\n|$)/i)?.[1] ?? x['dc:subject'] ?? info.Keywords ?? ''
  const keywords = [...new Set(kw.split(/[,;·•]|\s[-–]\s/).map((k) => squash(k).replace(/\.$/, '')).filter((k) => k.length > 2 && k.length < 40 && /\p{L}{2}/u.test(k)))].slice(0, 8)
  const publisher = isBook ? text.slice(0, 10).join('\n').match(/\b(Springer|Wiley|CRC Press|Cambridge University Press|Oxford University Press|MIT Press|McGraw[- ]Hill|Elsevier|Morgan Kaufmann|Artech House|O['’]Reilly|No Starch Press|Pearson|Prentice Hall|Addison[- ]Wesley|Packt|Manning|World Scientific|Academic Press|IEEE Press|Apress|Now Publishers)\b/i)?.[1] : undefined
  return {
    title, authors: people.join('; ').includes(',') ? people.join('; ') : people.join(', '), year, venue: x['prism:publicationname'] || publisher || (arxivId ? 'arXiv' : eprint ? 'IACR ePrint' : undefined),
    abstract: abs ? squash(abs.replace(/(\p{Ll})-\n(\p{Ll})/gu, '$1$2')) : undefined, keywords, doi, arxivId, eprint, isbn: isBook ? isbn : undefined, category, pageCount: p.pageCount, hasText,
  }
}

const XMP = ['dc:title', 'dc:creator', 'dc:subject', 'dc:date', 'prism:doi', 'prism:isbn', 'prism:publicationname', 'prism:coverdate', 'pdfx:doi', 'crossmark:doi']

export async function readPdf(blob: Blob, fileName?: string): Promise<PdfInput> {
  const doc = await openPdf(blob)
  try {
    const lines = async (n: number): Promise<Line[]> => {
      const page = await doc.getPage(n)
      const [, y0, , y1] = page.view
      const out: (Line & { y: number; end: number })[] = []
      for (const it of (await page.getTextContent()).items) {
        if (!('str' in it) || !it.str.trim()) continue
        const [a, b, c, d, px, py] = it.transform as number[]
        if (Math.abs(b) > Math.abs(a) * 0.2) continue // sideways text, such as the arXiv stamp, is read below
        const size = Math.hypot(c, d)
        const prev = out[out.length - 1]
        if (prev && Math.abs(prev.y - py) < Math.max(prev.size, size) * 0.5 && px > prev.end - size) {
          // small raised marks belong to the line but not to its size
          prev.text += (px - prev.end > size * 0.15 && !prev.text.endsWith(' ') ? ' ' : '') + it.str
          prev.size = Math.max(prev.size, size); prev.end = px + it.width
        } else out.push({ text: it.str, size, y: py, end: px + it.width, top: (y1 - py) / (y1 - y0) })
      }
      const side = (await page.getTextContent()).items.map((it) => ('str' in it ? it.str : '')).join('').match(/arXiv:\s*\d{4}\.\d{4,5}/i)?.[0]
      const res = out.map(({ text, size, top }) => ({ text: squash(text), size, top }))
      return side && !res.some((l) => l.text.includes(side)) ? [...res, { text: side, size: 1, top: 1 }] : res
    }
    const pages: Line[][] = []
    for (let i = 1; i <= Math.min(doc.numPages, doc.numPages >= 100 ? 14 : 3); i++) pages.push(await lines(i))
    const m = await doc.getMetadata().catch(() => null)
    const xmp: Record<string, string> = {}
    for (const k of XMP) {
      const v = m?.metadata?.get(k) as unknown
      const s = Array.isArray(v) ? v.join('; ') : v
      if (typeof s === 'string' && s.trim()) xmp[k] = s
    }
    return { pages, last: doc.numPages > pages.length ? await lines(doc.numPages) : undefined, info: (m?.info ?? {}) as Record<string, unknown>, xmp, pageCount: doc.numPages, fileName }
  } finally { void doc.loadingTask.destroy() }
}

export interface Described { meta: Meta; missing: string[]; note?: string }

/** Everything we can find out about a PDF. Never throws for a readable PDF: at worst the title is the file name. */
export async function describePdf(blob: Blob, fileName: string, hint?: DocCategory, online = true): Promise<Described> {
  const input = await readPdf(blob, fileName)
  const f = analysePdf(input)
  const text = input.pages.map((ls) => ls.map((l) => l.text).join(' ')).join(' ')
  const category = hint === 'book' ? 'book' : f.category
  const isbn = f.isbn ?? (category === 'book' ? findIsbn(input.pages.flat().map((l) => l.text).join('\n')) : undefined)
  let web: Meta | null = null
  let wrongDoi = false
  if (online) {
    // a found record counts only when its title is printed in the file
    const ok = (m: Meta | null) => (m?.title && (!f.hasText || titleInText(m.title, text) >= 0.75) ? m : null)
    const refs: PaperRef[] = []
    if (f.arxivId) refs.push({ arxivId: f.arxivId })
    if (f.doi && category !== 'book') refs.push({ doi: f.doi })
    if (f.eprint) refs.push({ eprint: f.eprint, url: `https://eprint.iacr.org/${f.eprint}` })
    for (const r of refs) {
      const m = await lookup(r).catch(() => null)
      web = ok(m)
      if (web) break
      if (m && r.doi) wrongDoi = true
    }
    if (!web && isbn) web = ok(await byIsbn(isbn))
    if (!web && f.title) { const m = await byTitle(f.title, category === 'book'); web = m?.title && titleLike(m.title, f.title) >= 0.9 ? m : null }
  }
  const local: Meta = { title: f.title, authors: f.authors || undefined, year: f.year, venue: f.venue, abstract: f.abstract, arxivId: f.arxivId, isbn, sources: ['the PDF'] }
  if (!wrongDoi && category !== 'book') local.doi = f.doi
  const meta: Meta = { ...local, ...Object.fromEntries(Object.entries(web ?? {}).filter(([, v]) => v !== undefined && v !== '')), category: category === 'paper' ? web?.category ?? category : category, tags: f.keywords, pageCount: f.pageCount, sources: [...(web?.sources ?? []), 'the PDF'] }
  const named = !!meta.title
  meta.title ||= fileName.replace(/\.pdf$/i, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim()
  const missing = [!named && 'title', !meta.authors && 'authors', !meta.year && 'year', !meta.venue && (category === 'book' ? 'publisher' : 'venue')].filter((s): s is string => !!s)
  return { meta, missing, note: f.hasText ? undefined : 'This PDF has no readable text, so it is probably a scan. Its details could not be read, and search and the AI cannot read it either.' }
}
