/**
 * Utility formatters for the frontend.
 */

/**
 * Format a confidence score as a percentage string.
 */
export function formatConfidence(score) {
  if (score === null || score === undefined) return 'N/A'
  return `${Math.round(score * 100)}%`
}

/**
 * Format coordinates to a display string.
 */
export function formatCoordinates(lat, lon) {
  if (lat === null || lon === null) return 'Unknown'
  return `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`
}

/**
 * Format file size in human-readable form.
 */
export function formatFileSize(mb) {
  if (mb < 1) return `${Math.round(mb * 1024)} KB`
  return `${mb.toFixed(1)} MB`
}

/**
 * Format a datetime string for display.
 */
export function formatDateTime(isoStr) {
  if (!isoStr) return 'Unknown'
  try {
    return new Date(isoStr).toLocaleString()
  } catch {
    return isoStr
  }
}
