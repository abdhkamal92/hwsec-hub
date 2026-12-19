/**
 * Paints saved highlights onto rendered text with the CSS Custom Highlight API (no DOM changes, so it
 * works on React-managed book text and on pdf.js text layers alike). Matching ignores whitespace
 * differences, because a selection's text and the rendered text break lines differently.
 */
export const HL_COLORS = ['#f59e0b', '#22c55e', '#3b82f6', '#ec4899'] as const
type HighlightCtor = new (...r: Range[]) => unknown
const api = () => (typeof CSS !== 'undefined' && 'highlights' in CSS ? (CSS as unknown as { highlights: Map<string, unknown> }).highlights : null)
const Ctor = () => (globalThis as unknown as { Highlight?: HighlightCtor }).Highlight

const registry = new Map<string, Map<string, Range[]>>() // scope -> colour -> ranges

function rangesFor(root: Node, needle: string): Range[] {
  const nodes: Text[] = []
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (w.nextNode()) nodes.push(w.currentNode as Text)
  // flatten without whitespace, remembering where every kept character came from
  let flat = ''
  const map: [number, number][] = []
  nodes.forEach((n, ni) => { const t = n.data; for (let i = 0; i < t.length; i++) if (!/\s/.test(t[i])) { flat += t[i].toLowerCase(); map.push([ni, i]) } })
  const nd = needle.replace(/\s+/g, '').toLowerCase()
  if (nd.length < 3) return []
  const out: Range[] = []
  let at = flat.indexOf(nd)
  while (at >= 0 && out.length < 5) {
    const [sn, so] = map[at], [en, eo] = map[at + nd.length - 1]
    const r = document.createRange()
    r.setStart(nodes[sn], so); r.setEnd(nodes[en], eo + 1)
    out.push(r)
    at = flat.indexOf(nd, at + nd.length)
  }
  return out
}

/** Replace the highlights of one scope (e.g. "book" or "pdf-<page>") and repaint. */
export function paintHighlights(scope: string, root: Node | null, items: { text: string; color: string }[]) {
  const hl = api(), H = Ctor()
  if (!hl || !H) return
  const byColor = new Map<string, Range[]>()
  if (root) for (const it of items) { const rs = rangesFor(root, it.text); if (rs.length) byColor.set(it.color, [...(byColor.get(it.color) ?? []), ...rs]) }
  registry.set(scope, byColor)
  HL_COLORS.forEach((c, i) => {
    const all = [...registry.values()].flatMap((m) => m.get(c) ?? [])
    hl.set(`hwsec-hl-${i}`, new H(...all))
  })
}
export function clearScope(scope: string) { registry.delete(scope); paintHighlights('__noop', null, []) }
