import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Globe, MapPin, Route, Crosshair, Clock, Navigation, Layers } from 'lucide-react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
  LayersControl,
} from 'react-leaflet'
import L from 'leaflet'

/**
 * Custom numbered marker icon factory.
 * Creates colored circle markers with index numbers.
 */
function createMarkerIcon(index, color = '#3b82f6', isFirst = false, isLast = false) {
  const bg = isFirst ? '#22c55e' : isLast ? '#ef4444' : color
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background:${bg};
      width:30px;height:30px;
      border-radius:50%;
      border:3px solid white;
      display:flex;align-items:center;justify-content:center;
      color:white;font-size:12px;font-weight:700;
      box-shadow:0 2px 10px rgba(0,0,0,0.5);
    ">${index + 1}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -18],
  })
}

/** Single-point marker icon (blue pulsing) */
const singleIcon = L.divIcon({
  className: 'custom-marker',
  html: `<div style="
    background:#3b82f6;
    width:18px;height:18px;
    border-radius:50%;
    border:3px solid white;
    box-shadow:0 0 0 8px rgba(59,130,246,0.25),0 2px 10px rgba(0,0,0,0.5);
  "></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  popupAnchor: [0, -14],
})

/**
 * Auto-fit component — adjusts map bounds when data changes.
 */
function FitBounds({ bounds }) {
  const map = useMap()
  useEffect(() => {
    if (bounds && bounds.length > 0) {
      if (bounds.length === 1) {
        map.setView(bounds[0], 14, { animate: true })
      } else {
        map.fitBounds(bounds, { padding: [50, 50], animate: true, maxZoom: 15 })
      }
    }
  }, [map, bounds])
  return null
}

/**
 * MapView - Interactive Leaflet.js map with movement path visualization
 *
 * ALWAYS renders the map (world view when no data).
 * After upload shows movement + markers + timestamps.
 */
export default function MapView({ location = null, waypoints = [] }) {
  const lat = location?.coordinates?.latitude || 0
  const lon = location?.coordinates?.longitude || 0
  const hasLocation = location && lat !== 0 && lon !== 0
  const hasWaypoints = waypoints.length > 0

  // Build polyline path from waypoints
  const pathPositions = useMemo(() => {
    return waypoints
      .filter(wp => wp.latitude && wp.longitude)
      .map(wp => [wp.latitude, wp.longitude])
  }, [waypoints])

  // Collect all bounds points (waypoints + single location)
  const bounds = useMemo(() => {
    const pts = []
    if (hasWaypoints) {
      waypoints.forEach(wp => {
        if (wp.latitude && wp.longitude) pts.push([wp.latitude, wp.longitude])
      })
    } else if (hasLocation) {
      pts.push([lat, lon])
    }
    return pts
  }, [waypoints, hasWaypoints, hasLocation, lat, lon])

  // Center: first data point, or world center
  const center = bounds.length > 0 ? bounds[0] : [20, 0]
  const defaultZoom = bounds.length > 0 ? 13 : 2

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden"
    >
      {/* Map Header */}
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">Location Map</h3>
          {hasWaypoints && (
            <span className="flex items-center gap-1 ml-2 text-xs text-purple-400 bg-purple-900/20 border border-purple-800/30 px-2 py-0.5 rounded-full">
              <Route className="w-3 h-3" />
              {waypoints.length} point{waypoints.length > 1 ? 's' : ''}
            </span>
          )}
          {!hasLocation && !hasWaypoints && (
            <span className="ml-2 text-xs text-gray-500">
              Upload an image to plot its location
            </span>
          )}
        </div>
        {hasLocation && (
          <span className="flex items-center gap-1 text-xs text-gray-400 font-mono">
            <Crosshair className="w-3 h-3" />
            {lat.toFixed(4)}, {lon.toFixed(4)}
          </span>
        )}
      </div>

      {/* Leaflet Map — ALWAYS rendered */}
      <div className="relative" style={{ height: '500px' }}>
        <MapContainer
          center={center}
          zoom={defaultZoom}
          className="h-full w-full"
          scrollWheelZoom={true}
          zoomControl={true}
          style={{ background: '#0a1628', height: '100%', width: '100%' }}
        >
          {/* Layer Control — Satellite (default) + Street + Dark */}
          <LayersControl position="topright">
            <LayersControl.BaseLayer checked name="Satellite">
              <TileLayer
                attribution='&copy; Esri, Maxar, Earthstar Geographics'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                maxZoom={19}
              />
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Street">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={19}
              />
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Terrain">
              <TileLayer
                attribution='&copy; Esri'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
                maxZoom={19}
              />
            </LayersControl.BaseLayer>
            <LayersControl.Overlay checked name="Labels">
              <TileLayer
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                maxZoom={19}
                pane="shadowPane"
              />
            </LayersControl.Overlay>
          </LayersControl>

          {/* Auto fit bounds when data available */}
          {bounds.length > 0 && <FitBounds bounds={bounds} />}

          {/* Movement polyline — bright line connecting waypoints */}
          {pathPositions.length >= 2 && (
            <Polyline
              positions={pathPositions}
              pathOptions={{
                color: '#facc15',
                weight: 4,
                opacity: 0.9,
                dashArray: '12, 8',
                lineCap: 'round',
              }}
            />
          )}

          {/* Waypoint markers — numbered, green=start, red=end */}
          {hasWaypoints && waypoints
            .filter(wp => wp.latitude && wp.longitude)
            .map((wp, idx, arr) => (
              <Marker
                key={wp.image_id || idx}
                position={[wp.latitude, wp.longitude]}
                icon={createMarkerIcon(idx, '#3b82f6', idx === 0, idx === arr.length - 1)}
              >
                <Popup>
                  <div style={{ minWidth: 220, color: '#222', lineHeight: 1.5 }}>
                    <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 6, borderBottom: '1px solid #ddd', paddingBottom: 4 }}>
                      📌 Stop #{idx + 1} {idx === 0 ? '(Start)' : idx === arr.length - 1 ? '(End)' : ''}
                    </p>
                    <p style={{ fontSize: 12, fontWeight: 600, color: '#333' }}>
                      {wp.location_name || wp.filename}
                    </p>
                    {wp.timestamp && (
                      <p style={{ fontSize: 12, color: '#555', marginTop: 4 }}>
                        🕐 <strong>Time:</strong> {wp.timestamp}
                      </p>
                    )}
                    <p style={{ fontSize: 11, color: '#666', marginTop: 4 }}>
                      📍 <strong>Lat:</strong> {wp.latitude.toFixed(6)}, <strong>Lon:</strong> {wp.longitude.toFixed(6)}
                    </p>
                    {wp.confidence > 0 && (
                      <p style={{ fontSize: 11, color: '#666', marginTop: 3 }}>
                        🎯 <strong>Confidence:</strong> {(wp.confidence * 100).toFixed(0)}%
                      </p>
                    )}
                    {wp.filename && (
                      <p style={{ fontSize: 10, color: '#999', marginTop: 4, fontStyle: 'italic' }}>
                        File: {wp.filename}
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))
          }

          {/* Single location marker (when no multiple waypoints) */}
          {!hasWaypoints && hasLocation && (
            <Marker position={[lat, lon]} icon={singleIcon}>
              <Popup>
                <div style={{ minWidth: 200, color: '#222', lineHeight: 1.5 }}>
                  <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 6, borderBottom: '1px solid #ddd', paddingBottom: 4 }}>
                    📌 Detected Location
                  </p>
                  <p style={{ fontSize: 12, fontWeight: 600, color: '#333' }}>
                    {location.address || 'Unknown Address'}
                  </p>
                  {location.city && (
                    <p style={{ fontSize: 12, color: '#555', marginTop: 4 }}>
                      🏙️ {[location.city, location.state, location.country].filter(Boolean).join(', ')}
                    </p>
                  )}
                  <p style={{ fontSize: 11, color: '#666', marginTop: 4 }}>
                    📍 <strong>Lat:</strong> {lat.toFixed(6)}, <strong>Lon:</strong> {lon.toFixed(6)}
                  </p>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>



        {/* Location info overlay */}
        {hasLocation && !hasWaypoints && (
          <div className="absolute bottom-4 left-4 right-4 bg-gray-900/90 backdrop-blur-sm border border-gray-700 rounded-lg p-3 pointer-events-none" style={{ zIndex: 1000 }}>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
              <p className="text-sm text-gray-200 truncate">
                {location.address || `${lat}, ${lon}`}
              </p>
            </div>
            {location.city && (
              <p className="text-xs text-gray-400 ml-6 mt-0.5">
                {[location.city, location.state, location.country].filter(Boolean).join(', ')}
              </p>
            )}
          </div>
        )}

        {/* Movement summary overlay */}
        {hasWaypoints && pathPositions.length >= 2 && (
          <div className="absolute bottom-4 left-4 right-4 bg-gray-900/90 backdrop-blur-sm border border-gray-700 rounded-lg p-3 pointer-events-none" style={{ zIndex: 1000 }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Route className="w-4 h-4 text-purple-400 shrink-0" />
                <p className="text-sm text-gray-200">
                  Movement path — {pathPositions.length} locations tracked
                </p>
              </div>
              <p className="text-xs text-gray-400">
                <span className="text-green-400 font-bold">●</span> Start → 
                <span className="text-red-400 font-bold ml-1">●</span> End
              </p>
            </div>
          </div>
        )}

        {/* Single waypoint overlay (no movement line) */}
        {hasWaypoints && pathPositions.length === 1 && (
          <div className="absolute bottom-4 left-4 right-4 bg-gray-900/90 backdrop-blur-sm border border-gray-700 rounded-lg p-3 pointer-events-none" style={{ zIndex: 1000 }}>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-green-400 shrink-0" />
              <p className="text-sm text-gray-200 truncate">
                {waypoints[0].location_name || 'Location detected'}
              </p>
              {waypoints[0].timestamp && (
                <span className="ml-auto flex items-center gap-1 text-xs text-gray-400">
                  <Clock className="w-3 h-3" />
                  {waypoints[0].timestamp}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
