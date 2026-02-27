import { motion } from 'framer-motion'
import {
  MapPin,
  Globe,
  Navigation,
  Compass,
  Map,
  Flag,
  Hash,
  Crosshair,
  Satellite,
  ShieldCheck,
  Eye,
  FileText,
  Scan,
  Clock,
  Camera,
  Landmark,
  Brain,
} from 'lucide-react'

/**
 * LocationDetails - Prominent GPS & location information display
 *
 * Shows extracted geospatial data in a clear, demo-friendly layout:
 * - GPS coordinates (lat/lon)
 * - Full address
 * - City, State, Country
 * - Timezone / Region inference
 * - Landmark detection (ResNet50)
 * - Scene classification
 * - OCR text
 * - Confidence level
 * - Detection method
 */
export default function LocationDetails({ location, metadata, confidence, method }) {
  const lat = metadata?.gps_latitude || location?.coordinates?.latitude
  const lon = metadata?.gps_longitude || location?.coordinates?.longitude
  const hasGPS = lat != null && lon != null

  // Show something whenever we have analysis results — not just when GPS exists
  const hasAnyData = hasGPS || location?.address || location?.scene_type
    || location?.geographic_context || location?.ocr_text
    || location?.landmark_name || location?.timezone_region
    || location?.country || location?.camera_info

  if (!hasAnyData && !location) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-900 border border-gray-800 rounded-xl p-6"
      >
        <div className="flex items-center gap-2 mb-3">
          <Satellite className="w-5 h-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-400">Location Intelligence</h3>
        </div>
        <p className="text-gray-600 text-sm">
          GPS coordinates and location data will appear here after image analysis.
        </p>
      </motion.div>
    )
  }

  const confidenceLevel = confidence?.level || 'unknown'
  const confidenceScore = confidence?.overall || 0
  const confidenceColor =
    confidenceLevel === 'high'
      ? 'text-green-400 bg-green-900/30 border-green-800'
      : confidenceLevel === 'medium'
        ? 'text-amber-400 bg-amber-900/30 border-amber-800'
        : 'text-red-400 bg-red-900/30 border-red-800'

  const methodLabel =
    method === 'gps_direct'
      ? 'EXIF GPS (Direct)'
      : method === 'fallback_inference'
        ? 'AI Inference'
        : method || 'Unknown'

  const methodColor =
    method === 'gps_direct' ? 'text-green-400' : 'text-amber-400'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Satellite className="w-5 h-5 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">Location Intelligence</h3>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-bold border ${confidenceColor}`}
        >
          {(confidenceScore * 100).toFixed(0)}% {confidenceLevel.toUpperCase()}
        </span>
      </div>

      {/* GPS Coordinates - Big & Prominent */}
      {hasGPS && (
        <div className="px-4 pt-4 pb-3">
          <div className="bg-gray-800/60 border border-gray-700 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Crosshair className="w-4 h-4 text-blue-400" />
              <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
                GPS Coordinates
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 mb-1">Latitude</p>
                <p className="text-xl font-mono font-bold text-green-400">
                  {lat.toFixed(6)}°
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">Longitude</p>
                <p className="text-xl font-mono font-bold text-cyan-400">
                  {lon.toFixed(6)}°
                </p>
              </div>
            </div>
            <div className="mt-2 text-xs text-gray-500 font-mono">
              {lat.toFixed(6)}, {lon.toFixed(6)}
            </div>
          </div>
        </div>
      )}

      {/* No GPS notice */}
      {!hasGPS && (
        <div className="px-4 pt-4 pb-3">
          <div className="bg-amber-900/20 border border-amber-800/40 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Crosshair className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                No GPS Coordinates
              </span>
            </div>
            <p className="text-xs text-gray-400">
              This image does not contain GPS data. Location estimated using AI inference from visual content, timezone, and device metadata.
            </p>
          </div>
        </div>
      )}

      {/* Location Details Grid */}
      <div className="p-4 space-y-3">
        {/* Full Address */}
        {location?.address && (
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-red-400 mt-1 shrink-0" />
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">
                {hasGPS ? 'Full Address' : 'Estimated Location'}
              </p>
              <p className="text-sm text-gray-200 mt-0.5 leading-relaxed">
                {location.address}
              </p>
            </div>
          </div>
        )}

        {/* City + Country */}
        <div className="grid grid-cols-2 gap-3">
          {location?.city && (
            <div className="flex items-start gap-2">
              <Map className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-gray-500">City</p>
                <p className="text-sm text-gray-200 font-medium">{location.city}</p>
              </div>
            </div>
          )}
          {location?.state && (
            <div className="flex items-start gap-2">
              <Navigation className="w-4 h-4 text-orange-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-gray-500">State / Region</p>
                <p className="text-sm text-gray-200 font-medium">{location.state}</p>
              </div>
            </div>
          )}
          {location?.country && (
            <div className="flex items-start gap-2">
              <Flag className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-gray-500">Country</p>
                <p className="text-sm text-gray-200 font-medium">
                  {location.country}
                  {location.country_code && (
                    <span className="ml-1 text-xs text-gray-500">({location.country_code})</span>
                  )}
                </p>
              </div>
            </div>
          )}
          {location?.postal_code && (
            <div className="flex items-start gap-2">
              <Hash className="w-4 h-4 text-yellow-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-gray-500">Postal Code</p>
                <p className="text-sm text-gray-200 font-medium">{location.postal_code}</p>
              </div>
            </div>
          )}
        </div>

        {/* Timezone Region (from device metadata) */}
        {location?.timezone_region && (
          <div className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-gray-500">Timezone / Region</p>
              <p className="text-sm text-gray-200 font-medium">
                {location.timezone_region}
                {location.timezone_offset && (
                  <span className="ml-2 text-xs text-gray-500">UTC{location.timezone_offset}</span>
                )}
              </p>
            </div>
          </div>
        )}

        {/* Camera Info */}
        {location?.camera_info && (
          <div className="flex items-start gap-2">
            <Camera className="w-4 h-4 text-pink-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-gray-500">Camera / Device</p>
              <p className="text-sm text-gray-200 font-medium">{location.camera_info}</p>
            </div>
          </div>
        )}

        {/* Landmark Detection */}
        {location?.landmark_name && (
          <div className="flex items-start gap-2">
            <Landmark className="w-4 h-4 text-violet-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-gray-500">AI Landmark Detection</p>
              <p className="text-sm text-gray-200 font-medium capitalize">{location.landmark_name}</p>
              {location.geographic_context && (
                <p className="text-xs text-gray-400 mt-0.5">→ {location.geographic_context}</p>
              )}
            </div>
          </div>
        )}

        {/* Scene / Geographic Context (from AI inference) */}
        {(location?.scene_type || (location?.geographic_context && !location?.landmark_name)) && (
          <div className="grid grid-cols-2 gap-3">
            {location?.scene_type && (
              <div className="flex items-start gap-2">
                <Eye className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-gray-500">Scene Type</p>
                  <p className="text-sm text-gray-200 font-medium capitalize">{location.scene_type}</p>
                </div>
              </div>
            )}
            {location?.geographic_context && !location?.landmark_name && (
              <div className="flex items-start gap-2">
                <Compass className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-gray-500">Geographic Context</p>
                  <p className="text-sm text-gray-200 font-medium capitalize">{location.geographic_context}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Top AI Predictions */}
        {location?.top_predictions && location.top_predictions.length > 0 && (
          <div className="flex items-start gap-2">
            <Brain className="w-4 h-4 text-fuchsia-400 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-gray-500 mb-1">AI Vision Predictions</p>
              <div className="flex flex-wrap gap-1.5">
                {location.top_predictions.map((pred, i) => (
                  <span key={i} className="px-2 py-0.5 bg-gray-800 border border-gray-700 rounded text-xs text-gray-300">
                    {pred.class || pred.label || pred}
                    {(pred.confidence != null) && (
                      <span className="ml-1 text-gray-500">{(pred.confidence * 100).toFixed(1)}%</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* OCR Extracted Text */}
        {location?.ocr_text && (
          <div className="flex items-start gap-2">
            <FileText className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            <div className="flex-1 overflow-hidden">
              <p className="text-xs text-gray-500">Detected Text (OCR)</p>
              <p className="text-sm text-gray-300 mt-0.5 truncate max-w-full">{location.ocr_text}</p>
            </div>
          </div>
        )}

        {/* Detection Details Summary */}
        {location?.detection_details && location.detection_details.length > 0 && (
          <div className="border-t border-gray-800 pt-2">
            <p className="text-xs text-gray-500 mb-1">Detection Summary</p>
            <div className="space-y-0.5">
              {location.detection_details.map((detail, i) => (
                <p key={i} className="text-xs text-gray-400">• {detail}</p>
              ))}
            </div>
          </div>
        )}

        {/* Detection Method */}
        <div className="pt-2 border-t border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-gray-500" />
            <span className="text-xs text-gray-500">Detection Method:</span>
            <span className={`text-xs font-semibold ${methodColor}`}>{methodLabel}</span>
          </div>
          {location?.source && (
            <span className="text-xs text-gray-600">via {location.source}</span>
          )}
        </div>
      </div>
    </motion.div>
  )
}
