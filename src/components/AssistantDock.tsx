import { AnimatePresence, motion } from 'framer-motion'
import { Bot, Maximize2, Send, Settings, Sparkles, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AiError, aiReady, chat, type ChatMsg, onAiStatus, SYSTEM_PROMPT } from '../lib/ai'
import { ASK_EVENT, type AskRequest } from '../lib/ask'
import { Answer } from './Answer'
import { useBackClose } from '../lib/back'

/** What the user is looking at: the page title plus the visible text of <main>. */
function pageContext() {
  const main = document.querySelector('main')
  const title = main?.querySelector('h1')?.textContent?.trim() ?? document.title
  const text = (main?.innerText ?? '').replace(/\n{3,}/g, '\n\n').slice(0, 60000)
  return { title, text }
}

const QUICK = ['Explain this page simply', 'Give me 3 exam questions on this', 'What attack is shown here and how is it stopped?']

export default function AssistantDock() {
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<ChatMsg[]>(() => JSON.parse(localStorage.getItem('hwsec.dock') ?? '[]'))
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const [aiStatus, setAiStatus] = useState('')
  useBackClose(open, () => setOpen(false))
  useEffect(() => { if (!busy) return; onAiStatus(setAiStatus); return () => { onAiStatus(undefined); setAiStatus('') } }, [busy])
  // "Ask AI" from a text selection or a highlight anywhere in the app
  const sendRef = useRef<(t: string, passage?: AskRequest) => void>(() => {})
  useEffect(() => {
    const on = (e: Event) => { const r = (e as CustomEvent<AskRequest>).detail; setOpen(true); sendRef.current(r.question, r) }
    window.addEventListener(ASK_EVENT, on)
    return () => window.removeEventListener(ASK_EVENT, on)
  }, [])
  useEffect(() => { localStorage.setItem('hwsec.dock', JSON.stringify(msgs.slice(-30))); end.current?.scrollIntoView({ block: 'end' }) }, [msgs, open])
  const ready = aiReady()
  const send = async (text = input, ask?: AskRequest) => {
    if (!text.trim() || busy) return
    setErr(null); setBusy(true)
    const shown = ask?.passage ? `${text}\n\n“${ask.passage.slice(0, 600)}${ask.passage.length > 600 ? '…' : ''}”` : text
    const next: ChatMsg[] = [...msgs, { role: 'user', content: shown }]
    setMsgs(next); setInput('')
    try {
      const ctx = pageContext()
      const sel = ask?.passage ? `\n\nThe user selected this passage${ask.source ? ` from ${ask.source}` : ''}:\n<selection>\n${ask.passage}\n</selection>` : ''
      const system = `${SYSTEM_PROMPT}\n\nThe user is on the page "${ctx.title}" of their Hardware Security Hub app (route ${loc.pathname}). Answer about what is on that page unless they ask otherwise; cite section numbers (§x.y) when the page is a book chapter. Be concise: this is a side panel.\n<page>\n${ctx.text}\n</page>${sel}`
      const reply = await chat(next, { system })
      setMsgs([...next, { role: 'assistant', content: reply }])
    } catch (e) { setErr(e instanceof AiError ? e.message : String((e as Error).message)) } finally { setBusy(false) }
  }
  sendRef.current = (t, a) => { void send(t, a) }
  if (loc.pathname.startsWith('/assistant')) return null
  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} aria-label="Ask the AI assistant about this page"
          className="dock-fab fixed bottom-[calc(env(safe-area-inset-bottom)+76px)] right-4 z-30 grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-indigo-300 via-indigo-400 to-indigo-500 text-onaccent shadow-glow md:bottom-6 md:right-6 md:h-14 md:w-14">
          <Sparkles size={22} />
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.aside initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.18 }}
            className="fixed inset-x-0 bottom-0 z-50 flex h-[78vh] flex-col rounded-t-2xl border border-white/[.08] bg-ink-900 shadow-2xl md:inset-x-auto md:bottom-6 md:right-6 md:h-[min(640px,80vh)] md:w-[400px] md:rounded-2xl">
            <div className="flex items-center gap-2 border-b border-white/[.06] px-4 py-3">
              <Bot size={18} className="text-indigo-300" />
              <div className="min-w-0 flex-1"><div className="text-sm font-semibold">Assistant</div><div className="truncate text-[11px] text-ink-400">Knows the page you have open</div></div>
              {msgs.length > 0 && <button className="btn-ghost px-2 py-1" onClick={() => setMsgs([])} aria-label="Clear chat"><Trash2 size={14} /></button>}
              <Link to="/assistant" className="btn-ghost px-2 py-1" aria-label="Open full assistant" onClick={() => setOpen(false)}><Maximize2 size={14} /></Link>
              <button className="btn-ghost px-2 py-1" onClick={() => setOpen(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden p-4">
              {!ready && <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-sm">Add a free Gemini API key in <Link to="/settings" onClick={() => setOpen(false)} className="font-semibold text-amber-200 underline"><Settings size={12} className="inline" /> Settings</Link> to start. The key stays on this device.</div>}
              {msgs.length === 0 && ready && (
                <div className="space-y-2">{QUICK.map((q) => <button key={q} onClick={() => send(q)} className="block w-full rounded-xl border border-white/[.07] p-3 text-left text-sm hover:bg-white/[.04]">{q}</button>)}</div>
              )}
              {msgs.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : ''}`}>
                  <div className={`min-w-0 max-w-[88%] break-words rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${m.role === 'user' ? 'whitespace-pre-wrap bg-indigo-500/20' : 'bg-white/[.05]'}`}>{m.role === 'user' ? m.content : <Answer text={m.content} />}</div>
                </div>
              ))}
              {busy && <div className="flex items-center gap-2 text-sm text-ink-400"><span className="h-2 w-2 animate-ping rounded-full bg-indigo-400" /> {aiStatus || 'Thinking…'}</div>}
              {err && <div className="break-words rounded-lg bg-rose-500/10 p-3 text-sm text-rose-200">{err}</div>}
              <div ref={end} />
            </div>
            <form className="safe-bottom flex gap-2 border-t border-white/[.06] p-3" onSubmit={(e) => { e.preventDefault(); send() }}>
              <input className="input flex-1" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about this page…" disabled={!ready} />
              <button className="btn-primary px-3" disabled={busy || !input.trim() || !ready} aria-label="Send"><Send size={16} /></button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  )
}
