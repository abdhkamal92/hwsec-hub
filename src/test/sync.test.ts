import { beforeEach, describe, expect, it } from 'vitest'
import { mergeLesson } from '../lib/cloud'
import { mergeRecord, newShadow, type Obj, type Remote, type Row, type Shadow, type Source, syncOnce } from '../lib/sync'

/** Same rules as push_items in supabase/migrations/0001_sync.sql. */
class Cloud {
  rows = new Map<string, Row>()
  files = new Set<string>()
  rev = 0
  beforePush?: () => Promise<unknown>
  remote: Remote = {
    pull: async (c) => structuredClone([...this.rows.values()].filter((r) => r.rev > c).sort((a, b) => a.rev - b.rev).slice(0, 3)),
    push: async (items) => {
      const f = this.beforePush; this.beforePush = undefined; await f?.()
      return items.map((it) => {
        const k = `${it.collection}/${it.id}`, cur = this.rows.get(k)
        if (cur && cur.rev !== it.rev) return { ...it, rev: null }
        this.rows.set(k, structuredClone({ ...it, rev: ++this.rev }))
        return { collection: it.collection, id: it.id, rev: this.rev }
      })
    },
    listFiles: async () => [...this.files],
    upload: async (k) => { this.files.add(k) },
    removeFiles: async (ks) => { ks.forEach((k) => this.files.delete(k)) },
  }
}
class Device {
  docs = new Map<string, Obj>()
  lessons = new Map<string, Obj>()
  blobs = new Map<string, Blob>()
  shadow: Shadow = newShadow('me')
  cloud: Cloud
  constructor(cloud: Cloud) { this.cloud = cloud }
  sync() {
    const src = (name: string, m: Map<string, Obj>, deletes: boolean, merge?: Source['merge']): Source => ({ name, deletes, merge, change: async (f) => f(m) })
    return syncOnce({
      sources: [src('docs', this.docs, true), src('academy', this.lessons, false, mergeLesson)], remote: this.cloud.remote, shadow: this.shadow, save: async () => {},
      files: { get: async (k) => this.blobs.get(k) ?? null, remove: async (k) => { this.blobs.delete(k) } },
    })
  }
  edit(id: string, p: Obj) { this.docs.set(id, { ...this.docs.get(id), id, ...p }) }
}
let cloud: Cloud, phone: Device, laptop: Device
beforeEach(() => { cloud = new Cloud(); phone = new Device(cloud); laptop = new Device(cloud) })
const settle = async () => { await phone.sync(); await laptop.sync(); await phone.sync() }

describe('sync', () => {
  it('keeps what both devices had before the first sync', async () => {
    for (let i = 0; i < 8; i++) phone.edit(`p${i}`, { title: `P${i}` })
    laptop.edit('l', { title: 'L' })
    await settle()
    expect(phone.docs.size).toBe(9)
    expect(Object.fromEntries(laptop.docs)).toEqual(Object.fromEntries(phone.docs))
  })
  it('after an update, reads what an older version of the app passed over', async () => {
    const day = new Map<string, Obj>([['2027-01-01', { id: '2027-01-01', qs: ['a'], updatedAt: '1' }]]), other = new Map<string, Obj>([['2027-01-01', { id: '2027-01-01', qs: ['b'], updatedAt: '2' }]])
    const run = (m: Map<string, Obj>, shadow: Shadow) => syncOnce({ sources: [{ name: 'daily', deletes: true, change: async (f) => f(m) }], remote: cloud.remote, shadow, save: async () => {}, files: { get: async () => null, remove: async () => {} } })
    await run(day, newShadow('me'))
    phone.edit('a', { title: 'A' })
    await phone.sync() // does not know "daily"
    await run(other, phone.shadow)
    expect(other.get('2027-01-01')!.qs).toEqual(['b'])
    expect(cloud.rows.get('daily/2027-01-01')!.data!.qs).toEqual(['b'])
  })
  it('settles: a second sync sends nothing', async () => {
    phone.edit('a', { title: 'A', year: undefined, tags: ['x'] })
    await settle()
    const rev = cloud.rev
    await settle()
    expect(cloud.rev).toBe(rev)
  })
  it('combines offline edits to different fields, keeps both notes, and takes the later edit elsewhere', async () => {
    phone.edit('a', { title: 'A', notes: '', status: 'to-read', tags: [], updatedAt: '1' })
    await settle()
    phone.edit('a', { notes: 'from phone', status: 'reading', updatedAt: '2' })
    laptop.edit('a', { notes: 'from laptop', status: 'done', tags: ['puf'], updatedAt: '3' })
    await settle(); await settle()
    const d = phone.docs.get('a')!
    expect(d).toEqual(laptop.docs.get('a'))
    expect(d).toMatchObject({ status: 'done', tags: ['puf'], updatedAt: '3' })
    expect(d.notes).toContain('from phone')
    expect(d.notes).toContain('from laptop')
    expect(String(d.notes).match(/from phone/g)).toHaveLength(1)
  })
  it('merges when another device writes between our pull and our push', async () => {
    phone.edit('a', { title: 'A', notes: '', updatedAt: '1' })
    await settle()
    laptop.edit('a', { notes: 'L', updatedAt: '2' })
    phone.edit('a', { title: 'B', updatedAt: '3' })
    cloud.beforePush = () => laptop.sync()
    await phone.sync(); await laptop.sync()
    expect(phone.docs.get('a')).toMatchObject({ title: 'B', notes: 'L' })
    expect(laptop.docs.get('a')).toEqual(phone.docs.get('a'))
  })
  it('deletes everywhere, but an edit beats a deletion', async () => {
    phone.edit('a', { title: 'A' }); phone.edit('b', { title: 'B' })
    await settle()
    phone.docs.delete('a'); phone.docs.delete('b')
    laptop.edit('b', { title: 'B2' })
    await settle()
    expect([...laptop.docs.keys()]).toEqual(['b'])
    expect(phone.docs.get('b')?.title).toBe('B2')
  })
  it('uploads PDFs once, replaces them, and removes them with their paper', async () => {
    phone.edit('a', { title: 'A', filePath: 'doc-a-1.pdf' }); phone.blobs.set('doc-a-1.pdf', new Blob(['1']))
    await phone.sync()
    expect([...cloud.files]).toEqual(['doc-a-1.pdf'])
    expect((await laptop.sync()).missing).toEqual([])
    laptop.blobs.set('doc-a-1.pdf', new Blob(['1'])) // opened there
    phone.blobs.set('doc-a-2.pdf', new Blob(['2'])); phone.edit('a', { filePath: 'doc-a-2.pdf' })
    await settle()
    expect([...cloud.files]).toEqual(['doc-a-2.pdf'])
    expect(laptop.blobs.has('doc-a-1.pdf')).toBe(false)
    phone.docs.delete('a')
    await settle()
    expect(cloud.files.size).toBe(0)
  })
  it('puts the PDF back when the paper was deleted on one device and edited on the one that has the file', async () => {
    laptop.edit('a', { title: 'A', filePath: 'doc-a-1.pdf' }); laptop.blobs.set('doc-a-1.pdf', new Blob(['1']))
    await laptop.sync(); await phone.sync()
    phone.docs.delete('a'); laptop.edit('a', { title: 'A2' })
    await phone.sync()
    expect(cloud.files.size).toBe(0)
    await laptop.sync()
    expect([...cloud.files]).toEqual(['doc-a-1.pdf'])
  })
  it('reports a PDF over the limit and does not send it', async () => {
    phone.edit('a', { title: 'Big', filePath: 'k' }); phone.blobs.set('k', { size: 60 * 1024 * 1024 } as Blob)
    expect((await phone.sync()).tooBig).toEqual(['Big'])
    expect((await laptop.sync()).missing).toEqual(['Big'])
    expect(cloud.files.size).toBe(0)
  })
  it('restores lesson progress that a browser cleared, and never un-does a lesson', async () => {
    phone.lessons.set('5.1', { t: 120 })
    await settle()
    laptop.lessons.set('5.1', { t: 0, done: true, quiz: 0.6 }); phone.lessons.set('5.1', { t: 200, quiz: 0.8 })
    await settle()
    expect(phone.lessons.get('5.1')).toMatchObject({ done: true, quiz: 0.8 })
    laptop.lessons.clear()
    await laptop.sync()
    expect(laptop.lessons.get('5.1')).toEqual(phone.lessons.get('5.1'))
  })
  it('merges nested notes field by field', () => {
    const base = { structured: { problem: 'p', idea: '' } }
    expect(mergeRecord(base, { structured: { problem: 'p', idea: 'mine' } }, { structured: { problem: 'p2', idea: '' } })).toEqual({ structured: { problem: 'p2', idea: 'mine' } })
  })
})

describe('lesson progress from two devices', () => {
  it('keeps "watched" from one and "read" from the other', () => {
    expect(mergeLesson({ t: 0 }, { t: 90, done: true }, { t: 0, read: true })).toEqual({ t: 90, done: true, read: true })
  })
})
