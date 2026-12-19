import { describe, expect, it } from 'vitest'
import { toBibtex, toRis } from '../lib/cite'
import { selectPages } from '../lib/fulltext'
import { findDuplicate, normDoi, parseRef } from '../lib/papers'
import { buildProfile, score } from '../lib/relevance'
import type { LibraryDoc, NewsItem } from '../lib/types'

const doc = (p: Partial<LibraryDoc>): LibraryDoc => ({ id: Math.random().toString(36), title: 'T', authors: '', category: 'paper', tags: [], notes: '', status: 'to-read', chapterLinks: [], createdAt: '', updatedAt: '', ...p })

describe('paper identifiers', () => {
  it('finds arXiv ids in links, prefixes and DOIs', () => {
    expect(parseRef('see https://arxiv.org/abs/2401.01234v2 for details')).toEqual({ arxivId: '2401.01234' })
    expect(parseRef('arXiv: 2312.11111')).toEqual({ arxivId: '2312.11111' })
    expect(parseRef('https://doi.org/10.48550/arXiv.2401.01234')).toEqual({ arxivId: '2401.01234', doi: '10.48550/arxiv.2401.01234' })
  })
  it('normalises DOIs and strips trailing punctuation', () => {
    expect(parseRef('Published as doi:10.1109/TIFS.2023.123456.')).toEqual({ doi: '10.1109/tifs.2023.123456' })
    expect(normDoi('https://dx.doi.org/10.1145/3576915.3623100')).toBe('10.1145/3576915.3623100')
  })
  it('recognises IACR ePrint and plain links', () => {
    expect(parseRef('https://eprint.iacr.org/2024/1234')).toEqual({ eprint: '2024/1234', url: 'https://eprint.iacr.org/2024/1234' })
    expect(parseRef('read https://example.org/paper.html, thanks')?.url).toBe('https://example.org/paper.html')
    expect(parseRef('no identifier here')).toBeNull()
  })
  it('detects duplicates by DOI, arXiv id or title', () => {
    const lib = [doc({ id: 'a', doi: '10.1/x' }), doc({ id: 'b', arxivId: '2401.00001' }), doc({ id: 'c', title: 'Modeling Attacks on Physical Unclonable Functions' })]
    expect(findDuplicate(lib, { doi: '10.1/X' })?.id).toBe('a')
    expect(findDuplicate(lib, { arxivId: '2401.00001' })?.id).toBe('b')
    expect(findDuplicate(lib, { title: 'Modeling attacks on physical unclonable functions.' })?.id).toBe('c')
    expect(findDuplicate(lib, { title: 'Something else entirely, long enough' })).toBeUndefined()
  })
})

describe('citation export', () => {
  const d = doc({ title: 'Modeling Attacks on PUFs', authors: 'Ulrich Rührmair, Frank Sehnke', year: 2010, venue: 'ACM CCS', doi: '10.1145/1866307.1866335', tags: ['PUF'] })
  it('writes BibTeX with a stable key and inproceedings for conferences', () => {
    const b = toBibtex([d, { ...d, id: 'z' }])
    expect(b).toContain('@inproceedings{ruhrmair2010modeling,')
    expect(b).toContain('@inproceedings{ruhrmair2010modelinga,')
    expect(b).toContain('author = {Rührmair, Ulrich and Sehnke, Frank}')
    expect(b).toContain('doi = {10.1145/1866307.1866335}')
  })
  it('writes RIS records', () => {
    const r = toRis([d])
    expect(r).toMatch(/^TY {2}- CPAPER/)
    expect(r).toContain('AU  - Sehnke, Frank')
    expect(r.trim().endsWith('ER  -')).toBe(true)
  })
})

describe('retrieval', () => {
  it('keeps page 1 and the pages that match the question, within budget', () => {
    const pages = ['Title and abstract about PUFs', 'related work', 'the arbiter PUF modelling attack with logistic regression', 'acknowledgements', 'logistic regression accuracy 99%']
    const sel = selectPages(pages, 'logistic regression attack', 120)
    expect(sel.map((p) => p.page)).toEqual([1, 3, 5])
  })
})

describe('news relevance', () => {
  it('ranks items that match the research profile and explains why', () => {
    const p = buildProfile(['PUF', 'IoT authentication'], [doc({ tags: ['side-channel'], status: 'reading', title: 'Arbiter PUF modelling' })], [], [])
    const n = (title: string): NewsItem => ({ id: title, source: 'x', sourceKind: 'arxiv', title, url: '', summary: '', published: new Date().toISOString(), tags: [] })
    const a = score(n('A new PUF for IoT authentication'), p), b = score(n('Compiler optimisations for GPUs'), p)
    expect(a.score).toBeGreaterThan(b.score)
    expect(a.why).toContain('puf')
    expect(b.score).toBe(0)
  })
})
