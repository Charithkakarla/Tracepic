import { Signal, Bell, Wifi, Activity, Shield, Zap } from 'lucide-react'

/**
 * TopBar - Header with system status indicators
 */
export default function TopBar() {
  return (
    <header className="h-16 bg-gray-900/50 border-b border-gray-800 flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        <Activity className="w-5 h-5 text-blue-400" />
        <h2 className="text-lg font-semibold text-white">
          Geospatial Intelligence Dashboard
        </h2>
      </div>

      <div className="flex items-center gap-3">
        {/* Tika Engine Status */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-900/20 border border-purple-800/40 rounded-full">
          <Zap className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-xs text-purple-400 font-medium">Tika Ready</span>
        </div>

        {/* System Status */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-green-900/30 border border-green-800/50 rounded-full">
          <Wifi className="w-3.5 h-3.5 text-green-400" />
          <span className="text-xs text-green-400 font-medium">System Online</span>
        </div>

        {/* Security */}
        <button className="p-2 text-gray-500 hover:text-gray-300 transition-colors">
          <Shield className="w-4.5 h-4.5" />
        </button>

        {/* Notifications */}
        <button className="relative p-2 text-gray-400 hover:text-white transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-blue-500 rounded-full" />
        </button>
      </div>
    </header>
  )
}
