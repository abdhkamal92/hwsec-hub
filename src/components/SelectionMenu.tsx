import { Bot, Copy, Highlighter, StickyNote, X } from 'lucide-react'
import { type RefObject, useEffect, useState } from 'react'
import { askAssistant } from '../lib/ask'
import { HL_COLORS } from '../lib/highlight'

export interface Picked { text: string; anchor: Node }

/**
 * A bar that appears while text is selected inside `root`: highlight (4 colours), add a note, ask the AI, copy.
 * Sits above the bottom navigation so it never fights Android's own selection popup at the top.
 */
export function SelectionMenu({ root, source, onSave }: { root: RefObject<HTMLElement | null>; source: string; onSave: (p: Picked, color: string, note: string) => void }) {
  const [pick, setPick] = useState<Picked | null>(null)
  const [noting, setNoting] = useState<Picked | null>(null)
  const [note, setNote] = useState('')
  const [color, setColor] = useState<string>(HL_COLORS[0])
  useEffect(() => {
    let t = 0
    const on = () => {
      clearTimeout(t)
      t = window.setTimeout(() => {
        const s = document.getSelection()
        const text = s?.toString().trim() ?? ''
        const node = s?.anchorNode
        if (text.length >= 3 && node && root.current?.contains(node)) setPick({ text: text.slice(0, 2000), anchor: node })
        else setPick(null)
      }, 180)
    }
    document.addEventListener('selectionchange', on)
    return () => { document.removeEventListener('selectionchange', on); clearTimeout(t) }
  }, [root])
  const done = () => { document.getSelection()?.removeAllRanges(); setPick(null) }
  if (noting) return (
    <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+76px)] z-50 mx-auto max-w-lg rounded-2xl border border-white/10 bg-ink-900 p-3 shadow-2xl md:bottom-6">
      <div className="line-clamp-3 border-l-2 pl-2 text-xs italic text-ink-300" style={{ borderColor: color }}>{noting.text}</div>
      <textarea className="input mt-2 min-h-[72px] text-sm" autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="Your note…" />
      <div className="mt-2 flex items-center gap-2">
        {HL_COLORS.map((c) => <button key={c} onClick={() => setColor(c)} className={`h-6 w-6 rounded-full border-2 ${color === c ? 'border-white' : 'border-transparent'}`} style={{ background: c }} aria-label="Colour" />)}
        <button className="btn-ghost ml-auto px-3 py-1.5 text-sm" onClick={() => setNoting(null)}>Cancel</button>
        <button className="btn-primary px-3 py-1.5 text-sm" onClick={() => { onSave(noting, color, note.trim()); setNoting(null); setNote('') }}>Save</button>
      </div>
    </div>
  )
  if (!pick) return null
  return (
    <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+76px)] z-50 mx-auto flex max-w-md items-center gap-1 rounded-2xl border border-white/10 bg-ink-900/95 p-1.5 shadow-2xl md:bottom-6">
      {HL_COLORS.map((c) => <button key={c} onClick={() => { onSave(pick, c, ''); done() }} className="grid h-9 w-9 place-items-center rounded-xl hover:bg-white/[.06]" aria-label="Highlight"><Highlighter size={17} style={{ color: c }} /></button>)}
      <button className="grid h-9 w-9 place-items-center rounded-xl hover:bg-white/[.06]" onClick={() => { setNoting(pick); setPick(null) }} aria-label="Add a note"><StickyNote size={17} /></button>
      <button className="flex h-9 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-indigo-200 hover:bg-white/[.06]" onClick={() => { askAssistant({ question: 'Explain this passage precisely. If it has an equation, define every symbol and say what it means physically.', passage: pick.text, source }); done() }}><Bot size={16} /> Ask AI</button>
      <button className="grid h-9 w-9 place-items-center rounded-xl hover:bg-white/[.06]" onClick={() => { void navigator.clipboard?.writeText(pick.text); done() }} aria-label="Copy"><Copy size={16} /></button>
      <button className="ml-auto grid h-9 w-9 place-items-center rounded-xl text-ink-400 hover:bg-white/[.06]" onClick={done} aria-label="Close"><X size={16} /></button>
    </div>
  )
}
