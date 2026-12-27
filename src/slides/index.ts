import { hasNativeHttp } from '../lib/http'
import type { Deck } from './types'

/** Slides are for the website: a laptop or an iPad. The Android and Mac apps do not offer them. */
export const SLIDES_HERE = !hasNativeHttp
/** Modules that have a deck. `count` is shown before the deck is loaded; a test keeps it right. */
export const DECKS: Record<number, { count: number; load: () => Promise<Deck> }> = {
  3: { count: 29, load: () => import('./module3').then((m) => m.deck) },
  5: { count: 30, load: () => import('./module5').then((m) => m.deck) },
}
export const slidesKey = (num: number) => `slides:${num}`
export const hasSlides = (num: number) => SLIDES_HERE && num in DECKS
