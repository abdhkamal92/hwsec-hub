/**
 * Data layer. Two interchangeable backends behind one interface:
 *  - LocalBackend: IndexedDB on the device (works offline, zero setup, the default)
 *  - SupabaseBackend: Postgres + Storage + Auth (multi-user, sync across web and Android)
 * The app picks Supabase when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set and a user is signed in.
 */
import { createStore, del, get, keys, set } from 'idb-keyval'
import { useEffect, useState, useSyncExternalStore } from 'react'
import type { CollectionMap, CollectionName } from './types'
import { getSupabase, useSession } from './supabase'

export interface DataBackend {
  kind: 'local' | 'supabase'
  list<K extends CollectionName>(name: K): Promise<CollectionMap[K][]>
  upsert<K extends CollectionName>(name: K, item: CollectionMap[K]): Promise<void>
  remove(name: CollectionName, id: string): Promise<void>
  putFile(key: string, file: Blob): Promise<void>
  getFileUrl(key: string): Promise<string | null>
  getFileBlob(key: string): Promise<Blob | null>
  deleteFile(key: string): Promise<void>
}

const dataDb = createStore('hwsec-hub', 'collections')
const fileDb = createStore('hwsec-hub-files', 'files')

class LocalBackend implements DataBackend {
  kind = 'local' as const
  async list<K extends CollectionName>(name: K) {
    return ((await get(name, dataDb)) as CollectionMap[K][] | undefined) ?? []
  }
  async upsert<K extends CollectionName>(name: K, item: CollectionMap[K]) {
    const all = await this.list(name)
    const i = all.findIndex((x) => x.id === item.id)
    if (i >= 0) all[i] = item
    else all.push(item)
    await set(name, all, dataDb)
  }
  async remove(name: CollectionName, id: string) {
    const all = await this.list(name)
    await set(name, all.filter((x) => x.id !== id), dataDb)
  }
  async putFile(key: string, file: Blob) {
    await set(key, file, fileDb)
  }
  async getFileBlob(key: string) {
    return ((await get(key, fileDb)) as Blob | undefined) ?? null
  }
  async getFileUrl(key: string) {
    const b = await this.getFileBlob(key)
    return b ? URL.createObjectURL(b) : null
  }
  async deleteFile(key: string) {
    await del(key, fileDb)
  }
  async allFileKeys() {
    return (await keys(fileDb)) as string[]
  }
}

// camelCase <-> snake_case so TS objects map onto conventional Postgres columns
const toSnake = (s: string) => s.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())
const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
const mapKeys = (o: Record<string, unknown>, f: (s: string) => string) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [f(k), v]))

const TABLE: Record<CollectionName, string> = {
  docs: 'documents',
  phd: 'phd_items',
  quizAttempts: 'quiz_attempts',
  reading: 'reading_marks',
  bookmarks: 'news_bookmarks',
}
const BUCKET = 'library'

class SupabaseBackend implements DataBackend {
  kind = 'supabase' as const
  private userId: string
  constructor(userId: string) {
    this.userId = userId
  }
  private get sb() {
    return getSupabase()!
  }
  async list<K extends CollectionName>(name: K) {
    const { data, error } = await this.sb.from(TABLE[name]).select('*').eq('owner', this.userId)
    if (error) throw error
    return (data ?? []).map((r) => {
      const { owner: _o, ...rest } = r as Record<string, unknown>
      return mapKeys(rest, toCamel) as unknown as CollectionMap[K]
    })
  }
  async upsert<K extends CollectionName>(name: K, item: CollectionMap[K]) {
    const row = { ...mapKeys(item as unknown as Record<string, unknown>, toSnake), owner: this.userId }
    const { error } = await this.sb.from(TABLE[name]).upsert(row)
    if (error) throw error
  }
  async remove(name: CollectionName, id: string) {
    const { error } = await this.sb.from(TABLE[name]).delete().eq('id', id).eq('owner', this.userId)
    if (error) throw error
  }
  private path(key: string) {
    return `${this.userId}/${key}`
  }
  async putFile(key: string, file: Blob) {
    const { error } = await this.sb.storage.from(BUCKET).upload(this.path(key), file, { upsert: true, contentType: file.type || 'application/pdf' })
    if (error) throw error
  }
  async getFileUrl(key: string) {
    const { data } = await this.sb.storage.from(BUCKET).createSignedUrl(this.path(key), 3600)
    return data?.signedUrl ?? null
  }
  async getFileBlob(key: string) {
    const { data } = await this.sb.storage.from(BUCKET).download(this.path(key))
    return data ?? null
  }
  async deleteFile(key: string) {
    await this.sb.storage.from(BUCKET).remove([this.path(key)])
  }
}

export const localBackend = new LocalBackend()
let current: DataBackend = localBackend

// --- tiny reactive layer: components subscribe to a collection and re-render on change ---
const listeners = new Set<() => void>()
let version = 0
const bump = () => {
  version++
  listeners.forEach((l) => l())
}
function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function setBackend(b: DataBackend) {
  if (b.kind === current.kind && (b as unknown) === current) return
  current = b
  bump()
}
export const backend = () => current

/** Keeps the active backend in sync with the auth session. Mount once at the root. */
export function useBackendSync() {
  const session = useSession()
  useEffect(() => {
    setBackend(session?.user ? new SupabaseBackend(session.user.id) : localBackend)
  }, [session?.user?.id])
}

export function useBackendKind() {
  useSyncExternalStore(subscribe, () => version)
  return current.kind
}

export function useCollection<K extends CollectionName>(name: K) {
  const v = useSyncExternalStore(subscribe, () => version)
  const [items, setItems] = useState<CollectionMap[K][]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    current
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
      await current.upsert(name, item)
      bump()
    },
    remove: async (id: string) => {
      await current.remove(name, id)
      bump()
    },
  }
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))
export const nowIso = () => new Date().toISOString()

/** Export everything (local or cloud) to a JSON file for backup / migration. */
export async function exportAll() {
  const names: CollectionName[] = ['docs', 'phd', 'quizAttempts', 'reading', 'bookmarks']
  const out: Record<string, unknown> = { exportedAt: nowIso(), backend: current.kind }
  for (const n of names) out[n] = await current.list(n)
  return out
}
export async function importAll(data: Record<string, unknown>) {
  const names: CollectionName[] = ['docs', 'phd', 'quizAttempts', 'reading', 'bookmarks']
  for (const n of names) {
    const arr = (data[n] as CollectionMap[typeof n][]) ?? []
    for (const it of arr) await current.upsert(n, it as never)
  }
  bump()
}
/** Copy local (device) data and PDFs into the signed-in cloud account. */
export async function migrateLocalToCloud() {
  if (current.kind !== 'supabase') throw new Error('Sign in first')
  const names: CollectionName[] = ['docs', 'phd', 'quizAttempts', 'reading', 'bookmarks']
  let n = 0
  for (const name of names) {
    for (const it of await localBackend.list(name)) {
      await current.upsert(name, it as never)
      n++
    }
  }
  for (const k of await localBackend.allFileKeys()) {
    const b = await localBackend.getFileBlob(k)
    if (b) await current.putFile(k, b)
  }
  bump()
  return n
}
