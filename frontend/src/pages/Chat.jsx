import { Sparkles } from 'lucide-react'
import AIAssistant from '../components/chat/AIAssistant'

/**
 * Chat Page — full-page centered iframe-style AI chatbot.
 */
export default function Chat() {
  return (
    <div className="flex items-center justify-center w-full h-full">
      {/* Centered iframe-style container */}
      <div
        className="
          w-full max-w-3xl h-[calc(100vh-7rem)]
          rounded-2xl overflow-hidden
          border border-gray-700/60
          bg-gray-950
          shadow-2xl shadow-cyan-500/10
          flex flex-col
        "
      >
        <AIAssistant />
      </div>
    </div>
  )
}
