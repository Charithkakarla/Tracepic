import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Globe,
  Database,
  Cpu,
  Shield,
  Eye,
  Palette,
  Bell,
  HardDrive,
  Zap,
  ToggleLeft,
  ToggleRight,
  Info,
  Server,
  FileText,
} from 'lucide-react'

/**
 * SettingsModal — Static settings panel for GeoTrace Intelligence
 */

const SECTIONS = [
  { id: 'general',   label: 'General',       icon: Globe },
  { id: 'analysis',  label: 'Analysis',      icon: Cpu },
  { id: 'privacy',   label: 'Privacy',       icon: Shield },
  { id: 'storage',   label: 'Storage',       icon: HardDrive },
  { id: 'about',     label: 'About',         icon: Info },
]

function Toggle({ enabled }) {
  return enabled ? (
    <ToggleRight className="w-5 h-5 text-blue-400" />
  ) : (
    <ToggleLeft className="w-5 h-5 text-gray-600" />
  )
}

function SettingRow({ label, description, children }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-800/50 last:border-0">
      <div className="pr-4">
        <p className="text-sm text-gray-200">{label}</p>
        {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function Badge({ color = 'green', children }) {
  const colors = {
    green: 'bg-green-900/30 text-green-400 border-green-800/40',
    blue: 'bg-blue-900/30 text-blue-400 border-blue-800/40',
    purple: 'bg-purple-900/30 text-purple-400 border-purple-800/40',
    gray: 'bg-gray-800 text-gray-400 border-gray-700',
  }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border ${colors[color]}`}>
      {children}
    </span>
  )
}

function GeneralSection() {
  return (
    <div className="space-y-1">
      <SettingRow label="Language" description="Interface display language">
        <Badge color="blue">English</Badge>
      </SettingRow>
      <SettingRow label="Theme" description="Application color theme">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-gray-500" />
          <Badge color="gray">Dark</Badge>
        </div>
      </SettingRow>
      <SettingRow label="Map Provider" description="Tile server for map rendering">
        <Badge color="blue">OpenStreetMap</Badge>
      </SettingRow>
      <SettingRow label="Coordinate Format" description="GPS display format">
        <Badge color="gray">Decimal Degrees</Badge>
      </SettingRow>
      <SettingRow label="Notifications" description="Show system notifications">
        <Toggle enabled={true} />
      </SettingRow>
      <SettingRow label="Auto-analyze on Upload" description="Start analysis immediately after upload">
        <Toggle enabled={true} />
      </SettingRow>
    </div>
  )
}

function AnalysisSection() {
  return (
    <div className="space-y-1">
      <SettingRow label="CLIP Model" description="Vision-language model for scene analysis">
        <Badge color="purple">ViT-B/32</Badge>
      </SettingRow>
      <SettingRow label="YOLO Model" description="Object detection model">
        <Badge color="purple">YOLOv8n</Badge>
      </SettingRow>
      <SettingRow label="OCR Engine" description="Optical character recognition">
        <Badge color="blue">Tesseract v5</Badge>
      </SettingRow>
      <SettingRow label="Metadata Extraction" description="Enhanced file metadata parsing">
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-purple-400" />
          <Badge color="purple">Apache Tika</Badge>
        </div>
      </SettingRow>
      <SettingRow label="Landmark Detection" description="Detect world landmarks via CLIP">
        <Toggle enabled={true} />
      </SettingRow>
      <SettingRow label="Face Clustering" description="Group detected faces across images">
        <Toggle enabled={true} />
      </SettingRow>
      <SettingRow label="Suspicious Jump Detection" description="Flag impossible travel speeds">
        <Toggle enabled={true} />
      </SettingRow>
      <SettingRow label="AI Chat Model" description="LLM used for AI assistant">
        <Badge color="blue">Llama 3.3 70B</Badge>
      </SettingRow>
      <SettingRow label="Max File Size" description="Maximum upload size per file">
        <Badge color="gray">10 GB</Badge>
      </SettingRow>
      <SettingRow label="Max Batch Size" description="Maximum files per batch upload">
        <Badge color="gray">50 files</Badge>
      </SettingRow>
    </div>
  )
}

function PrivacySection() {
  return (
    <div className="space-y-1">
      <SettingRow label="Strip EXIF on Export" description="Remove metadata from exported images">
        <Toggle enabled={false} />
      </SettingRow>
      <SettingRow label="Anonymize Reports" description="Redact personally identifiable information">
        <Toggle enabled={false} />
      </SettingRow>
      <SettingRow label="Local Processing Only" description="Disable external API calls for analysis">
        <Toggle enabled={false} />
      </SettingRow>
      <SettingRow label="Data Retention" description="How long uploaded files are kept">
        <Badge color="gray">30 days</Badge>
      </SettingRow>
      <SettingRow label="Audit Logging" description="Log all user actions for compliance">
        <Toggle enabled={true} />
      </SettingRow>
    </div>
  )
}

function StorageSection() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gray-800/50 rounded-lg p-3 text-center">
          <Database className="w-5 h-5 text-blue-400 mx-auto mb-1" />
          <p className="text-lg font-bold text-white">PostgreSQL</p>
          <p className="text-xs text-gray-500">Database</p>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-3 text-center">
          <Server className="w-5 h-5 text-green-400 mx-auto mb-1" />
          <p className="text-lg font-bold text-white">Active</p>
          <p className="text-xs text-gray-500">Connection Status</p>
        </div>
      </div>
      <SettingRow label="Upload Directory" description="Where uploaded files are stored">
        <code className="text-xs text-gray-400 bg-gray-800 px-2 py-0.5 rounded">./uploads</code>
      </SettingRow>
      <SettingRow label="HEIC Auto-Convert" description="Automatically convert HEIC uploads to JPG">
        <Toggle enabled={true} />
      </SettingRow>
      <SettingRow label="Image Thumbnails" description="Generate thumbnails for preview">
        <Toggle enabled={true} />
      </SettingRow>
      <SettingRow label="Log Storage" description="Application log directory">
        <code className="text-xs text-gray-400 bg-gray-800 px-2 py-0.5 rounded">./logs</code>
      </SettingRow>
    </div>
  )
}

function AboutSection() {
  return (
    <div className="space-y-4">
      <div className="text-center py-4">
        <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
          <Globe className="w-7 h-7 text-white" />
        </div>
        <h3 className="text-xl font-bold text-white">GeoTrace Intelligence</h3>
        <p className="text-sm text-gray-400 mt-1">Geospatial Metadata & Movement Reconstruction System</p>
        <p className="text-xs text-gray-600 mt-2">Version 1.0.0</p>
      </div>

      <div className="bg-gray-800/40 rounded-lg p-4 space-y-2">
        <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">System Components</h4>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
            <span className="text-gray-300">FastAPI Backend</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
            <span className="text-gray-300">React + Vite</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
            <span className="text-gray-300">PostgreSQL</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-purple-400 rounded-full" />
            <span className="text-gray-300">Apache Tika</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
            <span className="text-gray-300">OpenAI CLIP</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
            <span className="text-gray-300">YOLOv8</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
            <span className="text-gray-300">Tesseract OCR</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
            <span className="text-gray-300">Groq / Llama 3.3</span>
          </div>
        </div>
      </div>

      <div className="bg-gray-800/40 rounded-lg p-4 space-y-2">
        <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Capabilities</h4>
        <ul className="space-y-1.5 text-xs text-gray-400">
          <li className="flex items-center gap-2"><FileText className="w-3 h-3 text-blue-400" /> EXIF & Tika metadata extraction</li>
          <li className="flex items-center gap-2"><Eye className="w-3 h-3 text-blue-400" /> CLIP scene & landmark detection</li>
          <li className="flex items-center gap-2"><Cpu className="w-3 h-3 text-blue-400" /> YOLO object detection</li>
          <li className="flex items-center gap-2"><Globe className="w-3 h-3 text-blue-400" /> GPS reverse geocoding</li>
          <li className="flex items-center gap-2"><Shield className="w-3 h-3 text-blue-400" /> Face detection & clustering</li>
          <li className="flex items-center gap-2"><Zap className="w-3 h-3 text-blue-400" /> Suspicious movement flagging</li>
        </ul>
      </div>
    </div>
  )
}

export default function SettingsModal({ open, onClose }) {
  const [activeSection, setActiveSection] = useState('general')

  if (!open) return null

  const renderSection = () => {
    switch (activeSection) {
      case 'general':  return <GeneralSection />
      case 'analysis': return <AnalysisSection />
      case 'privacy':  return <PrivacySection />
      case 'storage':  return <StorageSection />
      case 'about':    return <AboutSection />
      default:         return <GeneralSection />
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-2xl max-h-[80vh] bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
            <h2 className="text-lg font-bold text-white">Settings</h2>
            <button onClick={onClose} className="p-1.5 text-gray-500 hover:text-white rounded-lg hover:bg-gray-800 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex flex-1 overflow-hidden">
            {/* Section nav */}
            <div className="w-40 bg-gray-950/50 border-r border-gray-800 p-2 space-y-0.5 shrink-0">
              {SECTIONS.map((s) => {
                const Icon = s.icon
                return (
                  <button
                    key={s.id}
                    onClick={() => setActiveSection(s.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                      activeSection === s.id
                        ? 'bg-blue-600/15 text-blue-400'
                        : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{s.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5">
              {renderSection()}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
