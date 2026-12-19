import { Bookmark, BookmarkCheck, Bot, ExternalLink, Play, Plus, RefreshCw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { canRefreshOnDevice, markRead, markVisited, refreshNews, useNews } from '../lib/news'
import { Empty, Segmented } from '../components/ui'
import { aiReady, chat } from '../lib/ai'
import { nowIso, uid, useCollection } from '../lib/store'
import type { NewsItem } from '../lib/types'
import { buildProfile, score } from '../lib/relevance'
import { findDuplicate, parseRef } from '../lib/papers'
import { Answer } from '../components/Answer'

const KIND_LABEL: Record<NewsItem['sourceKind'], string> = { arxiv: 'arXiv', eprint: 'IACR ePrint', cve: 'CVE / NVD', blog: 'Blogs', video: 'YouTube', conference: 'Conferences' }
const KIND_COLOR: Record<NewsItem['sourceKind'], string> = { arxiv: '#ef4444', eprint: '#3b82f6', cve: '#f59e0b', blog: '#22c55e', video: '#ff4d4d', conference: '#a855f7' }
// Venues to watch. Dates change yearly, so the app links to each venue rather than hard-coding deadlines.
const VENUES = [
  { name: 'CHES / TCHES', url: 'https://ches.iacr.org/', note: 'Cryptographic Hardware and Embedded Systems' },
  { name: 'IEEE HOST', url: 'https://www.hostsymposium.org/', note: 'Hardware-Oriented Security and Trust' },
  { name: 'DAC', url: 'https://www.dac.com/', note: 'Design Automation Conference (security track)' },
  { name: 'USENIX Security', url: 'https://www.usenix.org/conferences/byname/108', note: 'Systems & microarchitectural attacks' },
  { name: 'IEEE S&P', url: 'https://www.ieee-security.org/TC/SP-Index.html', note: 'Oakland' },
  { name: 'ACM CCS', url: 'https://www.sigsac.org/ccs.html', note: 'Computer and Communications Security' },
  { name: 'DATE', url: 'https://www.date-conference.com/', note: 'Design, Automation & Test in Europe' },
  { name: 'ICCAD', url: 'https://iccad.com/', note: 'Computer-Aided Design' },
]

export default function NewsPage() {
  const news = useNews()
  const { items, updatedAt: updated, refreshing: loading } = news
  const [kind, setKind] = useState<'all' | NewsItem['sourceKind']>('all')
  const [view, setView] = useState<'all' | 'new' | 'unread' | 'saved'>('all')
  const [q, setQ] = useState('')
  const [summary, setSummary] = useState<Record<string, string>>({})
  const [custom, setCustom] = useState<string>(() => localStorage.getItem('hwsec.news.keywords') ?? 'PUF, side-channel, fault injection, hardware Trojan, Rowhammer, post-quantum hardware, TEE, IoT authentication')
  const bookmarks = useCollection('bookmarks')
  const docs = useCollection('docs')
  const phd = useCollection('phd')
  const colls = useCollection('collections')
  const [sort, setSort] = useState<'foryou' | 'newest'>('foryou')
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => markVisited, [])
  const load = () => { if (canRefreshOnDevice) refreshNews(); else location.reload() }
  const kws = custom.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  const profile = useMemo(() => buildProfile(kws, docs.items, phd.items, colls.items), [custom, docs.items, phd.items, colls.items]) // eslint-disable-line react-hooks/exhaustive-deps
  const scores = useMemo(() => new Map(items.map((n) => [n.id, score(n, profile)])), [items, profile])
  const rel = (n: NewsItem) => scores.get(n.id) ?? score(n, profile)
  const top = Math.max(1, ...[...scores.values()].map((x) => x.score))
  const saved = new Set(bookmarks.items.map((b) => b.newsId))
  const list = useMemo(() => {
    const src = view === 'saved' ? bookmarks.items.map((b) => b.item) : items
    return src.filter((n) => (kind === 'all' || n.sourceKind === kind) && (view !== 'new' || news.isNew(n)) && (view !== 'unread' || !news.isRead(n)) && (!q || (n.title + n.summary + n.authors).toLowerCase().includes(q.toLowerCase())))
      .sort((a, b) => (sort === 'foryou' ? rel(b).score - rel(a).score : 0) || b.published.localeCompare(a.published))
  }, [items, kind, view, q, bookmarks.items, scores, sort, news.read, news.lastVisit]) // eslint-disable-line react-hooks/exhaustive-deps
  const toggleSave = async (n: NewsItem) => {
    const b = bookmarks.items.find((x) => x.newsId === n.id)
    if (b) await bookmarks.remove(b.id)
    else await bookmarks.upsert({ id: uid(), newsId: n.id, item: n, createdAt: nowIso() })
  }
  const summarize = async (n: NewsItem) => {
    setSummary({ ...summary, [n.id]: '…' })
    try {
      const t = await chat([{ role: 'user', content: `Summarise for a hardware-security PhD researcher (PUFs, side channels, IoT authentication) in 3 bullet points, then one line "Relevance:" with why it matters or doesn't. Title: ${n.title}\n\nAbstract/summary: ${n.summary}` }])
      setSummary((s) => ({ ...s, [n.id]: t }))
    } catch (e) { setSummary((s) => ({ ...s, [n.id]: String((e as Error).message) })) }
  }
  const toLibrary = async (n: NewsItem) => {
    const ref = parseRef(n.url) ?? {}
    const dup = findDuplicate(docs.items, { title: n.title, arxivId: ref.arxivId, doi: ref.doi })
    if (dup) { setToast(`Already in your library: “${dup.title.slice(0, 60)}”`); return }
    await docs.upsert({ id: uid(), title: n.title, authors: n.authors ?? '', category: n.sourceKind === 'blog' ? 'article' : 'paper', tags: n.tags, url: n.url, arxivId: ref.arxivId, doi: ref.doi, abstract: n.summary, notes: '', status: 'to-read', chapterLinks: [], createdAt: nowIso(), updatedAt: nowIso() })
    setToast('Added to your library. Open it there to fetch the PDF.')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">News feed</div>
          <h1 className="h1 mt-1">What’s new in hardware security</h1>
          <p className="mt-1 text-sm text-ink-400">arXiv, IACR ePrint, NVD CVEs, security blogs and YouTube talks. {canRefreshOnDevice ? 'The app refreshes them itself every 6 hours and keeps a copy for offline reading.' : 'This web build shows the copy refreshed daily on GitHub.'}{updated && ` Updated ${new Date(updated).toLocaleString()}.`}</p>
          {news.error && <p className="mt-1 text-xs text-rose-300">Refresh failed: {news.error} (showing the saved copy)</p>}
        </div>
        <button className="btn-ghost" onClick={load} disabled={loading}><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> {loading ? 'Updating…' : 'Refresh'}</button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 flex-1 basis-full items-center gap-2 sm:basis-auto rounded-xl border border-white/10 bg-ink-950/60 px-3"><Search size={16} className="text-ink-400" /><input className="w-full bg-transparent py-2 text-sm outline-none" placeholder="Search the feed…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <Segmented value={view} onChange={setView} options={[{ value: 'all', label: `All (${items.length})` }, { value: 'new', label: `New (${items.filter(news.isNew).length})` }, { value: 'unread', label: 'Unread' }, { value: 'saved', label: `Saved (${bookmarks.items.length})` }]} />
        <Segmented value={sort} onChange={setSort} options={[{ value: 'foryou', label: 'For you' }, { value: 'newest', label: 'Newest' }]} />
        <select className="input w-auto max-w-full" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} aria-label="Source">
          <option value="all">All sources</option>
          {(Object.keys(KIND_LABEL) as NewsItem['sourceKind'][]).filter((k) => k !== 'conference').map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
        </select>
      </div>
      {toast && <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-2.5 text-sm" onClick={() => setToast(null)}>{toast}<span className="text-xs text-ink-400">dismiss</span></div>}
      <details className="card p-3 text-sm">
        <summary className="cursor-pointer font-semibold">Ranking: your research profile</summary>
        <input className="input mt-2" value={custom} onChange={(e) => { setCustom(e.target.value); localStorage.setItem('hwsec.news.keywords', e.target.value) }} />
        <p className="mt-1 text-xs text-ink-400">“For you” ranks items by these keywords (strongest), your collection names, the tags and titles of papers you are reading, and your PhD task titles, with newer items favoured. The chip on each item shows the terms it matched.</p>
        <div className="mt-2 flex flex-wrap gap-1">{[...profile.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([t, w]) => <span key={t} className="chip text-[10px]" style={{ opacity: 0.45 + w / 10 }}>{t}</span>)}</div>
      </details>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-3">
          {!loading && list.length === 0 && <Empty icon={<RefreshCw size={30} />} title={view === 'saved' ? 'No saved items' : view === 'all' ? 'Feed not loaded yet' : 'Nothing here'}>{view === 'saved' ? 'Bookmark items to keep them here.' : 'The daily GitHub Action writes public/data/news.json. Run the “News feed” workflow once from the Actions tab, or locally: npm run news.'}</Empty>}
          {list.slice(0, 150).map((n) => (
            <article key={n.id} className={`card min-w-0 overflow-hidden p-4 ${news.isRead(n) ? 'opacity-75' : ''}`}>
              <div className={n.thumb ? 'flex flex-col gap-3 sm:flex-row' : ''}>
                {n.thumb && (
                  <a href={n.url} target="_blank" rel="noreferrer" onClick={() => markRead(n.id)} className="relative block shrink-0 overflow-hidden rounded-xl sm:w-48">
                    <img src={n.thumb} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                    <span className="absolute inset-0 grid place-items-center bg-black/25"><span className="grid h-10 w-10 place-items-center rounded-full bg-[#ff3b30] text-[#fff]"><Play size={18} fill="currentColor" /></span></span>
                  </a>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="chip max-w-full truncate" style={{ color: KIND_COLOR[n.sourceKind], borderColor: KIND_COLOR[n.sourceKind] + '66' }}>{n.source}</span>
                    {n.severity && <span className="chip text-amber-300">{n.severity}</span>}
                    <span className="text-ink-400">{n.published.slice(0, 10)}</span>
                    {rel(n).score > 0 && <span className="chip text-emerald-300" title="Matched your keywords, library and PhD plan">{Math.round((rel(n).score / top) * 100)}% for you · {rel(n).why.join(', ')}</span>}
                    {news.isNew(n) && <span className="chip border-indigo-400/50 text-indigo-200">new</span>}
                  </div>
                  <a href={n.url} target="_blank" rel="noreferrer" onClick={() => markRead(n.id)} className="mt-2 line-clamp-3 block break-words font-semibold leading-snug hover:text-indigo-300">{n.title}</a>
                  {n.authors && <div className="mt-0.5 truncate text-xs text-ink-400">{n.authors}</div>}
                  <p className="mt-2 line-clamp-3 break-words text-sm text-ink-300">{n.summary}</p>
                </div>
              </div>
              {summary[n.id] && <div className="mt-2 break-words rounded-lg bg-indigo-500/[.07] p-3 text-sm"><div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">AI summary · based on the {n.sourceKind === 'cve' ? 'CVE description' : n.sourceKind === 'video' ? 'video description' : n.sourceKind === 'blog' ? 'post excerpt' : 'abstract'} only, not the full {n.sourceKind === 'video' ? 'video' : 'text'}</div>{summary[n.id] === '…' ? '…' : <Answer text={summary[n.id]} />}</div>}
              <div className="mt-3 flex flex-wrap gap-1.5">
                <a className="btn-primary px-2.5 py-1.5 text-xs" href={n.url} target="_blank" rel="noreferrer" onClick={() => markRead(n.id)}>{n.thumb ? <Play size={14} /> : <ExternalLink size={14} />} {n.thumb ? 'Watch' : 'Open'}</a>
                <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => toggleSave(n)}>{saved.has(n.id) ? <BookmarkCheck size={14} className="text-amber-300" /> : <Bookmark size={14} />} {saved.has(n.id) ? 'Saved' : 'Save'}</button>
                {!n.thumb && <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => toLibrary(n)}><Plus size={14} /> Library</button>}
                <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => summarize(n)} disabled={!aiReady()} title={aiReady() ? '' : 'Configure an AI key in Settings'}><Bot size={14} /> AI summary</button>
              </div>
            </article>
          ))}
        </div>
        <aside className="space-y-3">
          <div className="card p-4">
            <div className="font-semibold">Venues to watch</div>
            <div className="mt-2 space-y-2">{VENUES.map((v) => <a key={v.name} href={v.url} target="_blank" rel="noreferrer" className="block rounded-lg p-2 text-sm hover:bg-white/[.04]"><div className="font-medium">{v.name} <ExternalLink size={11} className="inline" /></div><div className="text-xs text-ink-400">{v.note}</div></a>)}</div>
            <p className="mt-2 text-xs text-ink-500">Deadlines change every year; check each site.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
