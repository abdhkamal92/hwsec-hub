// Writes an estimated timing.json for a lesson that has no recorded voice yet, so its animation can be drawn first.
// Usage: node scripts/academy/draft_timing.mjs <lesson folder name>
import { readFileSync, writeFileSync } from 'node:fs'

const dir = `src/academy/lessons/${process.argv[2]}`
const script = JSON.parse(readFileSync(`${dir}/script.json`, 'utf8'))
let t = 0.3, section = null
const cues = {}
for (const c of script.cues) {
  if (section !== null && c.section) t += 0.5
  section = c.section ?? section
  const d = c.say.split(/\s+/).length / 2.2 + 0.4
  cues[c.id] = [+t.toFixed(3), +(t + d).toFixed(3)]
  t += d + 0.35 + (c.pause ?? 0)
}
writeFileSync(`${dir}/timing.json`, JSON.stringify({ duration: +(t + 1).toFixed(3), voice: null, cues }) + '\n')
console.log(dir, `${(t / 60).toFixed(1)} min`)
