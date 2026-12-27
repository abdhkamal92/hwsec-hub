import type { Mcq } from '../content/quizzes'
import { MODULES } from './plan'

const SCRIPTS = import.meta.glob<{ quiz: Mcq[] }>('./lessons/*/script.json', { import: 'default' })

/** Every lesson question, grouped by module number. */
export async function moduleQuestions(): Promise<Record<string, Mcq[]>> {
  const lists = await Promise.all(MODULES.map((m) => Promise.all(m.lessons.map(async (l) => (l.load ? (await SCRIPTS[`./lessons/${l.name}/script.json`]?.())?.quiz ?? [] : [])))))
  return Object.fromEntries(MODULES.map((m, i) => [m.key, lists[i].flat()]))
}

/** The questions of one lesson, by its folder name. */
export const lessonQuestions = async (name: string): Promise<Mcq[]> => (await SCRIPTS[`./lessons/${name}/script.json`]?.())?.quiz ?? []

/** `per` random questions from each module, in module order. */
export async function finalExam(per = 2): Promise<Mcq[]> {
  const by = await moduleQuestions()
  return MODULES.flatMap((m) => [...by[m.key]].map((q) => [Math.random(), q] as const).sort((a, b) => a[0] - b[0]).slice(0, per).map(([, q]) => q))
}
