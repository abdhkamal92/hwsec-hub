import { nowIso, uid } from '../lib/store'
import type { PhdItem } from '../lib/types'
import { addDays, today } from './phdUtil'

/** Editable starter plan with dates relative to today. It is a template, not the user's real schedule. */
export function template(): PhdItem[] {
  const t = today()
  const mk = (title: string, phase: string, s: number, e: number, steps: string[], kind: 'task' | 'milestone' = 'task', deps: string[] = []): PhdItem => ({ id: uid(), title, description: '', kind, phase, status: 'todo', start: addDays(t, s), due: addDays(t, e), progress: 0, dependsOn: deps, steps: steps.map((text) => ({ id: uid(), text, done: false })), createdAt: nowIso(), updatedAt: nowIso() })
  const a = mk('Systematic literature review: PUF-based IoT authentication', 'Literature', 0, 90, ['Write the review question and the search strings', 'Search IEEE Xplore, ACM, Scopus and ePrint', 'Screen titles and abstracts', 'Read the full papers and fill in the notes', 'Build the comparison table', 'Write down the research gap'])
  const b = mk('Reproduce PUFchain baseline', 'Reproduction', 30, 150, ['Get the design or rebuild it from the paper', 'Run it on the FPGA', 'Match the published numbers, or explain the difference'], 'task', [a.id])
  const c = mk('Threat model + protocol design (ProVerif/Tamarin)', 'Design', 120, 240, ['Assets, attacker, access', 'Message flow, first version', 'Formal model', 'Proof, or attack found and fixed'], 'task', [a.id])
  const d = mk('Survey paper submitted', 'Publication', 100, 100, ['Venue chosen', 'Draft read by the supervisor', 'Figures and references final', 'Submitted'], 'milestone', [a.id])
  const e = mk('FPGA PUF characterisation with error bars (Basys 3)', 'Experiments', 150, 300, ['Measurement setup', 'Uniqueness and reliability at room temperature', 'Temperature and voltage sweep', 'Confidence intervals'], 'task', [b.id])
  const f = mk('Modelling-attack evaluation of chosen PUF', 'Experiments', 240, 330, ['Collect challenge-response pairs', 'Logistic regression baseline', 'Neural network attack', 'Accuracy against number of pairs'], 'task', [e.id])
  const g = mk('Conference paper (e.g. HOST/CHES-style venue)', 'Publication', 330, 330, ['Contribution in one sentence', 'Results frozen', 'Internal review', 'Submitted'], 'milestone', [c.id, f.id])
  const h = mk('Thesis chapters drafting', 'Writing', 300, 540, ['Outline agreed with the supervisor', 'Background', 'Design', 'Results', 'Conclusion'], 'task', [g.id])
  const i = mk('Thesis submission', 'Writing', 600, 600, ['Supervisor approval', 'Formatting and similarity check', 'Submitted'], 'milestone', [h.id])
  return [a, b, c, d, e, f, g, h, i]
}
