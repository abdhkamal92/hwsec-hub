import type { PhdItem } from '../../lib/types'
import { dueLabel, expectedProgress, nextMilestone, progressOfAll } from '../../pages/phdUtil'
import { Bar, Ring } from '../ui'
import type { Phd } from './usePhd'

/** Overall progress against the plan's own dates, and one bar per phase. */
export function Overview({ phd, onMilestone }: { phd: Phd; onMilestone: (m: PhdItem) => void }) {
  const { items } = phd, now = Math.round(progressOfAll(items)), plan = Math.round(expectedProgress(items)), gap = now - plan, m = nextMilestone(items)
  return (
    <div className="grid grid-cols-[96px_1fr] items-center gap-x-4 gap-y-4 sm:grid-cols-[132px_1fr] sm:items-start sm:gap-x-5">
      <Ring value={now} mark={plan} className="h-24 w-24 sm:row-span-2 sm:h-[132px] sm:w-[132px]"><div><div className="text-2xl sm:text-3xl font-bold">{now}%</div><div className="text-[11px] text-ink-400">of the plan</div></div></Ring>
      <p className="text-sm">{gap <= -5 ? <><b className="text-rose-300">{-gap} points behind your plan.</b> Its dates expect {plan}% today.</> : gap >= 5 ? <><b className="text-emerald-300">{gap} points ahead of your plan.</b> Its dates expect {plan}% today.</> : <><b className="text-emerald-300">On plan.</b> Its dates expect {plan}% today.</>}</p>
      <div className="col-span-2 min-w-0 space-y-3 sm:col-span-1">
        <div className="grid grid-cols-2 gap-x-5 gap-y-2">
          {[...phd.colors].map(([p, c]) => { const list = items.filter((i) => i.phase === p), v = Math.round(progressOfAll(list)); return <div key={p}><div className="mb-1 flex justify-between gap-2 text-xs"><span className="truncate">{p}</span><span className="text-ink-400">{v}%</span></div><Bar value={v} color={c} /></div> })}
        </div>
        {m && <button className="flex w-full items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/[.07] px-3 py-2 text-left text-sm hover:border-amber-400/60" onClick={() => onMilestone(m)}><span className="text-amber-300">◆</span><span className="min-w-0 flex-1 truncate font-semibold">{m.title}</span><span className="shrink-0 text-xs text-ink-300">{dueLabel(m.due)}</span></button>}
      </div>
    </div>
  )
}
