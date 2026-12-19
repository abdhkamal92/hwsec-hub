import { motion } from 'framer-motion'
import { Bot, FileText, Send, Settings, Trash2, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BOOK, chapterText } from '../content/book'
import { aiReady, type Attachment, blobToBase64, chat, type ChatMsg, loadAi, SYSTEM_PROMPT } from '../lib/ai'
import { backend, useCollection } from '../lib/store'
import { getDocPos } from '../lib/readingPos'

const SUGGEST = [
  'Explain the difference between confidentiality and privacy with a smart-meter example.',
  'Derive why an arbiter PUF is a linear classifier on Φ(c).',
  'Compare masking and hiding countermeasures in area, power and security order.',
  'Draft a threat model for a PUF-based IoT authentication protocol anchored on a ledger.',
]
const MAX_PDF_MB = 18 // inline document limit for a single request (provider limits are ~20 MB)

export default function AssistantPage() {
  const [params] = useSearchParams()
  const docs = useCollection('docs')
  const [chapterN, setChapterN] = useState<number | null>(params.get('chapter') ? Number(params.get('chapter')) : null)
  const [docId, setDocId] = useState<string | null>(params.get('doc'))
  const [msgs, setMsgs] = useState<ChatMsg[]>(() => JSON.parse(localStorage.getItem('hwsec.chat') ?? '[]'))
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { localStorage.setItem('hwsec.chat', JSON.stringify(msgs.slice(-40))); end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])
  const doc = docs.items.find((d) => d.id === docId)
  const s = loadAi()
  const send = async (text = input) => {
    if (!text.trim() || busy) return
    setErr(null); setBusy(true)
    const next: ChatMsg[] = [...msgs, { role: 'user', content: text }]
    setMsgs(next); setInput('')
    try {
      let system = SYSTEM_PROMPT
      if (chapterN) {
        const c = BOOK.chapters.find((x) => x.num === chapterN)!
        system += `\n\nThe user is studying this chapter of their own book "Hardware Security: Zero to Hero". Ground answers in it and cite section numbers (§x.y).\n<chapter>\n${chapterText(c).slice(0, 90000)}\n</chapter>`
      }
      let attachment: Attachment | undefined
      if (doc) {
        system += `\n\nAttached document: "${doc.title}" by ${doc.authors}. User notes: ${doc.notes}`
        if (doc.filePath) {
          const blob = await backend().getFileBlob(doc.filePath)
          if (blob && blob.size < MAX_PDF_MB * 1e6) attachment = { mime: 'application/pdf', base64: await blobToBase64(blob), name: doc.fileName ?? 'paper.pdf' }
          else if (blob) {
            // Large PDFs (books): send the text around where the user is reading, with page tags.
            const { pdfWindowText } = await import('../lib/pdfText')
            const w = await pdfWindowText(blob, getDocPos(doc.id)?.page ?? 1)
            system += `\nThe PDF is ${(blob.size / 1e6).toFixed(0)} MB, too large to attach whole. Below is its text for pages ${w.from}–${w.to} of ${w.pages}, around where the user is reading. Cite page numbers; if the answer needs other pages, say so.\n<document>\n${w.text}\n</document>`
          }
        }
      }
      const reply = await chat(next, { system, attachment })
      setMsgs([...next, { role: 'assistant', content: reply }])
    } catch (e) {
      setErr(String((e as Error).message))
    } finally { setBusy(false) }
  }
  return (
    <div className="flex h-[calc(100vh-11rem)] flex-col gap-3 md:h-[calc(100vh-5rem)]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><div className="eyebrow">AI study & research assistant</div><h1 className="h1 mt-1">Ask about the book or your papers</h1></div>
        <div className="flex items-center gap-2 text-xs text-ink-400"><span className={`h-2 w-2 rounded-full ${aiReady() ? 'bg-emerald-400' : 'bg-rose-400'}`} />{aiReady() ? `${s.provider === 'gemini' ? s.geminiModel : s.provider === 'claude' ? s.claudeModel : 'proxy'}` : 'not configured'}<Link to="/settings" className="btn-ghost px-2 py-1"><Settings size={14} /></Link></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <select className="input w-auto max-w-full" value={chapterN ?? ''} onChange={(e) => setChapterN(e.target.value ? Number(e.target.value) : null)} aria-label="Chapter context">
          <option value="">No chapter context</option>
          {BOOK.chapters.map((c) => <option key={c.num} value={c.num}>Context: Ch {c.num} {c.title.slice(0, 36)}</option>)}
        </select>
        <select className="input w-auto max-w-xs" value={docId ?? ''} onChange={(e) => setDocId(e.target.value || null)} aria-label="Document">
          <option value="">No paper attached</option>
          {docs.items.map((d) => <option key={d.id} value={d.id}>📄 {d.title.slice(0, 50)}</option>)}
        </select>
        {msgs.length > 0 && <button className="btn-ghost" onClick={() => setMsgs([])}><Trash2 size={15} /> Clear</button>}
      </div>
      {!aiReady() && <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-sm">Add a free Gemini API key (or a Claude key) in <Link to="/settings" className="font-semibold text-amber-200 underline">Settings</Link> to enable the assistant. Keys stay on this device.</div>}
      <div className="card flex-1 space-y-4 overflow-auto p-4">
        {msgs.length === 0 && (
          <div className="grid h-full place-items-center">
            <div className="max-w-xl text-center">
              <Bot size={36} className="mx-auto text-indigo-300" />
              <p className="mt-2 text-ink-300">Pick a chapter or a paper for grounded answers, or start with one of these:</p>
              <div className="mt-4 grid gap-2">{SUGGEST.map((q) => <button key={q} onClick={() => send(q)} disabled={!aiReady()} className="rounded-xl border border-white/[.07] p-3 text-left text-sm hover:bg-white/[.04]">{q}</button>)}</div>
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${m.role === 'user' ? 'bg-indigo-500/30' : 'bg-teal-500/20'}`}>{m.role === 'user' ? <User size={16} /> : <Bot size={16} />}</div>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'bg-indigo-500/15' : 'bg-white/[.04]'}`}>{m.content}</div>
          </motion.div>
        ))}
        {busy && <div className="flex items-center gap-2 text-sm text-ink-400"><span className="h-2 w-2 animate-ping rounded-full bg-teal-400" /> Thinking{doc?.filePath ? ' (reading the PDF)' : ''}…</div>}
        {err && <div className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-200">{err}</div>}
        <div ref={end} />
      </div>
      {doc && <div className="flex items-center gap-2 text-xs text-ink-400"><FileText size={14} /> Attached: {doc.title}{doc.filePath ? ' (PDF, or the pages around where you are reading for big books)' : ' (metadata only)'}</div>}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send() }}>
        <textarea className="input min-h-[46px] flex-1 resize-none" rows={1} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} placeholder="Ask anything… (Shift+Enter for a new line)" disabled={!aiReady()} />
        <button className="btn-primary" disabled={busy || !input.trim() || !aiReady()} aria-label="Send"><Send size={16} /></button>
      </form>
    </div>
  )
}
