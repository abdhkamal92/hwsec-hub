/** Connects the sync engine to Supabase, to the device's stores and to the moments worth syncing at. */
import { useEffect, useSyncExternalStore } from 'react'
import { changeProgress, type LessonProgress, onProgress } from '../academy/progress'
import { dropDocText } from './fulltext'
import { backend, loadShadow, onLocalWrite, refreshCollections, saveShadow, setDownloader } from './store'
import { getSupabase, useSession } from './supabase'
import { newShadow, type Obj, type Remote, type Row, type Shadow, type Source, syncOnce } from './sync'
import { COLLECTION_NAMES } from './types'

const BUCKET = 'library', PAGE = 500
const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message) }

function supabaseRemote(user: string): Remote {
  const sb = getSupabase()!, files = sb.storage.from(BUCKET)
  return {
    async pull(cursor) {
      const { data, error } = await sb.from('sync_items').select('collection,id,data,rev').eq('owner', user).gt('rev', cursor).order('rev').limit(PAGE)
      fail(error)
      return (data ?? []) as Row[]
    },
    async push(items) {
      const { data, error } = await sb.rpc('push_items', { items })
      fail(error)
      return data as { collection: string; id: string; rev: number | null }[]
    },
    async listFiles() {
      const out: string[] = []
      for (;;) {
        const { data, error } = await files.list(user, { limit: 1000, offset: out.length })
        fail(error)
        out.push(...(data ?? []).map((f) => f.name))
        if ((data?.length ?? 0) < 1000) return out
      }
    },
    async upload(key, file) { fail((await files.upload(`${user}/${key}`, file, { upsert: true, contentType: 'application/pdf' })).error) },
    async removeFiles(keys) { fail((await files.remove(keys.map((k) => `${user}/${k}`))).error) },
  }
}

/** Reading positions: a localStorage object of entries that carry the time they were written (`at`). */
const positions = (name: string, key: string): Source => ({
  name, deletes: false,
  change: async (f) => {
    let o: Record<string, Obj> = {}
    try { o = JSON.parse(localStorage.getItem(key) || '{}') } catch { /* unreadable: take the cloud's copy */ }
    const m = new Map(Object.entries(o)), out = f(m), next = JSON.stringify(Object.fromEntries(m))
    if (next !== JSON.stringify(o)) localStorage.setItem(key, next)
    return out
  },
  merge: (_b, mine, theirs) => (String(mine.at) > String(theirs.at) ? mine : theirs),
})
/** A lesson stays watched and read, and keeps its best score, whichever device they came from. */
export function mergeLesson(b: Obj | null, mine: Obj, theirs: Obj): Obj {
  const m = mine as unknown as LessonProgress, t = theirs as unknown as LessonProgress, base = b as unknown as LessonProgress | null
  const quiz = Math.max(m.quiz ?? -1, t.quiz ?? -1)
  return { t: m.t === base?.t ? t.t : t.t === base?.t ? m.t : Math.max(m.t, t.t), ...(m.done || t.done ? { done: true } : {}), ...(m.read || t.read ? { read: true } : {}), ...(quiz >= 0 ? { quiz } : {}) }
}
const SOURCES: Source[] = [
  ...COLLECTION_NAMES.map((name): Source => ({ name, deletes: true, change: (f) => backend().change(name, f) })),
  { name: 'academy', deletes: false, change: async (f) => changeProgress((all) => f(all as unknown as Map<string, Obj>)), merge: mergeLesson },
  positions('posBook', 'hwsec.pos.book'),
  positions('posDocs', 'hwsec.pos.docs'),
]

export interface SyncStatus { state: 'off' | 'syncing' | 'ok' | 'offline' | 'error'; at?: number; error?: string; tooBig: string[]; missing: string[] }
let status: SyncStatus = { state: 'off', tooBig: [], missing: [] }
const subs = new Set<() => void>()
const emit = (p: Partial<SyncStatus>) => { status = { ...status, ...p }; subs.forEach((f) => f()) }
export const useSyncStatus = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => status)

let user: string | null = null, running = false, again = false
export async function syncNow() {
  const me = user
  if (!me) return
  if (!navigator.onLine) { emit({ state: 'offline' }); return }
  if (running) { again = true; return }
  running = true
  emit({ state: 'syncing' })
  try {
    const run = async () => {
      const old = await loadShadow<Shadow>()
      return syncOnce({
        sources: SOURCES, remote: supabaseRemote(me), shadow: old?.user === me ? old : newShadow(me), save: saveShadow,
        files: {
          get: (k) => backend().getLocalFile(k),
          remove: async (k) => { await backend().deleteFile(k); await dropDocText(k.replace(/^doc-/, '').replace(/(-[0-9a-z]{8,9})?\.pdf$/, '')) },
        },
      })
    }
    // one tab at a time: they share the same stores
    const r = navigator.locks ? await navigator.locks.request('hwsec-sync', run) : await run()
    if (r.changed.length) refreshCollections()
    if (user === me) emit({ state: 'ok', at: Date.now(), error: undefined, tooBig: r.tooBig, missing: r.missing })
  } catch (e) {
    if (user === me) emit(navigator.onLine ? { state: 'error', error: e instanceof Error ? e.message : String(e) } : { state: 'offline' })
  } finally {
    running = false
    if (again) { again = false; void syncNow() }
  }
}

/** Mount once at the root. */
export function useCloudSync() {
  const id = useSession()?.user.id ?? null
  useEffect(() => {
    user = id
    if (!id) { setDownloader(null); emit({ state: 'off', at: undefined, error: undefined, tooBig: [], missing: [] }); return }
    setDownloader(async (key) => (await getSupabase()!.storage.from(BUCKET).download(`${id}/${key}`)).data)
    let timer: ReturnType<typeof setTimeout> | undefined, due = Infinity, last = 0
    const run = () => { clearTimeout(timer); due = Infinity; last = Date.now(); void syncNow() }
    const soon = (gap: number) => {
      const at = Math.max(Date.now() + 2500, last + gap)
      if (at < due) { clearTimeout(timer); due = at; timer = setTimeout(run, at - Date.now()) }
    }
    const edited = () => soon(5_000), watched = () => soon(30_000) // a playing lesson saves its position every 5 s
    const stops = [onLocalWrite(edited), onProgress(watched)]
    const poll = setInterval(() => { if (!document.hidden) run() }, 60_000)
    document.addEventListener('visibilitychange', run)
    window.addEventListener('online', run)
    run()
    return () => { stops.forEach((f) => f()); clearTimeout(timer); clearInterval(poll); document.removeEventListener('visibilitychange', run); window.removeEventListener('online', run) }
  }, [id])
}
