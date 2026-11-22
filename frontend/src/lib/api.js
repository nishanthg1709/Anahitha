/**
 * Centralized API Configuration for ANAHITHA Frontend.
 *
 * Resolves the backend API base URL from the environment:
 * - Reads import.meta.env.VITE_API_BASE_URL if configured (e.g. in staging/production)
 * - Defaults safely to 'http://127.0.0.1:8000' for local development.
 */

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

// Normalize URL: strip any trailing slash
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')

/**
 * Constructs a fully qualified API URL.
 * @param {string} path - The endpoint path, e.g. '/api/chat' or 'api/chat'
 * @returns {string} The complete URL, e.g. 'http://127.0.0.1:8000/api/chat'
 */
export function getApiUrl(path) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}${cleanPath}`
}
