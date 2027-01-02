/** Opens the built app and checks what the web tests cannot: the app origin, audio ranges, requests and the Keychain.
 *  Usage: node smoke.mjs <path to the app's executable> [extra Electron arguments] */
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { _electron } from 'playwright-core'

const [executablePath, ...args] = process.argv.slice(2)
const profile = mkdtempSync(path.join(tmpdir(), 'hub-smoke-'))
const open = async () => {
  const app = await _electron.launch({ executablePath, args: [...args, `--user-data-dir=${profile}`], timeout: 60_000 })
  const page = await app.firstWindow()
  await page.getByText('Academy').first().waitFor()
  return { app, page }
}

let { app, page } = await open()
assert.equal(await page.evaluate(() => typeof globalThis.require), 'undefined', 'the page must not have Node')
assert.deepEqual(await page.evaluate(async () => {
  const r = await fetch('./academy/power.mp3', { headers: { range: 'bytes=100-199' } })
  return [r.status, (await r.arrayBuffer()).byteLength]
}), [206, 100])
assert.equal(await page.evaluate(() => fetch('app://hub/..%2f..%2fpackage.json').then((r) => r.status)), 404)
assert.equal((await page.evaluate(() => window.hubDesktop.request({ url: 'https://api.github.com/zen', headers: { 'user-agent': 'hub-smoke' } }))).status > 0, true)
await assert.rejects(page.evaluate(() => window.hubDesktop.request({ url: 'file:///etc/hosts' })))
const keychain = process.platform === 'darwin' // no Keychain on the Linux machines used for development
if (keychain) await page.evaluate(() => window.hubDesktop.secret('set', 'smoke', 'kept'))
// A return from Google sign-in reaches the page: this one carries a refusal, which Settings shows.
await app.evaluate(({ app: a }) => a.emit('open-url', { preventDefault() {} }, 'io.github.abdhkamal92.hwsechub://auth?error=access_denied&error_description=Signups+not+allowed+for+this+instance'))
await page.getByText('This Google account does not belong to this hub').waitFor()
await page.evaluate(() => localStorage.setItem('smoke', 'kept'))
await app.close()

;({ app, page } = await open())
assert.equal(await page.evaluate(() => localStorage.getItem('smoke')), 'kept', 'data must survive a restart')
if (keychain) assert.equal(await page.evaluate(() => window.hubDesktop.secret('get', 'smoke')), 'kept')
await page.evaluate(() => { location.hash = '#/academy/3.2' })
await page.getByText('Reading a key from a power trace').first().waitFor()
await page.screenshot({ path: 'smoke.png' })
await app.close()
console.log('The app works.')
