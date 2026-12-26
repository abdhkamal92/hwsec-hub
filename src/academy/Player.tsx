import { Captions, Maximize2, Minimize2, Pause, Play, RotateCcw, RotateCw, Volume1, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useBackClose } from '../lib/back'
import { enterLandscape, leaveLandscape } from '../lib/landscape'
import { Clock } from './clock'
import { H, W } from './engine'
import { useOrder } from '../lib/shuffle'
import { getProgress, saveProgress } from './progress'
import type { Checkpoint, LessonContent } from './types'

const RATES = [0.75, 1, 1.25, 1.5, 2]
type Lang = 'en' | 'ar' | 'off'
const CAPS: Lang[] = ['en', 'ar', 'off']
const CAP_KEY = 'hwsec.academy.captions'
const VOL_KEY = 'hwsec.academy.volume'
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function Player({ id, content, audio, active = true, onDone }: { id: string; content: LessonContent; audio?: string; active?: boolean; onDone: () => void }) {
  const { script, timing, draw } = content
  const canvas = useRef<HTMLCanvasElement>(null)
  const clock = useMemo(() => new Clock(timing.voice ? audio : undefined, timing.duration), [audio, timing])
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0) // coarse time for the controls; the canvas reads the clock itself
  const [rate, setRate] = useState(1)
  const [lang, setLang] = useState<Lang>(() => { const v = localStorage.getItem(CAP_KEY) as Lang; return CAPS.includes(v) ? v : 'en' })
  const [full, setFull] = useState(false)
  const [ask, setAsk] = useState<Checkpoint | null>(null)
  const [pick, setPick] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [order] = useOrder(ask, [ask?.options.length ?? 0])
  const asked = useRef(new Set<string>())
  const finished = useRef(false)
  const doneRef = useRef(onDone); doneRef.current = onDone

  // The player lives in one detached node that moves between the page and <body>, so the canvas and playback survive
  // full screen. The page wrapper is animated with a transform, which would otherwise trap position: fixed.
  const host = useMemo(() => document.createElement('div'), [])
  const slot = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { (full ? document.body : slot.current)?.appendChild(host); return () => { host.remove() } }, [full, host])
  useEffect(() => { document.documentElement.style.overflow = full ? 'hidden' : ''; return () => { document.documentElement.style.overflow = '' } }, [full])
  useBackClose(full, () => setFull(false))
  // Turn the phone itself to landscape where that is allowed. Elsewhere (iPhone) the player is drawn sideways instead.
  const [turns, setTurns] = useState(false)
  useEffect(() => {
    if (!full) return
    let on = true, late: ReturnType<typeof setTimeout> | undefined
    void enterLandscape(host, () => { if (on) setFull(false) }).then((ok) => {
      if (!on) return
      setTurns(ok)
      // some phones accept the request and stay upright; tablets may keep their orientation on purpose
      late = setTimeout(() => { if (innerHeight > innerWidth && innerWidth < 600) setTurns(false) }, 900)
    })
    return () => { on = false; clearTimeout(late); setTurns(false); void leaveLandscape() }
  }, [full, host])
  const [portrait, setPortrait] = useState(() => innerHeight > innerWidth)
  useEffect(() => { const f = () => setPortrait(innerHeight > innerWidth); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const turned = full && portrait && !turns

  const [vol, setVol] = useState(() => { const v = Number(localStorage.getItem(VOL_KEY) ?? 1); return v >= 0 && v <= 1 ? v : 1 })
  const [volOpen, setVolOpen] = useState(false)
  const [levels, setLevels] = useState(true) // false where only mute works
  const loud = useRef(vol || 1)
  useEffect(() => { setLevels(clock.setVolume(vol)); if (vol) loud.current = vol; localStorage.setItem(VOL_KEY, String(vol)) }, [clock, vol])
  const mute = () => setVol(vol ? 0 : loud.current)

  const paint = () => {
    const c = canvas.current, ctx = c?.getContext('2d')
    if (!c || !ctx) return
    ctx.setTransform(c.width / W, 0, 0, c.height / H, 0, 0)
    // Before the first play, show the title card as a poster instead of the empty first frame.
    const now = clock.now(), poster = timing.cues.title
    draw(ctx, now === 0 && !clock.playing && poster ? poster[1] - 0.3 : now)
  }
  const pause = () => { clock.pause(); setPlaying(false); saveProgress(id, { t: clock.now() }) }
  const play = async () => {
    if (clock.now() >= timing.duration - 0.2) seek(0)
    setError('')
    try { await clock.play(); setPlaying(true) } catch { setError('The narration could not be played. Check your connection and try again.') }
  }
  const seek = (x: number) => {
    clock.seek(x); finished.current = false; setAsk(null); setT(clock.now()); paint()
    // Questions already behind the new position are not asked again; those ahead are.
    asked.current = new Set(script.checkpoints.filter((c) => timing.cues[c.after][1] <= x).map((c) => c.after))
  }

  // Match the backing store to the size on screen; 1600 px is plenty and keeps mid-range phones smooth.
  useEffect(() => {
    const c = canvas.current!
    const fit = () => { const w = Math.min(1600, Math.max(640, Math.round(c.clientWidth * devicePixelRatio))); if (c.width !== w) { c.width = w; c.height = Math.round((w * H) / W) } paint() }
    const ro = new ResizeObserver(fit); ro.observe(c); fit()
    document.fonts.load('700 40px "Space Grotesk Variable"').then(paint, () => {})
    return () => ro.disconnect()
  }, [clock]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const p = getProgress(id)
    if (p.t > 5 && p.t < timing.duration - 5) seek(p.t)
    const hide = () => { if (document.hidden && clock.playing) pause() }
    document.addEventListener('visibilitychange', hide)
    return () => { document.removeEventListener('visibilitychange', hide); if (clock.now() > 0) saveProgress(id, { t: clock.now() }); clock.destroy() }
  }, [clock]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (!active && clock.playing) pause() }, [active]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!playing) return
    let raf = 0, ui = 0, saved = performance.now()
    const tick = (ms: number) => {
      const now = clock.now()
      paint()
      const cp = script.checkpoints.find((c) => !asked.current.has(c.after) && now >= timing.cues[c.after][1] + 0.1)
      if (cp) { asked.current.add(cp.after); pause(); setT(now); setPick(null); setAsk(cp); return }
      // Watched: the last seconds only say goodbye, so leaving during them still counts.
      if (now >= timing.duration - 6 && !getProgress(id).done) saveProgress(id, { done: true })
      if (now >= timing.duration - 0.05) {
        pause(); setT(timing.duration)
        if (!finished.current) { finished.current = true; saveProgress(id, { done: true, t: 0 }); setFull(false); doneRef.current() }
        return
      }
      if (ms - ui > 200) { ui = ms; setT(now) }
      if (ms - saved > 5000) { saved = ms; saveProgress(id, { t: now }) }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => (ask ? undefined : playing ? pause() : void play())
  // Full screen: controls float over the picture and leave after 3 s of play; a tap brings them back.
  const [bar, setBar] = useState(true)
  useEffect(() => { if (!full || !playing || !bar) return; const h = setTimeout(() => { setBar(false); setVolOpen(false) }, 3000); return () => clearTimeout(h) }, [full, playing, bar, rate, lang, vol, volOpen])
  // A mouse click always plays or pauses. A finger in full screen first brings the controls back.
  const press = (e: React.MouseEvent) => {
    const kind = (e.nativeEvent as PointerEvent).pointerType, touch = kind ? kind === 'touch' : !matchMedia('(hover: hover)').matches
    setVolOpen(false)
    if (full && playing && touch) setBar(!bar); else toggle()
  }
  const showBar = !full || bar || !playing
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = (e) => {
    if ((e.target as HTMLElement).closest?.('input, textarea, button, a, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle() }
    else if (e.key === 'ArrowLeft') seek(clock.now() - 10)
    else if (e.key === 'ArrowRight') seek(clock.now() + 10)
    else if (e.key === 'm') mute()
    else if (e.key === 'f') setFull((v) => !v)
    else if (e.key === 'Escape') setFull(false)
  }
  useEffect(() => { const f = (e: KeyboardEvent) => keys.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])

  const cue = script.cues.findLast((c) => t >= timing.cues[c.id][0] - 0.05) ?? script.cues[0]
  const marks = script.cues.filter((c) => c.section)
  const section = marks.findLast((c) => t >= timing.cues[c.id][0] - 0.05) ?? marks[0]
  const btn = 'grid h-11 min-w-0 max-w-11 flex-1 place-items-center rounded-xl text-[#e5d6c3] hover:bg-[#ffffff14] active:scale-95'
  const frame = turned
    ? { position: 'fixed' as const, zIndex: 80, top: 0, left: 0, width: '100dvh', height: '100dvw', transform: 'translateX(100dvw) rotate(90deg)', transformOrigin: '0 0', paddingLeft: 'env(safe-area-inset-top)', paddingRight: 'env(safe-area-inset-bottom)' }
    : full ? { position: 'fixed' as const, zIndex: 80, inset: 0, paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' } : undefined

  const controls = showBar && !(full && ask) && <div className={full ? 'absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#151213] via-[#151213d9] to-transparent px-3 pt-6' : 'px-3 pb-2'}>
    <div className="relative h-6">
      <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-[#3a3334]"><div className="h-full bg-[#ffc78f]" style={{ width: `${(t / timing.duration) * 100}%` }} /></div>
      {marks.map((m) => <span key={m.id} className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-[#151213]" style={{ left: `${(timing.cues[m.id][0] / timing.duration) * 100}%` }} />)}
      <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f6eee4]" style={{ left: `${(t / timing.duration) * 100}%` }} />
      <input type="range" min={0} max={timing.duration} step={0.1} value={t} onChange={(e) => seek(+e.target.value)} aria-label="Position" aria-valuetext={`${mmss(t)} of ${mmss(timing.duration)}`} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
    </div>
    <div className="flex items-center">
      <button className={btn} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}</button>
      <button className={btn} onClick={() => seek(clock.now() - 10)} aria-label="Back 10 seconds"><RotateCcw size={19} /></button>
      <button className={btn} onClick={() => seek(clock.now() + 10)} aria-label="Forward 10 seconds"><RotateCw size={19} /></button>
      <span className="ml-1 whitespace-nowrap font-mono text-xs text-[#b8aba5]">{mmss(t)} / {mmss(timing.duration)}</span>
      <span className="ml-3 hidden min-w-0 flex-1 truncate text-sm text-[#cbb59c] sm:block">{section?.section}</span>
      <span className="flex-1 sm:hidden" />
      <div className="relative flex min-w-0 max-w-11 flex-1 items-center md:max-w-none md:flex-none">
        <button className={`${btn} md:w-11 md:flex-none`} onClick={() => (levels && !matchMedia('(min-width: 768px)').matches ? setVolOpen(!volOpen) : mute())} aria-label={vol ? 'Volume' : 'Volume, muted'}>{vol === 0 ? <VolumeX size={19} /> : vol < 0.5 ? <Volume1 size={19} /> : <Volume2 size={19} />}</button>
        {levels && <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => setVol(+e.target.value)} aria-label="Volume level" className="hidden w-24 cursor-pointer accent-[#ffc78f] md:block" />}
        {levels && volOpen && (
          <div className="absolute bottom-12 left-1/2 z-20 flex w-52 -translate-x-1/2 items-center gap-2 rounded-xl border border-[#5a514f] bg-[#221e1f] px-2 py-1 md:hidden">
            <button className="grid h-10 w-10 shrink-0 place-items-center" onClick={mute} aria-label={vol ? 'Mute' : 'Unmute'}>{vol ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
            <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => setVol(+e.target.value)} aria-label="Volume level" className="h-10 min-w-0 flex-1 accent-[#ffc78f]" />
          </div>
        )}
      </div>
      <button className={`${btn} font-mono text-xs font-bold`} onClick={() => { const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; setRate(r); clock.setRate(r) }} aria-label={`Speed ${rate} times`}>{rate}×</button>
      <button className={`${btn} relative`} onClick={() => { const l = CAPS[(CAPS.indexOf(lang) + 1) % 3]; setLang(l); localStorage.setItem(CAP_KEY, l) }} aria-label={`Captions: ${lang === 'en' ? 'English' : lang === 'ar' ? 'Arabic' : 'off'}`}><span className="grid place-items-center"><Captions size={19} className={lang === 'off' ? 'opacity-40' : ''} /><span className="text-[10px] font-bold leading-none">{lang === 'off' ? 'off' : lang.toUpperCase()}</span></span></button>
      <button className={btn} onClick={() => setFull(!full)} aria-label={full ? 'Exit full screen' : 'Full screen'}>{full ? <Minimize2 size={19} /> : <Maximize2 size={19} />}</button>
    </div>
  </div>

  return (
    // on a laptop the picture gives up some width so that the controls stay on the screen
    <div ref={slot} className="md:mx-auto md:max-w-[max(26rem,calc((100dvh-22rem)*16/9))]">
      {createPortal(
        <div data-academy-player onPointerMove={full ? (e) => { if (e.pointerType === 'mouse') setBar(true) } : undefined} style={frame} className={`flex flex-col bg-[#151213] text-[#f6eee4] ${full ? '' : '-mx-4 overflow-hidden md:mx-0 md:rounded-2xl md:border md:border-white/10'}`}>
          <div className={`relative ${full ? 'min-h-0 flex-1' : ''}`}>
            <canvas ref={canvas} onClick={press} aria-label={`Animated lesson. ${cue.en}`} role="img" className={`block w-full cursor-pointer ${full ? 'absolute inset-0 h-full object-contain' : 'aspect-video'}`} />
            {!playing && !ask && (
              <button onClick={toggle} aria-label="Play" className={`absolute left-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#f79a4be6] text-onaccent md:h-20 md:w-20 ${t > 0 || full ? 'top-1/2' : 'top-[72%]'}`}><Play size={28} className="ml-1" fill="currentColor" /></button>
            )}
            {full && controls}
          </div>
          {lang !== 'off' && !ask && (
            <div onClick={press} dir={lang === 'ar' ? 'rtl' : 'ltr'} className={`grid shrink-0 cursor-pointer place-items-center px-4 text-center leading-snug ${full ? 'min-h-11 py-1 text-[14px] md:min-h-14 md:text-lg' : 'h-[92px] text-[15px] md:h-16 md:text-base'}`}><span>{lang === 'ar' ? cue.say : cue.en}</span></div>
          )}
          {error && <div className="px-4 pb-2 text-center text-sm text-[#fca5a5]">{error}</div>}
          {ask && (
            <div className={`p-4 ${full ? 'absolute inset-0 z-10 grid content-center overflow-y-auto bg-[#151213f2]' : ''}`}>
              <div className="mx-auto w-full max-w-2xl">
                <div className="text-xs font-semibold text-[#ffc78f]">Quick check</div>
                <div className="mt-1 text-base font-semibold">{ask.q}</div>
                <div className="mt-3 space-y-2">
                  {order.map((i) => (
                    <button key={i} disabled={pick !== null} onClick={() => setPick(i)} className={`block w-full rounded-xl border px-4 py-2.5 text-left text-sm ${pick === null ? 'border-[#5a514f] hover:bg-[#ffffff0d]' : i === ask.answer ? 'border-[#34d399] bg-[#34d39922]' : i === pick ? 'border-[#f87171] bg-[#f8717122]' : 'border-[#5a514f] opacity-60'}`}>{ask.options[i]}</button>
                  ))}
                </div>
                {pick !== null && <p className="mt-3 text-sm text-[#cbb59c]"><b className="text-[#f6eee4]">{pick === ask.answer ? 'Correct. ' : 'Not quite. '}</b>{ask.why}</p>}
                <button className="mt-4 rounded-xl bg-[#f79a4b] px-5 py-2.5 text-sm font-semibold text-onaccent" onClick={() => { setAsk(null); void play() }}>{pick === null ? 'Skip' : 'Continue'}</button>
              </div>
            </div>
          )}
          {!full && controls}
        </div>, host)}
    </div>
  )
}
