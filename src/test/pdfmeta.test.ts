import { describe, expect, it } from 'vitest'
import { fillGaps } from '../components/PaperIntake'
import { analysePdf, findIsbn, type Line, names, titleInText, toIsbn13 } from '../lib/pdfmeta'
import { titleLike } from '../lib/papers'
import type { LibraryDoc } from '../lib/types'

const page = (...ls: [size: number, text: string][]): Line[] => ls.map(([size, text], i) => ({ size, text, top: 0.1 + i * 0.02 }))
const body: [number, string][] = Array.from({ length: 6 }, (_, i) => [9, `Body text line ${i} about mismatch in ring oscillators.`])

describe('details read from a PDF', () => {
  it('reads title, authors, abstract, keywords and id of a preprint, and ignores a cited DOI', () => {
    const f = analysePdf({ pageCount: 12, info: { Title: 'main.dvi' }, pages: [page(
      [17, 'Reliable Key Generation from Ring Oscillator'], [17, 'PUFs under Drift'], [11, 'Mona El-Sayed1, Jan van der Berg2∗ and Li Wei1'], [9, '1Department of Electronics, Example University'],
      [10, 'Abstract'], [9, 'We study the reliability of ring oscillator PUFs when the supply moves by ten percent and the temperature by one hundred degrees.'], [9, 'Keywords: PUF, ring oscillator, fuzzy extractor'],
      [12, '1 Introduction'], ...body, [9, 'as shown in doi:10.1145/1278480.1278484'], [1, 'arXiv:2403.12345'])] })
    expect(f).toMatchObject({ title: 'Reliable Key Generation from Ring Oscillator PUFs under Drift', authors: 'Mona El-Sayed, Jan van der Berg, Li Wei', year: 2024, arxivId: '2403.12345', category: 'paper', keywords: ['PUF', 'ring oscillator', 'fuzzy extractor'] })
    expect(f.doi).toBeUndefined()
    expect(f.abstract).toMatch(/^We study .* degrees\.$/)
  })
  it('does not take a DOI from the reference list', () => {
    const f = analysePdf({ pageCount: 2, pages: [page([17, 'A Short Note on Probing'], ...body, [10, 'References'], [9, '[1] doi:10.1145/1278480.1278484'])] })
    expect(f.doi).toBeUndefined()
  })
  it('recognises a book, its ISBN, publisher and copyright year', () => {
    const f = analysePdf({ pageCount: 320, info: { Title: 'Untitled', CreationDate: 'D:20260101000000' }, pages: [
      page([30, 'Analog Layout for'], [30, 'Secure Circuits'], [16, 'Farid Mansour'], [14, 'Springer']),
      page([9, 'ISBN 978-1-4614-8079-2    ISBN 978-1-4614-8080-8 (eBook)'], [9, '© Springer Science+Business Media New York 2014']), page([20, 'Contents'], ...body)] })
    expect(f).toMatchObject({ category: 'book', title: 'Analog Layout for Secure Circuits', authors: 'Farid Mansour', isbn: '9781461480792', venue: 'Springer', year: 2014 })
  })
  it('passes over a journal banner that is larger than the title', () => {
    const lines: Line[] = [{ size: 8, top: 0.06, text: 'Contents lists available at ScienceDirect' }, { size: 20, top: 0.1, text: 'Solar Energy Materials & Solar Cells' }, { size: 8, top: 0.14, text: 'journal homepage: www.example.com' }, { size: 13, top: 0.2, text: 'Performance of a tunnel junction' }, { size: 10, top: 0.24, text: 'Yunus Özen a,b,n, Barış Kınacı c' }, ...page(...body).map((l) => ({ ...l, top: l.top + 0.3 }))]
    expect(analysePdf({ pageCount: 5, pages: [lines] })).toMatchObject({ title: 'Performance of a tunnel junction', authors: 'Yunus Özen, Barış Kınacı' })
  })
  it('says so when there is no text', () => { expect(analysePdf({ pageCount: 3, pages: [[]] })).toMatchObject({ hasText: false, title: undefined }) })
  it('checks ISBN digits and converts ISBN-10', () => {
    expect(toIsbn13('0-306-40615-2')).toBe('9780306406157')
    expect(toIsbn13('978-1-4614-8079-3')).toBeUndefined()
    expect(findIsbn('ISBN-13: 978-1-4614-8079-2')).toBe('9781461480792')
  })
  it('keeps people and drops memberships, marks and affiliations', () => {
    expect(names('Anna Becker, Student Member, IEEE, Omar Khaled∗+, and Hana Sato$')).toEqual(['Anna Becker', 'Omar Khaled', 'Hana Sato'])
    expect(names('Example University, Cairo')).toEqual([])
  })
  it('compares titles by words', () => {
    expect(titleLike('Modeling Attacks on PUFs', 'Modeling attacks on PUFs.')).toBe(1)
    expect(titleLike('Modeling Attacks on PUFs', 'Side channel attacks on AES')).toBeLessThan(0.5)
    expect(titleInText('Laser Probing', 'we use laser probing here')).toBe(1)
  })
  it('fills only the empty fields of an existing item', () => {
    const d: LibraryDoc = { id: '1', title: 'Mine', authors: '', category: 'book', tags: [], notes: 'n', status: 'done', chapterLinks: [], createdAt: '', updatedAt: '' }
    expect(fillGaps(d, { title: 'Theirs', authors: 'A B', category: 'paper', tags: ['x'], year: 2020 })).toMatchObject({ title: 'Mine', authors: 'A B', category: 'book', tags: ['x'], year: 2020, notes: 'n', status: 'done' })
  })
})
