/**
 * News sources and parsers, shared by the daily GitHub Action (scripts/fetch-news.mjs, run with Node's
 * TypeScript type stripping) and by the Android app, which refreshes the feed on the phone itself.
 * No dependencies: a tolerant regex reader is enough for these RSS/Atom feeds.
 */
import type { NewsItem } from './types'

export type Fetcher = (url: string, headers?: Record<string, string>) => Promise<string>
export interface FetchOptions { nvdKey?: string; nvdDelayMs?: number; log?: (...a: unknown[]) => void }

export const KEYWORDS = ['hardware', 'side-channel', 'side channel', 'power analysis', 'fault injection', 'glitch', 'PUF', 'physically unclonable', 'TRNG', 'Rowhammer',
  'speculative', 'Spectre', 'cache attack', 'Trojan', 'FPGA', 'ASIC', 'RTL', 'secure boot', 'TPM', 'TEE', 'SGX', 'TrustZone', 'enclave', 'masking',
  'post-quantum', 'ML-KEM', 'Kyber', 'Dilithium', 'ML-DSA', 'lattice', 'NTT', 'IoT', 'embedded', 'firmware', 'chiplet', 'attestation', 'root of trust', 'electromagnetic', 'laser']
const kwRe = new RegExp(KEYWORDS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i')
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const strip = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const tag = (xml: string, t: string) => { const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')); return m ? strip(m[1]) : '' }
const tags = (xml: string, t: string) => [...xml.matchAll(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'gi'))].map((m) => strip(m[1]))
const link = (xml: string) => { const a = xml.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i) || xml.match(/<link[^>]*href="([^"]+)"/i); return a ? a[1] : tag(xml, 'link') }
export const newsId = (s: string) => { let h = 0; for (const c of s) h = (Math.imul(31, h) + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36) }
const tagsFor = (text: string) => KEYWORDS.filter((k) => text.toLowerCase().includes(k.toLowerCase())).slice(0, 5)
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function parseFeed(xml: string, source: string, sourceKind: NewsItem['sourceKind'], filter = true): NewsItem[] {
  const entries = xml.match(/<(entry|item)[\s>][\s\S]*?<\/(entry|item)>/gi) ?? []
  return entries.map((e) => {
    const title = tag(e, 'title'), summary = (tag(e, 'summary') || tag(e, 'description') || tag(e, 'content')).slice(0, 900)
    const d = new Date(tag(e, 'published') || tag(e, 'pubDate') || tag(e, 'updated') || tag(e, 'dc:date') || Date.now())
    const published = (isNaN(d.getTime()) ? new Date() : d).toISOString()
    const authors = tags(e, 'name').join(', ') || tag(e, 'dc:creator') || tag(e, 'author')
    const url = link(e)
    return { id: newsId(url || title), source, sourceKind, title, url, summary, authors, published, tags: tagsFor(title + ' ' + summary) }
  }).filter((n) => n.title && n.url && (!filter || kwRe.test(n.title + ' ' + n.summary)))
}

async function arxiv(get: Fetcher) {
  const q = '(cat:cs.CR OR cat:cs.AR) AND (abs:hardware OR abs:"side-channel" OR abs:PUF OR abs:"fault injection" OR abs:Rowhammer OR abs:FPGA OR abs:"post-quantum" OR abs:Trojan OR abs:enclave)'
  return parseFeed(await get(`https://export.arxiv.org/api/query?search_query=${encodeURIComponent(q)}&sortBy=submittedDate&sortOrder=descending&max_results=80`), 'arXiv', 'arxiv', true)
}
async function eprint(get: Fetcher) {
  return parseFeed(await get('https://eprint.iacr.org/rss/rss.xml'), 'IACR ePrint', 'eprint')
}
interface NvdCve { id: string; published: string; descriptions?: { lang: string; value: string }[]; metrics?: Record<string, { cvssData: { baseSeverity: string; baseScore: number } }[]> }
async function nvd(get: Fetcher, o: FetchOptions) {
  const end = new Date(), start = new Date(Date.now() - 30 * 864e5)
  const out: NewsItem[] = []
  for (const kw of ['side-channel', 'Rowhammer', 'speculative execution', 'secure boot', 'TPM', 'firmware signature', 'fault injection', 'TrustZone']) {
    try {
      const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch=${encodeURIComponent(kw)}&pubStartDate=${start.toISOString()}&pubEndDate=${end.toISOString()}&resultsPerPage=20`
      const j = JSON.parse(await get(url, o.nvdKey ? { apiKey: o.nvdKey } : undefined)) as { vulnerabilities?: { cve: NvdCve }[] }
      for (const v of j.vulnerabilities ?? []) {
        const c = v.cve, desc = c.descriptions?.find((d) => d.lang === 'en')?.value ?? ''
        const m = c.metrics?.cvssMetricV31?.[0]?.cvssData ?? c.metrics?.cvssMetricV40?.[0]?.cvssData
        out.push({ id: newsId(c.id), source: 'NVD', sourceKind: 'cve', title: `${c.id}: ${desc.slice(0, 110)}${desc.length > 110 ? '…' : ''}`, url: `https://nvd.nist.gov/vuln/detail/${c.id}`, summary: desc, published: new Date(c.published).toISOString(), tags: [kw, ...tagsFor(desc)].slice(0, 5), severity: m ? `${m.baseSeverity} ${m.baseScore}` : undefined })
      }
    } catch (e) { o.log?.('nvd', kw, msg(e)) }
    await sleep(o.nvdDelayMs ?? (o.nvdKey ? 800 : 6500)) // public rate limit: 5 requests / 30 s
  }
  return out
}
const BLOGS: [string, string, boolean][] = [
  ['Project Zero', 'https://googleprojectzero.blogspot.com/feeds/posts/default', true],
  ['Trail of Bits', 'https://blog.trailofbits.com/feed/', true],
  ['Schneier on Security', 'https://www.schneier.com/feed/atom/', true],
  ['bunnie:studios', 'https://www.bunniestudios.com/blog/?feed=rss2', false],
  ['Cloudflare Research', 'https://blog.cloudflare.com/tag/research/rss/', true],
]
async function blogs(get: Fetcher, o: FetchOptions) {
  const out: NewsItem[] = []
  await Promise.all(BLOGS.map(async ([name, url, filter]) => {
    try { out.push(...parseFeed(await get(url), name, 'blog', filter)) } catch (e) { o.log?.('blog', name, msg(e)) }
  }))
  return out
}
// YouTube channels are given by handle and resolved to their RSS feed at run time, so a renamed or
// missing channel is skipped instead of breaking the feed. all=true keeps every video (hardware
// channels); false keeps only keyword matches (general conference channels).
const YOUTUBE: [string, boolean][] = [
  ['@JoeGrand', true], ['@stacksmashing', true], ['@mattbrwn', true], ['@hardwear_io', true], ['@LiveOverflow', false],
  ['@NewAEtechnology', true], ['@BlackHatOfficialYT', false], ['@DEFCONConference', false], ['@mediacccde', false], ['@IACRtv', false],
]
async function youtube(get: Fetcher, o: FetchOptions) {
  const out: NewsItem[] = []
  await Promise.all(YOUTUBE.map(async ([handle, all]) => {
    try {
      const html = await get(`https://www.youtube.com/${handle}`, { 'user-agent': 'Mozilla/5.0', 'accept-language': 'en' })
      const cid = (html.match(/"channelId":"(UC[\w-]{22})"/) || html.match(/channel\/(UC[\w-]{22})/) || [])[1]
      if (!cid) throw new Error('channel id not found')
      const name = (html.match(/<meta property="og:title" content="([^"]+)"/) || [])[1] || handle
      const xml = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`)
      for (const e of xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? []) {
        const vid = tag(e, 'yt:videoId'), title = tag(e, 'title'), summary = tag(e, 'media:description').slice(0, 600)
        if (!vid || !(all || kwRe.test(title + ' ' + summary))) continue
        out.push({ id: newsId('yt' + vid), source: strip(name), sourceKind: 'video', title, url: `https://www.youtube.com/watch?v=${vid}`, summary, published: new Date(tag(e, 'published') || Date.now()).toISOString(), tags: tagsFor(title + ' ' + summary), thumb: `https://i.ytimg.com/vi/${vid}/mqdefault.jpg` })
      }
      o.log?.('youtube', handle, 'ok')
    } catch (e) { o.log?.('youtube', handle, msg(e)) }
  }))
  return out
}

/** Fetch every source; a failing source is logged and skipped. */
export async function fetchAllNews(get: Fetcher, o: FetchOptions = {}) {
  const wrap = (name: string, p: Promise<NewsItem[]>) => p.catch((e) => { o.log?.('source', name, msg(e)); return [] as NewsItem[] })
  const parts = await Promise.all([wrap('arxiv', arxiv(get)), wrap('eprint', eprint(get)), wrap('blogs', blogs(get, o)), wrap('youtube', youtube(get, o)), wrap('nvd', nvd(get, o))])
  return parts.flat()
}

/** Merge new items into old ones, keep a time window (videos longer, channels post rarely), newest first. */
export function mergeNews(prev: NewsItem[], fresh: NewsItem[], days = 45, max = 500) {
  const cutoff = new Date(Date.now() - days * 864e5).toISOString()
  const videoCutoff = new Date(Date.now() - 365 * 864e5).toISOString()
  const byId = new Map<string, NewsItem>()
  for (const n of [...prev, ...fresh]) if (n.published >= (n.sourceKind === 'video' ? videoCutoff : cutoff)) byId.set(n.id, n)
  return [...byId.values()].sort((a, b) => b.published.localeCompare(a.published)).slice(0, max)
}
