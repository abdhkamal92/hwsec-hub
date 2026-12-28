/** Splits right-to-left text into Arabic parts and left-to-right runs (English terms, numbers, formulas). Without this the
 *  browser reorders a formula such as "8 × 256 = 2048" inside an Arabic sentence and shows it backwards. */
export interface BidiPart { text: string; ltr: boolean }
const RUN = /[^\u0600-\u06ff]+/g, PAIRS: Record<string, string> = { ')': '(', ']': '[', '}': '{' }

/** Drops spaces and sentence punctuation at both ends, and brackets or quotes whose partner is outside the run. */
function core(s: string): [number, number] {
  let a = 0, b = s.length
  for (let changed = true; changed;) {
    changed = false
    while (a < b && /[\s.,:;!?]/.test(s[a])) { a++; changed = true }
    while (a < b && /[\s.,:;!?]/.test(s[b - 1])) { b--; changed = true }
    const open: number[] = [], lone: number[] = []
    for (let i = a; i < b; i++) {
      if ('([{'.includes(s[i])) open.push(i)
      else if (PAIRS[s[i]]) { if (open.length && s[open.at(-1)!] === PAIRS[s[i]]) open.pop(); else lone.push(i) }
    }
    lone.push(...open)
    if ((s.slice(a, b).match(/"/g) ?? []).length % 2) { if (s[a] === '"') lone.push(a); else if (s[b - 1] === '"') lone.push(b - 1) }
    if (a < b && lone.includes(a)) { a++; changed = true }
    if (a < b && lone.includes(b - 1)) { b--; changed = true }
  }
  return [a, b]
}

export function bidiParts(text: string): BidiPart[] {
  const out: BidiPart[] = []
  let last = 0
  for (const m of text.matchAll(RUN)) {
    const [a, b] = core(m[0])
    if (!/[\p{L}\p{N}]/u.test(m[0].slice(a, b))) continue
    const from = m.index + a
    if (from > last) out.push({ text: text.slice(last, from), ltr: false })
    out.push({ text: m[0].slice(a, b), ltr: true })
    last = m.index + b
  }
  if (last < text.length) out.push({ text: text.slice(last), ltr: false })
  return out
}
