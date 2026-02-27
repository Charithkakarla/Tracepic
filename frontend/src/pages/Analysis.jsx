import { motion } from 'framer-motion'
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
} from 'lucide-react'

/**
 * Analysis - Detailed analysis page with explainability
 * 
 * Shows the step-by-step reasoning of how the system
 * determined the location.
 */
export default function Analysis({ data }) {
  if (!data) {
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

  const explanation = data.explanation || []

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
            <h1 className="text-2xl font-bold text-white">Analysis Details</h1>
            <p className="text-gray-400 text-sm mt-1">
              Step-by-step reasoning for image: {data.filename}
            </p>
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
          {data.metadata?.tika_available && (
            <span className="ml-auto flex items-center gap-1.5 text-xs text-purple-400 bg-purple-900/20 border border-purple-800/30 px-2 py-0.5 rounded-full">
              <Layers className="w-3 h-3" />
              Tika Enhanced
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(data.metadata || {}).filter(([key]) => key !== 'raw_metadata' && key !== 'tika_available').map(([key, value]) => (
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
                transition={{ delay: idx * 0.1 }}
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
