/**
 * Sends the APK of a main build to the in-app updater (see supabase/functions/publish-app). Runs in GitHub Actions with
 * `id-token: write`. Does nothing when this version is already published, so only a version bump reaches the phones.
 *   node scripts/publish-app.mjs hwsec-hub-debug.apk
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const PART = 45 * 1024 * 1024 // the free plan refuses files above 50 MB
const env = readFileSync('.env.production', 'utf8')
const base = env.match(/^VITE_SUPABASE_URL=(.+)$/m)[1].trim()
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const code = Number(readFileSync('android/app/build.gradle', 'utf8').match(/versionCode (\d+)/)[1])
const notes = (readFileSync('CHANGELOG.md', 'utf8').split(/^## /m).find((s) => s.startsWith(version)) ?? '').split('\n').slice(1).join('\n').trim()
const apk = readFileSync(process.argv[2])
const parts = Math.ceil(apk.length / PART)
const manifest = { version, code, size: apk.length, sha256: createHash('sha256').update(apk).digest('hex'), parts, notes }

async function call(action) {
  // a fresh token each time: they live for about five minutes
  const t = await fetch(`${process.env.ACTIONS_ID_TOKEN_REQUEST_URL}&audience=hwsec-hub-app-updates`, { headers: { authorization: `Bearer ${process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}` } })
  const r = await fetch(`${base}/functions/v1/publish-app`, { method: 'POST', headers: { authorization: `Bearer ${(await t.json()).value}`, 'content-type': 'application/json' }, body: JSON.stringify({ action, manifest }) })
  const body = await r.text()
  if (!r.ok) throw new Error(`${action}: ${r.status} ${body}`)
  return JSON.parse(body)
}

const start = await call('start')
if (start.current) console.log(`Version ${version} (or a newer one) is already published. Raise the version to publish this build.`)
else {
  for (const [i, { path, url }] of start.uploads.entries()) {
    const r = await fetch(url, { method: 'PUT', headers: { 'content-type': 'application/octet-stream', 'cache-control': 'max-age=31536000' }, body: apk.subarray(i * PART, (i + 1) * PART) })
    if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`)
    console.log(`uploaded ${path}`)
  }
  await call('finish')
  console.log(`Version ${version} is out.`)
}
