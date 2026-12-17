/**
 * Lightweight SWR-style client-side query cache with in-flight deduplication and TTL.
 * Prevents redundant refetches of wardrobe items, favorite outfits, and profile data
 * when switching between Wardrobe <-> CreateOutfit <-> Calendar <-> Profile tabs.
 */

interface CacheEntry<T> {
  data: T
  updatedAt: number
  ttlMs: number
}

const cacheStore = new Map<string, CacheEntry<any>>()
const inFlightStore = new Map<string, Promise<any>>()

export function getCachedQuery<T>(key: string): T | null {
  const entry = cacheStore.get(key)
  if (!entry) return null
  if (Date.now() - entry.updatedAt > entry.ttlMs) {
    return null
  }
  return entry.data as T
}

export function setCachedQuery<T>(key: string, data: T, ttlMs: number = 60_000): void {
  cacheStore.set(key, {
    data,
    updatedAt: Date.now(),
    ttlMs,
  })
}

export async function fetchWithQueryCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs: number = 60_000,
  forceRefresh: boolean = false
): Promise<T> {
  if (!forceRefresh) {
    const cached = getCachedQuery<T>(key)
    if (cached !== null) {
      return cached
    }
  }

  const existing = inFlightStore.get(key)
  if (existing && !forceRefresh) {
    return existing as Promise<T>
  }

  const promise = fetcher()
    .then((result) => {
      setCachedQuery(key, result, ttlMs)
      return result
    })
    .finally(() => {
      inFlightStore.delete(key)
    })

  inFlightStore.set(key, promise)
  return promise
}

export function invalidateQueryCache(prefix?: string): void {
  if (!prefix) {
    cacheStore.clear()
    inFlightStore.clear()
    return
  }
  for (const key of Array.from(cacheStore.keys())) {
    if (key.startsWith(prefix)) {
      cacheStore.delete(key)
    }
  }
}
