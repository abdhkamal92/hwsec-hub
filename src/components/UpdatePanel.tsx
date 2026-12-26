import { Download, Loader2, RefreshCw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { canUpdate, checkUpdate, runUpdate, useUpdate } from '../lib/update'

const HIDE = 'hwsec.update.hidden'
const mb = (n: number) => `${Math.round(n / 1e6)} MB`

function Action() {
  const u = useUpdate()
  if (u.phase === 'downloading') return (
    <div className="min-w-0 flex-1" role="status">
      <div className="flex items-center gap-2 text-sm"><Loader2 size={15} className="animate-spin" /> Downloading {Math.round(u.progress * 100)}%</div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-indigo-400 transition-all" style={{ width: `${u.progress * 100}%` }} /></div>
    </div>
  )
  if (!u.release) return null
  return <button className="btn-primary" onClick={() => void runUpdate()}><Download size={16} /> {u.phase === 'available' ? `Update to ${u.release.version}` : 'Install now'}</button>
}
const ALLOW = 'Android asks once: switch on “Allow from this source”, come back here, and tap Install now.'

/** Settings: check, download and install. Only drawn in the Android app. */
export function UpdatePanel() {
  const u = useUpdate()
  useEffect(() => { void checkUpdate() }, [])
  return (
    <div className="space-y-3 text-sm">
      <p className="text-ink-300">{u.phase === 'signin' ? 'Sign in under “Sync between devices” to receive updates.' : u.phase === 'checking' ? 'Checking…' : u.release ? `Version ${u.release.version} is ready (${mb(u.release.size)}). It installs over this one and keeps your data.` : u.phase === 'current' ? `You have the latest version, ${__APP_VERSION__}.` : `You have version ${__APP_VERSION__}.`}</p>
      {u.release?.notes && <div className="max-h-48 overflow-auto whitespace-pre-line rounded-xl border border-white/[.07] p-3 text-xs leading-relaxed text-ink-300">{u.release.notes}</div>}
      {u.phase === 'allow' && <p className="text-amber-200">{ALLOW}</p>}
      {u.error && <p className="text-rose-300">{u.error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Action />
        {!u.release && <button className="btn-ghost" disabled={u.phase === 'checking'} onClick={() => void checkUpdate()}><RefreshCw size={15} className={u.phase === 'checking' ? 'animate-spin' : ''} /> Check for updates</button>}
      </div>
    </div>
  )
}

/** One line on top of the page when a new version is out; it can be put away until the next version. */
export function UpdateBanner() {
  const u = useUpdate()
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(() => localStorage.getItem(HIDE))
  useEffect(() => {
    if (!canUpdate) return
    const first = setTimeout(() => void checkUpdate(), 4000)
    const again = () => { if (!document.hidden) void checkUpdate() }
    document.addEventListener('visibilitychange', again)
    return () => { clearTimeout(first); document.removeEventListener('visibilitychange', again) }
  }, [])
  if (!u.release || hidden === u.release.version || pathname === '/settings' || pathname.startsWith('/read/')) return null
  return (
    <div className="card mb-4 border-indigo-400/40 p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 text-sm"><b>Version {u.release.version} is out.</b> <span className="text-ink-300">{u.phase === 'allow' ? ALLOW : `${mb(u.release.size)}, installs over this one and keeps your data.`}</span> <Link to="/settings" className="text-indigo-300 underline">What is new</Link></div>
        <button className="btn-ghost shrink-0 px-2" aria-label="Not now" onClick={() => { localStorage.setItem(HIDE, u.release!.version); setHidden(u.release!.version) }}><X size={15} /></button>
      </div>
      {u.error && <p className="mt-2 text-xs text-rose-300">{u.error}</p>}
      <div className="mt-2 flex"><Action /></div>
    </div>
  )
}
