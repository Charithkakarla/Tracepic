import api from './client'

/**
 * Get movement timeline for a batch session.
 */
export async function getMovementTimeline(sessionId) {
  const { data } = await api.get(`/movement/${sessionId}`)
  return data
}

/**
 * Get GeoJSON path for map visualization.
 */
export async function getMovementPath(sessionId) {
  const { data } = await api.get(`/movement/${sessionId}/path`)
  return data
}
