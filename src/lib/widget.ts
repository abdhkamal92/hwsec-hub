import { Capacitor, registerPlugin } from '@capacitor/core'
import { useEffect } from 'react'
import { META as BOOK } from '../content/meta'
import { nextPhdItem } from '../pages/phdUtil'
import type { NewsItem, PhdItem } from './types'
import { useCollection } from './store'

/** Native bridge to the Android home-screen widget (android/.../WidgetBridgePlugin.java). */
interface WidgetBridge {
  update(opts: { data: string }): Promise<{ ok: boolean }>
}
const Bridge = registerPlugin<WidgetBridge>('WidgetBridge')

export interface WidgetData {
  next: { title: string; due: string; kind: string } | null
  milestone: { title: string; due: string } | null
  read: number
  total: number
  news: { title: string; source: string } | null
  updatedAt: string
}

export function widgetSummary(phd: PhdItem[], readCount: number, news: NewsItem[]): WidgetData {
  const next = nextPhdItem(phd)
  const milestone = phd.filter((i) => i.kind === 'milestone' && i.status !== 'done').sort((a, b) => a.due.localeCompare(b.due))[0]
  const latest = [...news].sort((a, b) => b.published.localeCompare(a.published))[0]
  return {
    next: next ? { title: next.title, due: next.due, kind: next.kind } : null,
    milestone: milestone ? { title: milestone.title, due: milestone.due } : null,
    read: readCount,
    total: BOOK.chapters.reduce((a, c) => a + c.sections.length, 0),
    news: latest ? { title: latest.title, source: latest.source } : null,
    updatedAt: new Date().toISOString(),
  }
}

/** Mount once at the root: pushes a fresh summary to the widget whenever the data changes. No-op on the web. */
export function useWidgetSync() {
  const phd = useCollection('phd')
  const reading = useCollection('reading')
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || phd.loading || reading.loading) return
    let alive = true
    fetch('./data/news.json')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .catch(() => ({ items: [] }))
      .then((n: { items?: NewsItem[] }) => {
        if (!alive) return
        const data = widgetSummary(phd.items, reading.items.length, n.items ?? [])
        Bridge.update({ data: JSON.stringify(data) }).catch(() => {})
      })
    return () => {
      alive = false
    }
  }, [phd.items, reading.items, phd.loading, reading.loading])
}
