/**
 * Publishes an Android build for the in-app updater. Called only by .github/workflows/android.yml on main.
 * There is no shared secret: GitHub signs a short-lived token for the workflow run (OIDC), and this function accepts it
 * only for this repository, its main branch and that workflow file.
 *
 * POST {action: 'start', manifest}  -> {current: true} when this version is already out, or {uploads: [{path, url}]}
 * POST {action: 'finish', manifest} -> checks that every part arrived, makes it the latest and deletes older versions
 */
import { createClient } from 'npm:@supabase/supabase-js@2'
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@5'

const REPO = 'abdhkamal92/hwsec-hub'
const ISSUER = 'https://token.actions.githubusercontent.com'
const AUDIENCE = 'hwsec-hub-app-updates'
const BUCKET = 'app-updates'
const LATEST = 'android/latest.json'
const jwks = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks`))

interface Manifest { version: string; code: number; size: number; sha256: string; parts: number; notes: string; at: string }
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function clean(m: Partial<Manifest> | undefined): Manifest | null {
  if (!m || !/^\d+\.\d+\.\d+$/.test(m.version ?? '') || !/^[0-9a-f]{64}$/.test(m.sha256 ?? '')) return null
  const int = (n: unknown, max: number) => Number.isInteger(n) && (n as number) > 0 && (n as number) <= max
  if (!int(m.code, 1e9) || !int(m.size, 500e6) || !int(m.parts, 12)) return null
  return { version: m.version!, code: m.code!, size: m.size!, sha256: m.sha256!, parts: m.parts!, notes: String(m.notes ?? '').slice(0, 4000), at: new Date().toISOString() }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405, { error: 'POST only' })
  try {
    const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '')
    const { payload } = await jwtVerify(token, jwks, { issuer: ISSUER, audience: AUDIENCE })
    if (payload.repository !== REPO || payload.ref !== 'refs/heads/main' || payload.workflow_ref !== `${REPO}/.github/workflows/android.yml@refs/heads/main`) throw new Error('wrong workflow')
  } catch { return reply(401, { error: 'not allowed' }) }

  const { action, manifest } = await req.json().catch(() => ({})) as { action?: string; manifest?: Partial<Manifest> }
  const m = clean(manifest)
  if (!m) return reply(400, { error: 'bad manifest' })
  const store = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!).storage.from(BUCKET)
  const paths = Array.from({ length: m.parts }, (_, i) => `android/${m.version}/part-${i}`)

  if (action === 'start') {
    const old = await store.download(LATEST)
    const latest = old.data ? JSON.parse(await old.data.text()) as Manifest : null
    if (latest && latest.code >= m.code) return reply(200, { current: true })
    const uploads = []
    for (const path of paths) {
      const { data, error } = await store.createSignedUploadUrl(path, { upsert: true })
      if (error) return reply(500, { error: error.message })
      uploads.push({ path, url: data.signedUrl })
    }
    return reply(200, { uploads })
  }
  if (action === 'finish') {
    const { data: files, error } = await store.list(`android/${m.version}`, { limit: 100 })
    if (error) return reply(500, { error: error.message })
    const size = paths.reduce((n, p) => n + Number(files.find((f) => `android/${m.version}/${f.name}` === p)?.metadata?.size ?? NaN), 0)
    if (size !== m.size) return reply(409, { error: `the parts add up to ${size} bytes, not ${m.size}` })
    const put = await store.upload(LATEST, JSON.stringify(m), { contentType: 'application/json', upsert: true, cacheControl: '0' })
    if (put.error) return reply(500, { error: put.error.message })
    const { data: all } = await store.list('android', { limit: 100 })
    for (const dir of all ?? []) {
      if (dir.id || dir.name === m.version) continue // files have an id, folders do not
      const { data: old } = await store.list(`android/${dir.name}`, { limit: 100 })
      if (old?.length) await store.remove(old.map((f) => `android/${dir.name}/${f.name}`))
    }
    return reply(200, { published: m.version })
  }
  return reply(400, { error: 'unknown action' })
})
