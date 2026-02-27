import { Sparkles } from 'lucide-react'

/**
 * ExecutiveSummary – auto-generated human-readable intelligence paragraph.
 *
 * Dynamically built from the report data, not just the backend string,
 * so the wording matches the spec exactly.
 */
export default function ExecutiveSummary({ report }) {
  if (!report) return null

  const analyses = report.image_analyses || []
  const total = analyses.length
  const gps = analyses.filter((a) => a.has_gps).length
  const ai = analyses.filter((a) => !a.has_gps && a.method !== 'failed').length
  const notDet = total - gps - ai

  const avgConf =
    total > 0
      ? (
          (analyses.reduce((s, a) => s + (a.confidence_score || 0), 0) / total) *
          100
        ).toFixed(1)
      : '0.0'

  const confLabel =
    parseFloat(avgConf) >= 70 ? 'High' : parseFloat(avgConf) >= 40 ? 'Medium' : 'Low'

  const movement = report.movement_analysis || {}
  const locsCount = report.locations_identified?.length || 0

  const parts = [
    `During this session, ${total} image${total !== 1 ? 's were' : ' was'} analyzed.`,
    gps > 0
      ? `GPS metadata was available in ${gps} image${gps !== 1 ? 's' : ''}`
      : 'No images contained GPS metadata',
    ai > 0
      ? `, while ${ai} required AI-based inference.`
      : '.',
    notDet > 0
      ? ` ${notDet} image${notDet !== 1 ? 's' : ''} could not be deterministically located.`
      : '',
    ` Overall confidence score: ${avgConf}% (${confLabel}).`,
    movement.detected && locsCount >= 2
      ? ` Movement reconstruction indicates travel between ${locsCount} distinct location${locsCount !== 1 ? 's' : ''}.`
      : '',
    movement.detected && movement.total_distance_km
      ? ` Total estimated distance: ${movement.total_distance_km.toFixed(1)} km.`
      : '',
  ]

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <h2 className="flex items-center gap-2 text-white font-semibold text-sm uppercase tracking-wide mb-3">
        <Sparkles className="w-4 h-4 text-yellow-400" />
        Executive Intelligence Summary
      </h2>
      <p className="text-gray-300 text-sm leading-relaxed">
        {parts.join('')}
      </p>
    </div>
  )
}
