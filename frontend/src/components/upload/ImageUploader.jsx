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
} from 'lucide-react'

/** Check if a file is a renderable image */
function isImageFile(file) {
  return file.type.startsWith('image/')
}

/** Generate a preview URL or a placeholder for non-image files */
function createPreview(file) {
  if (isImageFile(file)) {
    return { url: URL.createObjectURL(file), isImage: true }
  }
  return { url: null, isImage: false }
}

/**
 * ImageUploader - Upload button with persistent file previews
 * 
 * Shows thumbnails for images & icons for documents.
 * Previews persist after upload/analysis.
 */
export default function ImageUploader({ onUploadComplete }) {
  const fileInputRef = useRef(null)
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState(null)

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      files.forEach(f => { if (f.preview.url) URL.revokeObjectURL(f.preview.url) })
    }
  }, [])

  const handleButtonClick = () => {
    if (uploading) return
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e) => {
    const selectedFiles = Array.from(e.target.files || [])
    if (selectedFiles.length === 0) return

    // Build file entries with previews
    const newEntries = selectedFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      preview: createPreview(file),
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
        setUploadStatus('success')
        if (onUploadComplete) onUploadComplete({ type: 'single', data })
      } else {
        selectedFiles.forEach(f => formData.append('files', f))
        const res = await fetch('/api/upload/batch', {
          method: 'POST',
          body: formData,
        })
        const data = await res.json()
        setUploadStatus('success')
        if (onUploadComplete) onUploadComplete({ type: 'batch', data })
      }

      setTimeout(() => setUploadStatus(null), 3000)

    } catch (error) {
      console.error('Upload failed:', error)
      setUploadStatus('error')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const removeFile = (id) => {
    setFiles(prev => {
      const removed = prev.find(f => f.id === id)
      if (removed?.preview.url) URL.revokeObjectURL(removed.preview.url)
      return prev.filter(f => f.id !== id)
    })
  }

  const clearAll = () => {
    files.forEach(f => { if (f.preview.url) URL.revokeObjectURL(f.preview.url) })
    setFiles([])
    setUploadStatus(null)
  }

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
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

      {/* Upload Images Button */}
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleButtonClick}
        disabled={uploading}
        className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-semibold rounded-lg flex items-center justify-center gap-2.5 transition-colors shadow-lg shadow-blue-600/20"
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

      {/* File Previews — persist after upload */}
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
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  layout
                  className="relative group"
                >
                  <div className="relative overflow-hidden rounded-lg border border-gray-700 group-hover:border-blue-500/50 transition-colors bg-gray-800">
                    {f.preview.isImage ? (
                      <img
                        src={f.preview.url}
                        alt={f.file.name}
                        className="w-full h-24 object-cover"
                      />
                    ) : (
                      <div className="w-full h-24 flex flex-col items-center justify-center">
                        <FileText className="w-8 h-8 text-gray-500" />
                        <span className="text-[9px] text-gray-500 mt-1 uppercase">
                          {f.file.name.split('.').pop()}
                        </span>
                      </div>
                    )}
                  </div>
                  {/* Remove button */}
                  <button
                    onClick={() => removeFile(f.id)}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 hover:bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-lg"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                  {/* Filename */}
                  <p className="text-[10px] text-gray-400 truncate mt-1 px-0.5">{f.file.name}</p>
                  <p className="text-[9px] text-gray-600 px-0.5">{formatSize(f.file.size)}</p>
                </motion.div>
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
