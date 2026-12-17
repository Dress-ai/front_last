import { API_URL } from '../config/api'
import { sanitizeHttpsUrl } from './urlSanitizer'

const INTERNAL_SERVICE_HOSTS = new Set([
  'wardrobe_service',
  'outfits_service',
  'users_service',
  'ai_service',
  'feed_service',
])

const INTERNAL_LOCAL_PORTS = new Set(['8010', '8011', '8012', '8013', '8014', '8015'])

/**
 * Normalizes any wardrobe/outfit/profile image URL so internal Docker hostnames
 * (e.g. http://wardrobe_service:8011/...) and direct microservice ports (localhost:8011)
 * are consistently rewritten through the API Gateway (`API_URL`) and sanitized against XSS.
 */
export function normalizeMediaUrl(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''

  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) {
    return trimmed
  }

  if (trimmed.startsWith('/')) {
    return `${API_URL}${trimmed}`
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed)
      const host = parsed.hostname.toLowerCase()
      const isInternalHost = INTERNAL_SERVICE_HOSTS.has(host)
      const isDirectLocalService =
        (host === 'localhost' || host === '127.0.0.1') && INTERNAL_LOCAL_PORTS.has(parsed.port)

      if (isInternalHost || isDirectLocalService) {
        return `${API_URL}${parsed.pathname}${parsed.search}`
      }
      const safe = sanitizeHttpsUrl(trimmed)
      return safe === '#' ? '' : safe
    } catch {
      return ''
    }
  }

  return `${API_URL}/${trimmed}`
}
