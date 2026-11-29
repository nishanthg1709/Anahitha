import { useEffect } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { AlertTriangle, Trash2, X } from 'lucide-react'

export default function DeleteConfirmModal({ isOpen, onClose, onConfirm, isDeleting, conversationTitle }) {
  const shouldReduceMotion = useReducedMotion()
  const isTest = typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test'

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isDeleting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isDeleting, onClose])

  useEffect(() => {
    if (typeof document === 'undefined' || !isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen])

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion || isTest ? undefined : { opacity: 0, transition: { duration: 0.15 } }}
            className="fixed inset-0 bg-deep-plum/50 backdrop-blur-xs"
            onClick={isDeleting ? undefined : onClose}
          />

          {/* Modal Card */}
          <motion.div
            initial={shouldReduceMotion || isTest ? false : { opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion || isTest ? undefined : { opacity: 0, scale: 0.95, y: 12, transition: { duration: 0.15 } }}
            className="relative w-full max-w-md rounded-3xl bg-white border border-lavender p-6 sm:p-7 shadow-2xl z-10 space-y-4 text-left"
          >
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-red-50 border border-emergency-red/20 flex items-center justify-center text-emergency-red shadow-2xs">
                <Trash2 className="w-6 h-6" />
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isDeleting}
                className="p-2 rounded-xl text-text-secondary hover:text-text-main hover:bg-secondary-bg transition-colors"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <h3 id="delete-confirm-title" className="typo-card-heading text-lg font-bold text-deep-plum">
                Delete Conversation?
              </h3>
              <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                Are you sure you want to delete {conversationTitle ? <strong>&ldquo;{conversationTitle}&rdquo;</strong> : 'this conversation'}? This will permanently remove its message history from your account. This action cannot be undone.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isDeleting}
                className="btn-interactive px-4 py-2.5 rounded-xl border border-lavender bg-white text-text-main text-xs sm:text-sm font-semibold hover:bg-secondary-bg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isDeleting}
                className="btn-interactive inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emergency-red text-white text-xs sm:text-sm font-bold shadow-xs hover:bg-red-700 transition-colors disabled:opacity-60"
              >
                {isDeleting ? (
                  <span>Deleting...</span>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Conversation</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
