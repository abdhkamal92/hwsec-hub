import type { ComponentType } from 'react'

/** One slide: a fixed 1280 × 720 stage, scaled to the window. The title states the point, the body shows it. */
export interface Slide {
  id: string
  lesson?: string // lesson it belongs to, e.g. "3.2"; absent for the opening and closing slides
  title: string // an assertion, not a topic
  kind?: 'cover'
  notes: string // what a lecturer would say: the part that does not fit on the slide
  refs?: string[] // keys of the deck's references
  Body: ComponentType
}
export interface Deck { num: number; refs: Record<string, Ref>; slides: Slide[] }
export interface Ref { short: string; text: string; url: string }
