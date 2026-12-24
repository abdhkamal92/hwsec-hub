import { getSecret, initSecrets, secretsAreSecure, setSecret } from './secure'
/**
 * AI provider abstraction. Gemini (free tier) is the default; Claude can be swapped in.
 * Keys live only on this device: Android Keystore on the phone (see lib/secure.ts), localStorage on the web. For a multi-user deployment, move the call into the
 * Supabase Edge Function in supabase/functions/ai-proxy so keys never reach the browser.
 */
export type ProviderId = 'gemini' | 'claude' | 'proxy'

export interface AiSettings {
  provider: ProviderId
  geminiKey: string
  geminiModel: string
  claudeKey: string
  claudeModel: string
  proxyUrl: string // Supabase Edge Function URL
}

const KEY = 'hwsec.ai.settings'
export const defaultAi: AiSettings = {
  provider: 'gemini',
  geminiKey: '',
  // alias that Google keeps pointing at the current Flash model; use "List models" in Settings to pick another
  geminiModel: 'gemini-flash-latest',
  claudeKey: '',
  claudeModel: 'claude-haiku-5-5',
  proxyUrl: '',
}

function stored(): AiSettings {
  try {
    return { ...defaultAi, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return defaultAi
  }
}
/** Call once at start-up: loads keys from secure storage and removes them from localStorage on the phone. */
export async function initAi() {
  const s = stored()
  await initSecrets({ geminiKey: s.geminiKey, claudeKey: s.claudeKey })
  if (secretsAreSecure && (s.geminiKey || s.claudeKey)) localStorage.setItem(KEY, JSON.stringify({ ...s, geminiKey: '', claudeKey: '' }))
}
export function loadAi(): AiSettings {
  return { ...stored(), geminiKey: getSecret('geminiKey'), claudeKey: getSecret('claudeKey') }
}
export function saveAi(s: AiSettings) {
  setSecret('geminiKey', s.geminiKey)
  setSecret('claudeKey', s.claudeKey)
  localStorage.setItem(KEY, JSON.stringify(secretsAreSecure ? { ...s, geminiKey: '', claudeKey: '' } : s))
}
export function aiReady(s = loadAi()) {
  return (s.provider === 'gemini' && !!s.geminiKey) || (s.provider === 'claude' && !!s.claudeKey) || (s.provider === 'proxy' && !!s.proxyUrl)
}

export interface ChatMsg {
  role: 'user' | 'assistant'
  content: string
}
export interface Attachment {
  mime: string // application/pdf
  base64: string
  name: string
}

export const SYSTEM_PROMPT = `You are a rigorous hardware-security tutor and research assistant for a PhD researcher (analog IC engineer; research on PUF-based authentication and blockchain-IoT).
Be precise and technical. Separate verified facts from assumptions. When unsure, say so. Use short sections and equations in plain text when useful.
When documents are provided, ground answers in them. Cite pages as (p. N) and reference-book sections as (§x.y), only for pages/sections you were actually given. If the provided text does not contain the answer, say so instead of guessing.`

export async function blobToBase64(b: Blob): Promise<string> {
  const buf = new Uint8Array(await b.arrayBuffer())
  let s = ''
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(s)
}

export async function listGeminiModels(key: string): Promise<string[]> {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}&pageSize=200`)
  if (!r.ok) throw new Error(`Gemini: ${r.status} ${await r.text()}`)
  const j = await r.json()
  return (j.models ?? [])
    .filter((m: { supportedGenerationMethods?: string[] }) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m: { name: string }) => m.name.replace(/^models\//, ''))
}

/** Error with a message meant for the user (rate limits, missing key). */
export class AiError extends Error {}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** Seconds Gemini asks us to wait (RetryInfo.retryDelay like "23s"), if it says. */
const retryAfter = (body: string) => { const m = body.match(/"retryDelay":\s*"(\d+(?:\.\d+)?)s"/); return m ? Math.ceil(Number(m[1])) : null }
const FALLBACK_MODEL = 'gemini-flash-lite-latest'
let status: ((s: string) => void) | undefined
/** Optional progress line for the UI ("waiting for the rate limit…"). */
export function onAiStatus(f?: (s: string) => void) { status = f }

async function gemini(s: AiSettings, msgs: ChatMsg[], system: string, att?: Attachment, model = s.geminiModel, attempt = 0): Promise<string> {
  const contents = msgs.map((m, i) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [
      ...(att && i === 0 ? [{ inline_data: { mime_type: att.mime, data: att.base64 } }] : []),
      { text: m.content },
    ],
  }))
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(s.geminiKey)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ system_instruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.3 } }),
    },
  )
  if (r.status === 429 || r.status === 503) {
    const body = await r.text()
    const wait = retryAfter(body)
    const daily = /per ?day|PerDay|daily/i.test(body)
    if (!daily && attempt < 2 && (wait === null || wait <= 40)) {
      const w = wait ?? (r.status === 503 ? 4 : 15) * (attempt + 1)
      status?.(`Gemini is busy or rate-limited; retrying in ${w}s…`)
      await sleep(w * 1000)
      status?.('')
      return gemini(s, msgs, system, att, model, attempt + 1)
    }
    if (model !== FALLBACK_MODEL) {
      status?.('Free-tier limit reached for this model; trying the lighter Flash-Lite model…')
      try { return await gemini(s, msgs, system, att, FALLBACK_MODEL, 2) } catch (e) { if (e instanceof AiError) throw e } finally { status?.('') }
    }
    throw new AiError(daily
      ? 'You have used today\'s free Gemini quota. It resets daily (midnight Pacific time). You can keep reading and try again later, or add a key with billing in Settings.'
      : `Gemini's free tier is rate-limited right now${wait ? `; try again in about ${wait}s` : ''}. Shorter questions and fewer pages help.`)
  }
  if (r.status === 400 && /API key not valid/i.test(await r.clone().text())) throw new AiError('The Gemini API key was rejected. Check it in Settings.')
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 400)}`)
  const j = await r.json()
  const txt = (j.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('')
  if (!txt && j.candidates?.[0]?.finishReason) return `(No answer: the model stopped with reason ${j.candidates[0].finishReason}.)`
  return txt || '(empty response)'
}

async function claude(s: AiSettings, msgs: ChatMsg[], system: string, att?: Attachment) {
  const messages = msgs.map((m, i) => ({
    role: m.role,
    content: [
      ...(att && i === 0 ? [{ type: 'document', source: { type: 'base64', media_type: att.mime, data: att.base64 } }] : []),
      { type: 'text', text: m.content },
    ],
  }))
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': s.claudeKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({ model: s.claudeModel, max_tokens: 2048, system, messages }),
  })
  if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 400)}`)
  const j = await r.json()
  return (j.content ?? []).map((c: { text?: string }) => c.text ?? '').join('')
}

async function proxy(s: AiSettings, msgs: ChatMsg[], system: string, att?: Attachment) {
  const { getSupabase } = await import('./supabase')
  const token = (await getSupabase()?.auth.getSession())?.data.session?.access_token
  const r = await fetch(s.proxyUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ messages: msgs, system, attachment: att }),
  })
  if (!r.ok) throw new Error(`AI proxy ${r.status}: ${(await r.text()).slice(0, 400)}`)
  return (await r.json()).text as string
}

export async function chat(msgs: ChatMsg[], opts: { system?: string; attachment?: Attachment } = {}) {
  const s = loadAi()
  const system = opts.system ?? SYSTEM_PROMPT
  if (s.provider === 'claude') return claude(s, msgs, system, opts.attachment)
  if (s.provider === 'proxy') return proxy(s, msgs, system, opts.attachment)
  return gemini(s, msgs, system, opts.attachment)
}
