import raw from './book.json'

export type Block =
  | { t: 'p' | 'li'; text: string }
  | { t: 'h3'; num: string; text: string }
  | { t: 'labels'; items: string[] }
  | { t: 'figure'; num: string; text: string; img?: string; w?: number; h?: number }
  | { t: 'box'; kind: string; text: string }
  | { t: 'lab'; title: string; code: string; figs?: { num: string; text: string; img: string; w: number; h: number }[] }
  | { t: 'cyu' }
export interface Section { num: string; title: string; blocks: Block[] }
export interface Cyu { id: string; text: string; answer: string }
export interface Problem { id: string; level: number; text: string; solution: string }
export interface Chapter {
  num: number; title: string; subtitle: string; objectives: string[]; route: string; part: 1 | 2
  sections: Section[]; cyu: Cyu[]; problems: Problem[]; references: string[]
}
export const BOOK = raw as unknown as { title: string; edition: string; chapters: Chapter[] }
export const chapter = (n: number) => BOOK.chapters.find((c) => c.num === n)

export { CHAPTER_ART } from './meta'

export function sectionText(s: Section) {
  return s.blocks.map((b) => ('text' in b ? b.text : b.t === 'labels' ? b.items.join(' ') : b.t === 'lab' ? b.title : '')).join('\n')
}
export function chapterText(c: Chapter) {
  return `Chapter ${c.num}: ${c.title}\n` + c.sections.map((s) => `\n## ${s.num} ${s.title}\n${sectionText(s)}`).join('\n')
}
