// Looks for layout mistakes in a lesson's pictures: text that overlaps other text, runs off the stage, or is too small to read.
// Needs the dev server: npx vite --port 5199 --strictPort. Usage: node scripts/academy/lint.mjs <lesson folder name> ...
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')

const browser = await chromium.launch()
let page
const open = async () => {
  await page?.close(); page = await browser.newPage(); page.on('pageerror', (e) => console.log('ERROR', e.message))
  await page.goto('http://localhost:5199/scripts/academy/film.html', { timeout: 90000 }); await page.waitForFunction(() => window.ready, null, { timeout: 60000 })
}
await open()
let bad = 0
for (const name of process.argv.slice(2)) {
  const run = () => page.evaluate(async (n) => {
    const tm = await window.openLesson(n, 1280), out = new Map()
    const P = CanvasRenderingContext2D.prototype, real = (P.realFill ??= P.fillText)
    let seen = []
    P.fillText = function (s, x, y, max) {
      real.apply(this, max === undefined ? [s, x, y] : [s, x, y, max])
      if (this.globalAlpha < 0.6 || !String(s).trim()) return
      const m = this.getTransform(), size = parseFloat(this.font.match(/([\d.]+)px/)[1]), full = this.measureText(s).width, w = Math.min(full, max ?? 1e9)
      const l = this.textAlign === 'left' ? x : this.textAlign === 'right' ? x - w : x - w / 2, h = size * 0.62
      seen.push({ s: String(s), x: l * m.a + m.e, y: (y - h / 2) * m.d + m.f, w: w * m.a, h: h * m.d, size: size * m.d, squeeze: full / w })
    }
    const note = (k, t) => { if (!out.has(k)) out.set(k, t) }
    for (const [id, [a, e]] of Object.entries(tm.cues)) for (const q of [0.3, 0.6, 0.98]) {
      seen = []; window.shot(a + (e - a) * q, 0.1)
      const at = `${id}@${q}`
      for (const [i, p] of seen.entries()) {
        if (p.x < 8 || p.x + p.w > 1272 || p.y < 14 || p.y + p.h > 712) note('off ' + p.s, `${at}  off stage: "${p.s}"`)
        if (p.size < 25) note('small ' + p.s, `${at}  small (${p.size.toFixed(0)} px): "${p.s}"`)
        if (p.squeeze > 1.12) note('squeezed ' + p.s, `${at}  squeezed ×${p.squeeze.toFixed(2)}: "${p.s}"`)
        for (const r of seen.slice(i + 1)) {
          const ox = Math.min(p.x + p.w, r.x + r.w) - Math.max(p.x, r.x), oy = Math.min(p.y + p.h, r.y + r.h) - Math.max(p.y, r.y)
          if (ox > 4 && oy > 4) note(`over ${p.s}|${r.s}`, `${at}  overlap: "${p.s}" and "${r.s}"`)
        }
      }
    }
    P.fillText = real
    return [...out.values()]
  }, name)
  let lines
  try { lines = await run() } catch (e) { console.log(`${name}: retrying (${String(e.message).split('\n')[0]})`); await open(); lines = await run() } // Vite reloads the page once after it finds new files
  bad += lines.length
  console.log(`${name}: ${lines.length ? '' : 'clean'}`); for (const l of lines) console.log('  ' + l)
}
await browser.close()
process.exit(bad ? 1 : 0)
