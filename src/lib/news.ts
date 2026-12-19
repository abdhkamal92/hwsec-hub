import { Capacitor, CapacitorHttp } from '@capacitor/core'
import { createStore, get, set } from 'idb-keyval'
import { useEffect, useSyncExternalStore } from 'react'
import { fetchAllNews, mergeNews } from './newsFeed'
import type { NewsItem } from './types'

/**
 * News on the device. On Android the app fetches the feeds itself (native HTTP, no CORS), merges them
 * with the cached copy and keeps it in IndexedDB, so the feed stays current without reinstalling and
 * works offline. The browser build cannot reach the feeds (CORS) and uses the copy bundled at build time.
 */
const db = createStore('hwsec-news', 'kv')
const STALE_MS = 6 * 3600e3
interface State { items: NewsItem[]; updatedAt: string | null; refreshing: boolean; error: string | null; firstSeen: Record<string, number>; read: Record<string, 1>; lastVisit: number }
let state: State = { items: [], updatedAt: null, refreshing: false, error: null, firstSeen: {}, read: {}, lastVisit: 0 }
const subs = new Set<() => void>()
const emit = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
let loaded: Promise<void> | null = null

const nativeGet = async (url: string, headers?: Record<string, string>) => {
  const r = await CapacitorHttp.get({ url, headers: { 'user-agent': 'Mozilla/5.0 (Android) HardwareSecurityHub', ...headers }, responseType: 'text' })
  if (r.status >= 400) throw new Error(`${r.status} ${url}`)
  return typeof r.data === 'string' ? r.data : JSON.stringify(r.data)
}

function stamp(items: NewsItem[], firstSeen: Record<string, number>) {
  const now = Date.now(), fs = { ...firstSeen }
  for (const n of items) if (!fs[n.id]) fs[n.id] = now
  return fs
}

async function load() {
  const [cached, firstSeen, read, lastVisit] = await Promise.all([get('feed', db), get('firstSeen', db), get('read', db), get('lastVisit', db)])
  let items: NewsItem[] = (cached as { items: NewsItem[] } | undefined)?.items ?? []
  let updatedAt: string | null = (cached as { updatedAt: string } | undefined)?.updatedAt ?? null
  try { // the copy shipped in this APK may be newer than the cache on first launch after an update
    const j = await (await fetch('./data/news.json')).json() as { items: NewsItem[]; updatedAt: string }
    items = mergeNews(items, j.items ?? [])
    if (!updatedAt || (j.updatedAt && j.updatedAt > updatedAt)) updatedAt = j.updatedAt
  } catch { /* offline web build without data */ }
  const fs = stamp(items, (firstSeen as Record<string, number>) ?? {})
  emit({ items, updatedAt, firstSeen: fs, read: (read as Record<string, 1>) ?? {}, lastVisit: (lastVisit as number) ?? 0 })
  set('firstSeen', fs, db)
}

export const canRefreshOnDevice = Capacitor.isNativePlatform()

export async function refreshNews() {
  if (!canRefreshOnDevice || state.refreshing) return
  emit({ refreshing: true, error: null })
  try {
    const fresh = await fetchAllNews(nativeGet, { nvdDelayMs: 4000 })
    if (!fresh.length) throw new Error('No source answered. Check the internet connection.')
    const items = mergeNews(state.items, fresh), updatedAt = new Date().toISOString()
    const fs = stamp(items, state.firstSeen)
    await Promise.all([set('feed', { items, updatedAt }, db), set('firstSeen', fs, db)])
    emit({ items, updatedAt, firstSeen: fs })
  } catch (e) { emit({ error: e instanceof Error ? e.message : String(e) }) } finally { emit({ refreshing: false }) }
}

export function markRead(id: string) {
  if (state.read[id]) return
  const read = { ...state.read, [id]: 1 as const }
  emit({ read }); set('read', read, db)
}
/** Call when leaving the News page: items seen before now stop counting as "new". */
export function markVisited() { const t = Date.now(); emit({ lastVisit: t }); set('lastVisit', t, db) }

export function useNews() {
  const s = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => state)
  useEffect(() => {
    if (!loaded) loaded = load().then(() => {
      if (canRefreshOnDevice && (!state.updatedAt || Date.now() - Date.parse(state.updatedAt) > STALE_MS)) refreshNews()
    })
  }, [])
  return {
    ...s,
    isNew: (n: NewsItem) => (s.firstSeen[n.id] ?? 0) > s.lastVisit && s.lastVisit > 0,
    isRead: (n: NewsItem) => !!s.read[n.id],
  }
}
