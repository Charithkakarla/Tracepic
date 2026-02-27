import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  Route,
  FileBarChart,
  Radar,
  Settings,
  Satellite,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  MessageCircle,
} from 'lucide-react'
import SettingsModal from './SettingsModal'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analysis', label: 'Movement', icon: Route },
  { id: 'reports', label: 'Reports', icon: FileBarChart },
  { id: 'chat', label: 'AI Chat', icon: MessageCircle },
]

export default function Sidebar({ currentPage, onNavigate }) {
  const [collapsed, setCollapsed] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <>
    <aside
      className={`${
        collapsed ? 'w-[62px]' : 'w-52'
      } bg-gray-900 border-r border-gray-800 flex flex-col transition-all duration-300 shrink-0`}
    >
      {/* Logo + Collapse */}
      <div className="p-3 border-b border-gray-800 flex items-center justify-between">
        <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center w-full' : ''}`}>
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shrink-0">
            <Radar className="w-[18px] h-[18px] text-white" />
          </div>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-sm font-bold text-white tracking-tight"
            >
              GeoTrace
            </motion.span>
          )}
        </div>
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className="p-1 text-gray-600 hover:text-gray-300 rounded transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Expand btn */}
      {collapsed && (
        <div className="px-2 pt-2">
          <button
            onClick={() => setCollapsed(false)}
            className="w-full flex justify-center p-1.5 text-gray-600 hover:text-gray-300 hover:bg-gray-800 rounded transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentPage === item.id

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center ${collapsed ? 'justify-center' : ''} gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600/15 text-blue-400'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && <span className="font-medium">{item.label}</span>}
              {isActive && !collapsed && (
                <ChevronRight className="w-3.5 h-3.5 ml-auto text-blue-400/50" />
              )}
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      <div className={`p-2 border-t border-gray-800 space-y-1 ${collapsed ? 'flex flex-col items-center' : ''}`}>
        {!collapsed ? (
          <>
            <div className="flex items-center gap-2 px-2.5 py-1.5 bg-gray-800/40 rounded-md">
              <Satellite className="w-3.5 h-3.5 text-green-400" />
              <span className="text-[11px] text-gray-500">Tika Active</span>
            </div>
            <button onClick={() => setSettingsOpen(true)} className="w-full flex items-center gap-2.5 px-2.5 py-1.5 text-gray-500 hover:text-gray-300 rounded-md hover:bg-gray-800/60 transition-colors text-sm">
              <Settings className="w-[18px] h-[18px]" />
              <span>Settings</span>
            </button>
            <p className="text-[9px] text-gray-700 px-2.5">v1.0.0</p>
          </>
        ) : (
          <>
            <div className="p-1.5 bg-gray-800/40 rounded-md" title="Tika Active">
              <Satellite className="w-3.5 h-3.5 text-green-400" />
            </div>
            <button onClick={() => setSettingsOpen(true)} className="p-1.5 text-gray-500 hover:text-gray-300 rounded-md hover:bg-gray-800/60 transition-colors" title="Settings">
              <Settings className="w-[18px] h-[18px]" />
            </button>
          </>
        )}
      </div>
    </aside>

    {/* Settings Modal */}
    <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  )
}
