import {
  PieChart, Pie, Cell, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'

const PIE_COLORS = ['#22c55e', '#eab308', '#ef4444'] // green, yellow, red
const BAR_COLORS = { GPS: '#3b82f6', AI: '#a855f7', Unknown: '#6b7280' }

/**
 * ConfidenceCharts – pie chart (confidence distribution) + bar chart (method distribution).
 */
export default function ConfidenceCharts({ report }) {
  if (!report) return null

  const analyses = report.image_analyses || []

  // ── Confidence distribution ───────────────────────────
  let high = 0, medium = 0, low = 0
  analyses.forEach((a) => {
    const s = a.confidence_score || 0
    if (s >= 0.7) high++
    else if (s >= 0.4) medium++
    else low++
  })
  const pieData = [
    { name: 'High (≥70%)', value: high },
    { name: 'Medium (40-69%)', value: medium },
    { name: 'Low (<40%)', value: low },
  ].filter((d) => d.value > 0)

  // ── Method distribution ───────────────────────────────
  let gps = 0, ai = 0, unk = 0
  analyses.forEach((a) => {
    if (a.has_gps) gps++
    else if (a.method !== 'failed' && a.method !== 'unknown') ai++
    else unk++
  })
  const barData = [
    { name: 'GPS', count: gps, fill: BAR_COLORS.GPS },
    { name: 'AI Inferred', count: ai, fill: BAR_COLORS.AI },
    { name: 'Unknown', count: unk, fill: BAR_COLORS.Unknown },
  ]

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    const d = payload[0]
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs shadow-lg">
        <p className="text-gray-300 font-medium">{d.name}</p>
        <p className="text-white">{d.value}</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Pie: confidence */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white uppercase tracking-wide mb-4">
          Confidence Distribution
        </h3>
        {pieData.length === 0 ? (
          <p className="text-gray-500 text-sm italic">No data</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                dataKey="value"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Bar: method */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white uppercase tracking-wide mb-4">
          Location Method
        </h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={barData} barSize={36}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {barData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
