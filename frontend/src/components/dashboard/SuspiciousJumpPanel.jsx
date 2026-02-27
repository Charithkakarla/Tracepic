import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AlertTriangle,
  Zap,
  MapPin,
  Clock,
  Gauge,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  Route,
} from 'lucide-react'

/**
 * SuspiciousJumpPanel - Displays movement anomaly flags.
 *
 * Fetches /api/movement/{sessionId} and shows any suspicious_jumps
 * with severity badges, distance/speed details, and location info.
 */
export default function SuspiciousJumpPanel({ sessionId, waypointCount }) {
  const [jumps, setJumps] = useState([])
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState(true)

  useEffect(() => {
    if (!sessionId || waypointCount < 2) {
      setJumps([])
      return
    }

    let cancelled = false
    const fetchJumps = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/movement/${sessionId}`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        if (!cancelled) {
          setJumps(data.suspicious_jumps || [])
        }
      } catch (err) {
        console.warn('Failed to fetch suspicious jumps:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchJumps()
    return () => { cancelled = true }
  }, [sessionId, waypointCount])

  // Don't render if no jumps
  if (!loading && jumps.length === 0) return null

  const criticalCount = jumps.filter((j) => j.severity === 'critical').length
  const highCount = jumps.filter((j) => j.severity === 'high').length
  const mediumCount = jumps.filter((j) => j.severity === 'medium').length

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-red-950/40 border border-red-800/60 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 p-4 hover:bg-red-900/20 transition-colors"
      >
        <ShieldAlert className="w-5 h-5 text-red-400" />
        <div className="flex-1 text-left">
          <h3 className="text-sm font-semibold text-red-300">
            Suspicious Movement Detected
          </h3>
          <p className="text-[11px] text-red-400/70 mt-0.5">
            {jumps.length} anomal{jumps.length === 1 ? 'y' : 'ies'} flagged in travel timeline
          </p>
        </div>

        {/* Severity badges */}
        <div className="flex items-center gap-1.5 mr-2">
          {criticalCount > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-900/80 text-red-300 border border-red-700 font-semibold">
              {criticalCount} CRITICAL
            </span>
          )}
          {highCount > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-900/60 text-orange-300 border border-orange-700/60">
              {highCount} HIGH
            </span>
          )}
          {mediumCount > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-900/50 text-amber-300 border border-amber-700/50">
              {mediumCount} MED
            </span>
          )}
        </div>

        {expanded ? (
          <ChevronUp className="w-4 h-4 text-red-500" />
        ) : (
          <ChevronDown className="w-4 h-4 text-red-500" />
        )}
      </button>

      {/* Jump cards */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-2.5">
              {jumps.map((jump, i) => (
                <JumpCard key={i} jump={jump} index={i} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}


/* ────────────────────────────────────────────── */

function JumpCard({ jump, index }) {
  const severityStyles = {
    critical: {
      border: 'border-red-700/70',
      bg: 'bg-red-950/50',
      icon: <Zap className="w-4 h-4 text-red-400" />,
      badge: 'bg-red-900 text-red-200 border-red-600',
      label: 'CRITICAL',
    },
    high: {
      border: 'border-orange-700/50',
      bg: 'bg-orange-950/30',
      icon: <AlertTriangle className="w-4 h-4 text-orange-400" />,
      badge: 'bg-orange-900/80 text-orange-200 border-orange-600/60',
      label: 'HIGH',
    },
    medium: {
      border: 'border-amber-700/40',
      bg: 'bg-amber-950/20',
      icon: <AlertTriangle className="w-4 h-4 text-amber-400" />,
      badge: 'bg-amber-900/60 text-amber-200 border-amber-600/50',
      label: 'MEDIUM',
    },
  }

  const style = severityStyles[jump.severity] || severityStyles.medium

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.08 }}
      className={`border rounded-lg p-3 ${style.border} ${style.bg}`}
    >
      {/* Top row: severity + reason */}
      <div className="flex items-start gap-2">
        {style.icon}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-[9px] px-1.5 py-0.5 rounded border font-bold ${style.badge}`}>
              {style.label}
            </span>
            <span className="text-[10px] text-gray-500">Jump #{index + 1}</span>
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">{jump.reason}</p>
        </div>
      </div>

      {/* Details row */}
      <div className="flex flex-wrap gap-3 mt-2.5 ml-6">
        {/* Distance */}
        <div className="flex items-center gap-1 text-[10px] text-gray-400">
          <Route className="w-3 h-3" />
          <span className="font-mono font-semibold text-white">{jump.distance_km} km</span>
        </div>

        {/* Duration */}
        {jump.duration_minutes != null && (
          <div className="flex items-center gap-1 text-[10px] text-gray-400">
            <Clock className="w-3 h-3" />
            <span className="font-mono font-semibold text-white">
              {jump.duration_minutes < 60
                ? `${jump.duration_minutes} min`
                : `${(jump.duration_minutes / 60).toFixed(1)} hr`}
            </span>
          </div>
        )}

        {/* Speed */}
        {jump.required_speed_kmh != null && (
          <div className="flex items-center gap-1 text-[10px] text-gray-400">
            <Gauge className="w-3 h-3" />
            <span className="font-mono font-semibold text-white">
              {jump.required_speed_kmh.toLocaleString()} km/h
            </span>
          </div>
        )}
      </div>

      {/* From → To */}
      {(jump.from_location || jump.to_location || jump.from_filename) && (
        <div className="flex items-center gap-2 mt-2 ml-6 text-[10px]">
          <MapPin className="w-3 h-3 text-green-500 shrink-0" />
          <span className="text-gray-400 truncate max-w-[120px]">
            {jump.from_location || jump.from_filename}
          </span>
          <span className="text-gray-600">→</span>
          <MapPin className="w-3 h-3 text-red-500 shrink-0" />
          <span className="text-gray-400 truncate max-w-[120px]">
            {jump.to_location || jump.to_filename}
          </span>
        </div>
      )}
    </motion.div>
  )
}
