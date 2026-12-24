import type { Mcq } from '../content/quizzes'
import { MODULES } from './plan'

const SCRIPTS = import.meta.glob<{ quiz: Mcq[] }>('./lessons/*/script.json', { import: 'default' })

/** Every lesson question, grouped by module number. */
export async function moduleQuestions(): Promise<Record<number, Mcq[]>> {
  const lists = await Promise.all(MODULES.map((m) => Promise.all(m.lessons.map(async (l) => (l.load ? (await SCRIPTS[`./lessons/${l.name}/script.json`]?.())?.quiz ?? [] : [])))))
  return Object.fromEntries(MODULES.map((m, i) => [m.num, lists[i].flat()]))
}
