import { useCallback, useEffect, useState } from 'react'

export interface MatchingWardrobeItem {
  id: string
  name: string
  image_url: string
}

export interface WishlistItem {
  id: string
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

const WISHLIST_STORAGE_KEY = 'dressai_shopping_wishlist_v1'
const WISHLIST_EVENT = 'dressai:wishlist-updated'

function readWishlist(): WishlistItem[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeWishlist(items: WishlistItem[]) {
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items))
    window.dispatchEvent(new CustomEvent(WISHLIST_EVENT))
  } catch {
    // ignore storage quota errors
  }
}

export function makeWishlistId(title: string, slot: string): string {
  return `${slot.toLowerCase()}::${title.trim().toLowerCase()}`
}

export function useWishlist() {
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => readWishlist())

  useEffect(() => {
    const sync = () => setWishlist(readWishlist())
    window.addEventListener(WISHLIST_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(WISHLIST_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const isInWishlist = useCallback(
    (title: string, slot: string) => {
      const id = makeWishlistId(title, slot)
      return wishlist.some((w) => w.id === id)
    },
    [wishlist]
  )

  const toggleWishlist = useCallback(
    (item: Omit<WishlistItem, 'id' | 'addedAt'>) => {
      const id = makeWishlistId(item.title, item.slot)
      const current = readWishlist()
      const exists = current.some((w) => w.id === id)
      const next = exists
        ? current.filter((w) => w.id !== id)
        : [{ ...item, id, addedAt: new Date().toISOString() }, ...current]
      setWishlist(next)
      writeWishlist(next)
      return !exists
    },
    []
  )

  const removeFromWishlist = useCallback((id: string) => {
    const next = readWishlist().filter((w) => w.id !== id)
    setWishlist(next)
    writeWishlist(next)
  }, [])

  return {
    wishlist,
    isInWishlist,
    toggleWishlist,
    removeFromWishlist,
  }
}
