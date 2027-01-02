/**
 * macOS shell around the web build (../dist). It adds only what a browser page cannot do:
 * requests without CORS (news, papers, Zotero) and API keys encrypted with the Keychain.
 * The page runs sandboxed, without Node; everything it may ask for is in preload.cjs.
 */
const { app, BrowserWindow, ipcMain, Menu, net, protocol, safeStorage, session, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { Readable } = require('node:stream')

const ROOT = app.isPackaged ? path.join(process.resourcesPath, 'dist') : path.join(__dirname, '..', 'dist')
const ORIGIN = 'app://hub'
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf',
}

// A real origin, so IndexedDB and localStorage persist as they do on a website.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])

/** Serves dist/. Seeking inside a lesson needs byte ranges. */
async function serve(request) {
  const { host, pathname } = new URL(request.url)
  const file = path.join(ROOT, path.normalize(decodeURIComponent(pathname === '/' ? '/index.html' : pathname)))
  if (host !== 'hub' || !file.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 })
  const stat = await fs.promises.stat(file).catch(() => null)
  if (!stat?.isFile()) return new Response('Not found', { status: 404 })
  const headers = { 'content-type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'accept-ranges': 'bytes' }
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '')
  let start = 0, end = stat.size - 1, status = 200
  if (range && (range[1] || range[2])) {
    if (range[1]) { start = Number(range[1]); if (range[2]) end = Math.min(end, Number(range[2])) } else start = Math.max(0, stat.size - Number(range[2]))
    if (start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${stat.size}` } })
    status = 206
    headers['content-range'] = `bytes ${start}-${end}/${stat.size}`
  }
  headers['content-length'] = String(stat.size ? end - start + 1 : 0)
  return new Response(stat.size ? Readable.toWeb(fs.createReadStream(file, { start, end })) : null, { status, headers })
}

const fromApp = (event) => event.senderFrame?.url.startsWith(`${ORIGIN}/`)
const openOutside = (url) => { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url) }

ipcMain.handle('http', async (event, o) => {
  if (!fromApp(event)) throw new Error('Refused')
  if (!/^https?:$/.test(new URL(o.url).protocol)) throw new Error('Only web addresses can be fetched')
  const r = await net.fetch(o.url, { method: o.method ?? 'GET', headers: o.headers, body: o.body, credentials: 'omit', signal: AbortSignal.timeout(60_000) })
  const bytes = Buffer.from(await r.arrayBuffer())
  return { status: r.status, data: bytes.toString(o.binary ? 'base64' : 'utf8'), headers: Object.fromEntries(r.headers) }
})

// Secrets: one file, each value encrypted with a key that macOS keeps in the login Keychain.
const secretsFile = () => path.join(app.getPath('userData'), 'secrets.json')
const readSecrets = () => { try { return JSON.parse(fs.readFileSync(secretsFile(), 'utf8')) } catch { return {} } }
ipcMain.handle('secret', (event, op, key, value) => {
  if (!fromApp(event)) throw new Error('Refused')
  const all = readSecrets()
  if (op === 'get') return Object.hasOwn(all, key) ? safeStorage.decryptString(Buffer.from(all[key], 'base64')) : null
  if (op === 'set') {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('The Keychain is not available')
    all[key] = safeStorage.encryptString(value).toString('base64')
  } else delete all[key]
  fs.writeFileSync(secretsFile(), JSON.stringify(all), { mode: 0o600 })
  return null
})

// Google sign-in happens in the browser, which returns to this address (src/lib/googleSignIn.ts). Kept until the page asks.
const RETURN = 'io.github.abdhkamal92.hwsechub'
let authUrl = null
ipcMain.handle('auth-url', (event) => { if (!fromApp(event)) throw new Error('Refused'); const url = authUrl; authUrl = null; return url })
app.on('open-url', (event, url) => {
  event.preventDefault()
  if (!url.startsWith(`${RETURN}://auth`)) return
  authUrl = url
  if (!app.isReady()) return
  const w = BrowserWindow.getAllWindows()[0]
  if (!w) return createWindow()
  w.show(); w.focus()
  w.webContents.send('auth-url')
})

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 560, backgroundColor: '#181516', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  })
  win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' } })
  win.webContents.on('will-navigate', (event, url) => { if (!url.startsWith(`${ORIGIN}/`)) { event.preventDefault(); openOutside(url) } })
  win.loadURL(`${ORIGIN}/`)
}

function installMenu() {
  const history = (delta) => () => { const h = BrowserWindow.getFocusedWindow()?.webContents.navigationHistory; if (h?.canGoToOffset(delta)) h.goToOffset(delta) }
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' }, { role: 'editMenu' },
    { label: 'Go', submenu: [{ label: 'Back', accelerator: 'CmdOrCtrl+[', click: history(-1) }, { label: 'Forward', accelerator: 'CmdOrCtrl+]', click: history(1) }] },
    { label: 'View', submenu: [{ role: 'reload' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' },
  ]))
}

if (!app.requestSingleInstanceLock()) app.quit()
else app.whenReady().then(() => {
  protocol.handle('app', serve)
  if (app.isPackaged && process.platform === 'darwin') app.setAsDefaultProtocolClient(RETURN)
  const allowed = new Set(['fullscreen', 'clipboard-sanitized-write'])
  session.defaultSession.setPermissionRequestHandler((_contents, permission, done) => done(allowed.has(permission)))
  installMenu()
  createWindow()
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow() })
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus() } })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
