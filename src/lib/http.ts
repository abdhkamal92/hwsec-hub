import { Capacitor, CapacitorHttp } from '@capacitor/core'

/** What the macOS app offers the page (desktop/preload.cjs). Absent on Android and in a browser. */
interface DesktopBridge {
  request(o: HttpRequest): Promise<HttpResponse>
  secret(op: 'get' | 'set' | 'remove', key: string, value?: string): Promise<string | null>
  /** Calls back with the address the browser returned to after a sign-in. */
  onAuthUrl?(f: (url: string) => void): void
}
interface HttpRequest { url: string; method?: 'GET' | 'POST' | 'PATCH'; headers?: Record<string, string>; body?: string; binary?: boolean }
/** `data` is text, or base64 when the request asked for binary. Header names are lower case. */
interface HttpResponse { status: number; data: string; headers: Record<string, string> }

export const desktop = (globalThis as { hubDesktop?: DesktopBridge }).hubDesktop
/** True in the Android and macOS apps, where requests do not go through the browser and CORS does not apply. */
export const hasNativeHttp = Capacitor.isNativePlatform() || !!desktop

export async function nativeRequest(o: HttpRequest): Promise<HttpResponse> {
  const headers = { 'user-agent': `Mozilla/5.0 (${desktop ? 'Macintosh' : 'Android'}) HardwareSecurityHub`, ...o.headers }
  if (desktop) return desktop.request({ ...o, headers })
  const r = await CapacitorHttp.request({ method: o.method ?? 'GET', url: o.url, headers, data: o.body, responseType: o.binary ? 'blob' : 'text' })
  return {
    status: r.status,
    data: typeof r.data === 'string' ? r.data : JSON.stringify(r.data ?? ''),
    headers: Object.fromEntries(Object.entries(r.headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)])),
  }
}
