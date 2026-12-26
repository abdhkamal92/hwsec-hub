/** The text that follows a video: lessons/<name>/reading.md. It ends with "## Exercise" and "## Solution", which the
 *  lesson page shows under "Try it yourself". */
const files = import.meta.glob<string>('./lessons/*/reading.md', { query: '?raw', import: 'default' })
export interface Reading { body: string; exercise: string; solution: string; minutes: number }

export function parseReading(raw: string): Reading {
  const [body, rest = ''] = raw.split(/^## Exercise\s*$/m), [exercise, solution = ''] = rest.split(/^## Solution\s*$/m)
  return { body: body.trim(), exercise: exercise.trim(), solution: solution.trim(), minutes: Math.max(1, Math.round(body.split(/\s+/).length / 180)) }
}
export const loadReading = async (name: string): Promise<Reading | null> => {
  const f = files[`./lessons/${name}/reading.md`]
  return f ? parseReading(await f()) : null
}
