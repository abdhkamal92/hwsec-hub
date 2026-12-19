import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect, useRef } from 'react'

/**
 * Android back button: closes the top-most open layer (sheet, modal, drawer, reading mode) first,
 * then goes back in the app's history, and only leaves the app from the home screen.
 */
const stack: { id: number; close: () => void }[] = []
let seq = 0
let installed = false

export function installBackButton() {
  if (installed || !Capacitor.isNativePlatform()) return
  installed = true
  App.addListener('backButton', () => {
    const top = stack[stack.length - 1]
    if (top) top.close()
    else if (location.hash && location.hash !== '#/' && location.hash !== '#') history.back()
    else App.exitApp()
  })
}

/** Register `close` as a back-button target while `open` is true. */
export function useBackClose(open: boolean, close: () => void) {
  const ref = useRef(close)
  ref.current = close
  useEffect(() => {
    if (!open) return
    const id = ++seq
    stack.push({ id, close: () => ref.current() })
    return () => { const i = stack.findIndex((x) => x.id === id); if (i >= 0) stack.splice(i, 1) }
  }, [open])
}
