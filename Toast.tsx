import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'

export type ToastData = {
  id: number
  message: string
  actionLabel?: string
  onAction?: () => void
}

type Props = { toast: ToastData | null; onClose: () => void }

export default function Toast({ toast, onClose }: Props) {
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(onClose, 6000)
    return () => clearTimeout(timer)
  }, [toast, onClose])

  // Portail : le panneau en verre dépoli casserait le positionnement « fixed »
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex justify-center px-4 md:bottom-6">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 500, damping: 36 }}
            className="pointer-events-auto flex items-center gap-2 rounded-soft bg-ink py-2 pl-4 pr-2 text-sm text-white shadow-lg"
          >
            <span>{toast.message}</span>
            {toast.onAction && (
              <button
                onClick={() => {
                  toast.onAction?.()
                  onClose()
                }}
                className="rounded-soft px-2 py-1 text-xs font-medium underline underline-offset-2 transition hover:bg-white/15 active:scale-95"
              >
                {toast.actionLabel ?? 'Annuler'}
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Fermer"
              className="grid size-6 place-items-center rounded-soft text-white/60 transition hover:bg-white/15 hover:text-white active:scale-90"
            >
              <X className="size-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  )
}