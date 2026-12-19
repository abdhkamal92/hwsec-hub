import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, Bot, Cpu, FlaskConical, GraduationCap, Home, Library, Menu, Moon, Newspaper, Settings, Sun, Target, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useBackendKind, useBackendSync } from './lib/store'
import { useWidgetSync } from './lib/widget'

const HomePage = lazy(() => import('./pages/Home'))
const BookPage = lazy(() => import('./pages/Book'))
const ChapterPage = lazy(() => import('./pages/Chapter'))
const LabsPage = lazy(() => import('./pages/Labs'))
const LabPage = lazy(() => import('./pages/Lab'))
const QuizPage = lazy(() => import('./pages/Quizzes'))
const LibraryPage = lazy(() => import('./pages/Library'))
const PhdPage = lazy(() => import('./pages/Phd'))
const NewsPage = lazy(() => import('./pages/News'))
const AssistantPage = lazy(() => import('./pages/Assistant'))
const SettingsPage = lazy(() => import('./pages/Settings'))

const NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/book', label: 'Book', icon: BookOpen },
  { to: '/labs', label: 'Labs', icon: FlaskConical },
  { to: '/quiz', label: 'Quizzes', icon: GraduationCap },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/phd', label: 'PhD tracker', icon: Target },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/assistant', label: 'AI assistant', icon: Bot },
  { to: '/settings', label: 'Settings', icon: Settings },
]
const MOBILE = ['/', '/book', '/labs', '/phd']

export function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('hwsec.theme') as 'dark' | 'light') || 'dark')
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
    localStorage.setItem('hwsec.theme', theme)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'light' ? '#f6f8fc' : '#05070f')
  }, [theme])
  return [theme, setTheme] as const
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-teal-500 shadow-glow"><Cpu size={22} className="text-[#fff]" /></div>
      <div className="leading-tight">
        <div className="font-bold tracking-tight">HWSec Hub</div>
        <div className="font-mono text-[10px] uppercase tracking-[.2em] text-ink-400">zero → hero · PhD lab</div>
      </div>
    </div>
  )
}

function Shell() {
  useBackendSync()
  useWidgetSync()
  const kind = useBackendKind()
  const [theme, setTheme] = useTheme()
  const [drawer, setDrawer] = useState(false)
  const loc = useLocation()
  useEffect(() => { setDrawer(false); window.scrollTo({ top: 0 }) }, [loc.pathname])
  const link = (n: (typeof NAV)[number]) => (
    <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'text-white' : 'text-ink-300 hover:bg-white/[.04] hover:text-ink-100'}`}>
      {({ isActive }) => (<>
        {isActive && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl border border-indigo-400/30 bg-indigo-500/15" />}
        <n.icon size={18} className="relative" /><span className="relative">{n.label}</span>
      </>)}
    </NavLink>
  )
  return (
    <div className="min-h-full md:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/[.06] bg-ink-950/80 p-4 backdrop-blur-xl md:flex">
        <Brand />
        <nav className="mt-8 flex-1 space-y-1">{NAV.map(link)}</nav>
        <div className="space-y-2 border-t border-white/[.06] pt-3 text-xs text-ink-400">
          <button className="btn-ghost w-full justify-start" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />} {theme === 'dark' ? 'Light' : 'Dark'} theme</button>
          <div className="flex items-center gap-2 px-1"><span className={`h-2 w-2 rounded-full ${kind === 'supabase' ? 'bg-emerald-400' : 'bg-amber-400'}`} />{kind === 'supabase' ? 'Cloud sync (Supabase)' : 'Local on this device'}</div>
        </div>
      </aside>

      <header className="safe-top sticky top-0 z-30 flex items-center justify-between border-b border-white/[.06] bg-ink-950/80 px-4 py-3 backdrop-blur-xl md:hidden">
        <Brand />
        <button className="btn-ghost px-2" onClick={() => setDrawer(true)} aria-label="Menu"><Menu size={18} /></button>
      </header>
      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-40 bg-black/60 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)}>
            <motion.div className="safe-top absolute inset-y-0 right-0 w-72 bg-ink-900 p-4" initial={{ x: 300 }} animate={{ x: 0 }} exit={{ x: 300 }} onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-end"><button className="btn-ghost px-2" onClick={() => setDrawer(false)} aria-label="Close menu"><X size={18} /></button></div>
              <nav className="mt-2 space-y-1">{NAV.map(link)}</nav>
              <button className="btn-ghost mt-4 w-full" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />} Theme</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-8">
        <Suspense fallback={<div className="grid h-64 place-items-center text-ink-400"><div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" /></div>}>
          <AnimatePresence mode="wait">
            <motion.div key={loc.pathname.split('/').slice(0, 2).join('/')} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <Routes location={loc}>
                <Route path="/" element={<HomePage />} />
                <Route path="/book" element={<BookPage />} />
                <Route path="/book/:num" element={<ChapterPage />} />
                <Route path="/labs" element={<LabsPage />} />
                <Route path="/labs/:id" element={<LabPage />} />
                <Route path="/quiz" element={<QuizPage />} />
                <Route path="/quiz/:num" element={<QuizPage />} />
                <Route path="/library" element={<LibraryPage />} />
                <Route path="/phd" element={<PhdPage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<div className="card p-8 text-center">Page not found.</div>} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </Suspense>
      </main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/[.06] bg-ink-950/90 backdrop-blur-xl md:hidden">
        {NAV.filter((n) => MOBILE.includes(n.to)).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold ${isActive ? 'text-indigo-300' : 'text-ink-400'}`}>
            <n.icon size={20} />{n.label.split(' ')[0]}
          </NavLink>
        ))}
        <button onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold text-ink-400"><Menu size={20} />More</button>
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
