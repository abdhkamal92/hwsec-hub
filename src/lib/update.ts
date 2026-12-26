/**
 * Updates of the Android app from inside the app. Every new version on main is put in a private Supabase bucket
 * (supabase/functions/publish-app); a signed-in phone sees it, downloads it, and opens Android's installer over the
 * installed app, so nothing is uninstalled and the data stays. The website updates by itself.
 */
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { useSyncExternalStore } from 'react'
import { getSupabase } from './supabase'

export const canUpdate = Capacitor.getPlatform() === 'android'
const Updater = registerPlugin<{
  download(o: { urls: string[]; size: number; sha256: string }): Promise<void>
  install(o: { sha256: string }): Promise<{ opened: boolean }>
  addListener(e: 'progress', f: (p: { done: number; size: number }) => void): Promise<PluginListenerHandle>
}>('Updater')

export interface Release { version: string; code: number; size: number; sha256: string; parts: number; notes: string; at: string }
export interface UpdateState { phase: 'idle' | 'checking' | 'current' | 'available' | 'downloading' | 'ready' | 'allow' | 'signin'; release?: Release; progress: number; error?: string }

/** Is version a newer than version b? */
export function newer(a: string, b: string) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0)
  return false
}

let state: UpdateState = { phase: 'idle', progress: 0 }
const subs = new Set<() => void>()
const set = (s: Partial<UpdateState>) => { state = { ...state, ...s }; subs.forEach((f) => f()) }
export const useUpdate = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => state)

export async function checkUpdate() {
  const sb = getSupabase()
  if (!canUpdate || !sb || state.phase === 'checking' || state.phase === 'downloading' || state.phase === 'ready' || state.phase === 'allow') return
  set({ phase: 'checking', error: undefined })
  try {
    if (!(await sb.auth.getSession()).data.session) return set({ phase: 'signin' })
    // a new name each time gets past every cache between here and the bucket
    const { data, error } = await sb.storage.from('app-updates').createSignedUrl('android/latest.json', 60)
    if (error) return set(/not.?found/i.test(error.message) ? { phase: 'current' } : { phase: 'idle', error: 'Could not check for updates. Try again when you are online.' })
    const r = await fetch(`${data.signedUrl}&t=${Date.now()}`, { cache: 'no-store' })
    if (!r.ok) throw new Error(String(r.status))
    const release = await r.json() as Release
    set(newer(release.version, __APP_VERSION__) ? { phase: 'available', release } : { phase: 'current', release: undefined })
  } catch { set({ phase: 'idle', error: 'Could not check for updates. Try again when you are online.' }) }
}

/** Download when needed, then open the installer. */
export async function runUpdate() {
  const sb = getSupabase(), rel = state.release
  if (!sb || !rel || state.phase === 'downloading') return
  let listener: PluginListenerHandle | undefined
  try {
    if (state.phase === 'available') {
      set({ phase: 'downloading', progress: 0, error: undefined })
      const { data, error } = await sb.storage.from('app-updates').createSignedUrls(Array.from({ length: rel.parts }, (_, i) => `android/${rel.version}/part-${i}`), 3 * 3600)
      if (error || data.some((d) => !d.signedUrl)) throw new Error('The update is not available right now')
      listener = await Updater.addListener('progress', (p) => set({ progress: p.done / p.size }))
      await Updater.download({ urls: data.map((d) => d.signedUrl!), size: rel.size, sha256: rel.sha256 })
    }
    set({ phase: 'ready', progress: 1, error: undefined })
    if (!(await Updater.install({ sha256: rel.sha256 })).opened) set({ phase: 'allow' })
  } catch (e) { set({ phase: 'available', error: `${(e as Error).message}.` }) } finally { void listener?.remove() }
}
