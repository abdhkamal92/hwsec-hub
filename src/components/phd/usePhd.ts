import { useMemo } from 'react'
import { focusedItem, startFocus, stopFocus } from '../../lib/focus'
import { nowIso, uid, useCollection } from '../../lib/store'
import type { LogEntry, PhdItem, PhdStatus } from '../../lib/types'
import { phasesOf, today, withStatus, withSteps } from '../../pages/phdUtil'

/** The plan and its journal, with every change the pages offer. */
export function usePhd() {
  const phd = useCollection('phd'), journal = useCollection('journal')
  const { items } = phd
  const colors = useMemo(() => phasesOf(items), [items])
  const save = (i: PhdItem) => phd.upsert({ ...i, updatedAt: nowIso() })
  const log = (e: Partial<LogEntry> & { text: string }) => journal.upsert({ id: uid(), date: today(), kind: 'work', createdAt: nowIso(), ...e, updatedAt: nowIso() })
  const stop = async () => {
    const item = items.find((i) => i.id === focusedItem()), min = stopFocus()
    if (item && min > 0) await log({ text: item.title, minutes: min, itemId: item.id })
    return min
  }
  return {
    items, colors, journal: journal.items, loading: phd.loading || journal.loading, save, log, stop,
    remove: phd.remove, removeLog: journal.remove,
    color: (i: PhdItem) => colors.get(i.phase) ?? '#94a3b8',
    setStatus: (i: PhdItem, s: PhdStatus) => save(withStatus(i, s)),
    toggleStep: (i: PhdItem, id: string) => save(withSteps(i, i.steps?.map((s) => (s.id === id ? { ...s, done: !s.done } : s)))),
    addStep: (i: PhdItem, text: string) => save(withSteps(i, [...(i.steps ?? []), { id: uid(), text, done: false }])),
    removeStep: (i: PhdItem, id: string) => save(withSteps(i, i.steps?.filter((s) => s.id !== id))),
    start: async (i: PhdItem) => { await stop(); startFocus(i.id); if (i.status === 'todo') await save(withStatus(i, 'in-progress')) },
  }
}
export type Phd = ReturnType<typeof usePhd>
