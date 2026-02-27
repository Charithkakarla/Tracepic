import { useState, useRef, useEffect } from 'react'
import { Send, Sparkles, Zap } from 'lucide-react'
import ChatMessage from './ChatMessage'
import api from '../../api/client'

const SUGGESTED_PROMPTS = [
  'Summarize this session',
  'What location had the highest confidence?',
  'Was any image suspicious?',
  'What movement pattern was detected?',
  'Explain the confidence scoring',
  'Which images had landmarks?',
]

/**
 * AIAssistant — full chat interface with RAG-powered responses.
 * Designed to work both standalone and inside an iframe.
 */
export default function AIAssistant() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I\'m your Tracepic AI Intelligence Assistant. I can analyze session data, explain confidence scores, identify movement patterns, and answer questions about your uploaded images.\n\nTry one of the suggested prompts below, or ask me anything.',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  // Always read fresh session_id so it picks up uploads made after chat opens
  const getSessionId = () => localStorage.getItem('geotrace_session_id') || ''

  const sendMessage = async (text) => {
    const trimmed = (text || input).trim()
    if (!trimmed || loading) return

    const userMsg = { role: 'user', content: trimmed }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await api.post('/chat', {
        query: trimmed,
        session_id: getSessionId(),
      })
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.data.answer },
      ])
    } catch (err) {
      console.error('Chat error:', err)
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I encountered an error. Please try again.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex flex-col h-full bg-gray-950 text-white">
      {/* Header */}
      <div className="shrink-0 px-4 py-3 border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-linear-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white leading-none">Tracepic AI Assistant</h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <span className="text-[10px] text-gray-400">
                {getSessionId() ? 'Connected • Session loaded' : 'Connected • No session'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg, i) => (
          <ChatMessage key={i} role={msg.role} content={msg.content} />
        ))}
        {loading && <ChatMessage role="assistant" typing />}
      </div>

      {/* Suggested prompts (only show when few messages) */}
      {messages.length <= 2 && !loading && (
        <div className="shrink-0 px-4 pb-2">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
            <Zap className="w-3 h-3" /> Suggested
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => sendMessage(p)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-gray-800 border border-gray-700 text-gray-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="shrink-0 px-4 py-3 border-t border-gray-800 bg-gray-900/80 backdrop-blur-sm">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your session data..."
            rows={1}
            className="flex-1 resize-none bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50 transition-colors max-h-24"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="w-9 h-9 rounded-xl bg-linear-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:from-gray-700 disabled:to-gray-700 flex items-center justify-center transition-all shrink-0"
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </div>
  )
}
