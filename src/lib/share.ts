import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { useSyncExternalStore } from 'react'

/** What another app shared into this one (Android share sheet / "Open with"). */
export interface SharePayload { text?: string; subject?: string; files?: { name?: string; mime?: string; base64?: string; error?: string }[] }
interface ShareIntake { getPending(): Promise<SharePayload>; addListener(e: 'shared', f: () => void): Promise<PluginListenerHandle> }
const Plugin = registerPlugin<ShareIntake>('ShareIntake')

let incoming: SharePayload | null = null
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
export const useIncomingShare = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => incoming)
export const clearIncomingShare = () => { incoming = null; emit() }
/** For the web build and tests: hand a payload to the intake sheet. */
export const pushShare = (p: SharePayload) => { incoming = p; emit() }

const nonEmpty = (p: SharePayload) => !!(p.text || p.files?.length)

/** Call once at start-up. `onShare` runs when something was shared (e.g. navigate to the library). */
export function installShareIntake(onShare: () => void) {
  if (!Capacitor.isNativePlatform()) return () => {}
  const pull = async () => {
    try { const p = await Plugin.getPending(); if (nonEmpty(p)) { incoming = p; emit(); onShare() } } catch { /* plugin missing on old builds */ }
  }
  void pull()
  const h = Plugin.addListener('shared', () => { void pull() })
  return () => { void h.then((x) => x.remove()) }
}

export function base64ToBlob(b64: string, type = 'application/pdf') {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}
