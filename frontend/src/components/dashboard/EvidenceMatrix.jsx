import { motion } from 'framer-motion'
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react'

/**
 * EvidenceMatrix - Table showing all analysis signals and their status
 * 
 * Displays each signal source, its confidence, and whether it contributed
 * to the final location determination.
 */
export default function EvidenceMatrix({ signals = {}, confidence = {} }) {
  const allSignals = [
    { key: 'gps', label: 'GPS EXIF Data', description: 'Embedded GPS coordinates' },
    { key: 'landmark', label: 'Landmark Detection', description: 'Visual landmark recognition' },
    { key: 'ocr', label: 'OCR Text', description: 'Text extraction from image' },
    { key: 'scene', label: 'Scene Classification', description: 'Scene type analysis' },
    { key: 'device', label: 'Device Context', description: 'Camera/device metadata' },
  ]

  const getStatusIcon = (key) => {
    const signal = signals[key]
    if (!signal) return <XCircle className="w-5 h-5 text-gray-600" />
    if (signal.confidence > 0.5) return <CheckCircle className="w-5 h-5 text-green-400" />
    if (signal.confidence > 0.2) return <AlertCircle className="w-5 h-5 text-amber-400" />
    return <AlertCircle className="w-5 h-5 text-red-400" />
  }

  const getConfidenceBar = (value) => {
    const width = Math.max(0, Math.min(100, value * 100))
    const color = value > 0.7 ? 'bg-green-500' : value > 0.3 ? 'bg-amber-500' : 'bg-red-500'
    return (
      <div className="w-full bg-gray-800 rounded-full h-2">
        <motion.div
          className={`h-2 rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${width}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-gray-900 border border-gray-800 rounded-xl p-6 card-hover"
    >
      <h3 className="text-lg font-semibold text-white mb-4">Evidence Matrix</h3>

      <div className="space-y-3">
        {/* Header */}
        <div className="grid grid-cols-12 gap-4 text-xs text-gray-500 uppercase tracking-wide pb-2 border-b border-gray-800">
          <div className="col-span-1">Status</div>
          <div className="col-span-4">Signal</div>
          <div className="col-span-4">Confidence</div>
          <div className="col-span-3">Score</div>
        </div>

        {/* Rows */}
        {allSignals.map((signal, idx) => {
          const data = signals[signal.key]
          const conf = data?.confidence || 0

          return (
            <motion.div
              key={signal.key}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="grid grid-cols-12 gap-4 items-center py-2"
            >
              <div className="col-span-1">{getStatusIcon(signal.key)}</div>
              <div className="col-span-4">
                <p className="text-sm text-gray-200">{signal.label}</p>
                <p className="text-xs text-gray-500">{signal.description}</p>
              </div>
              <div className="col-span-4">{getConfidenceBar(conf)}</div>
              <div className="col-span-3 text-right">
                <span className={`text-sm font-mono ${
                  conf > 0.7 ? 'text-green-400' :
                  conf > 0.3 ? 'text-amber-400' :
                  conf > 0 ? 'text-red-400' : 'text-gray-600'
                }`}>
                  {data ? `${(conf * 100).toFixed(0)}%` : '—'}
                </span>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Footer summary */}
      <div className="mt-4 pt-4 border-t border-gray-800 flex justify-between items-center">
        <span className="text-xs text-gray-500">
          {Object.keys(signals).length} of {allSignals.length} signals active
        </span>
        <span className="text-sm font-medium text-blue-400">
          Overall: {confidence?.overall ? `${(confidence.overall * 100).toFixed(0)}%` : 'N/A'}
        </span>
      </div>
    </motion.div>
  )
}
