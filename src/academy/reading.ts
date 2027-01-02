import type { ReadLang } from '../lib/readingPos'

/** The text that follows a video: lessons/<name>/reading.md, and reading.ar.md in Arabic with English terms. It ends with "## Exercise" and "## Solution", which the
 *  lesson page shows under "Try it yourself". */
const files = import.meta.glob<string>(['./lessons/*/reading.md', './lessons/*/reading.ar.md'], { query: '?raw', import: 'default' })
export interface Reading { body: string; exercise: string; solution: string; minutes: number }
export const hasReading = (name: string) => `./lessons/${name}/reading.md` in files
export const hasArabic = (name: string) => `./lessons/${name}/reading.ar.md` in files

export function parseReading(raw: string): Reading {
  const [body, rest = ''] = raw.split(/^## Exercise\s*$/m), [exercise, solution = ''] = rest.split(/^## Solution\s*$/m)
  return { body: body.trim(), exercise: exercise.trim(), solution: solution.trim(), minutes: Math.max(1, Math.round(body.split(/\s+/).length / 180)) }
}
/** Asking for Arabic gives null when a lesson has no Arabic text; check with hasArabic first. */
export const loadReading = async (name: string, lang: ReadLang = 'en'): Promise<Reading | null> => {
  const f = files[`./lessons/${name}/reading${lang === 'ar' ? '.ar' : ''}.md`]
  return f ? parseReading(await f()) : null
}
