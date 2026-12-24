import { Capacitor, registerPlugin } from '@capacitor/core'
import { desktop } from './http'

/** API keys: Android Keystore-backed store on the phone (SecureStorePlugin.java), Keychain-encrypted file on macOS
 *  (desktop/main.cjs), localStorage on the web.
 *  Values are cached in memory after initSecrets() so the rest of the app can read them synchronously. */
interface SecureStore {
  get(o: { key: string }): Promise<{ value: string | null }>
  set(o: { key: string; value: string }): Promise<void>
  remove(o: { key: string }): Promise<void>
}
const Native: SecureStore = desktop
  ? {
      get: async ({ key }) => ({ value: await desktop!.secret('get', key) }),
      set: async ({ key, value }) => { await desktop!.secret('set', key, value) },
      remove: async ({ key }) => { await desktop!.secret('remove', key) },
    }
  : registerPlugin<SecureStore>('SecureStore')
const native = Capacitor.isNativePlatform() || !!desktop
const mem: Record<string, string> = {}
const WEB = 'hwsec.secret.' // web build only: no keystore in a browser
export const SECRET_KEYS = ['geminiKey', 'claudeKey', 'zoteroKey'] as const
export type SecretKey = (typeof SECRET_KEYS)[number]

export async function initSecrets(legacy: Partial<Record<SecretKey, string>>) {
  for (const k of SECRET_KEYS) {
    if (native) {
      try {
        const v = (await Native.get({ key: k })).value
        if (v) mem[k] = v
        else if (legacy[k]) { mem[k] = legacy[k]!; await Native.set({ key: k, value: legacy[k]! }) } // migrate from localStorage
      } catch { if (legacy[k]) mem[k] = legacy[k]! }
    } else if (legacy[k] || localStorage.getItem(WEB + k)) mem[k] = legacy[k] || localStorage.getItem(WEB + k)!
  }
}
export const getSecret = (k: SecretKey) => mem[k] ?? ''
export function setSecret(k: SecretKey, v: string) {
  mem[k] = v
  if (native) (v ? Native.set({ key: k, value: v }) : Native.remove({ key: k })).catch(() => {})
  else if (v) localStorage.setItem(WEB + k, v)
  else localStorage.removeItem(WEB + k)
}
/** Whether keys are kept out of localStorage on this platform. */
export const secretsAreSecure = native
