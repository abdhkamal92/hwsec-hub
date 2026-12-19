import { Cloud, Download, KeyRound, LogOut, Upload } from 'lucide-react'
import { useState } from 'react'
import { useTheme } from '../App'
import { Segmented } from '../components/ui'
import { type AiSettings, listGeminiModels, loadAi, type ProviderId, saveAi } from '../lib/ai'
import { exportAll, importAll, migrateLocalToCloud, useBackendKind } from '../lib/store'
import { getSupabase, supabaseConfigured, useSession } from '../lib/supabase'

function Section({ title, children, icon }: { title: string; children: React.ReactNode; icon: React.ReactNode }) {
  return <section className="card p-5"><h2 className="mb-4 flex items-center gap-2 font-semibold">{icon}{title}</h2>{children}</section>
}

export default function SettingsPage() {
  const [theme, setTheme] = useTheme()
  const [ai, setAi] = useState<AiSettings>(loadAi())
  const [models, setModels] = useState<string[]>([])
  const [msg, setMsg] = useState<string | null>(null)
  const session = useSession()
  const kind = useBackendKind()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const upd = (p: Partial<AiSettings>) => { const n = { ...ai, ...p }; setAi(n); saveAi(n) }
  const fetchModels = async () => { try { setModels(await listGeminiModels(ai.geminiKey)); setMsg(null) } catch (e) { setMsg(String((e as Error).message)) } }
  const sb = getSupabase()
  const signIn = async (mode: 'password' | 'signup' | 'magic') => {
    if (!sb) return
    const r = mode === 'magic' ? await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + window.location.pathname } })
      : mode === 'signup' ? await sb.auth.signUp({ email, password }) : await sb.auth.signInWithPassword({ email, password })
    setMsg(r.error ? r.error.message : mode === 'magic' ? 'Check your email for the sign-in link.' : mode === 'signup' ? 'Account created. Confirm your email if required.' : 'Signed in.')
  }
  const doExport = async () => {
    const blob = new Blob([JSON.stringify(await exportAll(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `hwsec-hub-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
  }
  const doImport = async (f: File) => { await importAll(JSON.parse(await f.text())); setMsg('Imported.') }
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div><div className="eyebrow">Settings</div><h1 className="h1 mt-1">Preferences, AI and sync</h1></div>
      {msg && <div className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 p-3 text-sm">{msg}</div>}

      <Section title="Appearance" icon={<span>🎨</span>}>
        <Segmented value={theme} onChange={setTheme} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} />
      </Section>

      <Section title="AI provider" icon={<KeyRound size={18} />}>
        <Segmented value={ai.provider} onChange={(v: ProviderId) => upd({ provider: v })} options={[{ value: 'gemini', label: 'Gemini (free tier)' }, { value: 'claude', label: 'Claude API' }, { value: 'proxy', label: 'Supabase proxy' }]} />
        <div className="mt-4 space-y-3">
          {ai.provider === 'gemini' && (<>
            <div><label className="label">Gemini API key</label><input className="input font-mono" type="password" value={ai.geminiKey} onChange={(e) => upd({ geminiKey: e.target.value })} placeholder="from aistudio.google.com/apikey" /></div>
            <div className="flex gap-2">
              <div className="flex-1"><label className="label">Model</label><input className="input font-mono" list="gm" value={ai.geminiModel} onChange={(e) => upd({ geminiModel: e.target.value })} /><datalist id="gm">{models.map((m) => <option key={m} value={m} />)}</datalist></div>
              <button className="btn-ghost self-end" onClick={fetchModels} disabled={!ai.geminiKey}>List models</button>
            </div>
            <p className="text-xs text-ink-400">Free-tier limits and available models change; “List models” shows what your key can use. On the free tier Google may use prompts to improve its products — fine for open-access papers, not for unpublished results.</p>
          </>)}
          {ai.provider === 'claude' && (<>
            <div><label className="label">Anthropic API key</label><input className="input font-mono" type="password" value={ai.claudeKey} onChange={(e) => upd({ claudeKey: e.target.value })} placeholder="sk-ant-…" /></div>
            <div><label className="label">Model</label><input className="input font-mono" value={ai.claudeModel} onChange={(e) => upd({ claudeModel: e.target.value })} /></div>
            <p className="text-xs text-ink-400">Pay-as-you-go from console.anthropic.com; a Claude.ai subscription does not include API usage. The key is used directly from this device.</p>
          </>)}
          {ai.provider === 'proxy' && (<>
            <div><label className="label">Edge function URL</label><input className="input font-mono" value={ai.proxyUrl} onChange={(e) => upd({ proxyUrl: e.target.value })} placeholder="https://<project>.supabase.co/functions/v1/ai-proxy" /></div>
            <p className="text-xs text-ink-400">For multi-user use: keys stay server-side in Supabase secrets; only signed-in users can call it. See supabase/functions/ai-proxy.</p>
          </>)}
        </div>
      </Section>

      <Section title="Cloud sync & accounts" icon={<Cloud size={18} />}>
        <div className="mb-3 text-sm">Current storage: <b>{kind === 'supabase' ? 'Supabase (cloud)' : 'this device only (IndexedDB)'}</b></div>
        {!supabaseConfigured ? (
          <p className="text-sm text-ink-400">Supabase is not configured in this build. Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see README) to enable sign-in, sync between web and Android, and sharing with your supervisor.</p>
        ) : session ? (
          <div className="space-y-3">
            <div className="text-sm">Signed in as <b>{session.user.email}</b></div>
            <div className="flex flex-wrap gap-2">
              <button className="btn-ghost" onClick={async () => setMsg(`Copied ${await migrateLocalToCloud()} records and all PDFs from this device to the cloud.`)}><Upload size={15} /> Copy device data to cloud</button>
              <button className="btn-ghost" onClick={() => sb?.auth.signOut()}><LogOut size={15} /> Sign out</button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <input className="input" type="email" placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="input" type="password" placeholder="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" onClick={() => signIn('password')}>Sign in</button>
              <button className="btn-ghost" onClick={() => signIn('signup')}>Create account</button>
              <button className="btn-ghost" onClick={() => signIn('magic')} disabled={!email}>Email me a link</button>
            </div>
          </div>
        )}
      </Section>

      <Section title="Backup" icon={<Download size={18} />}>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={doExport}><Download size={15} /> Export JSON</button>
          <label className="btn-ghost cursor-pointer"><Upload size={15} /> Import JSON<input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} /></label>
        </div>
        <p className="mt-2 text-xs text-ink-400">Exports library metadata, PhD items, quiz history, reading marks and bookmarks (PDF files are not included).</p>
      </Section>

      <div className="text-center text-xs text-ink-500">Hardware Security Hub · built on “Hardware Security: Zero to Hero” · open source code, book content © its author</div>
    </div>
  )
}
