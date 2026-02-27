import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Globe,
  Search,
  Download,
  MapPin,
  Camera,
  Loader2,
  AlertTriangle,
  ImagePlus,
  Clock,
  CheckCircle2,
  ExternalLink,
  Compass,
} from 'lucide-react'
import api from '../api/client'

/**
 * Scraper - Public Image Scraping Page
 *
 * Searches Wikimedia Commons for geotagged images by query, location, radius.
 * No API key required. Can download and ingest images into the analysis pipeline.
 */
export default function Scraper() {
  const [query, setQuery] = useState('')
  const [lat, setLat] = useState('')
  const [lon, setLon] = useState('')
  const [radius, setRadius] = useState('10')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [maxResults, setMaxResults] = useState('20')

  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [scraping, setScraping] = useState(false)
  const [error, setError] = useState(null)
  const [scrapeResult, setScrapeResult] = useState(null)

  const handleSearch = async () => {
    if (!query.trim()) return
    setSearching(true)
    setError(null)
    setResults([])
    setScrapeResult(null)

    try {
      const params = { query: query.trim(), max_results: parseInt(maxResults) || 20 }
      if (lat) params.lat = parseFloat(lat)
      if (lon) params.lon = parseFloat(lon)
      if (radius) params.radius_km = parseFloat(radius)
      if (dateFrom) params.date_from = dateFrom
      if (dateTo) params.date_to = dateTo

      const res = await api.get('/scraper/search', { params })
      setResults(res.data.results || [])
      if (res.data.results?.length === 0) {
        setError('No geotagged images found for this query. Try different terms or a wider radius.')
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Search failed.')
    } finally {
      setSearching(false)
    }
  }

  const handleScrapeAndIngest = async () => {
    if (!query.trim()) return
    setScraping(true)
    setError(null)
    setScrapeResult(null)

    try {
      const body = { query: query.trim(), max_results: parseInt(maxResults) || 10 }
      if (lat) body.lat = parseFloat(lat)
      if (lon) body.lon = parseFloat(lon)
      if (radius) body.radius_km = parseFloat(radius)
      if (dateFrom) body.date_from = dateFrom
      if (dateTo) body.date_to = dateTo

      const res = await api.post('/scraper/scrape', body)
      setScrapeResult(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Scrape & ingest failed.')
    } finally {
      setScraping(false)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto px-2">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <Globe className="w-6 h-6 text-purple-400" />
          <div>
            <h1 className="text-2xl font-bold text-white">Image Scraper</h1>
            <p className="text-gray-400 text-sm mt-1">
              Search and scrape geotagged images from Wikimedia Commons (no API key needed)
            </p>
          </div>
        </div>
      </motion.div>

      {/* Search Form */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4"
      >
        {/* Query */}
        <div>
          <label className="text-gray-400 text-sm font-medium mb-1.5 block">Search Query *</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="e.g. Eiffel Tower, Tokyo streets, mountain trail..."
              className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>
        </div>

        {/* Location Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="text-gray-500 text-xs mb-1 block">Latitude</label>
            <input
              type="text"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="48.8566"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs mb-1 block">Longitude</label>
            <input
              type="text"
              value={lon}
              onChange={(e) => setLon(e.target.value)}
              placeholder="2.3522"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs mb-1 block">Radius (km)</label>
            <input
              type="text"
              value={radius}
              onChange={(e) => setRadius(e.target.value)}
              placeholder="10"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs mb-1 block">Max Results</label>
            <input
              type="text"
              value={maxResults}
              onChange={(e) => setMaxResults(e.target.value)}
              placeholder="20"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-gray-500 text-xs mb-1 block">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs mb-1 block">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={handleSearch}
            disabled={searching || !query.trim()}
            className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {searching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            Search
          </button>
          <button
            onClick={handleScrapeAndIngest}
            disabled={scraping || !query.trim()}
            className="flex items-center gap-2 px-5 py-2.5 bg-green-600 hover:bg-green-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {scraping ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            Scrape & Ingest
          </button>
        </div>
      </motion.div>

      {/* Error */}
      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-red-900/30 border border-red-800 rounded-xl p-4 flex items-center gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <p className="text-red-300 text-sm">{error}</p>
        </motion.div>
      )}

      {/* Scrape Result */}
      <AnimatePresence>
        {scrapeResult && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-green-900/20 border border-green-700/40 rounded-xl p-5"
          >
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-5 h-5 text-green-400" />
              <h3 className="text-green-300 font-semibold text-sm">Scrape & Ingest Complete</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="bg-gray-800/40 rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">Session ID</p>
                <p className="text-white font-mono text-xs mt-1 truncate">
                  {scrapeResult.session_id}
                </p>
              </div>
              <div className="bg-gray-800/40 rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">Downloaded</p>
                <p className="text-white font-bold text-lg">{scrapeResult.downloaded || 0}</p>
              </div>
              <div className="bg-gray-800/40 rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">With GPS</p>
                <p className="text-green-400 font-bold text-lg">{scrapeResult.geotagged || 0}</p>
              </div>
              <div className="bg-gray-800/40 rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">Failures</p>
                <p className="text-red-400 font-bold text-lg">{scrapeResult.failures || 0}</p>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-3">
              Images have been saved and ingested. Go to the Dashboard to analyze them,
              or generate a Report using session ID: <span className="text-purple-400 font-mono">{scrapeResult.session_id}</span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Results Grid */}
      <AnimatePresence>
        {results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            <h2 className="text-white font-semibold text-sm flex items-center gap-2">
              <ImagePlus className="w-4 h-4 text-purple-400" />
              Search Results ({results.length} images)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {results.map((img, idx) => (
                <motion.div
                  key={img.id || idx}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.03 }}
                  className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden group"
                >
                  {/* Thumbnail */}
                  {img.url_thumb || img.url_medium ? (
                    <div className="aspect-video bg-gray-800 overflow-hidden">
                      <img
                        src={img.url_thumb || img.url_medium}
                        alt={img.title || 'Wikimedia image'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-gray-800 flex items-center justify-center">
                      <Camera className="w-8 h-8 text-gray-700" />
                    </div>
                  )}

                  <div className="p-3 space-y-2">
                    <p className="text-white text-sm font-medium truncate">
                      {img.title || 'Untitled'}
                    </p>

                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      {img.latitude && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-green-500" />
                          {img.latitude?.toFixed(4)},{' '}
                          {img.longitude?.toFixed(4)}
                        </span>
                      )}
                      {img.date_taken && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {img.date_taken}
                        </span>
                      )}
                    </div>

                    {img.artist && (
                      <p className="text-xs text-gray-600 truncate">
                        by {img.artist}
                      </p>
                    )}

                    {img.license && (
                      <p className="text-xs text-gray-700">
                        {img.license}
                      </p>
                    )}

                    {img.wiki_url && (
                      <a
                        href={img.wiki_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300"
                      >
                        <ExternalLink className="w-3 h-3" />
                        View on Wikimedia
                      </a>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Searching state */}
      {searching && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-3" />
          <p className="text-gray-400 text-sm">Searching Wikimedia Commons for geotagged images...</p>
        </div>
      )}
    </div>
  )
}
