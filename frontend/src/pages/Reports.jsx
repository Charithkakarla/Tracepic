import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileBarChart,
  ClipboardList,
  Download,
  ArrowRight,
  Layers,
  FileImage,
  MapPin,
  Camera,
  Shield,
  Route,
  Lightbulb,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  FileJson,
  FileText,
  Loader2,
  AlertTriangle,
  Globe,
  Clock,
  Target,
  Search,
} from 'lucide-react'
import api from '../api/client'

/**
 * Reports - Full Intelligence Report Page
 *
 * Fetches structured report from /api/report/{session_id},
 * displays executive summary, per-image analyses, movement analysis,
 * evidence matrix, confidence assessment, and offers PDF/JSON export.
 */
export default function Reports() {
  const [sessionId, setSessionId] = useState('')
  const [inputValue, setInputValue] = useState('')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [expandedImages, setExpandedImages] = useState({})

  // Auto-load if session_id is in URL hash or localStorage
  useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    const stored = localStorage.getItem('geotrace_session_id')
    const id = hash || stored || ''
    if (id) {
      setSessionId(id)
      setInputValue(id)
      fetchReport(id)
    }
  }, [])

  const fetchReport = async (sid) => {
    if (!sid) return
    setLoading(true)
    setError(null)
    setReport(null)
    try {
      const res = await api.get(`/report/${sid}`)
      setReport(res.data)
      setSessionId(sid)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate report')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = () => {
    fetchReport(inputValue.trim())
  }

  const handleExportJSON = () => {
    if (!sessionId) return
    window.open(`/api/report/${sessionId}/export/json`, '_blank')
  }

  const handleExportPDF = () => {
    if (!sessionId) return
    window.open(`/api/report/${sessionId}/export/pdf`, '_blank')
  }

  const toggleImageExpand = (idx) => {
    setExpandedImages((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  const confidenceColor = (level) => {
    if (level === 'high') return 'text-green-400'
    if (level === 'medium') return 'text-yellow-400'
    return 'text-red-400'
  }

  const confidenceBg = (level) => {
    if (level === 'high') return 'bg-green-500/20 border-green-500/30'
    if (level === 'medium') return 'bg-yellow-500/20 border-yellow-500/30'
    return 'bg-red-500/20 border-red-500/30'
  }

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

      {/* Session Input */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-900 border border-gray-800 rounded-xl p-5"
      >
        <label className="text-gray-400 text-sm font-medium mb-2 block">
          Session ID
        </label>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
              placeholder="Enter session ID to generate report..."
              className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
          <button
            onClick={handleGenerate}
            disabled={loading || !inputValue.trim()}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileBarChart className="w-4 h-4" />
            )}
            Generate
          </button>
        </div>
      </motion.div>

      {/* Error */}
      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-red-900/30 border border-red-800 rounded-xl p-4 flex items-center gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <p className="text-red-300 text-sm">{error}</p>
        </motion.div>
      )}

      {/* Loading */}
      {loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center"
        >
          <Loader2 className="w-10 h-10 text-blue-400 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Generating intelligence report...</p>
        </motion.div>
      )}

      {/* Empty State */}
      {!report && !loading && !error && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center"
        >
          <div className="relative inline-block mb-4">
            <ClipboardList className="w-16 h-16 text-gray-700" />
            <Layers className="w-6 h-6 text-blue-500 absolute -bottom-1 -right-1 bg-gray-900 rounded-full p-0.5" />
          </div>
          <h3 className="text-xl font-semibold text-gray-400">No Report Loaded</h3>
          <p className="text-gray-600 text-sm mt-2 max-w-md mx-auto">
            Enter a session ID above, or upload and analyze images on the Dashboard
            to generate a comprehensive intelligence report.
          </p>
        </motion.div>
      )}

      {/* Report Content */}
      <AnimatePresence>
        {report && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-5"
          >
            {/* Report Header + Export */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <p className="text-xs text-gray-500 font-mono">{report.report_id}</p>
                  <p className="text-gray-400 text-xs mt-1">
                    Generated: {new Date(report.generated_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleExportJSON}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm rounded-lg border border-gray-700 transition-colors"
                  >
                    <FileJson className="w-4 h-4 text-green-400" />
                    Export JSON
                  </button>
                  <button
                    onClick={handleExportPDF}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm rounded-lg border border-gray-700 transition-colors"
                  >
                    <FileText className="w-4 h-4 text-red-400" />
                    Export PDF
                  </button>
                </div>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <StatCard
                icon={<FileImage className="w-5 h-5 text-blue-400" />}
                label="Images Analyzed"
                value={report.images_analyzed}
              />
              <StatCard
                icon={<MapPin className="w-5 h-5 text-green-400" />}
                label="With GPS"
                value={report.images_with_gps}
              />
              <StatCard
                icon={<Globe className="w-5 h-5 text-purple-400" />}
                label="Landmarks Found"
                value={report.images_with_landmarks}
              />
              <StatCard
                icon={<Target className="w-5 h-5 text-yellow-400" />}
                label="Locations"
                value={report.locations_identified?.length || 0}
              />
            </div>

            {/* Executive Summary */}
            <Section title="Executive Summary" icon={<ClipboardList className="w-4 h-4" />}>
              <p className="text-gray-300 text-sm leading-relaxed">
                {report.executive_summary}
              </p>
            </Section>

            {/* Per-Image Analysis */}
            <Section title="Image Analyses" icon={<Camera className="w-4 h-4" />}>
              <div className="space-y-3">
                {report.image_analyses?.map((img, idx) => (
                  <div
                    key={idx}
                    className="bg-gray-800/50 border border-gray-700/50 rounded-lg overflow-hidden"
                  >
                    <button
                      onClick={() => toggleImageExpand(idx)}
                      className="w-full flex items-center justify-between p-3 hover:bg-gray-800 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 flex items-center justify-center rounded-full bg-blue-600/30 text-blue-400 text-xs font-bold">
                          {img.order}
                        </span>
                        <span className="text-white text-sm font-medium truncate max-w-xs">
                          {img.filename}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${confidenceBg(img.confidence_level)}`}>
                          {(img.confidence_score * 100).toFixed(0)}%
                        </span>
                        {img.has_gps ? (
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500/50" />
                        )}
                      </div>
                      {expandedImages[idx] ? (
                        <ChevronUp className="w-4 h-4 text-gray-500" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gray-500" />
                      )}
                    </button>
                    <AnimatePresence>
                      {expandedImages[idx] && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-gray-700/50"
                        >
                          <div className="p-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                            <Detail label="Method" value={img.method} />
                            <Detail label="Location" value={img.location_address} />
                            <Detail
                              label="GPS"
                              value={
                                img.gps_latitude
                                  ? `${img.gps_latitude.toFixed(5)}, ${img.gps_longitude.toFixed(5)}`
                                  : 'N/A'
                              }
                            />
                            <Detail label="Camera" value={img.camera} />
                            <Detail label="Date" value={img.datetime} />
                            <Detail
                              label="Confidence"
                              value={`${(img.confidence_score * 100).toFixed(1)}% (${img.confidence_level})`}
                              valueClass={confidenceColor(img.confidence_level)}
                            />
                            {img.landmark_detected && (
                              <Detail label="Landmark" value={img.landmark_detected} valueClass="text-purple-400" />
                            )}
                            <Detail
                              label="Signals"
                              value={img.signals_used?.join(', ') || 'None'}
                            />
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
                  <p className="text-gray-300 text-sm">
                    {report.movement_analysis.summary}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <MiniStat
                      label="Distance"
                      value={`${report.movement_analysis.total_distance_km?.toFixed(1)} km`}
                    />
                    <MiniStat
                      label="Time Span"
                      value={
                        report.movement_analysis.time_span_hours
                          ? `${report.movement_analysis.time_span_hours.toFixed(1)} hrs`
                          : 'N/A'
                      }
                    />
                    <MiniStat
                      label="Waypoints"
                      value={`${report.movement_analysis.geolocated_waypoints || 0} geolocated`}
                    />
                    <MiniStat
                      label="Travel Modes"
                      value={report.movement_analysis.travel_modes?.join(', ') || 'N/A'}
                    />
                  </div>
                </div>
              ) : (
                <p className="text-gray-500 text-sm italic">
                  {report.movement_analysis?.summary || 'No movement data available.'}
                </p>
              )}
            </Section>

            {/* Evidence Matrix */}
            <Section title="Evidence Matrix" icon={<Shield className="w-4 h-4" />}>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {report.evidence_matrix?.signals &&
                  Object.entries(report.evidence_matrix.signals).map(([name, data]) => (
                    <div
                      key={name}
                      className="bg-gray-800/60 rounded-lg p-3 text-center border border-gray-700/40"
                    >
                      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                        {name}
                      </p>
                      <p className="text-xl font-bold text-white">
                        {data.count}
                        <span className="text-xs text-gray-400 ml-1">
                          / {report.evidence_matrix.total_images}
                        </span>
                      </p>
                      <div className="w-full bg-gray-700 rounded-full h-1.5 mt-2">
                        <div
                          className="bg-blue-500 h-1.5 rounded-full transition-all"
                          style={{ width: `${data.percent}%` }}
                        />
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
                  <p
                    className={`text-3xl font-bold ${confidenceColor(report.confidence_assessment?.level)}`}
                  >
                    {((report.confidence_assessment?.average || 0) * 100).toFixed(0)}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Average</p>
                </div>
                <div className="text-center">
                  <p className="text-xl text-gray-300">
                    {((report.confidence_assessment?.min || 0) * 100).toFixed(0)}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Min</p>
                </div>
                <div className="text-center">
                  <p className="text-xl text-gray-300">
                    {((report.confidence_assessment?.max || 0) * 100).toFixed(0)}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Max</p>
                </div>
                <div
                  className={`px-3 py-1 rounded-full border text-sm font-medium ${confidenceBg(report.confidence_assessment?.level)} ${confidenceColor(report.confidence_assessment?.level)}`}
                >
                  {report.confidence_assessment?.level?.toUpperCase()}
                </div>
              </div>
            </Section>

            {/* Locations */}
            {report.locations_identified?.length > 0 && (
              <Section title="Locations Identified" icon={<MapPin className="w-4 h-4" />}>
                <div className="space-y-2">
                  {report.locations_identified.map((loc, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 bg-gray-800/40 px-3 py-2 rounded-lg"
                    >
                      <MapPin className="w-4 h-4 text-green-400 shrink-0" />
                      <div>
                        <p className="text-sm text-white">{loc.address}</p>
                        {loc.city && (
                          <p className="text-xs text-gray-500">
                            {[loc.city, loc.country].filter(Boolean).join(', ')}
                          </p>
                        )}
                      </div>
                      {loc.latitude && (
                        <span className="ml-auto text-xs text-gray-600 font-mono">
                          {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                        </span>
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

function StatCard({ icon, label, value }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
      <div className="flex justify-center mb-2">{icon}</div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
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

function Detail({ label, value, valueClass = 'text-gray-300' }) {
  return (
    <div>
      <span className="text-gray-500 text-xs">{label}: </span>
      <span className={`${valueClass} text-xs`}>{value || 'Unknown'}</span>
    </div>
  )
}
