import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileBarChart,
  ClipboardList,
  Search,
  Loader2,
  AlertTriangle,
  Layers,
  FileJson,
  Camera,
  Shield,
  Route,
  Lightbulb,
  ArrowRight,
  MapPin,
  Target,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  ImageIcon,
} from 'lucide-react'
import api from '../api/client'
import { DEMO_REPORT } from '../data/demoData'
import { useNotifications } from '../context/NotificationContext'

import SessionStats from '../components/dashboard/SessionStats'
import ConfidenceCharts from '../components/dashboard/ConfidenceCharts'
import ExecutiveSummary from '../components/dashboard/ExecutiveSummary'
import ImageGalleryModal from '../components/dashboard/ImageGalleryModal'
import PDFExportButton from '../components/dashboard/PDFExportButton'

/**
 * Reports – Full Intelligence Report Page (upgraded)
 */
export default function Reports() {
  const [sessionId, setSessionId] = useState('807ad057-9ea6-4304-8ffa-29ecf277c45d')
  const [inputValue, setInputValue] = useState('807ad057-9ea6-4304-8ffa-29ecf277c45d')
  const [report, setReport] = useState(DEMO_REPORT)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [expandedImages, setExpandedImages] = useState({})
  const [galleryOpen, setGalleryOpen] = useState(false)
  const { push: notify } = useNotifications()

  // Static demo data is shown by default — no auto-fetch on mount
  // User can still enter a real session ID and click Generate to load live data

  const fetchReport = async (sid) => {
    if (!sid) return
    setLoading(true)
    setError(null)
    setReport(null)
    try {
      const res = await api.get(`/report/${sid}`)
      setReport(res.data)
      setSessionId(sid)
      notify({ type: 'success', title: 'Report Generated', message: `Intelligence report ready for session ${sid.slice(0, 8)}` })
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate report')
      notify({ type: 'warning', title: 'Report Failed', message: err.response?.data?.detail || 'Failed to generate report' })
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = () => fetchReport(inputValue.trim())

  const handleExportJSON = () => {
    if (!sessionId) return
    window.open(`/api/report/${sessionId}/export/json`, '_blank')
  }

  const toggleImageExpand = (idx) =>
    setExpandedImages((prev) => ({ ...prev, [idx]: !prev[idx] }))

  const confidenceColor = (l) =>
    l === 'high' ? 'text-green-400' : l === 'medium' ? 'text-yellow-400' : 'text-red-400'

  const confidenceBg = (l) =>
    l === 'high'
      ? 'bg-green-500/20 border-green-500/30'
      : l === 'medium'
        ? 'bg-yellow-500/20 border-yellow-500/30'
        : 'bg-red-500/20 border-red-500/30'

  /* ================================================================
   *  RENDER
   * ============================================================= */
  return (
    <div className="space-y-6 max-w-6xl mx-auto px-2">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <FileBarChart className="w-6 h-6 text-blue-400" />
          <div>
            <h1 className="text-2xl font-bold text-white">Intelligence Reports</h1>
            <p className="text-gray-400 text-sm mt-1">
              Generate and export structured intelligence reports
            </p>
          </div>
        </div>
      </motion.div>

      {/* Error */}
      {error && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-red-900/30 border border-red-800 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <p className="text-red-300 text-sm">{error}</p>
        </motion.div>
      )}

      {/* Loading */}
      {loading && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <Loader2 className="w-10 h-10 text-blue-400 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Generating intelligence report...</p>
        </motion.div>
      )}

      {/* Empty State */}
      {!report && !loading && !error && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <div className="relative inline-block mb-4">
            <ClipboardList className="w-16 h-16 text-gray-700" />
            <Layers className="w-6 h-6 text-blue-500 absolute -bottom-1 -right-1 bg-gray-900 rounded-full p-0.5" />
          </div>
          <h3 className="text-xl font-semibold text-gray-400">No Report Loaded</h3>
          <p className="text-gray-600 text-sm mt-2 max-w-md mx-auto">
            Enter a session ID above, or upload and analyze images on the Dashboard to generate a comprehensive intelligence report.
          </p>
        </motion.div>
      )}

      {/* ===== REPORT CONTENT ===== */}
      <AnimatePresence>
        {report && !loading && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">

            {/* Report meta + export buttons */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <p className="text-xs text-gray-500 font-mono">{report.report_id}</p>
                  <p className="text-gray-400 text-xs mt-1">
                    Generated: {new Date(report.generated_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <button
                    onClick={() => setGalleryOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm rounded-lg border border-gray-700 transition-colors"
                  >
                    <ImageIcon className="w-4 h-4 text-blue-400" />
                    View Analyzed Images
                  </button>
                  <button
                    onClick={handleExportJSON}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm rounded-lg border border-gray-700 transition-colors"
                  >
                    <FileJson className="w-4 h-4 text-green-400" />
                    Export JSON
                  </button>
                  <PDFExportButton sessionId={sessionId} />
                </div>
              </div>
            </div>

            {/* 1 ─ Session Overview Stats */}
            <SessionStats report={report} />

            {/* 2 ─ Charts */}
            <ConfidenceCharts report={report} />

            {/* 3 ─ Executive Summary */}
            <ExecutiveSummary report={report} />

            {/* 4 ─ Structured Intelligence Output (per-image) */}
            <Section title="Structured Intelligence Report" icon={<Camera className="w-4 h-4" />}>
              <div className="space-y-3">
                {report.image_analyses?.map((img, idx) => (
                  <div key={idx} className="bg-gray-800/50 border border-gray-700/50 rounded-lg overflow-hidden">
                    {/* Collapsed header */}
                    <button
                      onClick={() => toggleImageExpand(idx)}
                      className="w-full flex items-center justify-between p-3 hover:bg-gray-800 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 flex items-center justify-center rounded-full bg-blue-600/30 text-blue-400 text-xs font-bold">
                          {img.order}
                        </span>
                        <span className="text-white text-sm font-medium truncate max-w-xs">{img.filename}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${confidenceBg(img.confidence_level)}`}>
                          {(img.confidence_score * 100).toFixed(0)}%
                        </span>
                        {img.has_gps ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500/50" />}
                      </div>
                      {expandedImages[idx] ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
                    </button>

                    {/* Expanded structured output */}
                    <AnimatePresence>
                      {expandedImages[idx] && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-gray-700/50"
                        >
                          <div className="p-4 space-y-4 text-sm">
                            {/* Image Preview */}
                            {img.image_id && (
                              <div className="relative w-full max-h-64 rounded-lg overflow-hidden bg-gray-950 flex items-center justify-center">
                                <img
                                  src={`/api/thumbnail/${img.image_id}`}
                                  alt={img.filename}
                                  className="max-h-64 w-full object-contain"
                                  onError={(e) => {
                                    e.target.style.display = 'none'
                                    e.target.nextSibling.style.display = 'flex'
                                  }}
                                />
                                <div className="absolute inset-0 items-center justify-center bg-gray-950" style={{ display: 'none' }}>
                                  <ImageIcon className="w-8 h-8 text-gray-700" />
                                </div>
                              </div>
                            )}

                            {/* Location */}
                            <StructuredBlock title="Location">
                              <Row label="Determined Location" value={img.location_address || 'Not determinable'} />
                              {!img.has_gps && (
                                <div className="mt-1">
                                  <span className="text-gray-500 text-xs">Reason:</span>
                                  <ul className="list-disc list-inside text-gray-400 text-xs ml-2 space-y-0.5">
                                    <li>GPS metadata missing</li>
                                    {!img.landmark_detected && <li>No recognizable landmarks</li>}
                                    {!img.signals_used?.includes('ocr') && <li>No readable text or symbols</li>}
                                  </ul>
                                </div>
                              )}
                            </StructuredBlock>

                            {/* Time */}
                            <StructuredBlock title="Time">
                              <Row label="Captured on" value={img.datetime || 'Unknown'} />
                              <Row label="Source" value={img.has_gps ? 'EXIF metadata' : 'AI inference'} />
                            </StructuredBlock>

                            {/* Confidence Analysis */}
                            <StructuredBlock title="Confidence Analysis">
                              <Row label="Overall" value={`${(img.confidence_score * 100).toFixed(1)}%`} valueClass={confidenceColor(img.confidence_level)} />
                              <Row label="Level" value={img.confidence_level?.toUpperCase()} valueClass={confidenceColor(img.confidence_level)} />
                              <Row label="Signals Used" value={img.signals_used?.join(', ') || 'None'} />
                              {img.landmark_detected && <Row label="Landmark" value={img.landmark_detected} valueClass="text-purple-400" />}
                            </StructuredBlock>

                            {/* Context */}
                            <StructuredBlock title="Context">
                              <Row label="Camera" value={img.camera} />
                              <Row label="Method" value={img.method === 'gps_direct' ? 'Direct GPS' : img.method === 'fallback_inference' ? 'AI Inference' : img.method} />
                              {img.gps_latitude && (
                                <Row label="Coordinates" value={`${img.gps_latitude.toFixed(5)}, ${img.gps_longitude.toFixed(5)}`} />
                              )}
                            </StructuredBlock>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </Section>

            {/* Movement Analysis */}
            <Section title="Movement Analysis" icon={<Route className="w-4 h-4" />}>
              {report.movement_analysis?.detected ? (
                <div className="space-y-3">
                  <p className="text-gray-300 text-sm">{report.movement_analysis.summary}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <MiniStat label="Distance" value={`${report.movement_analysis.total_distance_km?.toFixed(1)} km`} />
                    <MiniStat label="Time Span" value={report.movement_analysis.time_span_hours ? `${report.movement_analysis.time_span_hours.toFixed(1)} hrs` : 'N/A'} />
                    <MiniStat label="Waypoints" value={`${report.movement_analysis.geolocated_waypoints || 0} geolocated`} />
                    <MiniStat label="Travel Modes" value={report.movement_analysis.travel_modes?.join(', ') || 'N/A'} />
                  </div>
                </div>
              ) : (
                <p className="text-gray-500 text-sm italic">{report.movement_analysis?.summary || 'No movement data available.'}</p>
              )}
            </Section>

            {/* Evidence Matrix */}
            <Section title="Evidence Matrix" icon={<Shield className="w-4 h-4" />}>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {report.evidence_matrix?.signals &&
                  Object.entries(report.evidence_matrix.signals).map(([name, data]) => (
                    <div key={name} className="bg-gray-800/60 rounded-lg p-3 text-center border border-gray-700/40">
                      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{name}</p>
                      <p className="text-xl font-bold text-white">
                        {data.count}
                        <span className="text-xs text-gray-400 ml-1">/ {report.evidence_matrix.total_images}</span>
                      </p>
                      <div className="w-full bg-gray-700 rounded-full h-1.5 mt-2">
                        <div className="bg-blue-500 h-1.5 rounded-full transition-all" style={{ width: `${data.percent}%` }} />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{data.percent}%</p>
                    </div>
                  ))}
              </div>
            </Section>

            {/* Confidence Assessment */}
            <Section title="Confidence Assessment" icon={<Target className="w-4 h-4" />}>
              <div className="flex items-center gap-6 flex-wrap">
                <div className="text-center">
                  <p className={`text-3xl font-bold ${confidenceColor(report.confidence_assessment?.level)}`}>
                    {((report.confidence_assessment?.average || 0) * 100).toFixed(0)}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Average</p>
                </div>
                <div className="text-center">
                  <p className="text-xl text-gray-300">{((report.confidence_assessment?.min || 0) * 100).toFixed(0)}%</p>
                  <p className="text-xs text-gray-500 mt-1">Min</p>
                </div>
                <div className="text-center">
                  <p className="text-xl text-gray-300">{((report.confidence_assessment?.max || 0) * 100).toFixed(0)}%</p>
                  <p className="text-xs text-gray-500 mt-1">Max</p>
                </div>
                <div className={`px-3 py-1 rounded-full border text-sm font-medium ${confidenceBg(report.confidence_assessment?.level)} ${confidenceColor(report.confidence_assessment?.level)}`}>
                  {report.confidence_assessment?.level?.toUpperCase()}
                </div>
              </div>
            </Section>

            {/* Locations */}
            {report.locations_identified?.length > 0 && (
              <Section title="Locations Identified" icon={<MapPin className="w-4 h-4" />}>
                <div className="space-y-2">
                  {report.locations_identified.map((loc, idx) => (
                    <div key={idx} className="flex items-center gap-3 bg-gray-800/40 px-3 py-2 rounded-lg">
                      <MapPin className="w-4 h-4 text-green-400 shrink-0" />
                      <div>
                        <p className="text-sm text-white">{loc.address}</p>
                        {loc.city && <p className="text-xs text-gray-500">{[loc.city, loc.country].filter(Boolean).join(', ')}</p>}
                      </div>
                      {loc.latitude && (
                        <span className="ml-auto text-xs text-gray-600 font-mono">{loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}</span>
                      )}
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {/* Recommendations */}
            {report.recommendations?.length > 0 && (
              <Section title="Recommendations" icon={<Lightbulb className="w-4 h-4" />}>
                <ul className="space-y-2">
                  {report.recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-300">
                      <ArrowRight className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Image Gallery Modal */}
      <ImageGalleryModal
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        report={report}
        sessionId={sessionId}
      />
    </div>
  )
}

/* ============ Sub-components ============ */

function Section({ title, icon, children }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <h2 className="flex items-center gap-2 text-white font-semibold text-sm uppercase tracking-wide mb-4">
        {icon}
        {title}
      </h2>
      {children}
    </div>
  )
}

function StructuredBlock({ title, children }) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1.5">{title}</h4>
      <div className="space-y-1 pl-2 border-l-2 border-gray-700">{children}</div>
    </div>
  )
}

function Row({ label, value, valueClass = 'text-gray-300' }) {
  return (
    <div>
      <span className="text-gray-500 text-xs">{label}: </span>
      <span className={`${valueClass} text-xs`}>{value || 'Unknown'}</span>
    </div>
  )
}

function MiniStat({ label, value }) {
  return (
    <div className="bg-gray-800/40 rounded-lg p-2.5 text-center">
      <p className="text-xs text-gray-500 mb-0.5">{label}</p>
      <p className="text-sm text-white font-medium">{value}</p>
    </div>
  )
}
