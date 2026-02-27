import { useState } from 'react'
import { motion } from 'framer-motion'
import { MessageCircle } from 'lucide-react'
import ChatModal from './ChatModal'

/**
 * FloatingChatButton — fixed bottom-right circular button with glow.
 * Click to toggle the AI chat modal.
 */
export default function FloatingChatButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Floating button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setOpen((v) => !v)}
        title="AI Intelligence Assistant"
        className={`
          fixed bottom-6 right-6 z-1000
          w-14 h-14 rounded-full
          bg-linear-to-br from-cyan-500 to-blue-600
          shadow-xl shadow-cyan-500/30
          flex items-center justify-center
          transition-all duration-300
          ${open ? 'rotate-90 opacity-80' : ''}
        `}
      >
        {/* Glow ring */}
        <span className="absolute inset-0 rounded-full bg-linear-to-br from-cyan-400 to-blue-500 opacity-40 animate-ping" />
        <MessageCircle className="w-6 h-6 text-white relative z-10" />
      </motion.button>

      {/* Chat modal */}
      <ChatModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}
