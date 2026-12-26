import { useEffect, useState, useSyncExternalStore } from 'react'

/** A stopwatch for work on one PhD item. It keeps running while the app is closed. */
export interface Focus { itemId: string; at: number }
const KEY = 'hwsec.focus', MAX = 4 * 60
const subs = new Set<() => void>()
let raw: string | null = null, value: Focus | null = null
function read() {
  const now = localStorage.getItem(KEY)
  if (now !== raw) { raw = now; try { value = now ? JSON.parse(now) as Focus : null } catch { value = null } }
  return value
}
const put = (f: Focus | null) => { if (f) localStorage.setItem(KEY, JSON.stringify(f)); else localStorage.removeItem(KEY); subs.forEach((s) => s()) }
export const startFocus = (itemId: string) => put({ itemId, at: Date.now() })
export const focusedItem = () => read()?.itemId
/** Minutes worked. A forgotten stopwatch counts as four hours at most. */
export function stopFocus(): number { const f = read(); put(null); return f ? Math.min(MAX, Math.round((Date.now() - f.at) / 60000)) : 0 }
export function useFocus() {
  const f = useSyncExternalStore((s) => { subs.add(s); return () => { subs.delete(s) } }, read)
  const [, tick] = useState(0)
  useEffect(() => { if (!f) return; const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t) }, [f])
  const s = f ? Math.max(0, Math.floor((Date.now() - f.at) / 1000)) : 0
  return { focus: f, clock: `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }
}
