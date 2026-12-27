import { describe, expect, it } from 'vitest'
import { apiCall, certCheck, firewall, sameOrigin, stolenCan, THEFT } from '../lib/netlab'

describe('module 1 lab logic', () => {
  const rules = { denyByDefault: true, stateful: true, web: true, sshFromHome: true, sshFromAnywhere: false, segmentGuests: true }
  it('the good firewall policy passes exactly the wanted packets', () => {
    expect(firewall(rules, { from: 'internet', to: 'server', port: 443 }).pass).toBe(true)
    expect(firewall(rules, { from: 'internet', to: 'server', port: 22 }).pass).toBe(false)
    expect(firewall(rules, { from: 'home', to: 'server', port: 22 }).pass).toBe(true)
    expect(firewall(rules, { from: 'guest', to: 'laptop', port: 445 }).pass).toBe(false)
    expect(firewall(rules, { from: 'internet', to: 'laptop', port: 51000, reply: true }).pass).toBe(true)
    expect(firewall({ ...rules, stateful: false }, { from: 'internet', to: 'laptop', port: 51000, reply: true }).pass).toBe(false)
  })
  it('a certificate needs all four properties', () => {
    const good = { nameOk: true, inDate: true, trustedCA: true, hasKey: true }
    expect(certCheck(good).ok).toBe(true)
    for (const k of Object.keys(good) as (keyof typeof good)[]) expect(certCheck({ ...good, [k]: false }).ok).toBe(false)
  })
  it('origin is scheme, host and port', () => {
    const a = 'https://bank.example/account'
    expect(sameOrigin(a, 'https://bank.example/help')).toBe(true)
    for (const b of ['http://bank.example/', 'https://shop.bank.example/', 'https://bank.example:8443/']) expect(sameOrigin(a, b)).toBe(false)
  })
  it('ownership and field checks are separate from login', () => {
    const g = { login: true, owner: false, allowList: false }
    expect(apiCall(g, { user: 'ali', invoice: 1042 }).bad).toBe(true)
    expect(apiCall({ ...g, owner: true }, { user: 'ali', invoice: 1042 }).status).toBe(403)
    expect(apiCall({ ...g, owner: true }, { user: 'ali', invoice: 1041, setRole: true }).bad).toBe(true)
    expect(apiCall({ login: true, owner: true, allowList: true }, { user: 'ali', invoice: 1041, setRole: true }).bad).toBe(false)
  })
  it('a narrow policy limits a stolen credential to the upload', () => {
    const can = (actions: 'upload' | 'all', buckets: 'results' | 'all') => THEFT.filter(([, a, t]) => stolenCan({ actions, buckets, temporary: false }, a, t)).length
    expect(can('all', 'all')).toBe(4)
    expect(can('upload', 'results')).toBe(1)
  })
})
