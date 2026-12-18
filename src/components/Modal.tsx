import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { playSfx } from '../lib/sfx'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    if (open) playSfx('modal-open')
  }, [open])

  const content = (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#050507]/[0.90] p-4 backdrop-blur-[8px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title ?? 'نافذة'}
            className="figma-rim-gold relative max-h-[90dvh] w-full max-w-[390px] overflow-y-auto rounded-[28px] bg-[#0E0E13] p-6 text-right shadow-[0_24px_48px_rgba(0,0,0,0.95)] md:max-w-[460px]"
            style={{ backgroundColor: '#0E0E13' }}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            {title ? (
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-white">{title}</h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/8 text-slate-300 transition hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="absolute top-5 left-5 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/8 text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )

  if (typeof document === 'undefined') return content
  return createPortal(content, document.body)
}
