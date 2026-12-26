/**
 * Sync engine. The app always works on the device's own copy; this compares that copy with what was last synced
 * (the "base") and exchanges the differences, so changes made offline are found without the pages reporting them.
 *
 * When two devices changed the same record: fields changed on one side only are all kept; long text (notes) changed on
 * both sides is kept twice, one below the other; for any other field the later edit wins. An edit beats a deletion.
 */
export type Obj = Record<string, unknown>
export interface Row { collection: string; id: string; data: Obj | null; rev: number }
export interface Remote {
  /** Rows changed after `cursor`, oldest first; an empty list when there are none. */
  pull(cursor: number): Promise<Row[]>
  /** New rev per item, or null where another device got there first. */
  push(items: Row[]): Promise<{ collection: string; id: string; rev: number | null }[]>
  listFiles(): Promise<string[]>
  upload(key: string, file: Blob): Promise<void>
  removeFiles(keys: string[]): Promise<void>
}
export interface Source {
  name: string
  /** Read and change all records in one step, so an edit made meanwhile is not lost. `f` must not be async. */
  change<T>(f: (all: Map<string, Obj>) => T): Promise<T>
  /** False where a missing record means the browser lost it, not that the user deleted it. */
  deletes: boolean
  merge?: (base: Obj | null, mine: Obj, theirs: Obj) => Obj
}
export interface Files {
  get(key: string): Promise<Blob | null>
  remove(key: string): Promise<void>
}
export interface Shadow {
  user: string
  cursor: number
  base: Record<string, { rev: number; data: Obj | null }>
  uploaded: Record<string, 1>
  /** Files to delete from the cloud. */
  trash: string[]
  /** Collections this device knew at its last sync. */
  known?: string[]
}
/** Titles of papers whose PDF is over the size limit, or has not reached the cloud from the device that has it. */
export interface SyncResult { changed: string[]; tooBig: string[]; missing: string[] }

export const MAX_FILE = 50 * 1024 * 1024 // Supabase free plan
export const newShadow = (user: string): Shadow => ({ user, cursor: 0, base: {}, uploaded: {}, trash: [] })

const clean = (o: Obj): Obj => JSON.parse(JSON.stringify(o)) as Obj
const stable = (v: unknown): string => Array.isArray(v) ? `[${v.map(stable).join()}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).filter((k) => (v as Obj)[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stable((v as Obj)[k])}`).join()}}`
  : JSON.stringify(v) ?? 'null'
export const same = (a: unknown, b: unknown) => stable(a ?? null) === stable(b ?? null)

const LONG_TEXT = new Set(['notes', 'note', 'description', 'problem', 'method', 'results', 'limitations', 'idea'])
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
const stamp = (o: Obj) => String(o.updatedAt ?? o.at ?? o.doneAt ?? o.createdAt ?? '')

function both(a: string, b: string) {
  if (!a.trim() || b.includes(a)) return b
  if (!b.trim() || a.includes(b)) return a
  return `${a}\n\n--- from another device ---\n${b}`
}
export function mergeRecord(base: Obj | null, mine: Obj, theirs: Obj, mineNewer = stamp(mine) > stamp(theirs)): Obj {
  const out: Obj = {}
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const b = base?.[k], m = mine[k], t = theirs[k]
    let v: unknown
    if (same(m, t) || same(m, b)) v = t
    else if (same(t, b)) v = m
    else if (LONG_TEXT.has(k) && typeof m === 'string' && typeof t === 'string') v = both(m, t)
    else if (isObj(m) && isObj(t)) v = mergeRecord(isObj(b) ? b : null, m, t, mineNewer)
    else v = mineNewer ? m : t
    if (v !== undefined) out[k] = v
  }
  return out
}
/** What this device should hold after hearing of `theirs`. null: deleted. */
export function reconcile(base: Obj | null, mine: Obj | null, theirs: Obj | null, merge = (b: Obj | null, m: Obj, t: Obj) => mergeRecord(b, m, t)): Obj | null {
  if (same(mine, base)) return theirs
  if (same(theirs, base) || same(mine, theirs)) return mine
  if (!mine || !theirs) return mine ?? theirs
  return merge(base, mine, theirs)
}

const fileOf = (d: Obj | null | undefined) => (typeof d?.filePath === 'string' ? d.filePath : undefined)
const BATCH = 200

export async function syncOnce(o: { sources: Source[]; remote: Remote; files: Files; shadow: Shadow; save: (s: Shadow) => Promise<void> }): Promise<SyncResult> {
  const { sources, remote, files, shadow: s, save } = o
  const byName = new Map(sources.map((x) => [x.name, x]))
  const changed = new Set<string>()
  // Rows of a collection that an older version of the app did not know were passed over: read everything once more.
  if (sources.some((x) => !s.known?.includes(x.name))) s.cursor = 0
  s.known = sources.map((x) => x.name)

  const pullAll = async () => {
    for (;;) {
      const rows = await remote.pull(s.cursor)
      if (!rows.length) return
      const dropped: string[] = []
      for (const name of new Set(rows.map((r) => r.collection))) {
        const src = byName.get(name)
        if (!src) continue // written by a newer version of the app
        const mine = rows.filter((r) => r.collection === name)
        await src.change((all) => {
          for (const r of mine) {
            const base = s.base[`${name}/${r.id}`]?.data ?? null
            const local = all.has(r.id) ? clean(all.get(r.id)!) : null
            const next = !local && !src.deletes ? r.data : reconcile(base, local, r.data, src.merge)
            if (same(next, local)) continue
            if (next) all.set(r.id, next); else all.delete(r.id)
            changed.add(name)
            const old = fileOf(local)
            if (old && old !== fileOf(next)) dropped.push(old)
          }
        })
        for (const r of mine) {
          const key = `${name}/${r.id}`, file = fileOf(s.base[key]?.data)
          // Deleted elsewhere, so its file leaves the cloud. If the record lives on here, the file must go up again.
          if (!r.data && file) delete s.uploaded[file]
          s.base[key] = { rev: r.rev, data: r.data }
        }
      }
      s.cursor = rows[rows.length - 1].rev
      await save(s)
      for (const k of dropped) await files.remove(k)
    }
  }

  const pushAll = async () => {
    const out: Row[] = []
    for (const src of sources) {
      await src.change((all) => {
        for (const [id, raw] of all) {
          const data = clean(raw), b = s.base[`${src.name}/${id}`]
          if (!same(data, b?.data)) out.push({ collection: src.name, id, data, rev: b?.rev ?? 0 })
        }
        for (const [key, b] of Object.entries(s.base)) {
          if (!b.data || !key.startsWith(`${src.name}/`)) continue
          const id = key.slice(src.name.length + 1)
          if (all.has(id)) continue
          if (src.deletes) out.push({ collection: src.name, id, data: null, rev: b.rev })
          else { all.set(id, b.data); changed.add(src.name) }
        }
      })
    }
    let conflict = false
    for (let i = 0; i < out.length; i += BATCH) {
      const part = out.slice(i, i + BATCH)
      const res = new Map((await remote.push(part)).map((r) => [`${r.collection}/${r.id}`, r.rev]))
      for (const it of part) {
        const key = `${it.collection}/${it.id}`, rev = res.get(key)
        if (rev == null) { conflict = true; continue }
        const old = fileOf(s.base[key]?.data)
        if (old && old !== fileOf(it.data)) s.trash.push(old)
        s.base[key] = { rev, data: it.data }
      }
      await save(s)
    }
    return conflict
  }

  for (let round = 0; ; round++) {
    await pullAll()
    if (!(await pushAll())) break
    if (round === 4) throw new Error('Another device keeps changing the same items. Sync will try again.')
  }

  // Files last: records are small and matter first. A key never gets new content, so "uploaded" stays true.
  const tooBig: string[] = [], missing: string[] = []
  const wanted = new Map<string, string>()
  for (const [key, b] of Object.entries(s.base)) { const f = fileOf(b.data); if (f) wanted.set(f, String(b.data!.title ?? key)) }
  const trash = [...new Set(s.trash)].filter((k) => !wanted.has(k))
  if (trash.length) await remote.removeFiles(trash)
  if (s.trash.length) { for (const k of trash) delete s.uploaded[k]; s.trash = []; await save(s) }
  const waiting = [...wanted].filter(([k]) => !s.uploaded[k])
  if (!waiting.length) return { changed: [...changed], tooBig, missing }
  const inCloud = new Set(await remote.listFiles())
  for (const [k, title] of waiting) {
    if (inCloud.has(k)) { s.uploaded[k] = 1; continue }
    const blob = await files.get(k)
    if (!blob) { missing.push(title); continue }
    if (blob.size > MAX_FILE) { tooBig.push(title); continue }
    await remote.upload(k, blob)
    s.uploaded[k] = 1
    await save(s)
  }
  await save(s)
  return { changed: [...changed], tooBig, missing }
}
