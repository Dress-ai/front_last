import { useState, useEffect, useRef } from 'react'
import {
  OUTFIT_ENDPOINTS,
  WARDROBE_ENDPOINTS,
  AI_ENDPOINTS,
  apiRequest,
  API_URL
} from '../../../config/api'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'
import { fetchWithQueryCache } from '../../../utils/queryCache'
import type { WardrobeItem } from '../../../types/wardrobe'
import type { GeneratedOutfit } from '../../../types/outfit'
import type { SnackbarState } from '../../../types/common'
import {
  OCCASION_API_MAP,
  OCCASION_DB_MAP,
  OUTFIT_STYLE_MAP,
  WEATHER_TO_SEASON_MAP
} from '../../../constants/outfits'
import { captureScreenshot, submitOutfitFeedback } from '../../../utils/outfitFeedback'

interface UseOutfitGenerationProps {
  userId?: string
  isAuthenticated: boolean
}

export function useOutfitGeneration({ userId, isAuthenticated }: UseOutfitGenerationProps) {
  const [occasion, setOccasion] = useState<string[]>([])
  const [style, setStyle] = useState('')
  const [weather, setWeather] = useState('')
  const [colors, setColors] = useState<string[]>([])
  const [notes, setNotes] = useState('')
  const [useImages, setUseImages] = useState(false)
  const [includeAccessories, setIncludeAccessories] = useState(true)
  const [includeOuterwear, setIncludeOuterwear] = useState(true)

  const [wardrobeItems, setWardrobeItems] = useState<WardrobeItem[]>([])
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [generatedOutfits, setGeneratedOutfits] = useState<GeneratedOutfit[]>([])
  const [selectedOutfit, setSelectedOutfit] = useState<number | null>(null)
  const [favoriteMap, setFavoriteMap] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(false)
  const [feedbackLoading, setFeedbackLoading] = useState(false)
  const [generationStartTime, setGenerationStartTime] = useState<number | null>(null)
  const [generationElapsedTime, setGenerationElapsedTime] = useState<number>(0)
  const [abortControllerRef, setAbortControllerRef] = useState<AbortController | null>(null)
  const [taskId, setTaskId] = useState<string | null>(null)

  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: '',
    type: 'success'
  })

  const MAX_OUTFITS = 18

  // Load wardrobe items for anchors (shared 60s client-side query cache)
  useEffect(() => {
    if (!userId || !isAuthenticated) return

    const loadItems = async () => {
      try {
        const uniqueItems = await fetchWithQueryCache<WardrobeItem[]>(
          `wardrobe:items:${userId}`,
          async () => {
            const allItems: WardrobeItem[] = []
            let nextUrl: string | null = `${WARDROBE_ENDPOINTS.items}?user_id=${userId}`

            while (nextUrl) {
              const response = await apiRequest(nextUrl, { method: 'GET' })
              if (response.ok) {
                const data = await response.json()
                const items = data.results || []
                allItems.push(...items)
                nextUrl = data.next ? normalizeMediaUrl(data.next) || null : null
              } else {
                break
              }
            }
            return Array.from(new Map(allItems.map((item) => [item.id, item])).values())
          },
          60_000
        )
        setWardrobeItems(uniqueItems)
      } catch (error) {
        console.error('Error loading wardrobe items:', error)
      }
    }
    loadItems()
  }, [userId, isAuthenticated])

  // Timer
  useEffect(() => {
    if (!generationStartTime) {
      setGenerationElapsedTime(0)
      return
    }

    const interval = setInterval(() => {
      setGenerationElapsedTime(Math.floor((Date.now() - generationStartTime) / 1000))
    }, 1000)

    return () => clearInterval(interval)
  }, [generationStartTime])

  const toggleOccasion = (item: string) => {
    setOccasion((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]))
  }

  const toggleColor = (color: string) => {
    setColors((prev) =>
      prev.includes(color) ? prev.filter((x) => x !== color) : [...prev, color]
    )
  }

  const toggleItem = (itemId: string) => {
    setSelectedItems((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    )
  }

  const clearSelection = () => {
    setSelectedItems([])
  }

  const resetAll = () => {
    setOccasion([])
    setStyle('')
    setWeather('')
    setColors([])
    setNotes('')
    setGeneratedOutfits([])
    setFavoriteMap({})
    setSelectedItems([])
    setIncludeAccessories(true)
    setIncludeOuterwear(true)
    setUseImages(false)
  }

  // Reliable category code extractor (verified logic from previous fix)
  const getSpecificCategoryCode = (item: any): string => {
    let catName = ''
    if (typeof item.category === 'object' && item.category?.name) {
      catName = item.category.name
    } else if (item.category_name) {
      catName = item.category_name
    } else if (item.features?.category) {
      catName = item.features.category
    } else if (
      typeof item.category === 'string' &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.category)
    ) {
      catName = item.category
    }

    const rawCategory = catName.toLowerCase()
    const garmentType = (item.garment_type || item.features?.garment_type || '').toLowerCase()
    const analysis = (item.detailed_analysis || '').toLowerCase()

    const matches = (keywords: string[]) => {
      return keywords.some(
        (w) => rawCategory.includes(w) || garmentType.includes(w) || analysis.includes(w)
      )
    }

    if (
      matches([
        'футболка',
        'рубашка',
        'блузка',
        'свитер',
        'топ',
        'майка',
        'худи',
        'свитшот',
        'джемпер',
        'пиджак',
        'верх',
        'лонгслив',
        'водолазка'
      ])
    ) {
      if (!rawCategory.includes('верхняя') && !analysis.includes('верхняя одежда')) return 'top'
    }

    if (
      matches(['брюки', 'джинсы', 'юбка', 'шорты', 'низ', 'штаны', 'леггинсы', 'легинсы'])
    ) {
      return 'bottom'
    }

    if (
      matches([
        'обувь',
        'кроссовки',
        'туфли',
        'ботинки',
        'сапоги',
        'кеды',
        'слипоны',
        'лоферы',
        'балетки',
        'сандалии',
        'сандали'
      ])
    ) {
      return 'shoes'
    }

    if (
      matches([
        'верхняя',
        'куртка',
        'пальто',
        'плащ',
        'бомбер',
        'пуховик',
        'ветровка',
        'тренч',
        'косуха',
        'дубленка',
        'шуба'
      ])
    ) {
      return 'outerwear'
    }

    if (
      matches([
        'аксессуар',
        'сумка',
        'шарф',
        'шапка',
        'ремень',
        'очки',
        'часы',
        'украшения',
        'бижутерия'
      ])
    ) {
      return 'accessories'
    }

    return 'unknown'
  }

  const areOutfitsSimilar = (outfit1: any[], outfit2: any[]): boolean => {
    if (outfit1.length !== outfit2.length) return false
    const ids1 = outfit1.map((item) => item.item_id || item.id).sort()
    const ids2 = outfit2.map((item) => item.item_id || item.id).sort()
    if (ids1.length === ids2.length && ids1.every((id, idx) => id === ids2[idx])) {
      return true
    }
    const commonIds = ids1.filter((id) => ids2.includes(id))
    return commonIds.length >= 2
  }

  // Generation execution and polling
  const performGeneration = async (
    requestBody: any,
    append: boolean = false,
    replaceIndex: number = -1
  ) => {
    const controller = new AbortController()
    setAbortControllerRef(controller)

    try {
      const aiResponse = await apiRequest(AI_ENDPOINTS.generateOutfitAsync, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        signal: controller.signal
      })

      if (!aiResponse.ok) {
        let msg = 'Ошибка AI генерации'
        try {
          const errData = await aiResponse.json()
          msg = errData.error || errData.message || msg
        } catch {
          msg = `Ошибка ${aiResponse.status}`
        }
        setSnackbar({ open: true, message: msg, type: 'error' })
        setLoading(false)
        setGenerationStartTime(null)
        setAbortControllerRef(null)
        return
      }

      const initialData = await aiResponse.json()
      if (initialData.task_id) {
        const taskIdValue = initialData.task_id
        setTaskId(taskIdValue)

        const pollTaskStatus = async (): Promise<any> => {
          const maxAttempts = 300
          let attempts = 0
          while (attempts < maxAttempts) {
            if (controller.signal.aborted) throw new Error('Generation cancelled')
            await new Promise((resolve) => setTimeout(resolve, 3000))
            attempts++

            const statusRes = await apiRequest(AI_ENDPOINTS.taskStatus(taskIdValue), {
              method: 'GET',
              signal: controller.signal
            })

            if (statusRes.ok) {
              const taskData = await statusRes.json()
              if (taskData.status === 'completed' || taskData.state === 'SUCCESS') return taskData.result
              if (taskData.status === 'failed' || taskData.state === 'FAILURE') {
                throw new Error(taskData.error || 'Ошибка выполнения задачи')
              }
            }
          }
          throw new Error('Превышено время ожидания')
        }

        const aiData = await pollTaskStatus()
        setLoading(false)
        setGenerationStartTime(null)
        setAbortControllerRef(null)

        const normalizeImageUrl = (raw?: string | null) => normalizeMediaUrl(raw) || raw

        if (aiData.outfits && aiData.outfits.length > 0) {
          const newOutfits: GeneratedOutfit[] = aiData.outfits.map((po: any) => ({
            id: po.id,
            name: po.name || 'Образ',
            description: po.description || '',
            image: normalizeImageUrl(po.image),
            outfit: (po.outfit || []).map((it: any) =>
              typeof it === 'object' && it !== null
                ? { ...it, image: normalizeImageUrl(it.image || it.image_url), image_url: normalizeImageUrl(it.image_url || it.image) }
                : it
            ),
            confidence: po.confidence,
            compatibility_analysis: po.compatibility_analysis
          }))

          if (append) {
            if (replaceIndex !== -1 && replaceIndex < generatedOutfits.length) {
              const anchorKeys = Object.keys(requestBody.anchors || {})
              const excludedId = String(requestBody._excluded_item_id || '')
              const targetCat = String(requestBody.target_category || '')
              const origOutfit: any[] = Array.isArray(requestBody._original_outfit)
                ? requestBody._original_outfit
                : []

              // Pick the candidate outfit that best matches anchors and provides a fresh item
              const scored = newOutfits.map((cand) => {
                const candIds = (cand.outfit || []).map((i: any) => String(i.item_id || i.id || ''))
                const anchorHits = anchorKeys.filter((aid) => candIds.includes(aid)).length
                const hasExcluded = excludedId ? candIds.includes(excludedId) : false
                return { cand, score: anchorHits * 10 - (hasExcluded ? 50 : 0) }
              })
              scored.sort((a, b) => b.score - a.score)
              const bestCand = scored[0]?.cand || newOutfits[0]

              // Strictly swap ONLY the targeted item in the original outfit (no extra items added/removed)
              let finalOutfit = bestCand
              if (origOutfit.length > 0 && excludedId) {
                const anchorSet = new Set(anchorKeys)
                const allNewItems: any[] = []
                for (const s of scored) {
                  for (const it of s.cand.outfit || []) {
                    const id = String((it as any)?.item_id || it?.id || '')
                    if (id && id !== excludedId && !anchorSet.has(id)) {
                      allNewItems.push(it)
                    }
                  }
                }
                const pickedNewItem =
                  allNewItems.find((it) => getSpecificCategoryCode(it) === targetCat) ||
                  allNewItems[0]

                if (pickedNewItem) {
                  const patchedItems = origOutfit.map((it) =>
                    String((it as any)?.item_id || it?.id || '') === excludedId ? pickedNewItem : it
                  )
                  finalOutfit = {
                    ...bestCand,
                    outfit: patchedItems,
                  }
                }
              }

              setGeneratedOutfits((prev) => {
                const updated = [...prev]
                updated[replaceIndex] = finalOutfit
                return updated
              })
              setSnackbar({ open: true, message: 'Вещь в образе заменена!', type: 'success' })
            } else {
              let uniqueNew = newOutfits.filter(
                (no) =>
                  !generatedOutfits.some((eo) => areOutfitsSimilar(no.outfit || [], eo.outfit || []))
              )
              if (generatedOutfits.length + uniqueNew.length > MAX_OUTFITS) {
                const allowed = MAX_OUTFITS - generatedOutfits.length
                if (allowed > 0) uniqueNew = uniqueNew.slice(0, allowed)
              }
              setGeneratedOutfits((prev) => [...prev, ...uniqueNew])
              setSnackbar({
                open: true,
                message: `Добавлено ${uniqueNew.length} новых вариантов!`,
                type: 'success'
              })
            }
          } else {
            setGeneratedOutfits(newOutfits)
            setFavoriteMap({})
            setSnackbar({
              open: true,
              message: `Создано ${newOutfits.length} вариантов образов!`,
              type: 'success'
            })
          }
        } else {
          setSnackbar({
            open: true,
            message: aiData.error || 'Не удалось сгенерировать образы',
            type: 'error'
          })
        }
      }
    } catch (e: any) {
      if (e.message !== 'Generation cancelled') {
        setSnackbar({ open: true, message: e.message || 'Ошибка генерации', type: 'error' })
      }
      setLoading(false)
      setGenerationStartTime(null)
      setAbortControllerRef(null)
    }
  }

  // Trigger full generation
  const handleGenerate = async (append: boolean = false) => {
    if (!userId) {
      setSnackbar({ open: true, message: 'Необходимо войти в систему', type: 'error' })
      return
    }

    try {
      setLoading(true)
      setGenerationStartTime(Date.now())

      const occasionValue =
        occasion.length > 0 ? OCCASION_API_MAP[occasion[0]] || 'прогулка' : 'прогулка'
      const styleValue = style ? OUTFIT_STYLE_MAP[style] || style.toLowerCase() : undefined
      const seasonValue = weather ? WEATHER_TO_SEASON_MAP[weather] : undefined

      let anchors: Record<string, string> | undefined = undefined
      if (selectedItems.length > 0) {
        anchors = {}
        selectedItems.forEach((id) => {
          const item = wardrobeItems.find((i) => i.id === id)
          if (item) {
            anchors![id] = getSpecificCategoryCode(item)
          }
        })
      }

      const existingOutfits = append
        ? generatedOutfits
            .map((o) => o.outfit?.map((i: any) => i.item_id || i.id).filter(Boolean) || [])
            .filter((o) => o.length > 0)
        : []

      const requestBody: any = {
        occasion: occasionValue,
        user_id: userId,
        preferred_colors: colors.length > 0 ? colors : undefined,
        style: styleValue,
        season: seasonValue,
        weather: weather || undefined,
        notes: notes || undefined,
        use_images: useImages,
        include_accessories: includeAccessories,
        include_outerwear: includeOuterwear,
        anchors: anchors,
        existing_outfits: existingOutfits.length > 0 ? existingOutfits : undefined
      }

      await performGeneration(requestBody, append)
    } catch (e: any) {
      setSnackbar({ open: true, message: e.message || 'Ошибка генерации', type: 'error' })
      setLoading(false)
    }
  }

  // Cancel running generation
  const cancelGeneration = () => {
    if (abortControllerRef) abortControllerRef.abort()
    setLoading(false)
    setGenerationStartTime(null)
    setAbortControllerRef(null)
    setSnackbar({ open: true, message: 'Генерация остановлена', type: 'success' })
  }

  // Regenerate single item
  const handleRegenerateItem = async (
    itemToRegenerate: any,
    fullOutfit: any[],
    outfitIndex: number
  ) => {
    if (!userId) return

    try {
      setLoading(true)
      setGenerationStartTime(Date.now())

      const anchors: Record<string, string> = {}
      const targetCategory = getSpecificCategoryCode(itemToRegenerate)
      const excludedId = String(itemToRegenerate.item_id || itemToRegenerate.id || '')
      const fullOutfitIds: string[] = []

      fullOutfit.forEach((item) => {
        const id = String(item.item_id || item.id || '')
        if (id) fullOutfitIds.push(id)
        if (id && id !== excludedId) {
          anchors[id] = getSpecificCategoryCode(item)
        }
      })

      const itemName = itemToRegenerate.name || targetCategory
      const replaceNotes =
        `ЗАМЕНА ОДНОЙ ВЕЩИ: замени ТОЛЬКО вещь "${itemName}" (НЕ используй ID=${excludedId}) ` +
        `на ДРУГУЮ подходящую вещь того же типа (${targetCategory}). ` +
        `ВСЕ остальные закреплённые вещи (anchors) ОБЯЗАТЕЛЬНО оставь без изменений!`

      const requestBody: any = {
        occasion: occasion.length > 0 ? OCCASION_API_MAP[occasion[0]] || 'прогулка' : 'прогулка',
        user_id: userId,
        anchors: anchors,
        target_category: targetCategory,
        notes: replaceNotes,
        existing_outfits: fullOutfitIds.length > 0 ? [fullOutfitIds] : undefined,
        use_images: useImages,
        include_accessories: includeAccessories,
        include_outerwear: includeOuterwear,
        _excluded_item_id: excludedId,
        _original_outfit: fullOutfit
      }

      setSnackbar({
        open: true,
        message: `⏳ Подбираем замену для «${itemName}»...`,
        type: 'info'
      })
      await performGeneration(requestBody, true, outfitIndex)
    } catch (error) {
      setSnackbar({ open: true, message: 'Ошибка запуска перегенерации', type: 'error' })
      setLoading(false)
    }
  }

  // Add or remove outfit from favorites (per-outfit index)
  const handleAddToFavorites = async (outfitIndex: number) => {
    const outfit = generatedOutfits[outfitIndex]
    if (!outfit || !userId) return

    const existingOutfitId = favoriteMap[outfitIndex]

    try {
      setLoading(true)

      if (existingOutfitId) {
        const res = await apiRequest(OUTFIT_ENDPOINTS.outfitToggleFavorite(existingOutfitId), {
          method: 'DELETE',
        })
        if (res.ok) {
          setFavoriteMap((prev) => {
            const next = { ...prev }
            delete next[outfitIndex]
            return next
          })
          setSnackbar({ open: true, message: 'Образ удалён из избранного', type: 'info' })
        } else {
          setSnackbar({ open: true, message: 'Не удалось удалить из избранного', type: 'error' })
        }
        return
      }

      const outfitItems = (outfit.outfit || [])
        .map((item: any, idx: number) => ({
          wardrobe_item_id: item.id || item.item_id,
          order: idx + 1,
        }))
        .filter((it: any) => Boolean(it.wardrobe_item_id))

      const response = await apiRequest(OUTFIT_ENDPOINTS.outfits, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: outfit.name,
          description: outfit.description,
          occasion: occasion.length > 0 ? OCCASION_DB_MAP[occasion[0]] || 'casual' : 'casual',
          style: style ? OUTFIT_STYLE_MAP[style] || 'casual' : 'casual',
          user_id: userId,
          items_data: outfitItems,
        }),
      })

      if (!response.ok) {
        setSnackbar({ open: true, message: 'Ошибка сохранения образа', type: 'error' })
        return
      }

      const created = await response.json()
      const createdId = created?.id

      if (!createdId) {
        setSnackbar({ open: true, message: 'Ошибка сохранения образа', type: 'error' })
        return
      }

      const favRes = await apiRequest(OUTFIT_ENDPOINTS.outfitToggleFavorite(createdId), {
        method: 'POST',
      })

      if (favRes.ok) {
        setFavoriteMap((prev) => ({ ...prev, [outfitIndex]: createdId }))
        setSnackbar({ open: true, message: 'Образ сохранён в избранное!', type: 'success' })
      } else {
        setSnackbar({ open: true, message: 'Образ создан, но не удалось добавить в избранное', type: 'error' })
      }
    } catch (e) {
      setSnackbar({ open: true, message: 'Ошибка сохранения образа', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // Submit feedback
  const handleFeedback = async (
    outfitIndex: number,
    feedbackType: 'like' | 'dislike',
    modalElement: HTMLElement | null
  ) => {
    const outfit = generatedOutfits[outfitIndex]
    if (!outfit || !userId) return

    try {
      setFeedbackLoading(true)
      let screenshotData: string | undefined = undefined
      if (modalElement) {
        screenshotData = await captureScreenshot(modalElement)
      }

      await submitOutfitFeedback({
        user_id: userId,
        outfit_id: outfit.id,
        feedback_type: feedbackType,
        outfit_data: {
          items: outfit.outfit || [],
          name: outfit.name,
          description: outfit.description,
          confidence: outfit.confidence
        },
        occasion: occasion.length > 0 ? OCCASION_DB_MAP[occasion[0]] : undefined,
        style: style ? OUTFIT_STYLE_MAP[style] : undefined,
        season: weather ? WEATHER_TO_SEASON_MAP[weather] : undefined,
        weather: weather,
        screenshot_data: screenshotData
      })

      setSnackbar({
        open: true,
        message: feedbackType === 'like' ? '👍 Спасибо за отзыв!' : '👎 Спасибо за отзыв!',
        type: 'success'
      })
      setSelectedOutfit(null)
    } catch (e: any) {
      setSnackbar({ open: true, message: e.message || 'Ошибка отправки отзыва', type: 'error' })
    } finally {
      setFeedbackLoading(false)
    }
  }

  return {
    occasion,
    style,
    weather,
    colors,
    notes,
    useImages,
    includeAccessories,
    includeOuterwear,
    wardrobeItems,
    selectedItems,
    generatedOutfits,
    selectedOutfit,
    favoriteMap,
    loading,
    feedbackLoading,
    generationElapsedTime,
    snackbar,
    setSnackbar,
    setStyle,
    setWeather,
    setNotes,
    setUseImages,
    setIncludeAccessories,
    setIncludeOuterwear,
    setSelectedItems,
    setSelectedOutfit,
    toggleOccasion,
    toggleColor,
    toggleItem,
    clearSelection,
    resetAll,
    handleGenerate,
    cancelGeneration,
    handleRegenerateItem,
    handleAddToFavorites,
    handleFeedback
  }
}
