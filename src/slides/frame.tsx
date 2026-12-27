import { useSearchParams } from 'react-router-dom'
import { Dim, P, Points, Split, Stack, tint, tone } from './parts'
import { LESSONS } from '../academy/plan'
import type { Deck } from './types'

/** Opening slide shared by the decks: what the module covers, each topic a link to its first slide. */
export function Cover({ num, title, line: lead, topics, able }: { num: number; title: string; line: string; topics: [lesson: string, name: string, what: string][]; able: string[] }) {
  const [, set] = useSearchParams()
  return (
    <Split cols="minmax(0, 1fr) 560px" gap={56}>
      <Stack center gap={20}>
        <div style={{ fontSize: 18, color: 'var(--d-mut)' }}>Hardware Security Academy, module {num}</div>
        <h1 className="font-display font-bold" style={{ fontSize: 60, lineHeight: 1.05 }}>{title}</h1>
        <P size={23}>{lead}</P>
        <div className="mt-3"><Dim size={17}>After these slides you can</Dim><div className="mt-2"><Points size={18} gap={8} items={able} /></div></div>
      </Stack>
      <Stack center gap={10}>{topics.map(([l, a, b]) => (
        <button key={l} onClick={() => set({ lesson: l }, { replace: true })} className="flex items-center gap-5 rounded-xl px-5 py-3 text-left transition-colors hover:brightness-110" style={{ background: tint('hue', 12) }}>
          <span className="font-display font-bold" style={{ fontSize: 28, color: tone('hue'), width: 52 }}>{LESSONS.find((x) => x.id === l)?.no}</span><span><b style={{ fontSize: 20 }}>{a}</b><span className="block" style={{ fontSize: 16, color: 'var(--d-mut)', lineHeight: 1.35 }}>{b}</span></span>
        </button>))}</Stack>
    </Split>
  )
}

/** All references of a deck, in two columns. */
export const RefList = ({ refs }: { refs: Deck['refs'] }) => <ol className="grid gap-x-10 gap-y-3" style={{ gridTemplateColumns: '1fr 1fr' }}>{Object.values(refs).map((r) => <li key={r.url} style={{ fontSize: 16, lineHeight: 1.35 }}><a href={r.url} target="_blank" rel="noreferrer" className="hover:underline">{r.text}</a></li>)}</ol>
