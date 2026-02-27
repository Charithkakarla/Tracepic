import { motion } from 'framer-motion'
import { MapPin, Clock, Navigation } from 'lucide-react'

/**
 * TimelineSlider - Visual timeline of movement waypoints
 * 
 * Shows ordered waypoints with timestamps and locations.
 */
export default function TimelineSlider({ waypoints = [] }) {
  if (waypoints.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-gray-900 border border-gray-800 rounded-xl p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-2">Movement Timeline</h3>
        <p className="text-gray-600 text-sm">Upload multiple images to see movement reconstruction</p>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="bg-gray-900 border border-gray-800 rounded-xl p-6 card-hover"
    >
      <h3 className="text-lg font-semibold text-white mb-4">Movement Timeline</h3>

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-700" />

        {/* Waypoints */}
        <div className="space-y-6">
          {waypoints.map((wp, idx) => (
            <motion.div
              key={wp.image_id || idx}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.15 }}
              className="relative pl-10"
            >
              {/* Timeline dot */}
              <div className={`absolute left-2.5 w-3 h-3 rounded-full border-2 ${
                idx === 0 ? 'bg-green-500 border-green-400' :
                idx === waypoints.length - 1 ? 'bg-red-500 border-red-400' :
                'bg-blue-500 border-blue-400'
              }`} />

              {/* Waypoint card */}
              <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-blue-400" />
                    <span className="text-sm text-gray-200">
                      {wp.location_name || wp.filename}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">
                    #{wp.order_index + 1}
                  </span>
                </div>
                
                {wp.timestamp && (
                  <div className="flex items-center gap-1 mt-1">
                    <Clock className="w-3 h-3 text-gray-500" />
                    <span className="text-xs text-gray-500">{wp.timestamp}</span>
                  </div>
                )}

                {wp.confidence > 0 && (
                  <div className="mt-2">
                    <div className="w-full bg-gray-700 rounded-full h-1.5">
                      <div
                        className="bg-blue-500 h-1.5 rounded-full"
                        style={{ width: `${wp.confidence * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
