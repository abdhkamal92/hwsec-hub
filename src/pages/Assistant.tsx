import { motion } from 'framer-motion'
import { Bot, FileText, History, Loader2, Send, Settings, Sparkles, Trash2, Upload, User, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Answer } from '../components/Answer'
import { PaperIntake } from '../components/PaperIntake'
import { BOOK } from '../content/book'
import { AiError, aiReady, type Attachment, blobToBase64, chat, type ChatMsg, loadAi, onAiStatus, SYSTEM_PROMPT } from '../lib/ai'
import { CHAPTER_PRESETS, chapterContext, COMPARE_PRESET, DISCUSS_PRESET, DOC_PRESETS, docsContext, deleteThread, loadThread, NOTES_PROMPT, type Preset, recentThreads, saveThread, threadKey } from '../lib/aiContext'
import { backend, nowIso, useCollection } from '../lib/store'
import { PAPER_NOTE_FIELDS, type PaperNotes } from '../lib/types'

const SUGGEST = [
  'Explain the difference between confidentiality and privacy with a smart-meter example.',
  'Derive why an arbiter PUF is a linear classifier on Φ(c).',
  'Compare masking and hiding countermeasures in area, power and security order.',
  'Draft a threat model for a PUF-based IoT authentication protocol anchored on a ledger.',
]
const MAX_PDF_MB = 18 // inline document limit for a single request (provider limits are ~20 MB)

export default function AssistantPage() {
  const [params, setParams] = useSearchParams()
  const docs = useCollection('docs')
  const [chapterN, setChapterN] = useState<number | null>(params.get('chapter') ? Number(params.get('chapter')) : null)
  const [docIds, setDocIds] = useState<string[]>(() => (params.get('docs') ?? params.get('doc') ?? '').split(',').filter(Boolean))
  const [msgs, setMsgs] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [aiStatus, setAiStatus] = useState('')
  const [intake, setIntake] = useState(false)
  const collections = useCollection('collections')
  const [loadedKey, setLoadedKey] = useState('')
  const [withPdf, setWithPdf] = useState(false)
  const [lastPages, setLastPages] = useState<Record<string, number[]>>({})
  const [history, setHistory] = useState<{ key: string; title: string; at: string }[] | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const ctxDocs = useMemo(() => docIds.map((id) => docs.items.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => !!d), [docIds, docs.items])
  const key = threadKey({ docIds, chapter: chapterN })
  const title = ctxDocs.length > 1 ? `Compare: ${ctxDocs.map((d) => d.title.slice(0, 30)).join(' / ')}` : ctxDocs[0]?.title ?? (chapterN ? `Chapter ${chapterN}` : 'General')

  useEffect(() => { onAiStatus(setAiStatus); return () => onAiStatus(undefined) }, [])
  // each context (paper, comparison, chapter, general) keeps its own conversation
  useEffect(() => { let live = true; loadThread(key).then((t) => { if (live) { setMsgs(t?.msgs ?? []); setLoadedKey(key) } }); return () => { live = false } }, [key])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])
  // ?preset=compare from the library selection, ?preset=discuss from Home (an earlier discussion is continued, not restarted)
  const autoRan = useRef(false)
  useEffect(() => {
    const preset = params.get('preset') === 'compare' ? COMPARE_PRESET : params.get('preset') === 'discuss' ? DISCUSS_PRESET : null
    if (autoRan.current || docs.loading || loadedKey !== key || !preset || ctxDocs.length < (preset === COMPARE_PRESET ? 2 : 1) || !aiReady()) return
    autoRan.current = true
    setParams({ docs: docIds.join(',') }, { replace: true })
    if (preset === COMPARE_PRESET || !msgs.length) void send(preset.prompt)
  }, [docs.loading, ctxDocs.length, loadedKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const s = loadAi()
  const send = async (text = input, preset?: Preset) => {
    if (!text.trim() || busy) return
    const notesMode = preset?.id === 'notes'
    const question = notesMode ? NOTES_PROMPT : text
    setErr(null); setBusy(true)
    const shown: ChatMsg = { role: 'user', content: notesMode ? 'Draft my structured reading notes for this paper.' : text }
    const next: ChatMsg[] = [...msgs, shown]
    setMsgs(next); setInput('')
    try {
      let system = SYSTEM_PROMPT
      if (chapterN) system += '\n\n' + chapterContext(BOOK.chapters.find((x) => x.num === chapterN)!)
      let attachment: Attachment | undefined
      if (ctxDocs.length) {
        const c = await docsContext(ctxDocs, question)
        setLastPages(c.pages)
        system += `\n\n${ctxDocs.length > 1 ? `${ctxDocs.length} papers are provided; refer to them as paper 1, paper 2… in the order given and cite as (paper N, p. M).` : 'One paper is provided; cite pages as (p. N).'}\n${c.text}`
        if (withPdf && ctxDocs.length === 1 && ctxDocs[0].filePath) {
          const blob = await backend().getFileBlob(ctxDocs[0].filePath)
          if (blob && blob.size < MAX_PDF_MB * 1e6) attachment = { mime: 'application/pdf', base64: await blobToBase64(blob), name: ctxDocs[0].fileName ?? 'paper.pdf' }
        }
      }
      const reply = await chat(notesMode ? [...msgs, { role: 'user', content: question }] : next, { system, attachment })
      let content = reply
      if (notesMode && ctxDocs[0]) {
        const json = reply.match(/\{[\s\S]*\}/)?.[0]
        try {
          const parsed = JSON.parse(json ?? '') as Partial<PaperNotes>
          const d = ctxDocs[0]
          const cur = d.structured ?? { problem: '', method: '', results: '', limitations: '', idea: '' }
          const merged = Object.fromEntries(PAPER_NOTE_FIELDS.map((f) => [f.key, cur[f.key]?.trim() ? cur[f.key] : String(parsed[f.key] ?? '')])) as unknown as PaperNotes
          await docs.upsert({ ...d, structured: merged, updatedAt: nowIso() })
          content = `Saved to the paper's reading notes (empty fields only; yours were kept):\n\n${PAPER_NOTE_FIELDS.map((f) => `**${f.label}.** ${merged[f.key]}`).join('\n\n')}`
        } catch { content = reply }
      }
      const all: ChatMsg[] = [...next, { role: 'assistant', content }]
      setMsgs(all)
      await saveThread({ key, title, msgs: all, at: nowIso() })
    } catch (e) {
      setErr(e instanceof AiError ? e.message : String((e as Error).message))
    } finally { setBusy(false) }
  }
  const presets: Preset[] = ctxDocs.length > 1 ? [COMPARE_PRESET] : ctxDocs.length === 1 ? DOC_PRESETS : chapterN ? CHAPTER_PRESETS : []

  return (
    <div className="flex h-[calc(100dvh-11rem)] flex-col gap-3 md:h-[calc(100dvh-5rem)]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><div className="eyebrow">AI study & research assistant</div><h1 className="h1 mt-1">Ask about hardware security or your papers</h1></div>
        <div className="flex items-center gap-2 text-xs text-ink-400"><span className={`h-2 w-2 rounded-full ${aiReady() ? 'bg-emerald-400' : 'bg-rose-400'}`} />{aiReady() ? `${s.provider === 'gemini' ? s.geminiModel : s.provider === 'claude' ? s.claudeModel : 'proxy'}` : 'not configured'}<Link to="/settings" className="btn-ghost px-2 py-1" aria-label="AI settings"><Settings size={14} /></Link></div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select className="input w-auto max-w-full" value={chapterN ?? ''} onChange={(e) => setChapterN(e.target.value ? Number(e.target.value) : null)} aria-label="Chapter context">
          <option value="">No book chapter</option>
          {BOOK.chapters.map((c) => <option key={c.num} value={c.num}>Ch {c.num} {c.title.slice(0, 36)}</option>)}
        </select>
        <select className="input w-auto max-w-xs" value="" onChange={(e) => e.target.value && setDocIds([...new Set([...docIds, e.target.value])].slice(0, 5))} aria-label="Add a paper">
          <option value="">{docIds.length ? '+ add paper to compare' : '+ attach a paper'}</option>
          {docs.items.filter((d) => !docIds.includes(d.id)).map((d) => <option key={d.id} value={d.id}>📄 {d.title.slice(0, 60)}</option>)}
        </select>
        <button className="btn-ghost px-2.5" onClick={() => setIntake(true)}><Upload size={15} /> Upload PDF</button>
        <button className="btn-ghost px-2.5" onClick={async () => setHistory(history ? null : await recentThreads())}><History size={15} /> Chats</button>
        {msgs.length > 0 && <button className="btn-ghost px-2.5" onClick={async () => { setMsgs([]); await deleteThread(key) }}><Trash2 size={15} /> Clear</button>}
      </div>
      {ctxDocs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {ctxDocs.map((d, i) => (
            <span key={d.id} className="chip max-w-full"><FileText size={11} /> <span className="truncate">{ctxDocs.length > 1 ? `${i + 1}. ` : ''}{d.title.slice(0, 50)}</span>{lastPages[d.id] && <span className="text-ink-500">· pp. {lastPages[d.id].slice(0, 6).join(', ')}{lastPages[d.id].length > 6 ? '…' : ''}</span>}<button onClick={() => setDocIds(docIds.filter((x) => x !== d.id))} aria-label="Remove"><X size={11} /></button></span>
          ))}
          {ctxDocs.length === 1 && ctxDocs[0].filePath && <label className="flex items-center gap-1 text-ink-400"><input type="checkbox" checked={withPdf} onChange={(e) => setWithPdf(e.target.checked)} /> also send the PDF file (figures; ≤18 MB)</label>}
        </div>
      )}
      {history && (
        <div className="card max-h-60 overflow-auto p-2">
          {history.length === 0 && <div className="p-2 text-sm text-ink-400">No saved chats yet.</div>}
          {history.map((h) => (
            <button key={h.key} className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-sm hover:bg-white/[.05]" onClick={() => {
              setHistory(null)
              if (h.key.startsWith('doc:')) { setDocIds([h.key.slice(4)]); setChapterN(null) } else if (h.key.startsWith('docs:')) { setDocIds(h.key.slice(5).split(',')); setChapterN(null) } else if (h.key.startsWith('ch:')) { setChapterN(Number(h.key.slice(3))); setDocIds([]) } else { setDocIds([]); setChapterN(null) }
            }}>{h.title} <span className="text-xs text-ink-500">· {h.at.slice(0, 10)}</span></button>
          ))}
        </div>
      )}
      {!aiReady() && <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-sm">Add a free Gemini API key (or a Claude key) in <Link to="/settings" className="font-semibold text-amber-200 underline">Settings</Link> to enable the assistant. Keys stay on this device.</div>}
      <div className="card min-h-0 flex-1 space-y-4 overflow-auto p-4">
        {msgs.length === 0 && (
          <div className="grid h-full place-items-center">
            <div className="max-w-xl text-center">
              <Bot size={36} className="mx-auto text-indigo-300" />
              <p className="mt-2 text-ink-300">{ctxDocs.length ? 'Ask anything about the attached paper(s); answers cite pages you can tap.' : 'Attach a paper or pick a book chapter for grounded answers, or start with one of these:'}</p>
              {!ctxDocs.length && !chapterN && <div className="mt-4 grid gap-2">{SUGGEST.map((q) => <button key={q} onClick={() => send(q)} disabled={!aiReady()} className="rounded-xl border border-white/[.07] p-3 text-left text-sm hover:bg-white/[.04]">{q}</button>)}</div>}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${m.role === 'user' ? 'bg-indigo-500/30' : 'bg-teal-500/20'}`}>{m.role === 'user' ? <User size={16} /> : <Bot size={16} />}</div>
            <div className={`min-w-0 max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'whitespace-pre-wrap bg-indigo-500/15' : 'bg-white/[.04]'}`}>{m.role === 'user' ? m.content : <Answer text={m.content} docIds={docIds} chapter={chapterN} />}</div>
          </motion.div>
        ))}
        {busy && <div className="flex items-center gap-2 text-sm text-ink-400"><Loader2 size={14} className="animate-spin" /> {aiStatus || (ctxDocs.length ? 'Reading the relevant pages…' : 'Thinking…')}</div>}
        {err && <div className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-200">{err}</div>}
        <div ref={end} />
      </div>
      {presets.length > 0 && (
        <div className="-mb-1 flex gap-1.5 overflow-x-auto pb-1">
          {presets.map((p) => <button key={p.id} className="chip shrink-0" disabled={busy || !aiReady()} onClick={() => send(p.prompt === '__NOTES__' ? 'notes' : p.prompt, p)}><Sparkles size={11} /> {p.label}</button>)}
        </div>
      )}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void send() }}>
        <textarea className="input min-h-[46px] flex-1 resize-none" rows={1} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }} placeholder="Ask anything… (Shift+Enter for a new line)" disabled={!aiReady()} />
        <button className="btn-primary" disabled={busy || !input.trim() || !aiReady()} aria-label="Send"><Send size={16} /></button>
      </form>
      <PaperIntake open={intake} onClose={() => setIntake(false)} docs={docs.items} collections={collections.items} upsert={docs.upsert} onAdded={(d) => setDocIds((ids) => [...new Set([...ids, d.id])].slice(0, 5))} />
    </div>
  )
}
