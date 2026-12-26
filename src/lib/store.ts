/**
 * Data layer: every record and PDF lives in IndexedDB on the device, so the app works offline and needs no setup.
 * When the build knows a Supabase project and the user signs in, cloud.ts keeps the devices in step through sync.ts.
 */
import { createStore, del, get, keys, set, update } from 'idb-keyval'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { COLLECTION_NAMES, type CollectionMap, type CollectionName } from './types'

const dataDb = createStore('hwsec-hub', 'collections')
const fileDb = createStore('hwsec-hub-files', 'files')

class LocalBackend {
  async list<K extends CollectionName>(name: K) {
    return ((await get(name, dataDb)) as CollectionMap[K][] | undefined) ?? []
  }
  async upsert<K extends CollectionName>(name: K, item: CollectionMap[K]) {
    await update<CollectionMap[K][]>(name, (all = []) => all.some((x) => x.id === item.id) ? all.map((x) => (x.id === item.id ? item : x)) : [...all, item], dataDb)
  }
  async remove(name: CollectionName, id: string) {
    await update<{ id: string }[]>(name, (all = []) => all.filter((x) => x.id !== id), dataDb)
  }
  /** Change a whole collection in one transaction. */
  async change<T>(name: CollectionName, f: (all: Map<string, Record<string, unknown>>) => T): Promise<T> {
    let out: T
    await update<{ id: string }[]>(name, (all = []) => {
      const m = new Map(all.map((x) => [x.id, x as unknown as Record<string, unknown>]))
      out = f(m)
      return [...m.values()] as unknown as { id: string }[]
    }, dataDb)
    return out!
  }
  async putFile(key: string, file: Blob) {
    await set(key, file, fileDb)
  }
  async getLocalFile(key: string) {
    return ((await get(key, fileDb)) as Blob | undefined) ?? null
  }
  /** The file on this device, or fetched once from the cloud and kept. */
  async getFileBlob(key: string) {
    const here = await this.getLocalFile(key)
    if (here || !download) return here
    const b = await download(key).catch(() => null)
    if (b) await this.putFile(key, b)
    return b
  }
  async deleteFile(key: string) {
    await del(key, fileDb)
  }
  async allFileKeys() {
    return (await keys(fileDb)) as string[]
  }
}

const local = new LocalBackend()
export const backend = () => local

/** Set by cloud.ts while signed in. */
let download: ((key: string) => Promise<Blob | null>) | null = null
export const setDownloader = (f: typeof download) => { download = f }

/** Sync state, in the same transactionally safe store as the records: they are lost together or not at all. */
export const loadShadow = <T,>() => get<T>('__sync', dataDb)
export const saveShadow = (s: unknown) => set('__sync', s, dataDb)

// --- tiny reactive layer: components subscribe to a collection and re-render on change ---
const listeners = new Set<() => void>()
let version = 0
const refresh = () => {
  version++
  listeners.forEach((l) => l())
}
/** Pages reload their data; used when sync brought changes in. */
export const refreshCollections = refresh
const writeHooks = new Set<() => void>()
export function onLocalWrite(f: () => void) { writeHooks.add(f); return () => { writeHooks.delete(f) } }
const bump = () => { refresh(); writeHooks.forEach((f) => f()) }
function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useCollection<K extends CollectionName>(name: K) {
  const v = useSyncExternalStore(subscribe, () => version)
  const [items, setItems] = useState<CollectionMap[K][]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    local
      .list(name)
      .then((r) => alive && (setItems(r), setError(null)))
      .catch((e) => alive && setError(String(e?.message ?? e)))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [name, v])
  return {
    items,
    loading,
    error,
    upsert: async (item: CollectionMap[K]) => {
      await local.upsert(name, item)
      bump()
    },
    remove: async (id: string) => {
      await local.remove(name, id)
      bump()
    },
  }
}

/** Change one record from its stored state, so that quick changes one after the other are all kept. */
export async function changeRecord<K extends CollectionName>(name: K, id: string, f: (old: CollectionMap[K] | undefined) => CollectionMap[K]) {
  await local.change(name, (all) => { all.set(id, f(all.get(id) as unknown as CollectionMap[K] | undefined) as unknown as Record<string, unknown>) })
  bump()
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))
export const nowIso = () => new Date().toISOString()

/** Export everything to a JSON file for backup / migration. */
export async function exportAll() {
  const names = COLLECTION_NAMES
  const out: Record<string, unknown> = { exportedAt: nowIso() }
  for (const n of names) out[n] = await local.list(n)
  return out
}
export async function importAll(data: Record<string, unknown>) {
  const names = COLLECTION_NAMES
  for (const n of names) {
    const arr = (data[n] as CollectionMap[typeof n][]) ?? []
    for (const it of arr) await local.upsert(n, it as never)
  }
  bump()
}
/** Storage key for a paper's PDF. A replaced PDF gets a new key, so other devices notice and fetch it. */
export const fileKey = (docId: string) => `doc-${docId}-${Date.now().toString(36)}.pdf`
