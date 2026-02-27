import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  User,
  ScanSearch,
  Loader2,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  AlertTriangle,
} from 'lucide-react'

/**
 * FaceClusterPanel - Displays detected face clusters from a session.
 *
 * Fetches /api/faces/{sessionId}, shows grouped face thumbnails
 * with person labels and appearance counts.
 *
 * Also shows per-image face detections from analysis signals.
 */
export default function FaceClusterPanel({ sessionId, allResults }) {
  const [clusters, setClusters] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [expandedCluster, setExpandedCluster] = useState(null)

  // Collect per-image face data from analysis signals (always available)
  const inlineFaces = (allResults || [])
    .map((r) => ({
      imageId: r.image_id,
      filename: r.filename,
      faces: r.signals?.faces?.faces || [],
      count: r.signals?.faces?.count || 0,
    }))
    .filter((r) => r.count > 0)

  const totalInlineFaces = inlineFaces.reduce((s, r) => s + r.count, 0)

  // Fetch session-level clusters for batch (multi-image) sessions
  useEffect(() => {
    if (!sessionId || (allResults || []).length < 2) {
      setClusters(null)
      return
    }

    let cancelled = false
    const fetchClusters = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/faces/${sessionId}`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        if (!cancelled) setClusters(data)
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchClusters()
    return () => { cancelled = true }
  }, [sessionId, allResults?.length])

  // Nothing to show
  if (totalInlineFaces === 0 && !clusters && !loading) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/80 border border-gray-800 rounded-xl p-4"
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <Users className="w-4 h-4 text-violet-400" />
        <h3 className="text-sm font-semibold text-white">
          Face Detection & Clustering
        </h3>
        {totalInlineFaces > 0 && (
          <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-violet-900/50 text-violet-300 border border-violet-800/50">
            {totalInlineFaces} face{totalInlineFaces !== 1 ? 's' : ''} detected
          </span>
        )}
      </div>

      {/* ── Per-image face detections (from analysis signals) ── */}
      {totalInlineFaces > 0 && !clusters && (
        <div className="space-y-3 mb-3">
          {inlineFaces.map((item) => (
            <div key={item.imageId} className="space-y-1.5">
              <p className="text-[11px] text-gray-400 truncate flex items-center gap-1">
                <ImageIcon className="w-3 h-3" />
                {item.filename}
                <span className="text-violet-400 ml-1">({item.count})</span>
              </p>
              <div className="flex gap-2 flex-wrap">
                {item.faces.map((face, fi) => (
                  <FaceThumbnail key={fi} face={face} index={fi} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Session-level cluster results ── */}
      {loading && (
        <div className="flex items-center gap-2 py-4 justify-center text-gray-400 text-xs">
          <Loader2 className="w-4 h-4 animate-spin" />
          Clustering faces across images...
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 py-2 text-amber-400 text-xs">
          <AlertTriangle className="w-3.5 h-3.5" />
          Could not load face clusters
        </div>
      )}

      {clusters && clusters.total_clusters > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] text-gray-500 mb-2">
            {clusters.total_faces} faces across {(allResults || []).length} images →{' '}
            <span className="text-violet-400 font-medium">
              {clusters.total_clusters} unique person{clusters.total_clusters !== 1 ? 's' : ''}
            </span>
          </p>

          {clusters.clusters.map((cluster) => (
            <ClusterCard
              key={cluster.cluster_id}
              cluster={cluster}
              isExpanded={expandedCluster === cluster.cluster_id}
              onToggle={() =>
                setExpandedCluster(
                  expandedCluster === cluster.cluster_id ? null : cluster.cluster_id
                )
              }
            />
          ))}
        </div>
      )}

      {clusters && clusters.total_clusters === 0 && (
        <p className="text-xs text-gray-500 py-2">No faces detected across session images.</p>
      )}
    </motion.div>
  )
}


/* ────────────────────────────────────────────── */
/*  Sub-components                                */
/* ────────────────────────────────────────────── */

function FaceThumbnail({ face, index }) {
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: index * 0.05 }}
      className="relative group"
    >
      <img
        src={`data:image/jpeg;base64,${face.thumbnail}`}
        alt={`Face ${index + 1}`}
        className="w-12 h-12 rounded-lg object-cover border border-gray-700 group-hover:border-violet-500 transition-colors"
      />
      <span className="absolute -bottom-1 -right-1 text-[8px] bg-gray-800 text-gray-400 rounded px-1 border border-gray-700">
        #{index + 1}
      </span>
    </motion.div>
  )
}


function ClusterCard({ cluster, isExpanded, onToggle }) {
  // Border color based on cluster_id for visual distinction
  const colors = [
    'border-violet-600 bg-violet-950/30',
    'border-cyan-600 bg-cyan-950/30',
    'border-amber-600 bg-amber-950/30',
    'border-emerald-600 bg-emerald-950/30',
    'border-rose-600 bg-rose-950/30',
    'border-blue-600 bg-blue-950/30',
  ]
  const colorClass = colors[cluster.cluster_id % colors.length]

  return (
    <div className={`border rounded-lg overflow-hidden ${colorClass}`}>
      {/* Cluster header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 p-2.5 hover:bg-white/5 transition-colors"
      >
        {/* Show first face as avatar */}
        {cluster.appearances?.[0]?.thumbnail ? (
          <img
            src={`data:image/jpeg;base64,${cluster.appearances[0].thumbnail}`}
            alt={cluster.label}
            className="w-8 h-8 rounded-full object-cover border border-gray-700"
          />
        ) : (
          <User className="w-8 h-8 p-1.5 rounded-full bg-gray-800 text-gray-400" />
        )}

        <div className="flex-1 text-left">
          <p className="text-xs font-semibold text-white">{cluster.label}</p>
          <p className="text-[10px] text-gray-400">
            {cluster.face_count} appearance{cluster.face_count !== 1 ? 's' : ''} in{' '}
            {cluster.image_count} image{cluster.image_count !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Mini face strip */}
        <div className="flex -space-x-2 mr-2">
          {cluster.appearances.slice(0, 4).map((app, i) => (
            <img
              key={i}
              src={`data:image/jpeg;base64,${app.thumbnail}`}
              alt=""
              className="w-6 h-6 rounded-full object-cover border-2 border-gray-900"
            />
          ))}
          {cluster.appearances.length > 4 && (
            <span className="w-6 h-6 rounded-full bg-gray-800 border-2 border-gray-900 flex items-center justify-center text-[8px] text-gray-400">
              +{cluster.appearances.length - 4}
            </span>
          )}
        </div>

        {isExpanded ? (
          <ChevronUp className="w-3.5 h-3.5 text-gray-500" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
        )}
      </button>

      {/* Expanded: all appearances */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 pt-1 grid grid-cols-4 gap-2">
              {cluster.appearances.map((app, i) => (
                <div key={i} className="text-center space-y-1">
                  <img
                    src={`data:image/jpeg;base64,${app.thumbnail}`}
                    alt={`${cluster.label} - ${i + 1}`}
                    className="w-full aspect-square rounded-lg object-cover border border-gray-700"
                  />
                  <p className="text-[9px] text-gray-500 truncate">{app.filename}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
