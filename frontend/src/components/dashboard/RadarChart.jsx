import { motion } from 'framer-motion'
import {
  Radar, RadarChart as RechartsRadar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
} from 'recharts'

/**
 * SignalRadarChart - Radar chart showing signal strength distribution
 * 
 * Visualizes how much each analysis signal contributed.
 */
export default function SignalRadarChart({ signals = {} }) {
  // Transform signals into radar chart data
  const signalLabels = {
    gps: 'GPS',
    landmark: 'Landmark',
    ocr: 'OCR Text',
    scene: 'Scene',
    device: 'Device',
  }

  const data = Object.entries(signalLabels).map(([key, label]) => ({
    signal: label,
    value: (signals[key]?.confidence || 0) * 100,
    fullMark: 100,
  }))

  const hasData = data.some(d => d.value > 0)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="bg-gray-900 border border-gray-800 rounded-xl p-6 card-hover"
    >
      <h3 className="text-lg font-semibold text-white mb-4">Signal Strength</h3>

      {hasData ? (
        <ResponsiveContainer width="100%" height={250}>
          <RechartsRadar cx="50%" cy="50%" outerRadius="80%" data={data}>
            <PolarGrid stroke="#374151" />
            <PolarAngleAxis
              dataKey="signal"
              tick={{ fill: '#9ca3af', fontSize: 12 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={{ fill: '#6b7280', fontSize: 10 }}
            />
            <Radar
              name="Signal"
              dataKey="value"
              stroke="#3b82f6"
              fill="#3b82f6"
              fillOpacity={0.3}
              strokeWidth={2}
            />
          </RechartsRadar>
        </ResponsiveContainer>
      ) : (
        <div className="h-[250px] flex items-center justify-center text-gray-600 text-sm">
          No signal data yet
        </div>
      )}
    </motion.div>
  )
}
