import { AnimatePresence, motion } from 'framer-motion'
import { UpdateBanner } from './components/UpdatePanel'
import { BookOpen, Bot, Clapperboard, FlaskConical, GraduationCap, Home, Library, LogIn, Menu, Moon, Newspaper, Search, Settings, Sun, Target, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useCloudSync, useSyncStatus } from './lib/cloud'
import { useWidgetSync } from './lib/widget'
import { installBackButton, useBackClose } from './lib/back'
import { installShareIntake } from './lib/share'
import { GlobalSearch } from './components/GlobalSearch'

const HomePage = lazy(() => import('./pages/Home'))
const BookPage = lazy(() => import('./pages/Book'))
const BookContentsPage = lazy(() => import('./pages/BookContents'))
const ChapterPage = lazy(() => import('./pages/Chapter'))
const AcademyPage = lazy(() => import('./pages/Academy'))
const CoursePage = lazy(() => import('./pages/Course'))
const LessonPage = lazy(() => import('./pages/Lesson'))
const ModuleReviewPage = lazy(() => import('./pages/ModuleReview'))
const SlidesPage = lazy(() => import('./pages/Slides'))
const FinalPage = lazy(() => import('./pages/Final'))
const LabsPage = lazy(() => import('./pages/Labs'))
const LabPage = lazy(() => import('./pages/Lab'))
const QuizPage = lazy(() => import('./pages/Quizzes'))
const LibraryPage = lazy(() => import('./pages/Library'))
const PhdPage = lazy(() => import('./pages/Phd'))
const NewsPage = lazy(() => import('./pages/News'))
const AssistantPage = lazy(() => import('./pages/Assistant'))
const SettingsPage = lazy(() => import('./pages/Settings'))
const ReaderPage = lazy(() => import('./pages/Reader'))
const AssistantDock = lazy(() => import('./components/AssistantDock'))

// Warm the route chunks once the first screen is idle, so opening a page never waits on a fetch.
const PRELOAD = [() => import('./pages/Academy'), () => import('./pages/Lesson'), () => import('./pages/Course'), () => import('./pages/ModuleReview'), () => import('./pages/Final'), () => import('./pages/Labs'), () => import('./pages/Lab'), () => import('./pages/News'), () => import('./pages/Phd'), () => import('./pages/Library'), () => import('./pages/Quizzes'), () => import('./pages/Settings'), () => import('./pages/Assistant'), () => import('./pages/Book'), () => import('./pages/BookContents'), () => import('./pages/Chapter')]
function preloadRoutes() {
  const run = () => PRELOAD.reduce((p, f) => p.then(() => f().catch(() => {})), Promise.resolve() as Promise<unknown>)
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback
  if (ric) ric(run); else setTimeout(run, 1200)
}

const NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/phd', label: 'PhD tracker', icon: Target },
  { to: '/academy', label: 'Academy', icon: Clapperboard },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/book', label: 'Books', icon: BookOpen },
  { to: '/labs', label: 'Labs', icon: FlaskConical },
  { to: '/quiz', label: 'Quizzes', icon: GraduationCap },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/assistant', label: 'AI assistant', icon: Bot },
  { to: '/settings', label: 'Settings', icon: Settings },
]
export { NAV }
export const DEFAULT_TABS = ['/', '/phd', '/academy', '/library']
export const TABS_KEY = 'hwsec.tabs'
export function getTabs(): string[] {
  try { const t = JSON.parse(localStorage.getItem(TABS_KEY) || 'null'); return Array.isArray(t) && t.length === 4 ? t : DEFAULT_TABS } catch { return DEFAULT_TABS }
}
function useTabs() {
  const [tabs, setTabs] = useState(getTabs)
  useEffect(() => { const f = () => setTabs(getTabs()); window.addEventListener('hwsec-tabs', f); return () => window.removeEventListener('hwsec-tabs', f) }, [])
  return tabs
}

export function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('hwsec.theme') as 'dark' | 'light') || 'dark')
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
    localStorage.setItem('hwsec.theme', theme)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'light' ? '#fff9f3' : '#181516')
  }, [theme])
  return [theme, setTheme] as const
}

function Brand() {
  return (
    <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Hardware Security Hub, home">
      <img src="./favicon.svg" alt="" className="h-9 w-9 shrink-0 rounded-xl" />
      <span className="font-display whitespace-nowrap text-[16px] font-bold leading-tight">Hardware Security Hub</span>
    </Link>
  )
}

/** Sync state; signed out, it is the way to the sign-in form, which is the first box in Settings. */
function SyncLink() {
  const { state } = useSyncStatus()
  const off = state === 'off'
  return (
    <Link to="/settings" className={off ? 'btn-primary w-full justify-start' : 'flex items-center gap-2 px-1 hover:text-ink-200'}>
      {off ? <LogIn size={15} /> : <span className={`h-2 w-2 rounded-full ${state === 'offline' ? 'bg-amber-400' : state === 'error' ? 'bg-rose-400' : 'bg-emerald-400'}`} />}
      {{ off: 'Sign in to sync', offline: 'Offline, will sync later', error: 'Sync problem, see Settings', syncing: 'Syncing…', ok: 'Synced' }[state]}
    </Link>
  )
}

function Shell() {
  useCloudSync()
  useWidgetSync()
  const [theme, setTheme] = useTheme()
  const [drawer, setDrawer] = useState(false)
  const [search, setSearch] = useState(false)
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true) } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [])
  const tabs = useTabs()
  useBackClose(drawer, () => setDrawer(false))
  useEffect(installBackButton, [])
  const loc = useLocation()
  const navigate = useNavigate()
  useEffect(() => installShareIntake(() => navigate('/library?intake=share')), []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setDrawer(false); window.scrollTo({ top: 0 }) }, [loc.pathname])
  useEffect(preloadRoutes, [])
  const link = (n: (typeof NAV)[number]) => (
    <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'text-white' : 'text-ink-300 hover:bg-white/[.04] hover:text-ink-100'}`}>
      {({ isActive }) => (<>
        {isActive && <span className="absolute inset-0 rounded-xl border border-indigo-400/30 bg-indigo-500/15" />}
        <n.icon size={18} className="relative" /><span className="relative">{n.label}</span>
      </>)}
    </NavLink>
  )
  return (
    <div className="min-h-full md:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/[.06] bg-ink-950 p-4 md:flex">
        <Brand />
        <button className="mt-5 flex items-center gap-2 rounded-xl border border-white/[.08] bg-ink-900 px-3 py-2 text-sm text-ink-400 hover:text-ink-200" onClick={() => setSearch(true)}><Search size={15} /> Search everything <kbd className="ml-auto font-mono text-[10px]">{/Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd></button>
        <nav className="mt-4 flex-1 space-y-1">{NAV.map(link)}</nav>
        <div className="space-y-2 border-t border-white/[.06] pt-3 text-xs text-ink-400">
          <button className="btn-ghost w-full justify-start" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />} {theme === 'dark' ? 'Light' : 'Dark'} theme</button>
          <SyncLink />
        </div>
      </aside>

      <header className="safe-top sticky top-0 z-30 flex items-center justify-between border-b border-white/[.06] bg-ink-950 px-4 py-3 md:hidden">
        <Brand />
        <div className="flex gap-1.5">
          <button className="btn-ghost px-2" onClick={() => setSearch(true)} aria-label="Search everything"><Search size={18} /></button>
          <button className="btn-ghost px-2" onClick={() => setDrawer(true)} aria-label="Menu"><Menu size={18} /></button>
        </div>
      </header>
      <GlobalSearch open={search} onClose={() => setSearch(false)} />
      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-40 bg-black/60 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)}>
            <motion.div className="safe-top absolute inset-y-0 right-0 w-72 bg-ink-900 p-4" initial={{ x: 300 }} animate={{ x: 0 }} exit={{ x: 300 }} onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-end"><button className="btn-ghost px-2" onClick={() => setDrawer(false)} aria-label="Close menu"><X size={18} /></button></div>
              <nav className="mt-2 space-y-1">{NAV.map(link)}</nav>
              <button className="btn-ghost mt-4 w-full" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />} Theme</button>
              <div className="mt-3 text-xs text-ink-400"><SyncLink /></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto min-w-0 max-w-7xl overflow-x-clip px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-8">
        <UpdateBanner />
        <Suspense fallback={<div className="grid h-64 place-items-center text-ink-400"><div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" /></div>}>
          <div key={loc.pathname.split('/').slice(0, 2).join('/')} className="animate-page">
              <Routes location={loc}>
                <Route path="/" element={<HomePage />} />
                <Route path="/book" element={<BookPage />} />
                <Route path="/book/contents" element={<BookContentsPage />} />
                <Route path="/book/:num" element={<ChapterPage />} />
                <Route path="/academy" element={<AcademyPage />} />
                <Route path="/academy/module/:num" element={<ModuleReviewPage />} />
                <Route path="/academy/module/:num/slides" element={<SlidesPage />} />
                <Route path="/academy/final" element={<FinalPage />} />
                <Route path="/academy/course/:id" element={<CoursePage />} />
                <Route path="/academy/:id" element={<LessonPage />} />
                <Route path="/labs" element={<LabsPage />} />
                <Route path="/labs/:id" element={<LabPage />} />
                <Route path="/quiz" element={<QuizPage />} />
                <Route path="/quiz/:num" element={<QuizPage />} />
                <Route path="/library" element={<LibraryPage />} />
                <Route path="/read/:id" element={<ReaderPage />} />
                <Route path="/phd" element={<PhdPage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<div className="card p-8 text-center">Page not found.</div>} />
              </Routes>
          </div>
        </Suspense>
      </main>
      <Suspense fallback={null}><AssistantDock /></Suspense>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/[.06] bg-ink-950 md:hidden" style={{ transform: 'translateZ(0)' }}>
        {tabs.map((t) => NAV.find((n) => n.to === t)).filter((n): n is (typeof NAV)[number] => !!n).map((n) => (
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
