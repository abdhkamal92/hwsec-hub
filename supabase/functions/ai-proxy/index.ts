// Supabase Edge Function: server-side AI proxy so API keys never reach the browser.
// Deploy:  supabase functions deploy ai-proxy
// Secrets: supabase secrets set AI_PROVIDER=gemini GEMINI_API_KEY=... [GEMINI_MODEL=gemini-flash-latest]
//          or AI_PROVIDER=claude ANTHROPIC_API_KEY=... [CLAUDE_MODEL=claude-haiku-5-5]
// Only signed-in users of your project can call it (Supabase verifies the JWT before this runs).

interface ChatMsg { role: 'user' | 'assistant'; content: string }
interface Attachment { mime: string; base64: string; name: string }

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, apikey, x-client-info',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } })

async function gemini(msgs: ChatMsg[], system: string, att?: Attachment) {
  const key = Deno.env.get('GEMINI_API_KEY')
  if (!key) throw new Error('GEMINI_API_KEY is not set')
  const model = Deno.env.get('GEMINI_MODEL') ?? 'gemini-flash-latest'
  const contents = msgs.map((m, i) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [...(att && i === 0 ? [{ inline_data: { mime_type: att.mime, data: att.base64 } }] : []), { text: m.content }],
  }))
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ system_instruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.3 } }),
  })
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 300)}`)
  const j = await r.json()
  return (j.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('')
}

async function claude(msgs: ChatMsg[], system: string, att?: Attachment) {
  const key = Deno.env.get('ANTHROPIC_API_KEY')
  if (!key) throw new Error('ANTHROPIC_API_KEY is not set')
  const model = Deno.env.get('CLAUDE_MODEL') ?? 'claude-haiku-5-5'
  const messages = msgs.map((m, i) => ({
    role: m.role,
    content: [
      ...(att && i === 0 ? [{ type: 'document', source: { type: 'base64', media_type: att.mime, data: att.base64 } }] : []),
      { type: 'text', text: m.content },
    ],
  }))
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: 2048, system, messages }),
  })
  if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 300)}`)
  const j = await r.json()
  return (j.content ?? []).map((c: { text?: string }) => c.text ?? '').join('')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)
  try {
    const { messages, system = '', attachment } = await req.json()
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 60) return json({ error: 'bad messages' }, 400)
    if (attachment && attachment.base64?.length > 25_000_000) return json({ error: 'attachment too large' }, 413)
    const provider = Deno.env.get('AI_PROVIDER') ?? 'gemini'
    const text = provider === 'claude' ? await claude(messages, system, attachment) : await gemini(messages, system, attachment)
    return json({ text })
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 502)
  }
})
