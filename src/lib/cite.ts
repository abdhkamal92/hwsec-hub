import type { LibraryDoc } from './types'

/** Authors are stored as "First Last, First Last" (Crossref) or "Last, First; Last, First" (DataCite). */
const authorsList = (a: string) => (a.includes(';') ? a.split(';') : a.split(/,| and /)).map((x) => x.trim()).filter(Boolean)
/** "Ada Lovelace" → "Lovelace, Ada" (already "Lovelace, A." stays). */
const lastFirst = (n: string) => (n.includes(',') ? n : (() => { const p = n.split(/\s+/); return p.length > 1 ? `${p[p.length - 1]}, ${p.slice(0, -1).join(' ')}` : n })())
const esc = (s: string) => s.replace(/([&%$#_{}])/g, '\\$1')

const used = new Map<string, number>()
function citeKey(d: LibraryDoc) {
  const first = authorsList(d.authors)[0] ?? 'anon'
  const last = (lastFirst(first).split(',')[0] || 'anon').normalize('NFKD').replace(/[^A-Za-z]/g, '').toLowerCase() || 'anon'
  const word = (d.title.toLowerCase().match(/[a-z]{4,}/g) ?? ['paper']).find((w) => !['with', 'from', 'that', 'this', 'towards', 'using'].includes(w)) ?? 'paper'
  const base = `${last}${d.year ?? ''}${word}`
  const n = used.get(base) ?? 0
  used.set(base, n + 1)
  return n ? `${base}${String.fromCharCode(96 + n)}` : base
}

const bibType = (d: LibraryDoc) => {
  if (d.arxivId && !d.venue?.match(/conf|proc|symp|workshop|journal|trans/i)) return 'misc'
  if (d.category === 'thesis') return 'phdthesis'
  if (d.category === 'book') return 'book'
  if (d.category === 'standard') return 'techreport'
  if (/conf|proc|symp|workshop|CHES|HOST|DAC|DATE|CCS|USENIX|S&P|NDSS|ICCAD/i.test(d.venue ?? '')) return 'inproceedings'
  return d.venue ? 'article' : 'misc'
}

export function toBibtex(docs: LibraryDoc[]) {
  used.clear()
  return docs.map((d) => {
    const t = bibType(d)
    const f: [string, string | number | undefined][] = [
      ['title', `{${esc(d.title)}}`],
      ['author', authorsList(d.authors).map(lastFirst).map(esc).join(' and ') || undefined],
      ['year', d.year],
      [t === 'inproceedings' ? 'booktitle' : t === 'article' ? 'journal' : t === 'phdthesis' ? 'school' : t === 'book' ? 'publisher' : 'howpublished', d.venue ? esc(d.venue) : undefined],
      ['doi', d.doi], ['isbn', d.isbn],
      ['eprint', d.arxivId], ['archivePrefix', d.arxivId ? 'arXiv' : undefined],
      ['url', d.url],
      ['keywords', d.tags.length ? d.tags.map(esc).join(', ') : undefined],
      ['abstract', d.abstract ? esc(d.abstract) : undefined],
    ]
    return `@${t}{${citeKey(d)},\n${f.filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `  ${k} = {${v}}`).join(',\n')}\n}`
  }).join('\n\n') + '\n'
}

export function toRis(docs: LibraryDoc[]) {
  const ty = (d: LibraryDoc) => ({ inproceedings: 'CPAPER', article: 'JOUR', phdthesis: 'THES', book: 'BOOK', techreport: 'RPRT', misc: d.arxivId ? 'PREPRINT' : 'GEN' } as Record<string, string>)[bibType(d)]
  return docs.map((d) => [
    `TY  - ${ty(d)}`, `TI  - ${d.title}`,
    ...authorsList(d.authors).map((a) => `AU  - ${lastFirst(a)}`),
    d.year && `PY  - ${d.year}`, d.venue && `${d.category === 'book' ? 'PB' : 'T2'}  - ${d.venue}`, d.isbn && `SN  - ${d.isbn}`, d.doi && `DO  - ${d.doi}`, d.url && `UR  - ${d.url}`,
    d.abstract && `AB  - ${d.abstract}`, ...d.tags.map((t) => `KW  - ${t}`), d.notes && `N1  - ${d.notes.replace(/\n/g, ' ')}`, 'ER  - ',
  ].filter(Boolean).join('\r\n')).join('\r\n\r\n') + '\r\n'
}
