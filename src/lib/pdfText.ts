import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

/**
 * Text of a window of pages around `center`, tagged with page numbers, for PDFs too large to attach whole
 * (books). Stops once `maxChars` is reached, growing outward from the centre page.
 */
export async function pdfWindowText(blob: Blob, center: number, maxChars = 120000): Promise<{ text: string; from: number; to: number; pages: number }> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise
  try {
    const n = doc.numPages
    const c = Math.min(Math.max(1, center), n)
    const got = new Map<number, string>()
    let total = 0, lo = c, hi = c - 1
    while (total < maxChars && (lo > 1 || hi < n)) {
      for (const p of [hi + 1, lo - 1]) {
        if (p < 1 || p > n || got.has(p) || total >= maxChars) continue
        const tc = await (await doc.getPage(p)).getTextContent()
        const t = tc.items.map((it) => ('str' in it ? it.str + (it.hasEOL ? '\n' : ' ') : '')).join('').replace(/[ \t]+/g, ' ').trim()
        got.set(p, t); total += t.length
        if (p > hi) hi = p; if (p < lo) lo = p
      }
      if (lo <= 1 && hi >= n) break
    }
    if (!got.has(c)) { lo = c; hi = c }
    const from = Math.min(...got.keys()), to = Math.max(...got.keys())
    const text = [...got.entries()].sort((a, b) => a[0] - b[0]).map(([p, t]) => `[page ${p}]\n${t}`).join('\n\n')
    return { text, from, to, pages: n }
  } finally { void doc.loadingTask.destroy() }
}
