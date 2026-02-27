import api from './client'

/**
 * Run analysis on an uploaded image.
 * @param {string} imageId - The image UUID
 * @param {boolean} explain - Whether to include explanation chain
 */
export async function analyzeImage(imageId, explain = true) {
  const { data } = await api.post(`/analyze/${imageId}?explain=${explain}`)
  return data
}

/**
 * Get analysis status for an image.
 */
export async function getAnalysisStatus(imageId) {
  const { data } = await api.get(`/analyze/${imageId}/status`)
  return data
}
