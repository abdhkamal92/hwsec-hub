/**
 * Sign-in with Google. Supabase links it to the existing account with the same address; new sign-ups are off, so any
 * other Google account is refused. Google does not allow its page inside an app's WebView, so the Android and macOS
 * apps open the system browser and are called back on their own address (APP_RETURN). The PKCE secret stays on the
 * device, so a callback caught by another app is useless to it.
 */
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { desktop } from './http'
import { getSupabase, supabaseUrl, supabaseKey } from './supabase'

/** Also in AndroidManifest.xml, desktop/main.cjs, desktop/package.json and Supabase's list of redirect URLs. */
export const APP_RETURN = 'io.github.abdhkamal92.hwsechub://auth'
const DONE = 'hwsec.signin.done'
const inApp = Capacitor.isNativePlatform() || !!desktop

let note: string | null = null
const subs = new Set<() => void>()
const say = (s: string | null) => { note = s; subs.forEach((f) => f()) }
/** Why the last attempt failed, or null. */
export const useSignInNote = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => note)

/** What a return address carries; null when it is not one. Supabase puts errors in the query, the fragment or both. */
export function parseReturn(href: string): { code?: string; error?: string } | null {
  let u: URL
  try { u = new URL(href) } catch { return null }
  const q = u.searchParams, h = new URLSearchParams(u.hash.slice(1))
  const error = q.get('error_description') ?? h.get('error_description') ?? q.get('error') ?? h.get('error')
  if (error) return { error: /sign-?ups? not allowed/i.test(error) ? 'This Google account does not belong to this hub. Choose the one you use here.' : `Google sign-in failed: ${error}` }
  const code = q.get('code')
  return code ? { code } : null
}

export async function signInWithGoogle() {
  const sb = getSupabase()
  if (!sb) return
  say(null)
  const { data, error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: inApp ? APP_RETURN : `${location.origin}/`, skipBrowserRedirect: true } })
  if (error) say(error.message)
  else location.assign(data.url) // both apps hand any outside address to the system browser
}

async function finish(href: string) {
  const r = parseReturn(href), sb = getSupabase()
  if (!r || !sb) return
  if (r.error) { say(r.error); return }
  if (localStorage.getItem(DONE) === r.code) return // Android can deliver the address that started the app again
  localStorage.setItem(DONE, r.code!)
  const { error } = await sb.auth.exchangeCodeForSession(r.code!)
  say(error ? `Google sign-in failed: ${error.message}` : null)
}

/** Call once, before the router reads the address. */
export function installSignInReturn() {
  const go = (url: string) => { if (url.startsWith(APP_RETURN)) { location.hash = '#/settings'; void finish(url) } }
  if (desktop) desktop.onAuthUrl?.(go)
  else if (Capacitor.isNativePlatform()) {
    void App.addListener('appUrlOpen', (e) => go(e.url))
    void App.getLaunchUrl().then((l) => { if (l && parseReturn(l.url)?.code !== localStorage.getItem(DONE)) go(l.url) })
  } else if (parseReturn(location.href)) {
    const href = location.href
    history.replaceState(null, '', `${location.pathname}#/settings`)
    void finish(href)
  }
}

/** Is Google switched on in the Supabase project? Until it is, the button would only lead to an error page. */
export function useGoogleEnabled(ask: boolean) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!ask || !supabaseUrl || !supabaseKey) return
    let live = true
    fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseKey } }).then((r) => r.json())
      .then((s: { external?: { google?: boolean } }) => { if (live) setOn(!!s.external?.google) }).catch(() => { /* offline */ })
    return () => { live = false }
  }, [ask])
  return on
}
