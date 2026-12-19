import { ExternalLink, Loader2, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useCollection } from '../lib/store'
import { loadZotero, saveZotero, syncZotero, verifyKey, type ZoteroCfg } from '../lib/zotero'

/** Zotero account link + two-way metadata sync (Settings). */
export function ZoteroSettings() {
  const docs = useCollection('docs')
  const [cfg, setCfg] = useState<ZoteroCfg>(loadZotero())
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const connect = async () => {
    setBusy('Checking the key…'); setMsg(null)
    try {
      const v = await verifyKey(cfg.apiKey.trim())
      const n = { ...cfg, apiKey: cfg.apiKey.trim(), userId: v.userId }
      setCfg(n); saveZotero(n)
      setMsg(`Connected to ${v.username || 'your Zotero account'} (user ${v.userId}).${v.canWrite ? '' : ' This key is read-only: sync can import but not send items. Create a key with "Allow write access".'}`)
    } catch (e) { setMsg((e as Error).message) } finally { setBusy(null) }
  }
  const sync = async () => {
    setMsg(null)
    try {
      const r = await syncZotero(loadZotero(), docs.items, docs.upsert, setBusy)
      setCfg(loadZotero())
      setMsg(`Sync done: ${r.created} sent to Zotero, ${r.updated} updated, ${r.imported} imported.${r.failed.length ? ` ${r.failed.length} problem(s): ${r.failed.slice(0, 3).join('; ')}` : ''}`)
    } catch (e) { setMsg((e as Error).message) } finally { setBusy(null) }
  }
  return (
    <div id="zotero" className="space-y-3 text-sm">
      <p className="text-ink-300">Keeps your library and your Zotero library in step: new papers here are created in Zotero (tagged <code>hwsec-hub</code>), papers you edit here are updated there, and Zotero items you don’t have yet are imported. PDFs are not uploaded to Zotero storage.</p>
      <ol className="list-decimal space-y-1 pl-5 text-xs text-ink-400">
        <li>Open <a className="text-indigo-300 underline" href="https://www.zotero.org/settings/keys/new" target="_blank" rel="noreferrer">zotero.org/settings/keys/new <ExternalLink size={11} className="inline" /></a> and sign in.</li>
        <li>Tick <b>Allow library access</b> and <b>Allow write access</b>, then <b>Save Key</b>.</li>
        <li>Paste the key below and tap Connect. Your user ID is filled in automatically.</li>
      </ol>
      <div className="flex gap-2">
        <input className="input font-mono" type="password" value={cfg.apiKey} onChange={(e) => setCfg({ ...cfg, apiKey: e.target.value })} placeholder="Zotero API key" />
        <button className="btn-ghost shrink-0" onClick={connect} disabled={!cfg.apiKey.trim() || !!busy}>Connect</button>
      </div>
      {cfg.userId && <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-ink-400">User {cfg.userId}{cfg.lastSync ? ` · last sync ${new Date(cfg.lastSync).toLocaleString()}` : ''}</span>
        <button className="btn-primary ml-auto" onClick={sync} disabled={!!busy}>{busy ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />} Sync now</button>
      </div>}
      {busy && <div className="text-xs text-ink-400">{busy}</div>}
      {msg && <div className="rounded-lg border border-white/10 bg-white/[.03] p-2 text-xs">{msg}</div>}
    </div>
  )
}
