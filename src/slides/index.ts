import { hasNativeHttp } from '../lib/http'
import type { Deck } from './types'

/** Slides are for the website: a laptop or an iPad. The Android and Mac apps do not offer them. */
export const SLIDES_HERE = !hasNativeHttp
/** Modules that have a deck. `count` is shown before the deck is loaded; a test keeps it right. */
export const DECKS: Record<string, { count: number; also?: string[]; load: () => Promise<Deck> }> = {
  0: { count: 35, also: ['0.7'], load: () => import('./module0').then((m) => m.deck) },
  net: { count: 52, load: () => import('./moduleNet').then((m) => m.deck) },
  os: { count: 51, load: () => import('./moduleOs').then((m) => m.deck) },
  1: { count: 26, load: () => import('./module1').then((m) => m.deck) },
  2: { count: 32, load: () => import('./module2').then((m) => m.deck) },
  3: { count: 29, load: () => import('./module3').then((m) => m.deck) },
  4: { count: 31, load: () => import('./module4').then((m) => m.deck) },
  5: { count: 30, load: () => import('./module5').then((m) => m.deck) },
  6: { count: 26, load: () => import('./module6').then((m) => m.deck) },
  7: { count: 24, load: () => import('./module7').then((m) => m.deck) },
  8: { count: 27, load: () => import('./module8').then((m) => m.deck) },
  9: { count: 31, load: () => import('./module9').then((m) => m.deck) },
  10: { count: 33, load: () => import('./module10').then((m) => m.deck) },
  11: { count: 37, load: () => import('./module11').then((m) => m.deck) },
  12: { count: 33, load: () => import('./module12').then((m) => m.deck) },
  13: { count: 26, load: () => import('./module13').then((m) => m.deck) },
  14: { count: 31, load: () => import('./module14').then((m) => m.deck) },
  secops: { count: 45, load: () => import('./moduleSecops').then((m) => m.deck) },
  15: { count: 41, load: () => import('./module15').then((m) => m.deck) },
  agents: { count: 45, load: () => import('./moduleAgents').then((m) => m.deck) },
}
export const slidesKey = (key: string) => `slides:${key}`
/** The deck with a lesson's slides: its own module's, or the one that kept them when the lesson moved. */
export const deckOf = (lesson: string, key: string) => !SLIDES_HERE ? undefined : Object.keys(DECKS).find((k) => DECKS[k].also?.includes(lesson)) ?? (lesson !== 'basics' && key in DECKS ? key : undefined) // the introduction has no slides
export const hasSlides = (key: string) => SLIDES_HERE && key in DECKS
