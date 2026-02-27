import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Radar,
  Loader2,
  MapPinned,
  ScanSearch,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
} from 'lucide-react'
import ImageUploader from '../components/upload/ImageUploader'
import MapView from '../components/map/MapView'
import LocationDetails from '../components/dashboard/LocationDetails'
import MetadataPanel from '../components/dashboard/MetadataPanel'
import IntelligenceSummary from '../components/dashboard/IntelligenceSummary'
import ConfidenceGauge from '../components/dashboard/ConfidenceGauge'
import EvidenceMatrix from '../components/dashboard/EvidenceMatrix'
import SignalRadarChart from '../components/dashboard/RadarChart'
import TimelineSlider from '../components/dashboard/TimelineSlider'
import FaceClusterPanel from '../components/dashboard/FaceClusterPanel'
import SuspiciousJumpPanel from '../components/dashboard/SuspiciousJumpPanel'
import { useNotifications } from '../context/NotificationContext'

/**
 * Dashboard - Main intelligence dashboard page
 * 
 * Layout (demo-optimized):
 * - Top: Upload
 * - Full-width: Interactive Map (prominent)
 * - Image selector (for multi-image)
 * - Below map: Location Details + Metadata side by side
 * - Bottom: Intelligence Summary + Confidence + Radar
 */
export default function Dashboard({ onAnalysisComplete }) {
  const [allResults, setAllResults] = useState([])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [movementWaypoints, setMovementWaypoints] = useState([])
  const [sessionId, setSessionId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const { push: notify } = useNotifications()

  // Current selected result
  const analysisResult = allResults[selectedIndex] || null

  const handleUploadComplete = async (uploadResult) => {
    setLoading(true)
    setMovementWaypoints([])
    setAllResults([])
    setSelectedIndex(0)
    setErrorMsg(null)
    setSessionId(null)
    notify({ type: 'info', title: 'Analysis Started', message: 'Processing uploaded images through intelligence pipeline...' })

    try {
      if (uploadResult.type === 'single') {
        const imageId = uploadResult.data.image_id
        const sessionId = uploadResult.data.session_id

        // Save session_id for Reports page and face clustering
        if (sessionId) {
          localStorage.setItem('geotrace_session_id', sessionId)
          setSessionId(sessionId)
        }

        const res = await fetch(`/api/analyze/${imageId}?explain=true`, {
          method: 'POST',
        })

        if (!res.ok) {
          const errBody = await res.text()
          console.error('Analysis API error:', res.status, errBody)
          setErrorMsg(`Analysis failed (HTTP ${res.status}). Please try again.`)
          notify({ type: 'warning', title: 'Analysis Failed', message: `Single image analysis returned HTTP ${res.status}` })
          return
        }

        const data = await res.json()
        setAllResults([data])
        setSelectedIndex(0)

        // Notify about analysis result
        const conf = data.confidence?.overall ? `${(data.confidence.overall * 100).toFixed(0)}%` : 'N/A'
        const loc = data.location?.address || data.location?.city || 'Unknown'
        notify({ type: 'success', title: 'Analysis Complete', message: `${data.filename} — ${loc} (${conf} confidence)` })
        if (data.location?.landmark_name) {
          notify({ type: 'info', title: 'Landmark Detected', message: `${data.location.landmark_name} identified via CLIP` })
        }

        // Build waypoint if GPS found (from metadata or location.coordinates)
        const gpsLat = data.metadata?.gps_latitude || data.location?.coordinates?.latitude
        const gpsLon = data.metadata?.gps_longitude || data.location?.coordinates?.longitude
        if (gpsLat && gpsLon) {
          setMovementWaypoints([{
            image_id: imageId,
            filename: data.filename,
            latitude: gpsLat,
            longitude: gpsLon,
            location_name: data.location?.address || data.filename,
            timestamp: data.metadata?.datetime_original || null,
            confidence: data.confidence?.overall || 0,
            order_index: 0,
          }])
        }

        if (onAnalysisComplete) onAnalysisComplete(data)

      } else {
        // Batch upload — analyze ALL images and store ALL results
        const images = uploadResult.data.images || []
        const sessionId = uploadResult.data.session_id
        const allWaypoints = []
        const results = []

        for (let i = 0; i < images.length; i++) {
          const img = images[i]
          if (!img.image_id) continue

          try {
            const res = await fetch(`/api/analyze/${img.image_id}?explain=true`, {
              method: 'POST',
            })

            if (!res.ok) {
              console.error(`Analysis API error for ${img.image_id}: ${res.status}`)
              continue
            }

            const data = await res.json()
            results.push(data)

            // Notify per-image progress
            const pct = Math.round(((i + 1) / images.length) * 100)
            notify({ type: 'info', title: `Analyzing ${i + 1}/${images.length}`, message: `${data.filename} — ${data.location?.address || 'location pending'} (${pct}%)` })

            // Add waypoint — include ALL images, even without GPS
            const gpsLat = data.metadata?.gps_latitude || data.location?.coordinates?.latitude
            const gpsLon = data.metadata?.gps_longitude || data.location?.coordinates?.longitude

            allWaypoints.push({
              image_id: img.image_id,
              filename: data.filename,
              latitude: gpsLat || null,
              longitude: gpsLon || null,
              location_name: data.location?.address || data.location?.timezone_region || data.filename,
              timestamp: data.metadata?.datetime_original || null,
              confidence: data.confidence?.overall || 0,
              order_index: i,
              has_gps: !!(gpsLat && gpsLon),
              country: data.location?.country || null,
              scene_type: data.location?.scene_type || null,
            })
          } catch (err) {
            console.error(`Analysis failed for image ${img.image_id}:`, err)
          }
        }

        // Sort by timestamp
        allWaypoints.sort((a, b) => {
          if (a.timestamp && b.timestamp) return new Date(a.timestamp) - new Date(b.timestamp)
          return a.order_index - b.order_index
        })
        allWaypoints.forEach((wp, idx) => wp.order_index = idx)

        setMovementWaypoints(allWaypoints)
        setAllResults(results)
        setSelectedIndex(0)

        // Notify batch completion
        const avgConf = results.length > 0
          ? (results.reduce((s, r) => s + (r.confidence?.overall || 0), 0) / results.length * 100).toFixed(0)
          : 0
        const gpsCount = allWaypoints.filter(w => w.has_gps).length
        notify({ type: 'success', title: 'Batch Analysis Complete', message: `${results.length} images analyzed — ${avgConf}% avg confidence, ${gpsCount} GPS points found` })

        // Check for landmarks
        const landmarks = results.filter(r => r.location?.landmark_name).map(r => r.location.landmark_name)
        if (landmarks.length > 0) {
          notify({ type: 'info', title: 'Landmarks Detected', message: landmarks.join(', ') })
        }

        // Try backend movement timeline
        if (sessionId) {
          localStorage.setItem('geotrace_session_id', sessionId)
          setSessionId(sessionId)

          try {
            const timelineRes = await fetch(`/api/movement/${sessionId}`)
            if (timelineRes.ok) {
              const timeline = await timelineRes.json()
              const gpsWaypoints = allWaypoints.filter(wp => wp.has_gps)
              if (timeline.waypoints?.length > gpsWaypoints.length) {
                setMovementWaypoints(timeline.waypoints.filter(wp => wp.latitude && wp.longitude))
              }
            }
          } catch (err) {
            console.warn('Movement timeline fetch failed:', err)
          }
        }

        if (results.length > 0 && onAnalysisComplete) onAnalysisComplete(results[0])
      }
    } catch (error) {
      console.error('Analysis failed:', error)
      setErrorMsg(`Analysis error: ${error.message || 'Unknown error'}. Check that the backend is running.`)
      notify({ type: 'warning', title: 'Analysis Error', message: error.message || 'Unknown error occurred during analysis' })
    } finally {
      setLoading(false)
    }
  }

  const confidence = analysisResult?.confidence || {}
  const signals = analysisResult?.signals || {}
  const location = analysisResult?.location || null
  const metadata = analysisResult?.metadata || null

  return (
    <div className="space-y-4">
      {/* ===== TOP ROW: Upload ===== */}
      <ImageUploader onUploadComplete={handleUploadComplete} />

      {/* Loading State */}
      {loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-center py-12"
        >
          <div className="text-center">
            <ScanSearch className="w-12 h-12 text-blue-500 animate-pulse mx-auto" />
            <p className="text-gray-400 mt-4 text-sm flex items-center gap-2 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
              Extracting geospatial intelligence... (this may take 10-20 seconds)
            </p>
          </div>
        </motion.div>
      )}

      {/* Error Display */}
      {errorMsg && !loading && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-900/30 border border-red-800/50 rounded-xl p-4 flex items-center gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <p className="text-red-300 text-sm font-medium">{errorMsg}</p>
            <p className="text-red-400/60 text-xs mt-1">Check that the backend server is running on port 8000</p>
          </div>
        </motion.div>
      )}

      {/* ===== MAIN LAYOUT: Map (left) + Right panels ===== */}
      {!loading && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* LEFT: Map — takes ~8/12 columns */}
            <div className="lg:col-span-8">
              <MapView location={location} waypoints={movementWaypoints.filter(wp => wp.has_gps !== false || (wp.latitude && wp.longitude))} />
            </div>

            {/* RIGHT: Stacked panels — takes ~4/12 columns */}
            <div className="lg:col-span-4 space-y-4 overflow-y-auto" style={{ maxHeight: '620px' }}>
              {/* Confidence Gauge */}
              <ConfidenceGauge
                score={confidence.overall || 0}
                level={confidence.level || 'none'}
              />

              {/* Location Details */}
              <LocationDetails
                location={location}
                metadata={metadata}
                confidence={confidence}
                method={analysisResult?.inference_method}
              />

              {/* Signal Radar Chart */}
              {analysisResult && <SignalRadarChart signals={signals} />}

              {/* Evidence Matrix */}
              {analysisResult && <EvidenceMatrix signals={signals} confidence={confidence} />}
            </div>
          </div>

          {/* === Multi-Image Selector === */}
          {allResults.length > 1 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gray-900 border border-gray-800 rounded-xl p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-blue-400" />
                  <span className="text-sm font-semibold text-white">
                    Analyzed Images ({allResults.length})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedIndex(Math.max(0, selectedIndex - 1))}
                    disabled={selectedIndex === 0}
                    className="p-1 rounded hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed text-gray-400"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-gray-400 font-mono">
                    {selectedIndex + 1} / {allResults.length}
                  </span>
                  <button
                    onClick={() => setSelectedIndex(Math.min(allResults.length - 1, selectedIndex + 1))}
                    disabled={selectedIndex === allResults.length - 1}
                    className="p-1 rounded hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed text-gray-400"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {allResults.map((result, idx) => {
                  const hasGps = !!(result.metadata?.gps_latitude || result.location?.coordinates?.latitude)
                  const name = result.filename || `Image ${idx + 1}`
                  const country = result.location?.country
                  const scene = result.location?.scene_type
                  const tzRegion = result.location?.timezone_region

                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedIndex(idx)}
                      className={`flex-shrink-0 px-3 py-2 rounded-lg border text-left transition-all min-w-[180px] ${
                        idx === selectedIndex
                          ? 'border-blue-500 bg-blue-900/30 ring-1 ring-blue-500/50'
                          : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                      }`}
                    >
                      <p className="text-xs font-medium text-white truncate">{name}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        {hasGps ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-900/40 text-green-400 border border-green-800/50">GPS</span>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-900/40 text-amber-400 border border-amber-800/50">AI</span>
                        )}
                        {country && (
                          <span className="text-[10px] text-gray-400">{country}</span>
                        )}
                        {!country && tzRegion && (
                          <span className="text-[10px] text-gray-400">{tzRegion}</span>
                        )}
                        {!country && !tzRegion && scene && (
                          <span className="text-[10px] text-gray-400 capitalize">{scene}</span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </motion.div>
          )}

          {/* ===== BOTTOM ROW: Metadata + Intelligence Summary ===== */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MetadataPanel metadata={metadata} />
            {analysisResult && <IntelligenceSummary data={analysisResult} />}
          </div>

          {/* ===== FACE CLUSTER PANEL ===== */}
          <FaceClusterPanel sessionId={sessionId} allResults={allResults} />

          {/* ===== SUSPICIOUS JUMP FLAGS ===== */}
          <SuspiciousJumpPanel sessionId={sessionId} waypointCount={movementWaypoints.length} />

          {/* Timeline for multi-image */}
          {analysisResult && movementWaypoints.length > 1 && (
            <TimelineSlider waypoints={movementWaypoints} />
          )}
        </>
      )}
    </div>
  )
}
