import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Scripts } from './BookBlocks'

/** Lesson readings are light Markdown: ## headings, lists, tables, ``` blocks, > key points, **bold**, *italic*, `code`,
 *  [links](url), §3.4 (a section of the book), and x^{2} / x_{i} for raised and lowered text. */
const INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((https:[^)\s]+)\)|§(\d+\.\d+)|(?<![\w*])\*([^*\s][^*]*)\*(?![\w*])/g
function inline(s: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of s.matchAll(INLINE)) {
    if (m.index > last) out.push(<Scripts key={`t${last}`} text={s.slice(last, m.index)} />)
    const key = m.index
    if (m[1]) out.push(<b key={key} className="text-ink-100">{inline(m[1])}</b>)
    else if (m[2]) out.push(<code key={key} className="break-words rounded bg-white/[.07] px-1 font-mono text-[0.86em]"><Scripts text={m[2]} /></code>)
    else if (m[3]) out.push(<a key={key} href={m[4]} target="_blank" rel="noreferrer" className="text-indigo-300 underline decoration-dotted">{m[3]}</a>)
    else if (m[5]) out.push(<Link key={key} to={`/book/${m[5].split('.')[0]}#s-${m[5]}`} className="font-mono text-[0.9em] text-indigo-300 underline decoration-dotted">§{m[5]}</Link>)
    else out.push(<i key={key}>{inline(m[6])}</i>)
    last = m.index + m[0].length
  }
  if (last < s.length) out.push(<Scripts key={`t${last}`} text={s.slice(last)} />)
  return out
}

const starts = /^(#{2,3} |```|> |[-*] |\d+\. |\|)/
export function Prose({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').split('\n'), out: ReactNode[] = []
  for (let i = 0; i < lines.length;) {
    const l = lines[i], key = i
    const take = (re: RegExp) => { const a: string[] = []; while (i < lines.length && re.test(lines[i])) a.push(lines[i++].replace(re, '')); return a }
    if (!l.trim()) i++
    else if (l.startsWith('```')) { const a: string[] = []; for (i++; i < lines.length && !lines[i].startsWith('```'); i++) a.push(lines[i]); i++; out.push(<pre key={key} className="my-4 overflow-x-auto rounded-xl border border-white/[.07] bg-ink-850 p-4 font-mono text-[13px] leading-relaxed text-ink-200">{a.join('\n')}</pre>) }
    else if (l.startsWith('### ')) { i++; out.push(<h4 key={key} className="mb-1 mt-6 font-bold">{inline(l.slice(4))}</h4>) }
    else if (l.startsWith('## ')) { i++; out.push(<h3 key={key} className="font-display mb-2 mt-9 text-xl font-bold tracking-tight">{inline(l.slice(3))}</h3>) }
    else if (l.startsWith('> ')) { const a = take(/^> ?/); out.push(<div key={key} className="my-5 rounded-xl border-l-4 border-indigo-400 bg-indigo-500/[.08] px-4 py-1">{<Prose text={a.join('\n')} />}</div>) }
    else if (/^[-*] /.test(l)) out.push(<ul key={key} className="my-3 list-disc space-y-1 pl-5">{take(/^[-*] /).map((x, k) => <li key={k}>{inline(x)}</li>)}</ul>)
    else if (/^\d+\. /.test(l)) out.push(<ol key={key} className="my-3 list-decimal space-y-1 pl-5">{take(/^\d+\. /).map((x, k) => <li key={k}>{inline(x)}</li>)}</ol>)
    else if (l.startsWith('|')) {
      const rows = take(/^\|/).filter((r) => !/^[\s:|-]+$/.test(r)).map((r) => r.replace(/\|\s*$/, '').split('|').map((c) => c.trim()))
      out.push(<div key={key} className="my-4 overflow-x-auto rounded-xl border border-white/[.07]"><table className="w-full border-collapse text-sm"><thead><tr className="bg-white/[.05] text-left">{rows[0].map((c, k) => <th key={k} className="px-3 py-2 align-bottom font-semibold">{inline(c)}</th>)}</tr></thead><tbody>{rows.slice(1).map((r, n) => <tr key={n} className="border-t border-white/[.06]">{r.map((c, k) => <td key={k} className="min-w-[7rem] px-3 py-2 align-top text-ink-200">{inline(c)}</td>)}</tr>)}</tbody></table></div>)
    } else { const a = [l]; for (i++; i < lines.length && lines[i].trim() && !starts.test(lines[i]); i++) a.push(lines[i]); out.push(<p key={key}>{inline(a.join(' '))}</p>) }
  }
  return <>{out.map((x, i) => <Fragment key={i}>{x}</Fragment>)}</>
}
