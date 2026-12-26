import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { type ReactNode, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useBackClose } from '../lib/back'

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useBackClose(open, onClose)
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  // on <body>: the page transition wrapper is transformed, which would trap a fixed overlay inside the page
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-3  " initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()} initial={{ y: 24, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24, opacity: 0 }}
            className={`card max-h-[92vh] w-full overflow-auto bg-ink-900 ${wide ? 'max-w-5xl' : 'max-w-xl'}`}>
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[.06] bg-ink-900/95 px-5 py-3  ">
              <h2 className="font-semibold">{title}</h2>
              <button className="btn-ghost px-2" onClick={onClose} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
