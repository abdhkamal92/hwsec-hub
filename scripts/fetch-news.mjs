#!/usr/bin/env node
// Builds public/data/news.json. Runs daily in GitHub Actions (.github/workflows/news.yml) or locally: `npm run news`.
// The sources and parsers live in src/lib/newsFeed.ts (shared with the Android app); Node 24 runs it via type stripping.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fetchAllNews, mergeNews } from '../src/lib/newsFeed.ts'

const OUT = 'public/data/news.json'
const get = async (url, headers = {}) => {
  const r = await fetch(url, { headers: { 'user-agent': 'hwsec-hub-newsbot/1.0 (+github actions)', ...headers } })
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r.text()
}
const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')).items ?? [] : []
const fresh = await fetchAllNews(get, { nvdKey: process.env.NVD_API_KEY, log: (...a) => console.warn(...a) })
const items = mergeNews(prev, fresh)
mkdirSync('public/data', { recursive: true })
writeFileSync(OUT, JSON.stringify({ updatedAt: new Date().toISOString(), count: items.length, items }, null, 0))
console.log(`news.json: ${items.length} items (${fresh.length} fetched now)`)
