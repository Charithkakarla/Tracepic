import api from './client'

/**
 * Upload a single image for analysis.
 */
export async function uploadSingleImage(file) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post('/upload/single', formData)
  return data
}

/**
 * Upload multiple images for batch analysis.
 */
export async function uploadBatchImages(files) {
  const formData = new FormData()
  files.forEach(f => formData.append('files', f))
  const { data } = await api.post('/upload/batch', formData)
  return data
}
