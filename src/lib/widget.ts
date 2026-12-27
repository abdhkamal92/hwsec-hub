import { Capacitor, registerPlugin } from '@capacitor/core'
import { useEffect } from 'react'
import { LESSONS } from '../academy/plan'
import { lessonDone, useAcademyProgress } from '../academy/progress'
import { nextPhdItem } from '../pages/phdUtil'
import type { NewsItem, PhdItem } from './types'
import { useCollection } from './store'
import { useNews } from './news'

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

export function widgetSummary(phd: PhdItem[], lessonsDone: number, news: NewsItem[]): WidgetData {
  const next = nextPhdItem(phd)
  const milestone = phd.filter((i) => i.kind === 'milestone' && i.status !== 'done').sort((a, b) => a.due.localeCompare(b.due))[0]
  const latest = [...news].sort((a, b) => b.published.localeCompare(a.published))[0]
  return {
    next: next ? { title: next.title, due: next.due, kind: next.kind } : null,
    milestone: milestone ? { title: milestone.title, due: milestone.due } : null,
    read: lessonsDone,
    total: LESSONS.filter((l) => l.load).length,
    news: latest ? { title: latest.title, source: latest.source } : null,
    updatedAt: new Date().toISOString(),
  }
}

/** Mount once at the root: pushes a fresh summary to the widget whenever the data changes. No-op on the web. */
export function useWidgetSync() {
  const phd = useCollection('phd')
  const progress = useAcademyProgress()
  const news = useNews()
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || phd.loading) return
    const data = widgetSummary(phd.items, LESSONS.filter((l) => lessonDone(progress[l.id])).length, news.items)
    Bridge.update({ data: JSON.stringify(data) }).catch(() => {})
  }, [phd.items, phd.loading, progress, news.items])
}
