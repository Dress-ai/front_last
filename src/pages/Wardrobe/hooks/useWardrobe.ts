import { useState, useEffect, useCallback, useRef } from 'react'
import {
  WARDROBE_ENDPOINTS,
  OUTFIT_ENDPOINTS,
  apiRequest
} from '../../../config/api'
import type { WardrobeItem, Category } from '../../../types/wardrobe'
import { getSeasonName, getStyleName } from '../../../constants/wardrobe'
import type { SnackbarState } from '../../../types/common'
import { compressImages } from '../../../utils/imageCompression'
import { invalidateQueryCache } from '../../../utils/queryCache'

interface UseWardrobeProps {
  userId?: string
  isAuthenticated: boolean
}

export function useWardrobe({ userId, isAuthenticated }: UseWardrobeProps) {
  const [items, setItems] = useState<WardrobeItem[]>([])
  const [allItems, setAllItems] = useState<WardrobeItem[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [selectedSeason, setSelectedSeason] = useState<string>('demi')
  const [files, setFiles] = useState<File[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'clothing' | 'accessories'>('clothing')

  // Pagination states
  const [nextPage, setNextPage] = useState<string | null>(null)
  const nextPageRef = useRef<string | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)

  // Item details modal state
  const [selectedItem, setSelectedItem] = useState<WardrobeItem | null>(null)
  const [detailedAnalysis, setDetailedAnalysis] = useState<string | null>(null)
  const [loadingAnalysis, setLoadingAnalysis] = useState(false)

  // Favorites modal state
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false)
  const [favoriteOutfits, setFavoriteOutfits] = useState<any[]>([])
  const [favoriteOutfitsLoading, setFavoriteOutfitsLoading] = useState(false)

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    fieldName: string
    fieldLabel: string
    oldValue: string
    newValue: string
    onConfirm: () => void
  }>({
    open: false,
    fieldName: '',
    fieldLabel: '',
    oldValue: '',
    newValue: '',
    onConfirm: () => {}
  })

  // Snackbar notifications
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: '',
    type: 'success'
  })

  // Load categories
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await apiRequest(WARDROBE_ENDPOINTS.categories, { method: 'GET' })
        if (response.ok) {
          const data = await response.json()
          let categoriesList: Category[] = []
          if (Array.isArray(data)) {
            categoriesList = data
          } else if (data.results && Array.isArray(data.results)) {
            categoriesList = data.results
          } else if (data.count !== undefined && data.results) {
            categoriesList = data.results
          }
          setCategories(categoriesList)
          if (categoriesList.length > 0 && !selectedCategory) {
            setSelectedCategory(categoriesList[0].id)
          }
        }
      } catch (error) {
        console.error('Error loading categories:', error)
      }
    }
    loadCategories()
  }, [])

  // Load all items for tab badge counters
  const loadAllItemsForCounters = useCallback(async () => {
    if (!userId || !isAuthenticated) return
    try {
      const url = `${WARDROBE_ENDPOINTS.items}?user_id=${userId}`
      const response = await apiRequest(url, { method: 'GET' })
      if (response.ok) {
        const data = await response.json()
        setAllItems(data.results || [])
      }
    } catch (error) {
      console.error('Error loading all items for counters:', error)
    }
  }, [userId, isAuthenticated])

  // Load items with pagination and tab filtering
  const loadItems = useCallback(
    async (reset: boolean = true) => {
      if (!userId || !isAuthenticated) return

      const itemType = activeTab === 'accessories' ? 'accessory' : 'clothing'
      const cacheKey = `wardrobe_cache_${userId}_${itemType}`

      try {
        if (reset) {
          // Stale-While-Revalidate: load from local cache immediately to eliminate loading lag
          try {
            const cachedRaw = localStorage.getItem(cacheKey)
            if (cachedRaw) {
              const cached = JSON.parse(cachedRaw)
              if (Array.isArray(cached) && cached.length > 0) {
                setItems(cached)
                setLoading(false)
              } else {
                setLoading(true)
              }
            } else {
              setLoading(true)
            }
          } catch {
            setLoading(true)
          }

          setHasMore(true)
          setNextPage(null)
          nextPageRef.current = null
        } else {
          setLoadingMore(true)
        }

        const url = reset
          ? `${WARDROBE_ENDPOINTS.items}?user_id=${userId}&item_type=${itemType}`
          : nextPageRef.current || `${WARDROBE_ENDPOINTS.items}?user_id=${userId}&item_type=${itemType}`

        const response = await apiRequest(url, { method: 'GET' })
        if (response.ok) {
          const data = await response.json()
          const newItems = data.results || []

          if (reset) {
            setItems(newItems)
            try {
              localStorage.setItem(cacheKey, JSON.stringify(newItems))
            } catch { }
          } else {
            setItems((prev) => {
              const existingIds = new Set(prev.map((item: WardrobeItem) => item.id))
              const uniqueNewItems = newItems.filter(
                (item: WardrobeItem) => !existingIds.has(item.id)
              )
              return [...prev, ...uniqueNewItems]
            })
          }

          if (data.next) {
            setNextPage(data.next)
            nextPageRef.current = data.next
            setHasMore(true)
          } else {
            setNextPage(null)
            nextPageRef.current = null
            setHasMore(false)
          }

          setSelectedItem((prev) => {
            if (!prev) return null
            const updated = newItems.find((it: WardrobeItem) => it.id === prev.id)
            return updated || prev
          })
        }
      } catch (error) {
        console.error('Error loading items:', error)
        // If we already have items from cache, notify gracefully instead of blocking error
        if (reset) {
          try {
            const cachedRaw = localStorage.getItem(cacheKey)
            if (cachedRaw) {
              setSnackbar({ open: true, message: 'Офлайн-режим: показаны сохраненные вещи', type: 'info' })
              return
            }
          } catch { }
        }
        setSnackbar({ open: true, message: 'Ошибка загрузки вещей', type: 'error' })
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [userId, isAuthenticated, activeTab]
  )

  const loadMoreItems = async () => {
    if (loadingMore || !hasMore || !nextPageRef.current) return
    await loadItems(false)
  }

  // Load items on tab/auth change
  useEffect(() => {
    loadItems(true)
  }, [loadItems])

  // Load counter items
  useEffect(() => {
    if (userId && isAuthenticated) {
      loadAllItemsForCounters()
    }
  }, [userId, isAuthenticated, loadAllItemsForCounters])

  // Bulk add items
  const addBulkItems = async () => {
    if (!files.length || !userId) {
      setSnackbar({ open: true, message: 'Выберите изображения', type: 'error' })
      return
    }

    if (files.length > 10) {
      setSnackbar({ open: true, message: 'Максимум 10 изображений', type: 'error' })
      return
    }

    try {
      setLoading(true)
      // Compress raw photos before uploading (shrinks 5-15MB phone photos to ~250-400KB)
      const compressedFiles = await compressImages(files, { maxDimension: 1600, quality: 0.82 })

      const formData = new FormData()
      formData.append('user_id', userId)
      const itemType = activeTab === 'accessories' ? 'accessory' : 'clothing'
      formData.append('item_type', itemType)

      compressedFiles.forEach((file, index) => {
        formData.append(`image_${index}`, file)
      })

      const response = await apiRequest(WARDROBE_ENDPOINTS.bulkCreate, {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        const result = await response.json()
        const newItems = result.items || []
        setFiles([])

        const filteredNewItems = newItems.filter((item: any) => {
          if (item.item_type !== undefined && item.item_type !== null && item.item_type !== '') {
            return activeTab === 'accessories'
              ? item.item_type === 'accessory'
              : item.item_type === 'clothing'
          }
          const categoryName = (item.category_name || '').toLowerCase()
          const isAcc =
            categoryName.includes('аксессуар') ||
            categoryName.includes('сумка') ||
            categoryName.includes('рюкзак') ||
            categoryName.includes('шапка') ||
            categoryName.includes('шарф') ||
            categoryName.includes('очки') ||
            categoryName.includes('ремень') ||
            categoryName.includes('часы')
          return activeTab === 'accessories' ? isAcc : !isAcc
        })

        setItems((prev) => {
          const existingIds = new Set(filteredNewItems.map((item: any) => item.id))
          const uniquePrev = prev.filter((item: any) => !existingIds.has(item.id))
          return [...filteredNewItems, ...uniquePrev]
        })

        const itemTypeText = activeTab === 'accessories' ? 'аксессуаров' : 'вещей'
        const hasImmediateAnalysis = newItems.some((it: any) => Boolean(it?.detailed_analysis))
        const baseMsg = hasImmediateAnalysis
          ? `Добавлено ${result.created} ${itemTypeText}. AI распознал категории!`
          : `Добавлено ${result.created} ${itemTypeText}. Анализ выполняется в фоне.`
        setSnackbar({
          open: true,
          message: result.warning ? `${baseMsg} ${result.warning}` : baseMsg,
          type: result.warning ? 'info' : 'success'
        })

        loadAllItemsForCounters()
        setTimeout(() => {
          loadItems(true)
          loadAllItemsForCounters()
        }, hasImmediateAnalysis ? 5000 : 20000)
      } else {
        const data = await response.json()
        setSnackbar({
          open: true,
          message: data.error || 'Ошибка массового добавления',
          type: 'error'
        })
      }
    } catch (error: any) {
      console.error('Error adding bulk items:', error)
      setSnackbar({ open: true, message: error.message || 'Ошибка сети', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const syncUpdatedItem = useCallback((updatedItem: WardrobeItem) => {
    setSelectedItem(updatedItem)
    if (updatedItem.detailed_analysis !== undefined) {
      setDetailedAnalysis(updatedItem.detailed_analysis || null)
    }
    setItems((prev) => prev.map((it) => (it.id === updatedItem.id ? updatedItem : it)))
    setAllItems((prev) => prev.map((it) => (it.id === updatedItem.id ? updatedItem : it)))
  }, [])

  // Remove single item
  const removeItem = async (id: string) => {
    try {
      setLoading(true)
      const url = userId
        ? `${WARDROBE_ENDPOINTS.itemDetail(id)}?user_id=${userId}`
        : WARDROBE_ENDPOINTS.itemDetail(id)
      const response = await apiRequest(url, { method: 'DELETE' })

      if (response.ok || response.status === 204) {
        setItems((prev) => prev.filter((i) => i.id !== id))
        setAllItems((prev) => prev.filter((i) => i.id !== id))
        invalidateQueryCache('wardrobe:items:')
        setSnackbar({ open: true, message: 'Вещь удалена', type: 'success' })
      } else {
        setSnackbar({ open: true, message: 'Ошибка удаления', type: 'error' })
      }
    } catch (error) {
      console.error('Error removing item:', error)
      setSnackbar({ open: true, message: 'Ошибка сети', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // Value formatting helper
  const getFieldDisplayValue = (fieldName: string, value: any): string => {
    if (value === null || value === undefined) return ''
    switch (fieldName) {
      case 'season':
        return value ? getSeasonName(String(value)) : ''
      case 'style':
        return value ? getStyleName(String(value)) : ''
      case 'category':
        if (value) {
          const cat = categories.find((c) => c.id === String(value))
          return cat ? cat.name : selectedItem?.category_name || ''
        }
        return ''
      default:
        return typeof value === 'string' ? value : String(value || '')
    }
  }

  // Update field with confirmation
  const updateItemField = async (fieldName: string, value: string, fieldLabel: string) => {
    if (!selectedItem?.id) return

    const oldValue =
      getFieldDisplayValue(fieldName, (selectedItem as any)[fieldName]) || 'Не указано'
    const newValue = getFieldDisplayValue(fieldName, value) || 'Не указано'

    if (oldValue === newValue) return

    setConfirmDialog({
      open: true,
      fieldName,
      fieldLabel,
      oldValue,
      newValue,
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, open: false }))
        try {
          let processedValue: string | null = null
          if (value && typeof value === 'string') {
            processedValue = value.trim() || null
          } else if (value !== null && value !== undefined) {
            processedValue = String(value).trim() || null
          }

          const url = userId
            ? `${WARDROBE_ENDPOINTS.itemDetail(selectedItem.id)}?user_id=${userId}`
            : WARDROBE_ENDPOINTS.itemDetail(selectedItem.id)
          const response = await apiRequest(url, {
            method: 'PATCH',
            body: JSON.stringify({ [fieldName]: processedValue })
          })

          if (response.ok) {
            const updatedItem = await response.json()
            if (fieldName === 'category') {
              const categoryId = updatedItem.category || processedValue
              if (categoryId) {
                const cat = categories.find((c) => c.id === categoryId)
                if (cat) updatedItem.category_name = cat.name
              }
            }

            setSelectedItem(updatedItem)
            setItems((prev) => prev.map((it) => (it.id === selectedItem.id ? updatedItem : it)))
            setAllItems((prev) => prev.map((it) => (it.id === selectedItem.id ? updatedItem : it)))
            setSnackbar({ open: true, message: 'Изменения сохранены', type: 'success' })
          } else {
            const errorData = await response.json().catch(() => ({}))
            setSnackbar({
              open: true,
              message: errorData.error || 'Ошибка сохранения',
              type: 'error'
            })
          }
        } catch (error) {
          console.error('Error updating item field:', error)
          setSnackbar({ open: true, message: 'Ошибка сети', type: 'error' })
        }
      }
    })
  }

  // Retry detailed AI analysis
  const retryAnalysis = async () => {
    if (!selectedItem?.id) return
    setLoadingAnalysis(true)
    try {
      const response = await apiRequest(WARDROBE_ENDPOINTS.itemRetryAnalysis(selectedItem.id), {
        method: 'POST',
        body: JSON.stringify({ user_id: userId || selectedItem.user_id })
      })

      if (response.ok) {
        const resData = await response.json().catch(() => ({}))
        if (resData?.status === 'completed' && resData?.item) {
          const itemData = resData.item
          setDetailedAnalysis(itemData.detailed_analysis || null)
          setSelectedItem(itemData)
          setItems((prev) => prev.map((it) => (it.id === selectedItem.id ? itemData : it)))
          setAllItems((prev) => prev.map((it) => (it.id === selectedItem.id ? itemData : it)))
          setLoadingAnalysis(false)
          setSnackbar({
            open: true,
            message: 'Детальный анализ готов! Категория и характеристики обновлены.',
            type: 'success'
          })
          return
        }

        setSnackbar({
          open: true,
          message: 'Детальный анализ запущен. Ожидайте...',
          type: 'success'
        })
        const checkIntervals = [3000, 5000, 8000, 12000]
        let checkCount = 0

        const checkAnalysis = async () => {
          try {
            const url = userId
              ? `${WARDROBE_ENDPOINTS.itemDetail(selectedItem.id)}?user_id=${userId}`
              : WARDROBE_ENDPOINTS.itemDetail(selectedItem.id)
            const itemResponse = await apiRequest(url, { method: 'GET' })

            if (itemResponse.ok) {
              const itemData = await itemResponse.json()
              if (itemData.detailed_analysis) {
                const analysis = itemData.detailed_analysis
                const isErr =
                  analysis.trim().startsWith('❌') ||
                  analysis.includes('Превышен лимит') ||
                  (analysis.includes('Ошибка') && analysis.length < 200)

                if (!isErr) {
                  setDetailedAnalysis(analysis)
                  setSelectedItem(itemData)
                  setItems((prev) =>
                    prev.map((it) => (it.id === selectedItem.id ? itemData : it))
                  )
                  setLoadingAnalysis(false)
                  setSnackbar({
                    open: true,
                    message: 'Детальный анализ готов! Тип одежды обновлен.',
                    type: 'success'
                  })
                  return
                }
              }

              if (checkCount < checkIntervals.length - 1) {
                checkCount++
                setTimeout(checkAnalysis, checkIntervals[checkCount] - checkIntervals[checkCount - 1])
              } else {
                setLoadingAnalysis(false)
                setSnackbar({
                  open: true,
                  message: 'Анализ еще выполняется. Обновите страницу позже.',
                  type: 'success'
                })
              }
            }
          } catch (e) {
            setLoadingAnalysis(false)
          }
        }
        setTimeout(checkAnalysis, checkIntervals[0])
      } else {
        setLoadingAnalysis(false)
        setSnackbar({ open: true, message: 'Ошибка при запуске анализа', type: 'error' })
      }
    } catch (e) {
      setLoadingAnalysis(false)
      setSnackbar({ open: true, message: 'Ошибка при запуске анализа', type: 'error' })
    }
  }

  // Load favorite outfits
  const loadFavoriteOutfits = useCallback(async () => {
    if (!userId || !isAuthenticated) {
      setFavoriteOutfits([])
      return
    }

    try {
      setFavoriteOutfitsLoading(true)
      const favoritesUrl = `${OUTFIT_ENDPOINTS.outfitFavorites}?user_id=${userId}`
      const response = await apiRequest(favoritesUrl, { method: 'GET' })

      if (response.ok) {
        const data = await response.json()
        const outfitsList = data.results || (Array.isArray(data) ? data : [])
        setFavoriteOutfits(outfitsList)
      } else {
        setFavoriteOutfits([])
      }
    } catch (error) {
      console.error('Error loading favorite outfits:', error)
      setFavoriteOutfits([])
    } finally {
      setFavoriteOutfitsLoading(false)
    }
  }, [userId, isAuthenticated])

  const removeFavoriteOutfit = async (outfitId: string) => {
    if (!userId) return
    try {
      const response = await apiRequest(OUTFIT_ENDPOINTS.outfitToggleFavorite(outfitId), {
        method: 'DELETE',
        body: JSON.stringify({ user_id: userId }),
        headers: { 'Content-Type': 'application/json' }
      })
      if (response.ok) {
        setSnackbar({ open: true, message: 'Образ удален из избранного', type: 'success' })
        await loadFavoriteOutfits()
      }
    } catch (e) {
      setSnackbar({ open: true, message: 'Ошибка удаления из избранного', type: 'error' })
    }
  }

  // Drag and drop and file handling
  const onFilesSelected = (fileList: FileList | null) => {
    if (fileList) {
      const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
      if (imageFiles.length > 10) {
        setSnackbar({ open: true, message: 'Максимум 10 изображений', type: 'error' })
        setFiles(imageFiles.slice(0, 10))
      } else {
        setFiles(imageFiles)
      }
    }
  }

  const onDrop = (ev: React.DragEvent) => {
    ev.preventDefault()
    if (ev.dataTransfer.files?.length > 0) {
      onFilesSelected(ev.dataTransfer.files)
    }
  }

  // Item details sync effect
  useEffect(() => {
    if (selectedItem) {
      setDetailedAnalysis(selectedItem.detailed_analysis || null)
    }
  }, [selectedItem])

  return {
    items,
    allItems,
    categories,
    selectedCategory,
    setSelectedCategory,
    selectedSeason,
    setSelectedSeason,
    files,
    setFiles,
    loading,
    activeTab,
    setActiveTab,
    nextPage,
    loadingMore,
    hasMore,
    loadItems,
    loadAllItemsForCounters,
    loadMoreItems,
    selectedItem,
    setSelectedItem,
    detailedAnalysis,
    loadingAnalysis,
    isFavoritesModalOpen,
    setIsFavoritesModalOpen,
    favoriteOutfits,
    favoriteOutfitsLoading,
    confirmDialog,
    setConfirmDialog,
    snackbar,
    setSnackbar,
    addBulkItems,
    removeItem,
    updateItemField,
    syncUpdatedItem,
    retryAnalysis,
    loadFavoriteOutfits,
    removeFavoriteOutfit,
    onFilesSelected,
    onDrop
  }
}
