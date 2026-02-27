import { motion } from 'framer-motion'
import { useState } from 'react'
import {
  Info,
  ChevronRight,
  ScanSearch,
  Database,
  Fingerprint,
  Tag,
  Microscope,
  Eye,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Layers,
  ImageIcon,
  MapPin,
  Camera,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
} from 'lucide-react'
import { DEMO_RESULTS } from '../data/demoData'

/**
 * Analysis - Detailed analysis page with explainability
 * 
 * Shows the step-by-step reasoning of how the system
 * determined the location.
 */
export default function Analysis({ data }) {
  // Always use static demo data for Movement page
  const allResults = DEMO_RESULTS
  const [selectedIndex, setSelectedIndex] = useState(0)
  const currentData = allResults[selectedIndex] || data

  if (!currentData) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Microscope className="w-6 h-6 text-blue-400" />
          <h1 className="text-2xl font-bold text-white">Analysis Details</h1>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <ScanSearch className="w-14 h-14 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 text-lg font-medium">No analysis data yet.</p>
          <p className="text-gray-600 text-sm mt-2">
            Upload and analyze an image from the Dashboard first.
          </p>
        </div>
      </div>
    )
  }

  const explanation = currentData.explanation || []

  // Use thumbnail endpoint which auto-resolves .jpg/.jpeg/.png/HEIC etc.
  const imageUrl = currentData.image_id ? `/api/thumbnail/${currentData.image_id}` : null

  const impactIcon = (impact) => {
    if (impact === 'high') return <CheckCircle2 className="w-4 h-4 text-green-400" />
    if (impact === 'medium') return <AlertCircle className="w-4 h-4 text-amber-400" />
    return <Info className="w-4 h-4 text-gray-500" />
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <Microscope className="w-6 h-6 text-blue-400" />
          <div>
            <h1 className="text-2xl font-bold text-white">Movement Analysis</h1>
            <p className="text-gray-400 text-sm mt-1">
              {allResults.length} analyzed images — step-by-step intelligence
            </p>
          </div>
        </div>
      </motion.div>

      {/* Image Selector Strip */}
      {allResults.length > 1 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setSelectedIndex(Math.max(0, selectedIndex - 1))} disabled={selectedIndex === 0}
              className="p-1 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-30 transition-colors">
              <ChevronLeft className="w-5 h-5 text-gray-300" />
            </button>
            <div className="flex gap-2 overflow-x-auto flex-1 pb-1">
              {allResults.map((r, i) => (
                <button key={r.image_id} onClick={() => setSelectedIndex(i)}
                  className={`relative shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                    i === selectedIndex ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-gray-700 hover:border-gray-500'
                  }`}>
                  <img src={`/api/thumbnail/${r.image_id}`} alt={r.filename}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex' }} />
                  <div className="absolute inset-0 items-center justify-center bg-gray-800" style={{ display: 'none' }}>
                    <ImageIcon className="w-5 h-5 text-gray-600" />
                  </div>
                  <span className="absolute bottom-0 right-0 text-[10px] bg-black/60 text-gray-300 px-1 rounded-tl">{i + 1}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setSelectedIndex(Math.min(allResults.length - 1, selectedIndex + 1))} disabled={selectedIndex === allResults.length - 1}
              className="p-1 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-30 transition-colors">
              <ChevronRightIcon className="w-5 h-5 text-gray-300" />
            </button>
          </div>
        </motion.div>
      )}

      {/* Image Preview + Location */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Image */}
          <div className="relative aspect-video bg-gray-950 flex items-center justify-center">
            {imageUrl ? (
              <img src={imageUrl} alt={currentData.filename}
                className="w-full h-full object-contain"
                onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex' }} />
            ) : null}
            <div className={`absolute inset-0 items-center justify-center bg-gray-950 ${imageUrl ? '' : 'flex'}`} style={imageUrl ? { display: 'none' } : {}}>
              <div className="text-center">
                <ImageIcon className="w-12 h-12 text-gray-700 mx-auto mb-2" />
                <p className="text-gray-600 text-sm">Preview not available</p>
              </div>
            </div>
          </div>
          {/* Quick Info */}
          <div className="p-5 space-y-3">
            <h3 className="text-white font-semibold text-base flex items-center gap-2">
              <Camera className="w-4 h-4 text-blue-400" />
              {currentData.filename}
            </h3>
            {currentData.location?.address && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                <p className="text-gray-300 text-sm">{currentData.location.address}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-gray-800/50 rounded-lg p-2">
                <p className="text-gray-500">Confidence</p>
                <p className={`font-bold ${currentData.confidence?.level === 'high' ? 'text-green-400' : currentData.confidence?.level === 'medium' ? 'text-amber-400' : 'text-red-400'}`}>
                  {((currentData.confidence?.overall || 0) * 100).toFixed(0)}% ({currentData.confidence?.level})
                </p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-2">
                <p className="text-gray-500">Method</p>
                <p className="text-gray-300 font-medium">{currentData.inference_method === 'gps_direct' ? 'GPS Direct' : 'AI Inference'}</p>
              </div>
            </div>
            {currentData.location?.landmark_name && (
              <div className="bg-purple-900/20 border border-purple-800/30 rounded-lg px-3 py-2">
                <p className="text-purple-400 text-xs font-medium">Landmark: {currentData.location.landmark_name}</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Metadata Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-900 border border-gray-800 rounded-xl p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <Database className="w-5 h-5 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">Extracted Metadata</h3>
          {currentData.metadata?.tika_available && (
            <span className="ml-auto flex items-center gap-1.5 text-xs text-purple-400 bg-purple-900/20 border border-purple-800/30 px-2 py-0.5 rounded-full">
              <Layers className="w-3 h-3" />
              Tika Enhanced
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(currentData.metadata || {}).filter(([key]) => key !== 'raw_metadata' && key !== 'tika_available').map(([key, value]) => (
            <div key={key} className="bg-gray-800/50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Tag className="w-3 h-3 text-gray-600" />
                <p className="text-xs text-gray-500 uppercase">{key.replace(/_/g, ' ')}</p>
              </div>
              <p className="text-sm text-gray-200 font-mono">
                {value !== null && value !== undefined ? String(value) : '—'}
              </p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Explanation Steps */}
      {explanation.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gray-900 border border-gray-800 rounded-xl p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <Eye className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-semibold text-white">Reasoning Chain</h3>
            <span className="ml-auto text-xs text-gray-600">{explanation.length} steps</span>
          </div>
          <div className="space-y-3">
            {explanation.map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="flex items-start gap-3 p-3 bg-gray-800/30 rounded-lg hover:bg-gray-800/50 transition-colors"
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  step.impact === 'high' ? 'bg-green-900/50 text-green-400' :
                  step.impact === 'medium' ? 'bg-amber-900/50 text-amber-400' :
                  'bg-gray-800 text-gray-500'
                }`}>
                  <Fingerprint className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-gray-200">{step.action || step.step}</p>
                    {impactIcon(step.impact)}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{step.detail}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-600 shrink-0 mt-1" />
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
