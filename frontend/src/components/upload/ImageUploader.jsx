import { useRef, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  UploadCloud,
  Loader2,
  CheckCircle,
  AlertTriangle,
  FileText,
  X,
  Images,
  Trash2,
  ImageIcon,
} from 'lucide-react'
import heic2any from 'heic2any'

/* ── helpers ───────────────────────────────────────────── */
const HEIC_EXTS = new Set(['heic', 'heif'])

function getExt(name) {
  return name.split('.').pop()?.toLowerCase() || ''
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/* ── FilePreviewCard ───────────────────────────────────── */
/**
 * Each card independently converts HEIC → JPEG if needed,
 * then shows the resulting thumbnail. Falls back to icon.
 */
function FilePreviewCard({ entry, onRemove }) {
  const [previewUrl, setPreviewUrl] = useState(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let revoke = null
    let cancelled = false

    async function generatePreview() {
      const file = entry.file
      const ext = getExt(file.name)
      const isHeic = HEIC_EXTS.has(ext) || file.type === 'image/heic' || file.type === 'image/heif'

      try {
        if (isHeic) {
          // Try client-side HEIC → JPEG conversion first
          try {
            const result = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.8 })
            const blob = Array.isArray(result) ? result[0] : result
            if (cancelled) return
            const url = URL.createObjectURL(blob)
            revoke = url
            setPreviewUrl(url)
            setLoading(false)
            return
          } catch (heicErr) {
            console.warn(`heic2any failed for ${file.name}, will try server fallback`, heicErr)
          }

          // Fallback: wait for server-side image_id and use thumbnail endpoint
          if (entry.imageId) {
            if (!cancelled) {
              setPreviewUrl(`/api/thumbnail/${entry.imageId}`)
              setLoading(false)
            }
            return
          }

          // No imageId yet — mark as pending, will retry when imageId arrives
          if (!cancelled) {
            setFailed(true)
            setLoading(false)
          }
        } else {
          // For all other files, try reading as data URL
          // This works for jpg, png, webp, gif, bmp, svg, etc.
          const reader = new FileReader()
          reader.onload = () => {
            if (cancelled) return
            setPreviewUrl(reader.result)
            setLoading(false)
          }
          reader.onerror = () => {
            if (cancelled) return
            setFailed(true)
            setLoading(false)
          }
          reader.readAsDataURL(file)
        }
      } catch (err) {
        console.warn(`Preview generation failed for ${file.name}:`, err)
        if (!cancelled) {
          setFailed(true)
          setLoading(false)
        }
      }
    }

    generatePreview()

    return () => {
      cancelled = true
      if (revoke) URL.revokeObjectURL(revoke)
    }
  }, [entry.file, entry.imageId])

  // When imageId arrives after upload and preview previously failed, retry with server thumbnail
  useEffect(() => {
    if (failed && entry.imageId) {
      setPreviewUrl(`/api/thumbnail/${entry.imageId}`)
      setFailed(false)
    }
  }, [entry.imageId, failed])

  const ext = getExt(entry.file.name)

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      layout
      className="relative group"
    >
      <div className="relative overflow-hidden rounded-lg border border-gray-700 group-hover:border-blue-500/50 transition-colors bg-gray-800">
        {loading ? (
          <div className="w-full h-24 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
          </div>
        ) : !failed && previewUrl ? (
          <img
            src={previewUrl}
            alt={entry.file.name}
            className="w-full h-24 object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="w-full h-24 flex flex-col items-center justify-center">
            <ImageIcon className="w-8 h-8 text-gray-500" />
            <span className="text-[9px] text-gray-500 mt-1 uppercase">{ext}</span>
          </div>
        )}
      </div>
      {/* Remove button */}
      <button
        onClick={() => onRemove(entry.id)}
        className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 hover:bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-lg"
      >
        <X className="w-3 h-3 text-white" />
      </button>
      {/* Filename & size */}
      <p className="text-[10px] text-gray-400 truncate mt-1 px-0.5">{entry.file.name}</p>
      <p className="text-[9px] text-gray-600 px-0.5">{formatSize(entry.file.size)}</p>
    </motion.div>
  )
}

/* ── ImageUploader (main) ─────────────────────────────── */
import { useNotifications } from '../../context/NotificationContext'

export default function ImageUploader({ onUploadComplete }) {
  const fileInputRef = useRef(null)
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState(null)
  const { push: notify } = useNotifications()

  const handleButtonClick = () => {
    if (uploading) return
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e) => {
    const selectedFiles = Array.from(e.target.files || [])
    if (selectedFiles.length === 0) return

    // Build entries — each FilePreviewCard will generate its own preview
    const newEntries = selectedFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
    }))
    setFiles(newEntries)

    setUploading(true)
    setUploadStatus(null)

    try {
      const formData = new FormData()

      if (selectedFiles.length === 1) {
        formData.append('file', selectedFiles[0])
        const res = await fetch('/api/upload/single', {
          method: 'POST',
          body: formData,
        })
        const data = await res.json()
        // Attach image_id to file entry so preview can use server thumbnail
        if (data.image_id) {
          setFiles(prev => prev.map((f, i) => i === 0 ? { ...f, imageId: data.image_id } : f))
        }
        notify({ type: 'success', title: 'Image Uploaded', message: `${selectedFiles[0].name} (${(selectedFiles[0].size / (1024 * 1024)).toFixed(1)} MB) uploaded successfully` })
        // Check for HEIC conversion
        const ext = selectedFiles[0].name.split('.').pop()?.toLowerCase()
        if (ext === 'heic' || ext === 'heif') {
          notify({ type: 'info', title: 'HEIC Conversion', message: `${selectedFiles[0].name} auto-converted to JPG for browser preview` })
        }
        setUploadStatus('success')
        if (onUploadComplete) onUploadComplete({ type: 'single', data })
      } else {
        selectedFiles.forEach(f => formData.append('files', f))
        const res = await fetch('/api/upload/batch', {
          method: 'POST',
          body: formData,
        })
        const data = await res.json()
        // Attach image_ids to file entries for server thumbnail fallback
        if (data.images) {
          setFiles(prev => prev.map((f, i) => {
            const img = data.images[i]
            return img?.image_id ? { ...f, imageId: img.image_id } : f
          }))
        }
        const heicCount = selectedFiles.filter(f => /\.heic$/i.test(f.name) || /\.heif$/i.test(f.name)).length
        notify({ type: 'success', title: 'Batch Upload Complete', message: `${data.total_uploaded || selectedFiles.length} files uploaded to session ${data.session_id?.slice(0, 8)}` })
        if (heicCount > 0) {
          notify({ type: 'info', title: 'HEIC Conversion', message: `${heicCount} HEIC file${heicCount > 1 ? 's' : ''} auto-converted to JPG` })
        }
        setUploadStatus('success')
        if (onUploadComplete) onUploadComplete({ type: 'batch', data })
      }

      setTimeout(() => setUploadStatus(null), 3000)

    } catch (error) {
      console.error('Upload failed:', error)
      notify({ type: 'warning', title: 'Upload Failed', message: error.message || 'Could not upload files. Please try again.' })
      setUploadStatus('error')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }

  const clearAll = () => {
    setFiles([])
    setUploadStatus(null)
  }

  return (
    <div className="space-y-3">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Upload Images Button — right-aligned, fixed width */}
      <div className="flex justify-end">
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleButtonClick}
        disabled={uploading}
        className="w-64 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-semibold rounded-lg flex items-center justify-center gap-2.5 transition-colors shadow-lg shadow-blue-600/20"
      >
        {uploading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Uploading...
          </>
        ) : (
          <>
            <UploadCloud className="w-5 h-5" />
            Upload Images
          </>
        )}
      </motion.button>
      </div>

      {/* File Previews — persist after upload, full width */}
      <AnimatePresence>
        {files.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-3"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Images className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-gray-300 font-medium">
                  {files.length} file{files.length > 1 ? 's' : ''} selected
                </span>
              </div>
              <button
                onClick={clearAll}
                className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear all
              </button>
            </div>

            {/* Preview Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {files.map((f) => (
                <FilePreviewCard key={f.id} entry={f} onRemove={removeFile} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Status Message */}
      <AnimatePresence>
        {uploadStatus === 'success' && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2 text-sm text-green-400 bg-green-900/20 border border-green-800/30 rounded-lg px-4 py-2"
          >
            <CheckCircle className="w-4 h-4" />
            Upload successful — starting analysis...
          </motion.div>
        )}
        {uploadStatus === 'error' && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2 text-sm text-red-400 bg-red-900/20 border border-red-800/30 rounded-lg px-4 py-2"
          >
            <AlertTriangle className="w-4 h-4" />
            Upload failed — please try again.
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
