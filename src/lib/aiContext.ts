/**
 * Builds what the AI sees for a question: the relevant pages of one or more library PDFs (retrieved
 * from the full-text index, tagged with page numbers so answers can cite them), a book chapter, and the
 * user's own notes. Also stores one conversation per context (paper, comparison, chapter, general).
 */
import { createStore, del, get, set } from 'idb-keyval'
import { chapterText, type Chapter } from '../content/book'
import type { ChatMsg } from './ai'
import { getDocText, indexDoc, selectPages } from './fulltext'
import type { LibraryDoc } from './types'

const TOTAL_BUDGET = 110_000 // characters of document text per request (well inside Gemini Flash's context)

export async function docsContext(docs: LibraryDoc[], question: string): Promise<{ text: string; pages: Record<string, number[]> }> {
  const per = Math.floor(TOTAL_BUDGET / Math.max(1, docs.length))
  const parts: string[] = []
  const pages: Record<string, number[]> = {}
  for (const [i, d] of docs.entries()) {
    const head = `Title: ${d.title}\nAuthors: ${d.authors}${d.year ? `\nYear: ${d.year}` : ''}${d.venue ? `\nVenue: ${d.venue}` : ''}${d.doi ? `\nDOI: ${d.doi}` : ''}`
    const notes = [d.structured && Object.entries(d.structured).filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${v}`).join('\n'), d.notes].filter(Boolean).join('\n')
    let body = d.abstract ? `Abstract: ${d.abstract}` : '(no full text available: answer from metadata and say so)'
    let t = await getDocText(d.id)
    if (!t && d.filePath) t = await indexDoc(d).catch(() => null)
    if (t?.pages.length) {
      const sel = selectPages(t.pages, question, per)
      pages[d.id] = sel.map((p) => p.page)
      body = `The paper has ${t.pages.length} pages; these were selected as most relevant to the question:\n` + sel.map((p) => `[page ${p.page}]\n${p.text}`).join('\n\n')
    }
    parts.push(`<document index="${i + 1}" id="${d.id}">\n${head}${notes ? `\nUser's notes:\n${notes}` : ''}\n${body}\n</document>`)
  }
  return { text: parts.join('\n\n'), pages }
}

export function chapterContext(c: Chapter) {
  return `The user is studying this chapter of their own book "Hardware Security: Zero to Hero". Cite sections as (§x.y).\n<chapter number="${c.num}" title="${c.title}">\n${chapterText(c).slice(0, 90_000)}\n</chapter>`
}

/* ---- one saved conversation per context ---- */
const db = createStore('hwsec-chats', 'threads')
export interface Thread { key: string; title: string; msgs: ChatMsg[]; at: string }
export const threadKey = (o: { docIds?: string[]; chapter?: number | null }) =>
  o.docIds?.length ? (o.docIds.length === 1 ? `doc:${o.docIds[0]}` : `docs:${[...o.docIds].sort().join(',')}`) : o.chapter ? `ch:${o.chapter}` : 'general'
export async function loadThread(key: string): Promise<Thread | null> { return ((await get(key, db)) as Thread | undefined) ?? null }
export async function saveThread(t: Thread) {
  await set(t.key, { ...t, msgs: t.msgs.slice(-60) }, db)
  const idx = ((await get('__index', db)) as { key: string; title: string; at: string }[] | undefined) ?? []
  await set('__index', [{ key: t.key, title: t.title, at: t.at }, ...idx.filter((x) => x.key !== t.key)].slice(0, 40), db)
}
export async function deleteThread(key: string) {
  await del(key, db)
  const idx = ((await get('__index', db)) as { key: string; title: string; at: string }[] | undefined) ?? []
  await set('__index', idx.filter((x) => x.key !== key), db)
}
export async function recentThreads() { return ((await get('__index', db)) as { key: string; title: string; at: string }[] | undefined) ?? [] }

/* ---- preset prompts ---- */
export interface Preset { id: string; label: string; prompt: string }
export const DISCUSS_PRESET: Preset = { id: 'discuss', label: 'Discuss it with me', prompt: 'Let us discuss this paper like a supervisor and a PhD student. Ask me one question at a time, starting with the problem and the threat model, then the method, the evidence and the limits, and finally how it could serve my own research. Wait for my answer, say plainly what is right, wrong or missing in it and cite the page, then ask the next question. Start now with the first question only.' }
export const DOC_PRESETS: Preset[] = [
  DISCUSS_PRESET,
  { id: 'summary', label: 'Summarise', prompt: 'Summarise this paper for a hardware-security PhD researcher: problem, threat model, method, key results (with numbers), and what is genuinely new. Cite pages.' },
  { id: 'novelty', label: 'Extract novelty', prompt: 'What exactly is novel here compared with prior work the paper cites? List each claimed contribution, the evidence for it (cite pages), and whether the evidence is convincing.' },
  { id: 'critique', label: 'Critique method', prompt: 'Critique the methodology as a demanding reviewer at CHES/HOST would: threat-model gaps, unrealistic assumptions, missing baselines, statistical weaknesses, reproducibility. Cite pages. End with the 3 questions you would ask the authors.' },
  { id: 'threat', label: 'Threat model', prompt: 'Write out the threat model this paper assumes (attacker capabilities, access, goals, trusted components) and list attacks it does not cover. Cite pages.' },
  { id: 'equations', label: 'Explain equations', prompt: 'Walk through the key equations: define every symbol, explain each step and its physical/security meaning. Cite pages.' },
  { id: 'notes', label: 'Draft my notes', prompt: '__NOTES__' },
]
export const COMPARE_PRESET: Preset = { id: 'compare', label: 'Compare papers', prompt: 'Compare these papers in a table (one row per paper): problem, threat model, primitive/technique (e.g. PUF type), evaluation platform, key metrics with numbers, overhead, limitations. Then give a short verdict on which ideas combine well for a PUF-based IoT authentication PhD. Cite as (paper N, p. M).' }
export const CHAPTER_PRESETS: Preset[] = [
  { id: 'explain', label: 'Key ideas', prompt: 'Explain the key ideas of this chapter in order, with the one equation or mechanism behind each. Cite sections.' },
  { id: 'quiz', label: 'Quiz me', prompt: 'Ask me 5 exam-style questions on this chapter, one at a time. Wait for my answer before giving feedback and the next question.' },
  { id: 'research', label: 'Link to my PhD', prompt: 'How does this chapter connect to PUF-based authentication and blockchain-IoT research? Suggest 3 concrete research questions. Cite sections.' },
]
export const NOTES_PROMPT = 'Fill in structured reading notes for this paper. Answer with JSON only, no prose, with string fields "problem", "method", "results", "limitations", "idea". Keep each to 2-4 sentences, include key numbers, cite pages like (p. N). For "idea", suggest how it could connect to PUF-based IoT authentication research.'
