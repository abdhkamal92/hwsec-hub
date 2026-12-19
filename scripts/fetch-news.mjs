#!/usr/bin/env node
// Builds public/data/news.json from open feeds. Runs daily in GitHub Actions (.github/workflows/news.yml) or locally: `npm run news`.
// No dependencies: Node 20+ fetch and a tolerant regex XML reader (feeds are simple RSS/Atom).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const OUT = 'public/data/news.json'
const DAYS = 45
const KEYWORDS = ['hardware', 'side-channel', 'side channel', 'power analysis', 'fault injection', 'glitch', 'PUF', 'physically unclonable', 'TRNG', 'Rowhammer',
  'speculative', 'Spectre', 'cache attack', 'Trojan', 'FPGA', 'ASIC', 'RTL', 'secure boot', 'TPM', 'TEE', 'SGX', 'TrustZone', 'enclave', 'masking',
  'post-quantum', 'ML-KEM', 'Kyber', 'Dilithium', 'ML-DSA', 'lattice', 'NTT', 'IoT', 'embedded', 'firmware', 'chiplet', 'attestation', 'root of trust', 'electromagnetic', 'laser']
const kwRe = new RegExp(KEYWORDS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const strip = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')); return m ? strip(m[1]) : '' }
const tags = (xml, t) => [...xml.matchAll(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'gi'))].map((m) => strip(m[1]))
const link = (xml) => { const a = xml.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i) || xml.match(/<link[^>]*href="([^"]+)"/i); return a ? a[1] : tag(xml, 'link') }
const id = (s) => { let h = 0; for (const c of s) h = (Math.imul(31, h) + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36) }
const tagsFor = (text) => KEYWORDS.filter((k) => text.toLowerCase().includes(k.toLowerCase())).slice(0, 5)

async function get(url, opts = {}) {
  const r = await fetch(url, { headers: { 'user-agent': 'hwsec-hub-newsbot/1.0 (+github actions)' }, ...opts })
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r
}

function parseFeed(xml, source, sourceKind, filter = true) {
  const entries = xml.match(/<(entry|item)[\s>][\s\S]*?<\/(entry|item)>/gi) ?? []
  return entries.map((e) => {
    const title = tag(e, 'title'), summary = (tag(e, 'summary') || tag(e, 'description') || tag(e, 'content')).slice(0, 900)
    const published = new Date(tag(e, 'published') || tag(e, 'pubDate') || tag(e, 'updated') || tag(e, 'dc:date') || Date.now()).toISOString()
    const authors = tags(e, 'name').join(', ') || tag(e, 'dc:creator') || tag(e, 'author')
    const url = link(e)
    return { id: id(url || title), source, sourceKind, title, url, summary, authors, published, tags: tagsFor(title + ' ' + summary) }
  }).filter((n) => n.title && n.url && (!filter || kwRe.test(n.title + ' ' + n.summary)))
}

async function arxiv() {
  const q = '(cat:cs.CR OR cat:cs.AR) AND (abs:hardware OR abs:"side-channel" OR abs:PUF OR abs:"fault injection" OR abs:Rowhammer OR abs:FPGA OR abs:"post-quantum" OR abs:Trojan OR abs:enclave)'
  const xml = await (await get(`https://export.arxiv.org/api/query?search_query=${encodeURIComponent(q)}&sortBy=submittedDate&sortOrder=descending&max_results=80`)).text()
  return parseFeed(xml, 'arXiv', 'arxiv', true)
}
async function eprint() {
  return parseFeed(await (await get('https://eprint.iacr.org/rss/rss.xml')).text(), 'IACR ePrint', 'eprint')
}
async function nvd() {
  const end = new Date(), start = new Date(Date.now() - 30 * 864e5)
  const out = []
  for (const kw of ['side-channel', 'Rowhammer', 'speculative execution', 'secure boot', 'TPM', 'firmware signature', 'fault injection', 'TrustZone']) {
    try {
      const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch=${encodeURIComponent(kw)}&pubStartDate=${start.toISOString()}&pubEndDate=${end.toISOString()}&resultsPerPage=20`
      const j = await (await get(url, process.env.NVD_API_KEY ? { headers: { apiKey: process.env.NVD_API_KEY } } : {})).json()
      for (const v of j.vulnerabilities ?? []) {
        const c = v.cve, desc = c.descriptions?.find((d) => d.lang === 'en')?.value ?? ''
        const m = c.metrics?.cvssMetricV31?.[0]?.cvssData ?? c.metrics?.cvssMetricV40?.[0]?.cvssData
        out.push({ id: id(c.id), source: 'NVD', sourceKind: 'cve', title: `${c.id}: ${desc.slice(0, 110)}${desc.length > 110 ? '…' : ''}`, url: `https://nvd.nist.gov/vuln/detail/${c.id}`, summary: desc, published: c.published, tags: [kw, ...tagsFor(desc)].slice(0, 5), severity: m ? `${m.baseSeverity} ${m.baseScore}` : undefined })
      }
    } catch (e) { console.warn('nvd', kw, e.message) }
    await sleep(process.env.NVD_API_KEY ? 800 : 6500) // public rate limit: 5 requests / 30 s
  }
  return out
}
const BLOGS = [
  ['Project Zero', 'https://googleprojectzero.blogspot.com/feeds/posts/default', true],
  ['Trail of Bits', 'https://blog.trailofbits.com/feed/', true],
  ['Schneier on Security', 'https://www.schneier.com/feed/atom/', true],
  ['bunnie:studios', 'https://www.bunniestudios.com/blog/?feed=rss2', false],
  ['Cloudflare Research', 'https://blog.cloudflare.com/tag/research/rss/', true],
]
async function blogs() {
  const out = []
  for (const [name, url, filter] of BLOGS) {
    try { out.push(...parseFeed(await (await get(url)).text(), name, 'blog', filter)) } catch (e) { console.warn('blog', name, e.message) }
  }
  return out
}

// YouTube: channels are given by handle and resolved to their RSS feed at run time, so a
// renamed or missing channel is skipped with a warning instead of breaking the feed.
// all=true: hardware-focused channel, keep every video; false: general conference channel, keyword filter.
const YOUTUBE = [
  ['@JoeGrand', true], ['@stacksmashing', true], ['@mattbrwn', true], ['@hardwear_io', true], ['@LiveOverflow', false],
  ['@NewAEtechnology', true], ['@BlackHatOfficialYT', false], ['@DEFCONConference', false], ['@mediacccde', false], ['@IACRtv', false],
]
async function youtube() {
  const out = []
  for (const [handle, all] of YOUTUBE) {
    try {
      const html = await (await get(`https://www.youtube.com/${handle}`, { headers: { 'user-agent': 'Mozilla/5.0', 'accept-language': 'en' } })).text()
      const cid = (html.match(/"channelId":"(UC[\w-]{22})"/) || html.match(/channel\/(UC[\w-]{22})/) || [])[1]
      if (!cid) throw new Error('channel id not found')
      const name = (html.match(/<meta property="og:title" content="([^"]+)"/) || [])[1] || handle
      const xml = await (await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`)).text()
      const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? []
      for (const e of entries) {
        const vid = tag(e, 'yt:videoId'), title = tag(e, 'title'), summary = tag(e, 'media:description').slice(0, 600)
        if (!vid || !(all || kwRe.test(title + ' ' + summary))) continue
        out.push({ id: id('yt' + vid), source: strip(name), sourceKind: 'video', title, url: `https://www.youtube.com/watch?v=${vid}`, summary, published: new Date(tag(e, 'published') || Date.now()).toISOString(), tags: tagsFor(title + ' ' + summary), thumb: `https://i.ytimg.com/vi/${vid}/mqdefault.jpg` })
      }
      console.log('youtube', handle, 'ok')
    } catch (e) { console.warn('youtube', handle, e.message) }
  }
  return out
}

const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')).items ?? [] : []
const results = await Promise.allSettled([arxiv(), eprint(), blogs(), nvd(), youtube()])
results.forEach((r, i) => r.status === 'rejected' && console.warn('source', i, r.reason?.message))
const fresh = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
const cutoff = new Date(Date.now() - DAYS * 864e5).toISOString()
const byId = new Map()
const videoCutoff = new Date(Date.now() - 365 * 864e5).toISOString() // channels post rarely
for (const n of [...prev, ...fresh]) if (n.published >= (n.sourceKind === 'video' ? videoCutoff : cutoff)) byId.set(n.id, n)
const items = [...byId.values()].sort((a, b) => b.published.localeCompare(a.published)).slice(0, 500)
mkdirSync('public/data', { recursive: true })
writeFileSync(OUT, JSON.stringify({ updatedAt: new Date().toISOString(), count: items.length, items }, null, 0))
console.log(`news.json: ${items.length} items (${fresh.length} fetched now)`)
