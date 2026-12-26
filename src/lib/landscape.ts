import { Capacitor, registerPlugin } from '@capacitor/core'

/** Android app: ScreenPlugin.java turns the activity and hides the system bars. */
const Screen = registerPlugin<{ landscape(): Promise<void>; release(): Promise<void> }>('Screen')
type LockableOrientation = ScreenOrientation & { lock?: (o: string) => Promise<void> }
let stop: (() => void) | null = null

/** Full screen in landscape. True when the device itself turns, so the page needs no rotation of its own.
 *  `onExit` is called when the user leaves full screen by the system's own gesture or Esc. */
export async function enterLandscape(el: HTMLElement, onExit: () => void): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try { await Screen.landscape(); return true } catch { return false }
  }
  if (!el.requestFullscreen) return false // iPhone
  try { await el.requestFullscreen({ navigationUI: 'hide' }) } catch { return false }
  const left = () => { if (!document.fullscreenElement) onExit() }
  document.addEventListener('fullscreenchange', left)
  stop = () => document.removeEventListener('fullscreenchange', left)
  if (!matchMedia('(pointer: coarse)').matches) return true
  try { await (screen.orientation as LockableOrientation).lock?.('landscape'); return true } catch { return false }
}
export async function leaveLandscape() {
  stop?.(); stop = null
  try {
    if (Capacitor.isNativePlatform()) await Screen.release()
    else if (document.fullscreenElement) await document.exitFullscreen() // also releases the orientation
  } catch { /* already left */ }
}
