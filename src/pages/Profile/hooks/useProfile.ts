import { useState, useEffect, useCallback } from 'react'
import {
  USER_ENDPOINTS,
  OUTFIT_ENDPOINTS,
  WARDROBE_ENDPOINTS,
  apiRequest,
  API_URL
} from '../../../config/api'
import type { UserData } from '../../../types/profile'
import type { SnackbarState } from '../../../types/common'
import { compressImage } from '../../../utils/imageCompression'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'
import { fetchWithQueryCache } from '../../../utils/queryCache'

interface UseProfileProps {
  user: any
  isAuthenticated: boolean
  refreshUser?: () => Promise<void>
  logout: () => Promise<void>
}

export function useProfile({ user, isAuthenticated, refreshUser, logout }: UseProfileProps) {
  const [profileData, setProfileData] = useState<UserData>({
    name: '',
    email: '',
    avatar: '',
    clothingSize: 'M',
    shoeSize: 40,
    height: 170,
    religion: '',
    region: '',
    styles: []
  })

  const [loading, setLoading] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [avatarJustUploaded, setAvatarJustUploaded] = useState(false)
  const [avatarUpdateKey, setAvatarUpdateKey] = useState(0)

  // Modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isPreferencesModalOpen, setIsPreferencesModalOpen] = useState(false)

  // Favorite outfits
  const [favoriteOutfits, setFavoriteOutfits] = useState<any[]>([])
  const [favoriteOutfitsLoading, setFavoriteOutfitsLoading] = useState(false)
  const [selectedOutfit, setSelectedOutfit] = useState<any | null>(null)

  // Snackbar
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: '',
    type: 'success'
  })

  // Load profile from server or cache
  const loadProfile = useCallback(async () => {
    if (!user?.id || !isAuthenticated) return

    try {
      const response = await apiRequest(`${USER_ENDPOINTS.profileList}?user=${user.id}`, {
        method: 'GET'
      })

      if (response.ok) {
        const data = await response.json()
        const userProfile = data.results?.[0] || data[0]

        if (userProfile) {
          let avatarUrl = ''
          if (userProfile.avatar) {
            avatarUrl = userProfile.avatar.startsWith('http')
              ? userProfile.avatar
              : userProfile.avatar.startsWith('/')
                ? `${API_URL}${userProfile.avatar}`
                : `${API_URL}/media/${userProfile.avatar}`
          }

          const loadedData: UserData = {
            name: user.username || user.email?.split('@')[0] || '',
            email: user.email || '',
            avatar: avatarUrl,
            gender: (userProfile.gender === 'male' || userProfile.gender === 'female') ? userProfile.gender : '',
            clothingSize: userProfile.size_preferences?.clothing || 'M',
            shoeSize: userProfile.size_preferences?.shoe ?? 40,
            height: userProfile.size_preferences?.height ?? 170,
            religion: userProfile.religion || '',
            region: userProfile.bio || '',
            customBadge: userProfile.custom_badge || '',
            styles: Array.isArray(userProfile.style_preferences)
              ? userProfile.style_preferences
              : Array.isArray(userProfile.style_preferences?.styles)
                ? userProfile.style_preferences.styles
                : []
          }

          setProfileData(loadedData)
        }
      }
    } catch (e) {
      console.error('Error loading profile:', e)
    }
  }, [user?.id, user?.username, user?.email, isAuthenticated])

  // Initial load
  useEffect(() => {
    if (user?.id && isAuthenticated) {
      loadProfile()
    }
  }, [user?.id, isAuthenticated, loadProfile])

  // Save profile info & avatar
  const saveProfile = async (
    updatedData: UserData,
    avatarFile: Blob | null,
    shouldDeleteAvatar: boolean
  ) => {
    if (!user?.id) return
    setLoading(true)

    try {
      const profileListRes = await apiRequest(`${USER_ENDPOINTS.profileList}?user=${user.id}`, {
        method: 'GET'
      })
      const profileListData = await profileListRes.json().catch(() => ({}))
      let userProfile = profileListData.results?.[0] || (Array.isArray(profileListData) ? profileListData[0] : null)

      if (!userProfile?.id) {
        // Ensure profile exists via /api/users/me/ and retry once
        await apiRequest(USER_ENDPOINTS.detail('me'), { method: 'GET' }).catch(() => {})
        const retryRes = await apiRequest(`${USER_ENDPOINTS.profileList}?user=${user.id}`, {
          method: 'GET'
        })
        const retryData = await retryRes.json().catch(() => ({}))
        userProfile = retryData.results?.[0] || (Array.isArray(retryData) ? retryData[0] : null)
      }

      if (!userProfile?.id) {
        throw new Error('Профиль пользователя не найден')
      }

      if (shouldDeleteAvatar) {
        const delRes = await apiRequest(`${USER_ENDPOINTS.profileDetail(userProfile.id)}delete-avatar/`, {
          method: 'POST'
        })
        if (!delRes.ok) throw new Error('Не удалось удалить аватар')
        updatedData.avatar = ''
      }

      const patchPayload: Record<string, any> = {
        bio: updatedData.region,
        religion: updatedData.religion,
        custom_badge: (updatedData.customBadge || '').trim(),
        size_preferences: {
          clothing: updatedData.clothingSize,
          shoe: updatedData.shoeSize,
          height: updatedData.height
        }
      }
      if (updatedData.gender) {
        patchPayload.gender = updatedData.gender
      }

      const extractApiError = async (res: Response, fallback: string) => {
        try {
          const data = await res.json()
          if (typeof data?.detail === 'string') return data.detail
          if (typeof data?.error === 'string') return data.error
          const firstVal = Object.values(data || {})[0]
          if (Array.isArray(firstVal) && typeof firstVal[0] === 'string') return firstVal[0]
          if (typeof firstVal === 'string') return firstVal
        } catch {
          // ignore
        }
        return fallback
      }

      if (avatarFile) {
        const compressedAvatar = await compressImage(avatarFile, { maxDimension: 800, quality: 0.85 })
        const formData = new FormData()
        formData.append('avatar', compressedAvatar, 'avatar.jpg')
        formData.append('custom_badge', patchPayload.custom_badge)
        formData.append('size_preferences', JSON.stringify(patchPayload.size_preferences))
        formData.append('bio', patchPayload.bio)
        formData.append('religion', patchPayload.religion)
        if (patchPayload.gender) {
          formData.append('gender', patchPayload.gender)
        }

        const res = await apiRequest(USER_ENDPOINTS.profileDetail(userProfile.id), {
          method: 'PATCH',
          body: formData
        })

        if (!res.ok) throw new Error(await extractApiError(res, 'Не удалось сохранить профиль'))

        const updated = await res.json()
        if (updated.avatar) {
          updatedData.avatar = updated.avatar.startsWith('http')
            ? updated.avatar
            : `${API_URL}${updated.avatar}`
        }
        setAvatarJustUploaded(true)
        setAvatarUpdateKey((prev) => prev + 1)
      } else {
        const res = await apiRequest(USER_ENDPOINTS.profileDetail(userProfile.id), {
          method: 'PATCH',
          body: JSON.stringify(patchPayload),
          headers: { 'Content-Type': 'application/json' }
        })
        if (!res.ok) throw new Error(await extractApiError(res, 'Не удалось сохранить профиль'))
      }

      setProfileData(updatedData)
      setJustSaved(true)
      setIsEditModalOpen(false)
      setSnackbar({ open: true, message: 'Профиль успешно сохранен', type: 'success' })
      if (refreshUser) await refreshUser()
    } catch (e: any) {
      setSnackbar({
        open: true,
        message: e.message || 'Ошибка сохранения профиля',
        type: 'error'
      })
    } finally {
      setLoading(false)
    }
  }

  // Save styles preferences
  const savePreferences = async (selectedStyles: string[]) => {
    if (!user?.id) return
    setLoading(true)

    try {
      const profileListRes = await apiRequest(`${USER_ENDPOINTS.profileList}?user=${user.id}`, {
        method: 'GET'
      })
      const profileListData = await profileListRes.json()
      const userProfile = profileListData.results?.[0] || profileListData[0]

      if (userProfile?.id) {
        const patchRes = await apiRequest(USER_ENDPOINTS.profileDetail(userProfile.id), {
          method: 'PATCH',
          body: JSON.stringify({ style_preferences: selectedStyles }),
          headers: { 'Content-Type': 'application/json' }
        })
        if (!patchRes.ok) throw new Error('Не удалось сохранить предпочтения')
      }

      setProfileData((prev) => ({ ...prev, styles: selectedStyles }))
      setIsPreferencesModalOpen(false)
      setSnackbar({ open: true, message: 'Предпочтения сохранены', type: 'success' })
    } catch (e: any) {
      setSnackbar({ open: true, message: 'Ошибка сохранения предпочтений', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // Load favorite outfits enriched with real wardrobe item photos
  const loadFavoriteOutfits = useCallback(async () => {
    if (!user?.id || !isAuthenticated) return
    setFavoriteOutfitsLoading(true)

    const normalizeGatewayUrl = (raw?: string | null): string | undefined =>
      normalizeMediaUrl(raw) || undefined

    try {
      const res = await apiRequest(`${OUTFIT_ENDPOINTS.outfitFavorites}?user_id=${user.id}`, {
        method: 'GET'
      })
      if (res.ok) {
        const data = await res.json()
        const outfitsList = data.results || (Array.isArray(data) ? data : [])

        // Fetch user's wardrobe items via shared 60s client-side query cache
        const wardrobeMap = new Map<string, any>()
        try {
          const cachedItems = await fetchWithQueryCache<any[]>(
            `wardrobe:items:${user.id}`,
            async () => {
              const list: any[] = []
              let nextUrl: string | null = `${WARDROBE_ENDPOINTS.items}?user_id=${user.id}`
              while (nextUrl) {
                const wRes = await apiRequest(nextUrl, { method: 'GET' })
                if (!wRes.ok) break
                const wData = await wRes.json()
                const pageItems = wData.results || (Array.isArray(wData) ? wData : [])
                list.push(...pageItems)
                nextUrl = wData.next ? normalizeGatewayUrl(wData.next) || null : null
              }
              return list
            },
            60_000
          )
          cachedItems.forEach((it: any) => wardrobeMap.set(String(it.id), it))
        } catch (wErr) {
          console.error('Error loading wardrobe items for profile favorites:', wErr)
        }

        const enriched = outfitsList.map((outfit: any) => {
          const items = (outfit.items || []).map((outfitItem: any) => {
            const lookupId = String(outfitItem.wardrobe_item_id || outfitItem.id || '')
            const wItem = wardrobeMap.get(lookupId)
            if (wItem) {
              return {
                id: wItem.id,
                item_id: lookupId,
                name: wItem.name,
                image: normalizeGatewayUrl(wItem.image),
                color: wItem.color,
                style: wItem.style,
                category_name: wItem.category_name,
              }
            }
            return {
              id: outfitItem.id,
              item_id: lookupId,
              name: 'Вещь',
              image: undefined,
            }
          })
          return {
            ...outfit,
            image: normalizeGatewayUrl(outfit.image),
            outfit: items,
          }
        })

        setFavoriteOutfits(enriched)
      }
    } catch (e) {
      console.error('Error loading favorite outfits:', e)
    } finally {
      setFavoriteOutfitsLoading(false)
    }
  }, [user?.id, isAuthenticated])

  useEffect(() => {
    if (user?.id && isAuthenticated) {
      loadFavoriteOutfits()
    }
  }, [user?.id, isAuthenticated, loadFavoriteOutfits])

  // Remove favorite outfit
  const removeFavoriteOutfit = async (outfitId: string) => {
    if (!user?.id) return
    try {
      const response = await apiRequest(OUTFIT_ENDPOINTS.outfitToggleFavorite(outfitId), {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id })
      })
      if (response.ok) {
        setSnackbar({ open: true, message: 'Образ удален из избранного', type: 'success' })
        setSelectedOutfit(null)
        await loadFavoriteOutfits()
      }
    } catch (e) {
      setSnackbar({ open: true, message: 'Ошибка при удалении', type: 'error' })
    }
  }

  return {
    profileData,
    loading,
    justSaved,
    avatarJustUploaded,
    avatarUpdateKey,
    isEditModalOpen,
    setIsEditModalOpen,
    isPreferencesModalOpen,
    setIsPreferencesModalOpen,
    favoriteOutfits,
    favoriteOutfitsLoading,
    selectedOutfit,
    setSelectedOutfit,
    snackbar,
    setSnackbar,
    saveProfile,
    savePreferences,
    removeFavoriteOutfit,
    logout
  }
}
