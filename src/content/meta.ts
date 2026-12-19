import raw from './book-meta.json'

/** Chapter and section titles only (written by scripts/attach_figures.py). Imported by the home
 *  screen and the widget so the start-up bundle does not carry the full book text. */
export const META = raw as { title: string; edition: string; chapters: { num: number; title: string; part: 1 | 2; sections: { num: string; title: string }[] }[] }

export const CHAPTER_ART: Record<number, { hue: string; icon: string }> = {
  1: { hue: '#d6954d', icon: '🧰' }, 2: { hue: '#ef4444', icon: '⚡' }, 3: { hue: '#22c55e', icon: '🛡️' },
  4: { hue: '#14b8a6', icon: '🕶️' }, 5: { hue: '#a855f7', icon: '🧬' }, 6: { hue: '#3b82f6', icon: '🔗' },
  7: { hue: '#f59e0b', icon: '🔬' }, 8: { hue: '#ec4899', icon: '⚛️' }, 9: { hue: '#eab308', icon: '🔩' },
}
