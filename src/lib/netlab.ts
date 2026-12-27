/** Pure logic behind the Module 1 labs. Teaching models, not implementations of the real protocols. */

export interface Packet { from: 'internet' | 'home' | 'guest'; to: 'server' | 'laptop'; port: number; reply?: boolean }
export interface Rules { denyByDefault: boolean; stateful: boolean; web: boolean; sshFromHome: boolean; sshFromAnywhere: boolean; segmentGuests: boolean }
/** Which rule decides this packet, and whether it passes. */
export function firewall(r: Rules, p: Packet): { pass: boolean; why: string } {
  if (p.reply) return r.stateful || !r.denyByDefault ? { pass: true, why: r.stateful ? 'reply to a connection opened from inside' : 'no rule, default allow' } : { pass: false, why: 'the firewall forgot who asked: the reply is dropped' }
  if (r.segmentGuests && p.from === 'guest') return { pass: false, why: 'guest network may not reach the home network' }
  if (p.to === 'server' && p.port === 443 && r.web) return { pass: true, why: 'rule: web server, port 443' }
  if (p.to === 'server' && p.port === 22 && (r.sshFromAnywhere || (r.sshFromHome && p.from === 'home'))) return { pass: true, why: r.sshFromAnywhere ? 'rule: SSH from anywhere' : 'rule: SSH from the home network' }
  return r.denyByDefault ? { pass: false, why: 'no rule allows it: default deny' } : { pass: true, why: 'no rule, default allow' }
}

export interface Cert { nameOk: boolean; inDate: boolean; trustedCA: boolean; hasKey: boolean }
/** What the browser does with a certificate offered by whoever answered. */
export function certCheck(c: Cert): { ok: boolean; why: string } {
  if (!c.trustedCA) return { ok: false, why: 'The signature does not lead to a root this browser trusts.' }
  if (!c.nameOk) return { ok: false, why: 'The certificate is for a different name.' }
  if (!c.inDate) return { ok: false, why: 'The certificate has expired or is not yet valid.' }
  if (!c.hasKey) return { ok: false, why: 'The server cannot sign the handshake: it does not hold the private key.' }
  return { ok: true, why: 'Padlock shown: an encrypted channel to a holder of the key for this name.' }
}

export function sameOrigin(a: string, b: string): boolean {
  try { const x = new URL(a), y = new URL(b); return x.origin === y.origin } catch { return false }
}

export interface ApiGuard { login: boolean; owner: boolean; allowList: boolean }
export interface ApiRequest { user: string | null; invoice: number; setRole?: boolean }
export const OWNERS: Record<number, string> = { 1041: 'ali', 1042: 'sara' }
export function apiCall(g: ApiGuard, r: ApiRequest): { status: number; bad: boolean; text: string } {
  if (g.login && !r.user) return { status: 401, bad: false, text: 'who are you?' }
  if (g.owner && OWNERS[r.invoice] !== r.user) return { status: 403, bad: false, text: 'not yours' }
  if (r.setRole && !g.allowList) return { status: 200, bad: true, text: 'saved, including "role": "admin"' }
  const foreign = OWNERS[r.invoice] !== r.user
  return { status: 200, bad: foreign, text: foreign ? `invoice of ${OWNERS[r.invoice]} returned to ${r.user ?? 'a stranger'}` : r.setRole ? 'saved; the role field was ignored' : 'your invoice' }
}

export interface Policy { actions: 'upload' | 'storage' | 'all'; buckets: 'results' | 'all'; temporary: boolean }
export const THEFT = [['Upload a result', 'upload', 'results'], ['Read all research data', 'read', 'data'], ['Delete the backups', 'delete', 'backups'], ['Start 100 mining machines', 'compute', 'account']] as const
/** May a stolen credential of the upload script do this? */
export function stolenCan(p: Policy, action: string, target: string): boolean {
  if (p.actions === 'all') return p.buckets === 'all' || target === 'results' || target === 'account'
  if (action === 'compute') return false
  if (p.buckets === 'results' && target !== 'results') return false
  return p.actions === 'storage' || action === 'upload'
}
