import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

/**
 * ConfidenceGauge - Circular SVG gauge showing confidence percentage
 * 
 * Color changes based on confidence level:
 * - Green (>75%): High confidence
 * - Amber (45-75%): Medium confidence
 * - Red (<45%): Low confidence
 */
export default function ConfidenceGauge({ score = 0, level = 'none' }) {
  const [animatedScore, setAnimatedScore] = useState(0)

  // Animate the score on mount/change
  useEffect(() => {
    const timer = setTimeout(() => setAnimatedScore(score), 100)
    return () => clearTimeout(timer)
  }, [score])

  const radius = 45
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (animatedScore * circumference)

  // Color based on confidence level
  const getColor = () => {
    if (score >= 0.75) return { stroke: '#22c55e', text: 'text-green-400', bg: 'from-green-900/20' }
    if (score >= 0.45) return { stroke: '#f59e0b', text: 'text-amber-400', bg: 'from-amber-900/20' }
    if (score > 0) return { stroke: '#ef4444', text: 'text-red-400', bg: 'from-red-900/20' }
    return { stroke: '#374151', text: 'text-gray-500', bg: 'from-gray-900/20' }
  }

  const colors = getColor()

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`bg-gradient-to-br ${colors.bg} to-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col items-center card-hover`}
    >
      <h3 className="text-sm font-medium text-gray-400 mb-4">Confidence Score</h3>
      
      {/* SVG Circular Gauge */}
      <div className="relative w-32 h-32">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            cx="50" cy="50" r={radius}
            fill="none"
            stroke="#1f2937"
            strokeWidth="8"
          />
          {/* Progress circle */}
          <motion.circle
            cx="50" cy="50" r={radius}
            fill="none"
            stroke={colors.stroke}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
          />
        </svg>
        
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span 
            className={`text-3xl font-bold ${colors.text}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            {Math.round(score * 100)}%
          </motion.span>
        </div>
      </div>

      {/* Level label */}
      <p className={`mt-3 text-sm font-medium ${colors.text} uppercase tracking-wide`}>
        {level || 'No Data'}
      </p>
    </motion.div>
  )
}
