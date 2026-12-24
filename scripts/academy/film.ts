// Page used by film.mjs: draws one lesson frame at an exact time and hands it back as JPEG.
import '@fontsource-variable/space-grotesk'
import { H, W } from '../../src/academy/engine'
import type { LessonContent } from '../../src/academy/types'

const lessons = import.meta.glob<{ lesson: LessonContent }>('../../src/academy/lessons/*/index.ts')
const canvas = document.getElementById('c') as HTMLCanvasElement, ctx = canvas.getContext('2d')!
Object.assign(window, {
  ready: true,
  async openLesson(name: string, width: number) {
    await Promise.all(['700 40px "Space Grotesk Variable"', '600 40px "Space Grotesk Variable"'].map((f) => document.fonts.load(f)))
    const { lesson } = await lessons[`../../src/academy/lessons/${name}/index.ts`]()
    canvas.width = width; canvas.height = (width * H) / W
    Object.assign(window, { shot: (t: number, q = 0.92) => { ctx.setTransform(width / W, 0, 0, width / W, 0, 0); lesson.draw(ctx, t); return canvas.toDataURL('image/jpeg', q) } })
    return lesson.timing
  },
})
