/**
 * Strict URL sanitizers to prevent DOM XSS via javascript:, data:, or vbscript: URIs
 * when rendering external links or performing OAuth redirects.
 */

const ALLOWED_OAUTH_HOSTS = new Set([
  'accounts.google.com',
  'oauth.vk.com',
  'id.vk.com',
  'oauth.telegram.org',
])

export function sanitizeHttpsUrl(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '#'
  const trimmed = raw.trim()
  if (!trimmed) return '#'
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
  } catch {
    return '#'
  }
  return '#'
}

export function sanitizeOAuthUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null
  try {
    const parsed = new URL(raw.trim())
    if (parsed.protocol !== 'https:') return null
    if (!ALLOWED_OAUTH_HOSTS.has(parsed.hostname.toLowerCase())) return null
    return parsed.toString()
  } catch {
    return null
  }
}
