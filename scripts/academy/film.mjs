// Export a lesson as an MP4, for example to share it outside the app. Steps the clock frame by frame, so the result
// never depends on how fast this machine draws. Needs ffmpeg, Playwright, and a dev server: npx vite --port 5199
// Usage: node scripts/academy/film.mjs <lesson> <out.mp4> [width=1920] [fps=30] [workers=3]
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const [name, out, width = '1920', fps = '30', workers = '3'] = process.argv.slice(2)
const root = new URL('../..', import.meta.url).pathname
const { duration } = JSON.parse(readFileSync(join(root, `src/academy/lessons/${name}/timing.json`), 'utf8'))
const frames = Math.ceil(duration * +fps), n = +workers, dir = mkdtempSync(join(tmpdir(), 'film-'))
const browser = await chromium.launch()

// The dev server reloads a page once when it bundles new dependencies, so let that happen before filming.
const warm = await browser.newPage()
for (let i = 0; i < 2; i++) { await warm.goto('http://localhost:5199/scripts/academy/film.html'); await warm.waitForFunction(() => window.ready); await warm.evaluate((a) => window.openLesson(a, 64), name).catch(() => {}); await warm.waitForTimeout(800) }
await warm.close()

async function part(k) {
  const page = await browser.newPage()
  await page.goto('http://localhost:5199/scripts/academy/film.html')
  await page.waitForFunction(() => window.ready)
  await page.evaluate(([a, w]) => window.openLesson(a, w), [name, +width])
  const file = join(dir, `${k}.mp4`), a = Math.floor((frames * k) / n), b = Math.floor((frames * (k + 1)) / n)
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', fps, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-threads', '1', file], { stdio: ['pipe', 'inherit', 'inherit'] })
  const closed = new Promise((ok, no) => ff.on('close', (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok())))
  for (let i = a; i < b; i += 15) {
    const shots = await page.evaluate(([s, e, r]) => Array.from({ length: e - s }, (_, j) => window.shot((s + j) / r)), [i, Math.min(b, i + 15), +fps])
    for (const s of shots) if (!ff.stdin.write(Buffer.from(s.slice(s.indexOf(',') + 1), 'base64'))) await new Promise((r) => ff.stdin.once('drain', r))
  }
  ff.stdin.end(); await closed
  return file
}
const files = await Promise.all(Array.from({ length: n }, (_, k) => part(k)))
await browser.close()
const list = join(dir, 'list.txt'); writeFileSync(list, files.map((f) => `file '${f}'`).join('\n'))
const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', join(root, `public/academy/${name}.mp3`), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', '-shortest', out], { stdio: 'inherit' })
rmSync(dir, { recursive: true }); process.exit(r.status)
