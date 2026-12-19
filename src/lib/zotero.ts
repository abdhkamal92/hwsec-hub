/**
 * Two-way metadata sync with a Zotero library (Zotero Web API v3, https://www.zotero.org/support/dev/web_api/v3/basics).
 * - push: library items without a Zotero key are created there; changed ones are updated (version-checked).
 * - pull: Zotero items not in this app are imported (metadata only; PDFs stay where they are).
 * Credentials: the user's numeric user ID and a private API key with write access, stored in the Keystore.
 */
import { CapacitorHttp } from '@capacitor/core'
import { native, normDoi } from './papers'
import { getSecret, setSecret } from './secure'
import { nowIso, uid } from './store'
import type { DocCategory, LibraryDoc } from './types'

const BASE = 'https://api.zotero.org'
const LS = 'hwsec.zotero'
export interface ZoteroCfg { userId: string; apiKey: string; lastSync?: string; libraryVersion?: number }
export function loadZotero(): ZoteroCfg {
  const s = JSON.parse(localStorage.getItem(LS) || '{}')
  return { userId: s.userId ?? '', lastSync: s.lastSync, libraryVersion: s.libraryVersion, apiKey: getSecret('zoteroKey') }
}
export function saveZotero(c: ZoteroCfg) {
  setSecret('zoteroKey', c.apiKey)
  localStorage.setItem(LS, JSON.stringify({ userId: c.userId, lastSync: c.lastSync, libraryVersion: c.libraryVersion }))
}

async function api(c: ZoteroCfg, method: 'GET' | 'POST' | 'PATCH', path: string, body?: unknown, extra: Record<string, string> = {}) {
  const headers = { 'Zotero-API-Key': c.apiKey, 'Zotero-API-Version': '3', 'content-type': 'application/json', ...extra }
  if (native) {
    const r = await CapacitorHttp.request({ method, url: BASE + path, headers, data: body })
    const h = Object.fromEntries(Object.entries(r.headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)]))
    return { status: r.status, data: typeof r.data === 'string' && r.data ? safeJson(r.data) : r.data, headers: h }
  }
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  const t = await r.text()
  return { status: r.status, data: t ? safeJson(t) : null, headers: Object.fromEntries([...r.headers.entries()]) }
}
const safeJson = (t: string) => { try { return JSON.parse(t) } catch { return t } }

/** Checks the key and returns the user ID it belongs to. */
export async function verifyKey(apiKey: string) {
  const r = await api({ userId: '', apiKey }, 'GET', '/keys/current')
  if (r.status >= 400) throw new Error(r.status === 403 ? 'The key was refused by Zotero' : `Zotero ${r.status}`)
  const d = r.data as { userID: number; username?: string; access?: { user?: { write?: boolean } } }
  return { userId: String(d.userID), username: d.username ?? '', canWrite: !!d.access?.user?.write }
}

type ZItem = { key?: string; version?: number; itemType: string; title: string; creators: { creatorType: string; firstName?: string; lastName?: string; name?: string }[]; date?: string; DOI?: string; url?: string; abstractNote?: string; publicationTitle?: string; proceedingsTitle?: string; repository?: string; archiveID?: string; university?: string; tags: { tag: string }[]; extra?: string }

const itemType = (d: LibraryDoc) => d.arxivId && !/proc|conf|journal|trans/i.test(d.venue ?? '') ? 'preprint'
  : d.category === 'thesis' ? 'thesis' : d.category === 'book' ? 'book' : d.category === 'standard' ? 'report'
  : d.category === 'article' || d.category === 'magazine' ? 'magazineArticle'
  : /conf|proc|symp|workshop|CHES|HOST|DAC|DATE|CCS|USENIX|NDSS/i.test(d.venue ?? '') ? 'conferencePaper' : 'journalArticle'

const people = (a: string) => (a.includes(';') ? a.split(';') : a.split(',')).map((x) => x.trim()).filter(Boolean).map((n) => {
  if (n.includes(',')) { const [l, f] = n.split(','); return { creatorType: 'author', lastName: l.trim(), firstName: (f ?? '').trim() } }
  const p = n.split(/\s+/)
  return p.length > 1 ? { creatorType: 'author', lastName: p[p.length - 1], firstName: p.slice(0, -1).join(' ') } : { creatorType: 'author', name: n }
})

function toZotero(d: LibraryDoc): ZItem {
  const t = itemType(d)
  const z: ZItem = { itemType: t, title: d.title, creators: people(d.authors), date: d.year ? String(d.year) : '', url: d.url ?? '', abstractNote: d.abstract ?? '', tags: [...d.tags, 'hwsec-hub'].map((tag) => ({ tag })) }
  if (t === 'journalArticle' || t === 'magazineArticle') z.publicationTitle = d.venue ?? ''
  if (t === 'conferencePaper') z.proceedingsTitle = d.venue ?? ''
  if (t === 'preprint') { z.repository = 'arXiv'; z.archiveID = d.arxivId ? `arXiv:${d.arxivId}` : '' }
  if (t === 'thesis') z.university = d.venue ?? ''
  // DOI is a real field only on some item types; elsewhere Zotero reads it from Extra
  if (['journalArticle', 'conferencePaper', 'preprint'].includes(t)) z.DOI = d.doi ?? ''
  else if (d.doi) z.extra = `DOI: ${d.doi}`
  return z
}

function fromZotero(z: ZItem & { key: string; version: number }): LibraryDoc {
  const cat: DocCategory = z.itemType === 'thesis' ? 'thesis' : z.itemType === 'book' || z.itemType === 'bookSection' ? 'book' : z.itemType === 'report' ? 'standard' : z.itemType === 'magazineArticle' || z.itemType === 'blogPost' || z.itemType === 'webpage' ? 'article' : 'paper'
  const doi = normDoi(z.DOI ?? z.extra?.match(/DOI:\s*(\S+)/i)?.[1])
  const arx = (z.archiveID ?? z.url ?? '').match(/(\d{4}\.\d{4,5})/)?.[1]
  return {
    id: uid(), title: z.title || '(untitled)', authors: z.creators.map((c) => c.name ?? `${c.firstName ?? ''} ${c.lastName ?? ''}`.trim()).join(', '),
    year: Number((z.date ?? '').match(/\d{4}/)?.[0]) || undefined, venue: z.publicationTitle || z.proceedingsTitle || z.repository || z.university || undefined,
    category: cat, tags: z.tags.map((t) => t.tag).filter((t) => t !== 'hwsec-hub'), url: z.url || undefined, doi, arxivId: z.itemType === 'preprint' ? arx : undefined,
    abstract: z.abstractNote || undefined, notes: '', status: 'to-read', chapterLinks: [], zoteroKey: z.key, zoteroVersion: z.version, createdAt: nowIso(), updatedAt: nowIso(),
  }
}

export interface SyncReport { created: number; updated: number; imported: number; failed: string[] }

/** One sync round. `upsert` writes a library item back (to store the Zotero key/version or an imported item). */
export async function syncZotero(c: ZoteroCfg, docs: LibraryDoc[], upsert: (d: LibraryDoc) => Promise<void>, onStep?: (s: string) => void): Promise<SyncReport> {
  if (!c.userId || !c.apiKey) throw new Error('Add your Zotero user ID and API key first')
  const rep: SyncReport = { created: 0, updated: 0, imported: 0, failed: [] }
  const lib = `/users/${encodeURIComponent(c.userId)}`

  // 1. pull everything from Zotero (top-level items, 100 per page)
  onStep?.('Reading your Zotero library…')
  const remote: (ZItem & { key: string; version: number })[] = []
  for (let start = 0; ; start += 100) {
    const r = await api(c, 'GET', `${lib}/items/top?format=json&limit=100&start=${start}`)
    if (r.status === 403) throw new Error('Zotero refused the key (it needs library read/write access)')
    if (r.status >= 400) throw new Error(`Zotero ${r.status}`)
    const page = (r.data as { key: string; version: number; data: ZItem }[]).map((x) => ({ ...x.data, key: x.key, version: x.version }))
    remote.push(...page.filter((x) => !['attachment', 'note', 'annotation'].includes(x.itemType)))
    if (page.length < 100) break
  }
  const byKey = new Map(remote.map((x) => [x.key, x]))

  // 2. link existing items by DOI/arXiv id, then push new and changed items in batches of 50
  const pending: { d: LibraryDoc; z: ZItem }[] = []
  for (const d of docs) {
    let key = d.zoteroKey
    if (!key) {
      const m = remote.find((x) => (d.doi && normDoi(x.DOI ?? x.extra?.match(/DOI:\s*(\S+)/i)?.[1]) === normDoi(d.doi)) || (d.arxivId && (x.archiveID ?? x.url ?? '').includes(d.arxivId)))
      if (m) { await upsert({ ...d, zoteroKey: m.key, zoteroVersion: m.version }); continue }
    }
    const z = toZotero(d)
    if (!key) pending.push({ d, z })
    else if (c.lastSync && d.updatedAt > c.lastSync && byKey.has(key)) {
      const r = await api(c, 'PATCH', `${lib}/items/${key}`, z, { 'If-Unmodified-Since-Version': String(byKey.get(key)!.version) })
      if (r.status === 204) { rep.updated++; await upsert({ ...d, zoteroVersion: Number(r.headers['last-modified-version']) || d.zoteroVersion }) }
      else if (r.status === 412) rep.failed.push(`${d.title}: changed in Zotero too, kept both unchanged`)
      else rep.failed.push(`${d.title}: ${r.status}`)
    }
  }
  for (let i = 0; i < pending.length; i += 50) {
    onStep?.(`Sending ${Math.min(i + 50, pending.length)}/${pending.length} items to Zotero…`)
    const batch = pending.slice(i, i + 50)
    const r = await api(c, 'POST', `${lib}/items`, batch.map((b) => b.z), { 'Zotero-Write-Token': uid().replace(/-/g, '').slice(0, 32) })
    if (r.status >= 400) { rep.failed.push(`batch ${i / 50 + 1}: ${r.status} ${typeof r.data === 'string' ? r.data.slice(0, 120) : ''}`); continue }
    const res = r.data as { successful?: Record<string, { key: string; version: number }>; failed?: Record<string, { message: string }> }
    for (const [idx, ok] of Object.entries(res.successful ?? {})) { rep.created++; await upsert({ ...batch[Number(idx)].d, zoteroKey: ok.key, zoteroVersion: ok.version }) }
    for (const [idx, f] of Object.entries(res.failed ?? {})) rep.failed.push(`${batch[Number(idx)].d.title}: ${f.message}`)
  }

  // 3. import Zotero items this app does not have
  const known = new Set(docs.map((d) => d.zoteroKey).filter(Boolean))
  const doiSet = new Set(docs.map((d) => normDoi(d.doi)).filter(Boolean))
  for (const z of remote) {
    if (known.has(z.key)) continue
    const d = fromZotero(z)
    if ((d.doi && doiSet.has(d.doi)) || docs.some((x) => x.arxivId && x.arxivId === d.arxivId)) continue
    await upsert(d); rep.imported++
  }
  saveZotero({ ...c, lastSync: nowIso() })
  return rep
}
