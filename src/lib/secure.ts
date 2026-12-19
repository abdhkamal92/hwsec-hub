import { Capacitor, registerPlugin } from '@capacitor/core'

/** API keys: Android Keystore-backed store on the phone (SecureStorePlugin.java), localStorage on the web.
 *  Values are cached in memory after initSecrets() so the rest of the app can read them synchronously. */
interface SecureStore {
  get(o: { key: string }): Promise<{ value: string | null }>
  set(o: { key: string; value: string }): Promise<void>
  remove(o: { key: string }): Promise<void>
}
const Native = registerPlugin<SecureStore>('SecureStore')
const native = Capacitor.isNativePlatform()
const mem: Record<string, string> = {}
export const SECRET_KEYS = ['geminiKey', 'claudeKey'] as const
export type SecretKey = (typeof SECRET_KEYS)[number]

export async function initSecrets(legacy: Partial<Record<SecretKey, string>>) {
  for (const k of SECRET_KEYS) {
    if (native) {
      try {
        const v = (await Native.get({ key: k })).value
        if (v) mem[k] = v
        else if (legacy[k]) { mem[k] = legacy[k]!; await Native.set({ key: k, value: legacy[k]! }) } // migrate from localStorage
      } catch { if (legacy[k]) mem[k] = legacy[k]! }
    } else if (legacy[k]) mem[k] = legacy[k]!
  }
}
export const getSecret = (k: SecretKey) => mem[k] ?? ''
export function setSecret(k: SecretKey, v: string) {
  mem[k] = v
  if (native) (v ? Native.set({ key: k, value: v }) : Native.remove({ key: k })).catch(() => {})
}
/** Whether keys are kept out of localStorage on this platform. */
export const secretsAreSecure = native
