import type { Mcq } from '../content/quizzes'

/** One narration line. `say` is what the voice reads (Egyptian Arabic, English terms), `speak` an optional respelling for the voice only; `en` is the English caption, `pause` extra seconds of silence after the line, to think. */
export interface Cue { id: string; section?: string; say: string; speak?: string; en: string; pause?: number }
/** The video stops at the end of cue `after` and asks. Always skippable. */
export interface Checkpoint { after: string; q: string; options: string[]; answer: number; why: string }
export interface Script { id: string; cues: Cue[]; checkpoints: Checkpoint[]; quiz: Mcq[] }
/** Written by scripts/academy/voice.py from the rendered audio, so pictures always follow the voice. */
export interface Timing { duration: number; voice: string | null; cues: Record<string, [number, number]> }
export interface LessonContent { script: Script; timing: Timing; draw: (ctx: CanvasRenderingContext2D, t: number) => void }

export interface LessonMeta {
  id: string // never changes: progress, quizzes and daily records are stored under it (old lessons keep their first number)
  no: string // module.lesson as shown, from the position in the plan
  name: string // folder under lessons/
  title: string
  sections: string[] // sections of the reference book on the same topic, if any
  labs: string[] // lab ids to try after it
  summary?: string
  sources?: [title: string, url: string][] // papers and standards behind the lesson
  load?: () => Promise<LessonContent> // absent = planned, not produced yet
  audio?: string
  minutes?: number
}
/** `num` is what the reader sees; `key` never changes and names the stored records and the slide deck. */
export interface ModuleMeta { num: number; key: string; title: string; goal: string; hue: string; icon: string; lessons: LessonMeta[] }
