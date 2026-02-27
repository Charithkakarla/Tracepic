import { useState, useRef, useEffect } from 'react'
import { Bell, Wifi, Activity, Shield, Zap, CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'
import { useNotifications } from '../../context/NotificationContext'

function NotificationIcon({ type }) {
  if (type === 'success') return <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
  if (type === 'warning') return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
  return <Info className="w-4 h-4 text-blue-400 shrink-0" />
}

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 5) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  return `${hours}h ago`
}

/**
 * TopBar - Header with system status indicators and live notifications
 */
export default function TopBar() {
  const [showNotifications, setShowNotifications] = useState(false)
  const { notifications, markAllRead, dismiss } = useNotifications()
  const dropdownRef = useRef(null)

  const unreadCount = notifications.filter(n => !n.read).length

  // Re-render timeAgo every 30s
  const [, setTick] = useState(0)
  useEffect(() => {
    const iv = setInterval(() => setTick(t => t + 1), 30000)
    return () => clearInterval(iv)
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotifications(false)
      }
    }
    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showNotifications])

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
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 text-gray-400 hover:text-white transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-blue-500 rounded-full text-[10px] text-white font-bold px-1">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl overflow-hidden z-50">
              {/* Dropdown Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-blue-400" />
                  <span className="text-sm font-semibold text-white">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded-full font-bold">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-[11px] text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {/* Notification List */}
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center">
                    <Bell className="w-8 h-8 text-gray-700 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No notifications</p>
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`flex items-start gap-3 px-4 py-3 border-b border-gray-800/50 hover:bg-gray-800/40 transition-colors ${
                        !n.read ? 'bg-blue-950/20' : ''
                      }`}
                    >
                      <div className="mt-0.5">
                        <NotificationIcon type={n.type} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`text-xs font-medium ${!n.read ? 'text-white' : 'text-gray-300'}`}>
                            {n.title}
                          </p>
                          {!n.read && <span className="w-1.5 h-1.5 bg-blue-500 rounded-full shrink-0" />}
                        </div>
                        <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">{n.message}</p>
                        <p className="text-[10px] text-gray-600 mt-1">{timeAgo(n.time)}</p>
                      </div>
                      <button
                        onClick={() => dismiss(n.id)}
                        className="p-0.5 text-gray-600 hover:text-gray-300 transition-colors shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
