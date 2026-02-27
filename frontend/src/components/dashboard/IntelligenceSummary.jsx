import { motion } from 'framer-motion'
import { MapPin, Camera, Clock, Cpu } from 'lucide-react'

/**
 * IntelligenceSummary - Quick overview card showing analysis results
 * 
 * Displays: location, method used, device info, and timestamp.
 */
export default function IntelligenceSummary({ data }) {
  if (!data) {
    return (
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-gray-400 mb-2">Intelligence Summary</h3>
        <p className="text-gray-600 text-sm">Upload an image to begin analysis</p>
      </div>
    )
  }

  const { metadata, location, inference_method, confidence } = data

  const summaryItems = [
    {
      icon: MapPin,
      label: 'Location',
      value: location?.address || location?.city || 'Unknown',
      color: 'text-blue-400',
    },
    {
      icon: Cpu,
      label: 'Method',
      value: inference_method === 'gps_direct' ? 'Direct GPS' : 'AI Inference',
      color: inference_method === 'gps_direct' ? 'text-green-400' : 'text-amber-400',
    },
    {
      icon: Camera,
      label: 'Device',
      value: [metadata?.camera_make, metadata?.camera_model].filter(Boolean).join(' ') || 'Unknown',
      color: 'text-cyan-400',
    },
    {
      icon: Clock,
      label: 'Captured',
      value: metadata?.datetime_original || 'Unknown',
      color: 'text-purple-400',
    },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900 border border-gray-800 rounded-xl p-6 card-hover"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Intelligence Summary</h3>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          confidence?.level === 'high' ? 'bg-green-900/50 text-green-400 border border-green-800' :
          confidence?.level === 'medium' ? 'bg-amber-900/50 text-amber-400 border border-amber-800' :
          'bg-red-900/50 text-red-400 border border-red-800'
        }`}>
          {confidence?.level?.toUpperCase() || 'N/A'} CONFIDENCE
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {summaryItems.map((item, idx) => {
          const Icon = item.icon
          return (
            <div key={idx} className="flex items-start gap-3">
              <div className="mt-0.5">
                <Icon className={`w-5 h-5 ${item.color}`} />
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">{item.label}</p>
                <p className="text-sm text-gray-200 mt-0.5">{item.value}</p>
              </div>
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}
