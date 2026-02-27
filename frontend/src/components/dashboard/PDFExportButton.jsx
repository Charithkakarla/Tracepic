import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'

/**
 * PDFExportButton – triggers backend PDF generation and downloads the file.
 */
export default function PDFExportButton({ sessionId }) {
  const [loading, setLoading] = useState(false)

  const handleDownload = async () => {
    if (!sessionId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/report/${sessionId}/export/pdf`)
      if (!res.ok) throw new Error('PDF generation failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `geotrace-report-${sessionId.slice(0, 8)}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleDownload}
      disabled={!sessionId || loading}
      className="flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-medium rounded-lg transition-colors"
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Download className="w-4 h-4" />
      )}
      Download Intelligence Report (PDF)
    </button>
  )
}
