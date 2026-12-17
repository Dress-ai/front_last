import { useCallback, useEffect, useState } from 'react'
import { WARDROBE_ENDPOINTS, apiRequest } from '../config/api'

export interface MatchingWardrobeItem {
  id: string
  name: string
  image_url: string
}

export interface WishlistItem {
  id: string
  dedup_key?: string
  title: string
  slot: string
  color: string
  reason: string
  budget_label?: string
  matching_items?: MatchingWardrobeItem[]
  links: {
    wb: string
    ozon: string
    poizon: string
  }
  addedAt: string
}

const LEGACY_STORAGE_KEY = 'dressai_shopping_wishlist_v1'
const WISHLIST_EVENT = 'dressai:wishlist-updated'

// Shared module-level state so all mounted components stay in sync with 1 fetch
let memoryWishlist: WishlistItem[] = []
let hasFetchedFromServer = false
let fetchInFlight: Promise<void> | null = null

function readLegacyLocalWishlist(): WishlistItem[] {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function broadcastWishlist(items: WishlistItem[]) {
  memoryWishlist = items
  window.dispatchEvent(new CustomEvent(WISHLIST_EVENT))
}

export function makeWishlistId(title: string, slot: string): string {
  return `${(slot || 'покупка').trim().toLowerCase()}::${(title || '').trim().toLowerCase()}`
}

function normalizeServerItem(raw: any): WishlistItem {
  return {
    id: String(raw.id || makeWishlistId(raw.title || '', raw.slot || 'Покупка')),
    dedup_key: raw.dedup_key || makeWishlistId(raw.title || '', raw.slot || 'Покупка'),
    title: String(raw.title || ''),
    slot: String(raw.slot || 'Покупка'),
    color: String(raw.color || ''),
    reason: String(raw.reason || ''),
    budget_label: raw.budget_label || undefined,
    matching_items: Array.isArray(raw.matching_items) ? raw.matching_items : [],
    links: {
      wb: raw.links?.wb || '',
      ozon: raw.links?.ozon || '',
      poizon: raw.links?.poizon || '',
    },
    addedAt: raw.addedAt || raw.created_at || new Date().toISOString(),
  }
}

async function ensureWishlistLoaded(): Promise<void> {
  if (hasFetchedFromServer) return
  if (fetchInFlight) return fetchInFlight

  fetchInFlight = (async () => {
    try {
      // 1. One-time migration of legacy localStorage items to server DB
      const legacy = readLegacyLocalWishlist()
      if (legacy.length > 0) {
        const syncRes = await apiRequest(WARDROBE_ENDPOINTS.wishlistSync, {
          method: 'POST',
          body: JSON.stringify({ items: legacy }),
        })
        if (syncRes.ok) {
          const data = await syncRes.json().catch(() => ({}))
          const list = Array.isArray(data.results) ? data.results.map(normalizeServerItem) : []
          hasFetchedFromServer = true
          try {
            localStorage.removeItem(LEGACY_STORAGE_KEY)
          } catch {
            // ignore
          }
          broadcastWishlist(list)
          return
        }
      }

      // 2. Normal server load
      const res = await apiRequest(WARDROBE_ENDPOINTS.wishlist, { method: 'GET' })
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        const list = Array.isArray(data.results) ? data.results.map(normalizeServerItem) : []
        hasFetchedFromServer = true
        broadcastWishlist(list)
      }
    } catch {
      // If unauthenticated or offline, keep legacy fallback silently
      if (memoryWishlist.length === 0) {
        broadcastWishlist(readLegacyLocalWishlist())
      }
    } finally {
      fetchInFlight = null
    }
  })()

  return fetchInFlight
}

export function resetWishlistCache() {
  hasFetchedFromServer = false
  broadcastWishlist([])
}

export function useWishlist() {
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => memoryWishlist)

  useEffect(() => {
    const sync = () => setWishlist([...memoryWishlist])
    window.addEventListener(WISHLIST_EVENT, sync)
    ensureWishlistLoaded()
    return () => {
      window.removeEventListener(WISHLIST_EVENT, sync)
    }
  }, [])

  const isInWishlist = useCallback(
    (title: string, slot: string) => {
      const key = makeWishlistId(title, slot)
      return wishlist.some((w) => (w.dedup_key || makeWishlistId(w.title, w.slot)) === key)
    },
    [wishlist]
  )

  const toggleWishlist = useCallback(
    (item: Omit<WishlistItem, 'id' | 'addedAt'>) => {
      const key = makeWishlistId(item.title, item.slot)
      const exists = memoryWishlist.some((w) => (w.dedup_key || makeWishlistId(w.title, w.slot)) === key)

      // Optimistic update
      const optimistic: WishlistItem[] = exists
        ? memoryWishlist.filter((w) => (w.dedup_key || makeWishlistId(w.title, w.slot)) !== key)
        : [
            {
              ...item,
              id: key,
              dedup_key: key,
              addedAt: new Date().toISOString(),
            },
            ...memoryWishlist,
          ]
      broadcastWishlist(optimistic)

      // Persist to server DB
      apiRequest(WARDROBE_ENDPOINTS.wishlistToggle, {
        method: 'POST',
        body: JSON.stringify(item),
      })
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json().catch(() => ({}))
            if (Array.isArray(data.results)) {
              hasFetchedFromServer = true
              broadcastWishlist(data.results.map(normalizeServerItem))
            }
          }
        })
        .catch(() => {
          // keep optimistic state on transient error
        })

      return !exists
    },
    []
  )

  const removeFromWishlist = useCallback((id: string) => {
    const target = memoryWishlist.find((w) => w.id === id || w.dedup_key === id)
    const next = memoryWishlist.filter((w) => w.id !== id && w.dedup_key !== id)
    broadcastWishlist(next)

    if (target?.id && /^[0-9a-f-]{36}$/i.test(target.id)) {
      apiRequest(WARDROBE_ENDPOINTS.wishlistDetail(target.id), { method: 'DELETE' }).catch(() => {
        // ignore
      })
    } else if (target) {
      apiRequest(WARDROBE_ENDPOINTS.wishlistToggle, {
        method: 'POST',
        body: JSON.stringify({ title: target.title, slot: target.slot }),
      }).catch(() => {
        // ignore
      })
    }
  }, [])

  return { wishlist, isInWishlist, toggleWishlist, removeFromWishlist }
}
