import { BookMarked, Cloud, Download, Info, KeyRound, LayoutGrid, LogOut, ShieldCheck, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { DEFAULT_TABS, getTabs, NAV, TABS_KEY, useTheme } from '../App'
import changelog from '../../CHANGELOG.md?raw'
import { exportFull, importFull, saveOrShare } from '../lib/backup'
import { desktop } from '../lib/http'
import { secretsAreSecure } from '../lib/secure'
import { Segmented } from '../components/ui'
import { ZoteroSettings } from '../components/ZoteroSettings'
import { type AiSettings, listGeminiModels, loadAi, type ProviderId, saveAi } from '../lib/ai'
import { exportAll, importAll, migrateLocalToCloud, useBackendKind } from '../lib/store'
import { getSupabase, supabaseConfigured, useSession } from '../lib/supabase'

function Section({ title, children, icon }: { title: string; children: React.ReactNode; icon: React.ReactNode }) {
  return <section className="card p-5"><h2 className="mb-4 flex items-center gap-2 font-semibold">{icon}{title}</h2>{children}</section>
}

export default function SettingsPage() {
  const [theme, setTheme] = useTheme()
  const loc = useLocation()
  useEffect(() => { if (loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200) }, [loc.hash])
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
    const doImport = async (f: File) => { await importAll(JSON.parse(await f.text())); setMsg('Imported.') }
  const [busy, setBusy] = useState<string | null>(null)
  const fullExport = async () => {
    try { const z = await exportFull(setBusy); setBusy('Opening the share sheet…'); await saveOrShare(z, `hardware-security-hub-backup-${new Date().toISOString().slice(0, 10)}.zip`); setMsg(`Backup ready (${(z.size / 1e6).toFixed(1)} MB). Save it to Google Drive or Files.`) }
    catch (e) { setMsg(`Backup failed: ${(e as Error).message}`) } finally { setBusy(null) }
  }
  const fullImport = async (f: File) => {
    if (!confirm('Restore this backup? Items with the same id are overwritten; nothing is deleted.')) return
    try { const r = await importFull(f, setBusy); setMsg(`Restored, including ${r.files} files. Reopen pages to see everything.`) }
    catch (e) { setMsg(`Restore failed: ${(e as Error).message}`) } finally { setBusy(null) }
  }
  const [tabs, setTabsState] = useState<string[]>(getTabs)
  const toggleTab = (to: string) => {
    let t = tabs.includes(to) ? tabs.filter((x) => x !== to) : [...tabs, to]
    if (t.length > 4) t = t.slice(t.length - 4)
    setTabsState(t)
    if (t.length === 4) { localStorage.setItem(TABS_KEY, JSON.stringify(t)); window.dispatchEvent(new Event('hwsec-tabs')) }
  }
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div><div className="eyebrow">Settings</div><h1 className="h1 mt-1">Preferences, AI and sync</h1></div>
      {msg && <div className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 p-3 text-sm">{msg}</div>}

      <Section title="Appearance" icon={<span>🎨</span>}>
        <Segmented value={theme} onChange={setTheme} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} />
      </Section>

      <Section title="Bottom tabs (phone)" icon={<LayoutGrid size={18} />}>
        <p className="mb-3 text-sm text-ink-400">Pick exactly four. Everything else stays under “More”.</p>
        <div className="flex flex-wrap gap-2">
          {NAV.filter((n) => n.to !== '/settings').map((n) => (
            <button key={n.to} onClick={() => toggleTab(n.to)} className={`chip px-3 py-1.5 text-sm ${tabs.includes(n.to) ? 'border-indigo-400 bg-indigo-500/20 text-white' : ''}`}><n.icon size={14} /> {n.label}{tabs.includes(n.to) && <span className="font-mono text-[10px] text-indigo-200">{tabs.indexOf(n.to) + 1}</span>}</button>
          ))}
        </div>
        {tabs.length !== 4 && <p className="mt-2 text-xs text-amber-300">Select {4 - tabs.length} more.</p>}
        <button className="mt-3 text-xs text-ink-400 underline" onClick={() => { localStorage.setItem(TABS_KEY, JSON.stringify(DEFAULT_TABS)); setTabsState(DEFAULT_TABS); window.dispatchEvent(new Event('hwsec-tabs')) }}>Reset to Home · Book · Library · News</button>
      </Section>

      <Section title="AI provider" icon={<KeyRound size={18} />}>
        <p className="mb-3 flex items-center gap-2 text-xs text-ink-400"><ShieldCheck size={14} className={secretsAreSecure ? 'text-emerald-400' : 'text-amber-400'} />{desktop ? 'Keys are encrypted with the macOS Keychain on this Mac.' : secretsAreSecure ? 'Keys are encrypted with the Android Keystore on this phone.' : 'In the browser, keys are kept in this browser’s local storage.'}</p>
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

      <Section title="Zotero" icon={<BookMarked size={18} />}>
        <ZoteroSettings />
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
          <button className="btn-primary" onClick={fullExport} disabled={!!busy}><Download size={15} /> Full backup (.zip with PDFs)</button>
          <label className="btn-ghost cursor-pointer"><Upload size={15} /> Restore .zip<input type="file" accept=".zip,application/zip" className="hidden" onChange={(e) => e.target.files?.[0] && fullImport(e.target.files[0])} /></label>
        </div>
        {busy && <p className="mt-2 text-sm text-indigo-200">{busy}</p>}
        <p className="mt-2 text-xs text-ink-400">Includes the library with every PDF and book, PhD items, quiz history, reading progress and positions, saved news and reader settings. On the phone it opens the share sheet so you can keep it in Google Drive. API keys are not included.</p>
        <details className="mt-3 text-xs text-ink-400"><summary className="cursor-pointer">Metadata only (JSON)</summary>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={async () => saveOrShare(new Blob([JSON.stringify(await exportAll(), null, 2)], { type: 'application/json' }), `hwsec-hub-metadata-${new Date().toISOString().slice(0, 10)}.json`)}><Download size={15} /> Export JSON</button>
            <label className="btn-ghost cursor-pointer"><Upload size={15} /> Import JSON<input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} /></label>
          </div>
        </details>
      </Section>

      <Section title={`About · version ${__APP_VERSION__}`} icon={<Info size={18} />}>
        <div className="max-h-80 space-y-1 overflow-y-auto text-sm text-ink-300">
          {changelog.split('\n').filter((l) => l.trim() && !l.startsWith('# ')).map((l, i) => l.startsWith('## ') ? <div key={i} className="pt-2 font-display font-bold text-ink-100">{l.slice(3)}</div> : <div key={i} className="pl-3">{l.replace(/^- /, '• ')}</div>)}
        </div>
      </Section>

      <div className="text-center text-xs text-ink-500">Hardware Security Hub · built on “Hardware Security: Zero to Hero” · open source code, book content © its author</div>
    </div>
  )
}
