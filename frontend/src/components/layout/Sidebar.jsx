import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  LayoutDashboard, 
  ScanSearch, 
  FileBarChart, 
  Satellite, 
  Settings,
  Globe,
  Shield,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'

/**
 * Sidebar - Collapsible navigation panel with module descriptions
 */
const navItems = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    shortDesc: 'Main overview',
    description: 'Upload images and view the interactive map with AI-powered location intelligence, confidence scores, and signal breakdowns.',
  },
  {
    id: 'analysis',
    label: 'Movement',
    icon: ScanSearch,
    shortDesc: 'Track movement',
    description: 'Reconstruct travel paths from batch uploads — timestamps, distances, speeds, and transport modes plotted on a timeline.',
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: FileBarChart,
    shortDesc: 'Export intel',
    description: 'Generate and export full intelligence reports with evidence matrices, confidence breakdowns, and executive summaries as JSON or PDF.',
  },
]

export default function Sidebar({ currentPage, onNavigate }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={`${
        collapsed ? 'w-[68px]' : 'w-64'
      } bg-gray-900 border-r border-gray-800 flex flex-col transition-all duration-300 shrink-0`}
    >
      {/* Logo + Collapse Toggle */}
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <div className={`flex items-center gap-3 ${collapsed ? 'justify-center w-full' : ''}`}>
          <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center relative shrink-0">
            <Globe className="w-5 h-5 text-white" />
            <Shield className="w-2.5 h-2.5 text-blue-300 absolute -bottom-0.5 -right-0.5" />
          </div>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <h1 className="text-base font-bold text-white leading-tight">GeoTrace</h1>
              <p className="text-[10px] text-gray-500">Intelligence System</p>
            </motion.div>
          )}
        </div>
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className="p-1.5 text-gray-500 hover:text-gray-300 hover:bg-gray-800 rounded-md transition-colors"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <div className="px-2 pt-3 pb-1">
          <button
            onClick={() => setCollapsed(false)}
            className="w-full flex items-center justify-center p-2 text-gray-500 hover:text-gray-300 hover:bg-gray-800 rounded-md transition-colors"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentPage === item.id

          return (
            <motion.button
              key={item.id}
              whileHover={{ x: collapsed ? 0 : 3 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigate(item.id)}
              title={collapsed ? `${item.label} — ${item.shortDesc}` : undefined}
              className={`w-full flex items-center ${collapsed ? 'justify-center' : ''} gap-3 px-3 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {!collapsed && (
                <div className="flex-1 text-left min-w-0">
                  <span className="text-sm font-medium block">{item.label}</span>
                  <span className="text-[10px] text-gray-500 leading-tight block mt-0.5 line-clamp-2">
                    {item.description}
                  </span>
                </div>
              )}
              {isActive && !collapsed && <ChevronRight className="w-4 h-4 text-blue-400/60 shrink-0" />}
            </motion.button>
          )
        })}
      </nav>

      {/* System Info Footer */}
      <div className={`p-3 border-t border-gray-800 ${collapsed ? 'flex flex-col items-center gap-2' : ''}`}>
        {!collapsed ? (
          <>
            <div className="flex items-center gap-2 px-3 py-2 mb-2 bg-gray-800/50 rounded-lg">
              <Satellite className="w-4 h-4 text-green-400 shrink-0" />
              <span className="text-xs text-gray-400">Tika Engine Active</span>
            </div>
            <button className="w-full flex items-center gap-3 px-3 py-2.5 text-gray-500 hover:text-gray-300 rounded-lg hover:bg-gray-800 transition-colors">
              <Settings className="w-4 h-4" />
              <span className="text-sm">Settings</span>
            </button>
            <p className="text-[10px] text-gray-600 mt-2 px-3">v1.0.0 • Hackathon Build</p>
          </>
        ) : (
          <>
            <div className="p-2 bg-gray-800/50 rounded-lg" title="Tika Engine Active">
              <Satellite className="w-4 h-4 text-green-400" />
            </div>
            <button
              className="p-2 text-gray-500 hover:text-gray-300 rounded-lg hover:bg-gray-800 transition-colors"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </aside>
  )
}
