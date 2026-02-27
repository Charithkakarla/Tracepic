import { motion } from 'framer-motion'
import {
  Camera,
  Clock,
  Aperture,
  Image,
  FileType,
  Cpu,
  Languages,
} from 'lucide-react'

/**
 * MetadataPanel - Shows extracted EXIF + Tika metadata
 *
 * Displays camera info, dimensions, timestamps, and technical details.
 */
export default function MetadataPanel({ metadata }) {
  if (!metadata) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-900 border border-gray-800 rounded-xl p-6"
      >
        <div className="flex items-center gap-2 mb-3">
          <Camera className="w-5 h-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-400">Image Metadata</h3>
        </div>
        <p className="text-gray-600 text-sm">Metadata will appear here after analysis.</p>
      </motion.div>
    )
  }

  const rows = []

  if (metadata.camera_make || metadata.camera_model) {
    rows.push({
      icon: Camera,
      label: 'Camera',
      value: [metadata.camera_make, metadata.camera_model].filter(Boolean).join(' '),
      color: 'text-cyan-400',
    })
  }

  if (metadata.datetime_original) {
    rows.push({
      icon: Clock,
      label: 'Date Taken',
      value: metadata.datetime_original,
      color: 'text-purple-400',
    })
  }

  if (metadata.image_width && metadata.image_height) {
    rows.push({
      icon: Image,
      label: 'Dimensions',
      value: `${metadata.image_width} × ${metadata.image_height} px`,
      color: 'text-blue-400',
    })
  }

  if (metadata.content_type) {
    rows.push({
      icon: FileType,
      label: 'Content Type',
      value: metadata.content_type,
      color: 'text-orange-400',
    })
  }

  if (metadata.xmp_lens_model) {
    rows.push({
      icon: Aperture,
      label: 'Lens',
      value: metadata.xmp_lens_model,
      color: 'text-teal-400',
    })
  }

  if (metadata.xmp_focal_length) {
    rows.push({
      icon: Aperture,
      label: 'Focal Length',
      value: `${metadata.xmp_focal_length}mm`,
      color: 'text-indigo-400',
    })
  }

  if (metadata.xmp_iso) {
    rows.push({
      icon: Cpu,
      label: 'ISO',
      value: metadata.xmp_iso,
      color: 'text-amber-400',
    })
  }

  if (metadata.language) {
    rows.push({
      icon: Languages,
      label: 'Language',
      value: metadata.language,
      color: 'text-pink-400',
    })
  }

  // Tika status
  rows.push({
    icon: Cpu,
    label: 'Tika Engine',
    value: metadata.tika_available ? 'Connected' : 'Unavailable',
    color: metadata.tika_available ? 'text-green-400' : 'text-red-400',
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden"
    >
      <div className="p-4 border-b border-gray-800 flex items-center gap-2">
        <Camera className="w-5 h-5 text-cyan-400" />
        <h3 className="text-lg font-semibold text-white">Image Metadata</h3>
        {metadata.has_gps && (
          <span className="ml-auto text-xs font-medium text-green-400 bg-green-900/30 border border-green-800 px-2 py-0.5 rounded-full">
            GPS FOUND
          </span>
        )}
      </div>

      <div className="p-4 space-y-3">
        {rows.map((item, idx) => {
          const Icon = item.icon
          return (
            <div key={idx} className="flex items-center gap-3">
              <Icon className={`w-4 h-4 ${item.color} shrink-0`} />
              <span className="text-xs text-gray-500 w-24 shrink-0">{item.label}</span>
              <span className="text-sm text-gray-200 font-medium">{item.value}</span>
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}
