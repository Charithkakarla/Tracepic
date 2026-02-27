import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  MapPin,
  Clock,
  ShieldAlert,
  Gauge,
  ImageIcon,
} from 'lucide-react'

/**
 * ImageGalleryModal – scrollable grid of analyzed images with per-card metadata.
 */
export default function ImageGalleryModal({ open, onClose, report, sessionId }) {
  if (!open || !report) return null

  const analyses = report.image_analyses || []

  const confColor = (level) => {
    if (level === 'high') return 'text-green-400'
    if (level === 'medium') return 'text-yellow-400'
    return 'text-red-400'
  }
  const confBg = (level) => {
    if (level === 'high') return 'bg-green-500/20 border-green-500/30'
    if (level === 'medium') return 'bg-yellow-500/20 border-yellow-500/30'
    return 'bg-red-500/20 border-red-500/30'
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl max-h-[85vh] bg-gray-900 border border-gray-700 rounded-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800 shrink-0">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-blue-400" />
                <h2 className="text-white font-semibold text-sm">
                  Analyzed Images
                  <span className="ml-2 text-gray-500 font-normal">({analyses.length})</span>
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable grid */}
            <div className="flex-1 overflow-y-auto p-5">
              {analyses.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-12">No images found.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {analyses.map((img, idx) => (
                    <div
                      key={idx}
                      className="bg-gray-800/60 border border-gray-700/50 rounded-xl overflow-hidden flex flex-col"
                    >
                      {/* Thumbnail area */}
                      <div className="relative h-36 bg-gray-800 flex items-center justify-center overflow-hidden">
                        <img
                          src={`/api/upload/file/${img.image_id}`}
                          alt={img.filename}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none'
                            e.target.parentNode.querySelector('.fallback')?.classList.remove('hidden')
                          }}
                        />
                        <div className="fallback hidden flex flex-col items-center text-gray-600">
                          <ImageIcon className="w-8 h-8" />
                          <span className="text-xs mt-1">No preview</span>
                        </div>
                        {/* Confidence badge */}
                        <span
                          className={`absolute top-2 right-2 text-[10px] px-2 py-0.5 rounded-full border font-semibold ${confBg(img.confidence_level)} ${confColor(img.confidence_level)}`}
                        >
                          {(img.confidence_score * 100).toFixed(0)}%
                        </span>
                      </div>

                      {/* Details */}
                      <div className="p-3 space-y-1.5 text-xs flex-1">
                        <p className="text-white font-medium truncate">{img.filename}</p>

                        <div className="flex items-center gap-1.5 text-gray-400">
                          <MapPin className="w-3 h-3 text-green-400 shrink-0" />
                          <span className="truncate">
                            {img.location_address || 'Not determinable'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-gray-400">
                          <Gauge className="w-3 h-3 text-yellow-400 shrink-0" />
                          <span>
                            {(img.confidence_score * 100).toFixed(1)}% –{' '}
                            <span className={confColor(img.confidence_level)}>
                              {img.confidence_level}
                            </span>
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-gray-400">
                          <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
                          <span className="truncate">{img.datetime || 'Unknown'}</span>
                        </div>

                        {img.method === 'failed' && (
                          <div className="flex items-center gap-1.5 text-red-400">
                            <ShieldAlert className="w-3 h-3 shrink-0" />
                            <span>Analysis failed</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
