import axios from 'axios'

/**
 * API client configured for the GeoTrace backend.
 * Vite proxy handles CORS during development.
 */
const api = axios.create({
  baseURL: '/api',
  timeout: 60000,
  headers: {
    'Accept': 'application/json',
  },
})

export default api
