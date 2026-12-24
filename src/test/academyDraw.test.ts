import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import type { LessonContent } from '../academy/types'

const lessons = import.meta.glob<{ lesson: LessonContent }>('../academy/lessons/*/index.ts')

/** A canvas context that draws nothing but refuses the values a real one refuses. */
function fakeContext(): CanvasRenderingContext2D {
  const check = (r: number) => { if (!(r >= 0)) throw new RangeError(`negative radius ${r}`) }
  const known: Record<string, unknown> = {
    measureText: (s: string) => ({ width: s.length * 10 }),
    createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }),
    arc: (_x: number, _y: number, r: number) => check(r), roundRect: (_x: number, _y: number, _w: number, _h: number, r: number) => check(r),
  }
  return new Proxy(known, { get: (o, k: string) => o[k] ?? (() => {}), set: (o, k: string, v) => { o[k] = v; return true } }) as unknown as CanvasRenderingContext2D
}
beforeAll(() => { vi.stubGlobal('document', { createElement: () => ({ getContext: fakeContext }) }) })
afterAll(() => { vi.unstubAllGlobals() })

it.each(Object.entries(lessons).map(([path, load]) => [path.split('/')[3], load] as const))('lesson %s draws every frame without an error', async (_, load) => {
  const { lesson } = await load(), ctx = fakeContext(), failed: string[] = []
  ctx.globalAlpha = 1
  for (let t = 0; t < lesson.timing.duration; t += 1 / 15) try { lesson.draw(ctx, t) } catch (e) { failed.push(`${t.toFixed(3)} s: ${e}`) }
  expect(failed).toEqual([])
}, 60000)
