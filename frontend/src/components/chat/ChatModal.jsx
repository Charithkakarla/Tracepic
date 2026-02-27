import { motion, AnimatePresence } from 'framer-motion'
import { X, Sparkles } from 'lucide-react'
import AIAssistant from './AIAssistant'

/**
 * ChatModal — slide-up panel containing the AI Assistant.
 * Desktop: 400×600 pop-up. Mobile: full-width bottom drawer.
 */
export default function ChatModal({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop (mobile only) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-998 md:hidden"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed z-999
              bottom-0 right-0 w-full h-[85vh]
              md:bottom-24 md:right-6 md:w-100 md:h-150 md:rounded-2xl
              bg-gray-950 border border-gray-700/60
              shadow-2xl shadow-cyan-500/10
              overflow-hidden flex flex-col
            "
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-3 right-3 z-10 w-7 h-7 rounded-lg bg-gray-800/80 hover:bg-gray-700 flex items-center justify-center text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* AI Assistant fills the panel */}
            <AIAssistant />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
