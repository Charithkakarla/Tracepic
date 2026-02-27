import {
  FileImage,
  MapPin,
  Brain,
  HelpCircle,
  Gauge,
  Route,
  AlertTriangle,
} from 'lucide-react'

/**
 * SessionStats – responsive stat cards across the top of the Reports page.
 *
 * All values are computed from the report data that the backend already returns.
 */
export default function SessionStats({ report }) {
  if (!report) return null

  const analyses = report.image_analyses || []
  const total = analyses.length
  const gps = analyses.filter((a) => a.has_gps).length
  const ai = analyses.filter((a) => !a.has_gps && a.method !== 'failed').length
  const unknown = total - gps - ai

  const avgConf =
    total > 0
      ? Math.round(
          (analyses.reduce((s, a) => s + (a.confidence_score || 0), 0) / total) * 100
        )
      : 0

  const movement = report.movement_analysis || {}
  const paths = movement.detected ? (movement.segments_count || 1) : 0

  const suspicious = report.timeline?.suspicious_jumps?.length || 0

  const cards = [
    { icon: FileImage, color: 'text-blue-400', bg: 'bg-blue-500/10', label: 'Total Images', value: total },
    { icon: MapPin, color: 'text-green-400', bg: 'bg-green-500/10', label: 'GPS Found', value: gps },
    { icon: Brain, color: 'text-purple-400', bg: 'bg-purple-500/10', label: 'AI Inferred', value: ai },
    { icon: HelpCircle, color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Not Determinable', value: unknown },
    { icon: Gauge, color: 'text-yellow-400', bg: 'bg-yellow-500/10', label: 'Avg Confidence', value: `${avgConf}%` },
    { icon: Route, color: 'text-cyan-400', bg: 'bg-cyan-500/10', label: 'Movement Paths', value: paths },
    { icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Suspicious Flags', value: suspicious },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
      {cards.map((c) => {
        const Icon = c.icon
        return (
          <div
            key={c.label}
            className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col items-center text-center"
          >
            <div className={`w-9 h-9 ${c.bg} rounded-lg flex items-center justify-center mb-2`}>
              <Icon className={`w-[18px] h-[18px] ${c.color}`} />
            </div>
            <p className="text-xl font-bold text-white leading-none">{c.value}</p>
            <p className="text-[11px] text-gray-500 mt-1">{c.label}</p>
          </div>
        )
      })}
    </div>
  )
}
