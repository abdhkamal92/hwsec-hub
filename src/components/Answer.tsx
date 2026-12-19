import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

/**
 * Renders an AI answer: light Markdown (headings, bullets, numbered lists, **bold**, `code`, simple tables)
 * and turns citations into links: (p. 12) → the PDF at that page, (paper 2, p. 5) → that paper,
 * (§3.4) → the book section.
 */
export function Answer({ text, docIds, chapter }: { text: string; docIds?: string[]; chapter?: number | null }) {
  const cite = (s: string, key: string): ReactNode[] => {
    const out: ReactNode[] = []
    const re = /\((?:paper\s*(\d+),\s*)?pp?\.\s*(\d+)(?:\s*[–-]\s*\d+)?\)|§\s?(\d+\.\d+(?:\.\d+)?)|\*\*([^*]+)\*\*|`([^`]+)`/g
    let last = 0, m: RegExpExecArray | null, k = 0
    while ((m = re.exec(s))) {
      if (m.index > last) out.push(s.slice(last, m.index))
      if (m[2] && docIds?.length) {
        const id = docIds[(Number(m[1] ?? 1) - 1)] ?? docIds[0]
        out.push(<Link key={key + k++} to={`/read/${id}?page=${m[2]}`} className="rounded bg-indigo-500/15 px-1 font-mono text-[0.85em] text-indigo-200 hover:bg-indigo-500/30">{m[0]}</Link>)
      } else if (m[3]) {
        const ch = Number(m[3].split('.')[0]) || chapter
        out.push(<Link key={key + k++} to={`/book/${ch}#s-${m[3].split('.').slice(0, 2).join('.')}`} className="font-mono text-[0.9em] text-indigo-200 underline decoration-dotted">{m[0]}</Link>)
      } else if (m[4]) out.push(<b key={key + k++}>{m[4]}</b>)
      else if (m[5]) out.push(<code key={key + k++} className="rounded bg-white/[.07] px-1 font-mono text-[0.85em]">{m[5]}</code>)
      else out.push(m[0])
      last = m.index + m[0].length
    }
    if (last < s.length) out.push(s.slice(last))
    return out
  }
  const lines = text.replace(/\r/g, '').split('\n')
  const blocks: ReactNode[] = []
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    if (/^\s*\|.*\|\s*$/.test(l)) { // table
      const rows: string[][] = []
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { if (!/^\s*\|[\s:|-]+\|\s*$/.test(lines[i])) rows.push(lines[i].trim().slice(1, -1).split('|').map((c) => c.trim())); i++ }
      i--
      blocks.push(<div key={i} className="my-2 overflow-x-auto"><table className="w-full border-collapse text-xs"><tbody>{rows.map((r, ri) => <tr key={ri} className={ri === 0 ? 'bg-white/[.05] font-semibold' : 'border-t border-white/[.06]'}>{r.map((c, ci) => <td key={ci} className="px-2 py-1 align-top">{cite(c, `${i}-${ri}-${ci}`)}</td>)}</tr>)}</tbody></table></div>)
    } else if (/^#{1,4}\s/.test(l)) blocks.push(<div key={i} className="mt-2 font-bold">{cite(l.replace(/^#+\s/, ''), `${i}`)}</div>)
    else if (/^\s*[-*•]\s/.test(l)) blocks.push(<div key={i} className="flex gap-2 pl-1"><span className="text-ink-500">•</span><span>{cite(l.replace(/^\s*[-*•]\s/, ''), `${i}`)}</span></div>)
    else if (/^\s*\d+[.)]\s/.test(l)) blocks.push(<div key={i} className="flex gap-2 pl-1"><span className="font-mono text-ink-500">{l.match(/^\s*(\d+)/)![1]}.</span><span>{cite(l.replace(/^\s*\d+[.)]\s/, ''), `${i}`)}</span></div>)
    else if (!l.trim()) blocks.push(<div key={i} className="h-2" />)
    else blocks.push(<div key={i}>{cite(l, `${i}`)}</div>)
  }
  return <div className="space-y-0.5 break-words">{blocks.map((b, i) => <Fragment key={i}>{b}</Fragment>)}</div>
}
