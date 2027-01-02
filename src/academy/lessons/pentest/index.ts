import { makeDraw } from '../../engine'
import type { LessonContent, Script, Timing } from '../../types'
import raw from './script.json'
import tm from './timing.json'
import { scenes } from './scenes'

const script = raw as Script, timing = tm as unknown as Timing
export const lesson: LessonContent = { script, timing, draw: makeDraw(script, timing, scenes) }
