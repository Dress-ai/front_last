import { useMemo, useRef, useState } from 'react'
import Button from '../../../components/ui/Button'
import MarketplaceRecommendations, {
  type MarketplaceProduct,
} from '../../../components/MarketplaceRecommendations'
import {
  AI_ENDPOINTS,
  API_URL,
  FEED_ENDPOINTS,
  OUTFIT_ENDPOINTS,
  USER_ENDPOINTS,
  WARDROBE_ENDPOINTS,
  apiRequest,
} from '../../../config/api'
import { exportOutfitStory916, renderOutfitCollageFile } from '../../../utils/storyExporter'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'
import OutfitFlatLayCanvas, {
  classifyGarmentSlot,
  extractColorPalette,
  type GarmentSlot,
} from './OutfitFlatLayCanvas'

interface OutfitConstructorPanelProps {
  isDark: boolean
  userId?: string
  wardrobeItems: any[]
  onCompleteWithAI: (selectedIds: string[], ratingNotes?: string, autoGenerate?: boolean) => void
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void
}

interface RatingResult {
  status: 'success' | 'not_an_outfit'
  message?: string
  overall_score?: number
  verdict?: string
  scores?: {
    silhouette: number
    color_harmony: number
    shoes_and_details: number
    occasion_fit: number
  }
  strengths?: string[]
  quick_fixes?: string[]
  wardrobe_swap?: string
}

function buildRatingNotes(rating: RatingResult | null): string | undefined {
  if (!rating || rating.status !== 'success') return undefined
  const parts: string[] = []
  if (rating.verdict) {
    parts.push(`Оценка текущего образа: ${rating.verdict}`)
  }
  if (rating.quick_fixes && rating.quick_fixes.length > 0) {
    parts.push(`Обязательно дособери и исправь: ${rating.quick_fixes.join(' ')}`)
  }
  if (rating.wardrobe_swap) {
    parts.push(`Совет по гардеробу (используй эту вещь, если подходит): ${rating.wardrobe_swap}`)
  }
  return parts.length > 0 ? parts.join('\n') : undefined
}

type AvatarMode = 'male' | 'female' | 'custom'
const AVATAR_STORAGE_KEY = 'dressai_vton_avatar'
const AVATAR_MODE_KEY = 'dressai_vton_mode'

const SLOT_FILTERS: Array<{ id: 'all' | GarmentSlot; label: string; icon: string }> = [
  { id: 'all', label: 'Все', icon: '✨' },
  { id: 'outerwear', label: 'Верхняя', icon: '🧥' },
  { id: 'top', label: 'Верх', icon: '👕' },
  { id: 'bottom', label: 'Низ', icon: '👖' },
  { id: 'shoes', label: 'Обувь', icon: '👟' },
  { id: 'accessory', label: 'Аксессуары', icon: '👜' },
]

const OCCASIONS = [
  { id: 'casual', db: 'casual', label: 'Casual / Прогулка' },
  { id: 'office', db: 'work', label: 'Офис / Работа' },
  { id: 'date', db: 'date', label: 'Свидание' },
  { id: 'party', db: 'party', label: 'Вечеринка' },
  { id: 'sport', db: 'sport', label: 'Спорт' },
  { id: 'travel', db: 'other', label: 'Поездка' },
]

const METRIC_LABELS: Array<{ key: keyof NonNullable<RatingResult['scores']>; label: string }> = [
  { key: 'silhouette', label: 'Силуэт и пропорции' },
  { key: 'color_harmony', label: 'Гармония цветов' },
  { key: 'shoes_and_details', label: 'Обувь и детали' },
  { key: 'occasion_fit', label: 'Уместность повода' },
]

function resolveImg(url?: string): string {
  return normalizeMediaUrl(url)
}

async function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxDim = 900
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width)
            width = maxDim
          } else {
            width = Math.round((width * maxDim) / height)
            height = maxDim
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Canvas error'))
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.onerror = () => reject(new Error('Не удалось прочитать изображение'))
      img.src = reader.result as string
    }
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'))
    reader.readAsDataURL(file)
  })
}

export default function OutfitConstructorPanel({
  isDark,
  userId,
  wardrobeItems,
  onCompleteWithAI,
  onNotify,
}: OutfitConstructorPanelProps) {
  const avatarInputRef = useRef<HTMLInputElement>(null)

  // Selection & filters
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [slotFilter, setSlotFilter] = useState<'all' | GarmentSlot>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Outfit metadata
  const [outfitName, setOutfitName] = useState('')
  const [occasion, setOccasion] = useState('casual')

  // Save & Calendar state
  const [savingFavorite, setSavingFavorite] = useState(false)
  const [savedOutfitId, setSavedOutfitId] = useState<string | null>(null)
  const [calendarLoading, setCalendarLoading] = useState(false)
  const [calendarSaved, setCalendarSaved] = useState(false)
  const [exportingStory, setExportingStory] = useState(false)
  const [sharingToFeed, setSharingToFeed] = useState(false)
  const [sharedToFeed, setSharedToFeed] = useState(false)

  // AI Rating state
  const [ratingLoading, setRatingLoading] = useState(false)
  const [ratingError, setRatingError] = useState<string | null>(null)
  const [ratingResult, setRatingResult] = useState<RatingResult | null>(null)

  // VTON state (synced with Profile's VtonAvatarCard via localStorage)
  const [avatarPhoto, setAvatarPhoto] = useState<string | null>(() => {
    try {
      return localStorage.getItem(AVATAR_STORAGE_KEY)
    } catch {
      return null
    }
  })
  const [avatarMode, setAvatarMode] = useState<AvatarMode>(() => {
    try {
      const saved = localStorage.getItem(AVATAR_MODE_KEY) as AvatarMode | null
      if (saved === 'male' || saved === 'female' || saved === 'custom') return saved
      return localStorage.getItem(AVATAR_STORAGE_KEY) ? 'custom' : 'male'
    } catch {
      return 'male'
    }
  })
  const [tryOnLoading, setTryOnLoading] = useState(false)
  const [tryOnImage, setTryOnImage] = useState<string | null>(null)
  const [tryOnError, setTryOnError] = useState<string | null>(null)
  const [showMarketplace, setShowMarketplace] = useState(false)

  const selectedItems = useMemo(
    () =>
      selectedIds
        .map((id) => wardrobeItems.find((w) => String(w.id) === id))
        .filter(Boolean),
    [selectedIds, wardrobeItems]
  )

  const filteredWardrobe = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return wardrobeItems.filter((item) => {
      if (slotFilter !== 'all' && classifyGarmentSlot(item) !== slotFilter) return false
      if (!q) return true
      const hay = `${item.name || ''} ${item.color || ''} ${item.brand || ''} ${item.category_name || ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [wardrobeItems, slotFilter, searchQuery])

  const palette = useMemo(() => extractColorPalette(selectedItems), [selectedItems])
  const occasionMeta = OCCASIONS.find((o) => o.id === occasion) || OCCASIONS[0]
  const effectiveTitle = outfitName.trim() || `Мой образ · ${occasionMeta.label.split(' ')[0]}`

  const resetDerivedOutputs = () => {
    setSavedOutfitId(null)
    setCalendarSaved(false)
    setRatingResult(null)
    setRatingError(null)
    setTryOnImage(null)
    setTryOnError(null)
  }

  const toggleItem = (id: string) => {
    const strId = String(id)
    setSelectedIds((prev) => {
      if (prev.includes(strId)) {
        resetDerivedOutputs()
        return prev.filter((x) => x !== strId)
      }
      if (prev.length >= 8) {
        onNotify('Максимум 8 вещей в одном образе', 'info')
        return prev
      }
      resetDerivedOutputs()
      return [...prev, strId]
    })
  }

  const clearCanvas = () => {
    setSelectedIds([])
    setOutfitName('')
    resetDerivedOutputs()
  }

  const selectAvatarMode = (mode: AvatarMode) => {
    setAvatarMode(mode)
    setTryOnError(null)
    try {
      localStorage.setItem(AVATAR_MODE_KEY, mode)
    } catch {
      // ignore
    }
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setTryOnError(null)
    try {
      const dataUrl = await compressAvatarFile(file)
      setAvatarPhoto(dataUrl)
      selectAvatarMode('custom')
      try {
        localStorage.setItem(AVATAR_STORAGE_KEY, dataUrl)
      } catch {
        // ignore quota
      }
    } catch (err: any) {
      setTryOnError(err?.message || 'Не удалось загрузить фото аватара')
    } finally {
      e.target.value = ''
    }
  }

  // 1. Save / Remove from Favorites
  const handleToggleFavorite = async () => {
    if (!userId || selectedItems.length < 2 || savingFavorite) return
    setSavingFavorite(true)
    try {
      if (savedOutfitId) {
        const res = await apiRequest(OUTFIT_ENDPOINTS.outfitToggleFavorite(savedOutfitId), {
          method: 'DELETE',
        })
        if (res.ok) {
          setSavedOutfitId(null)
          onNotify('Образ удалён из избранного', 'info')
        } else {
          onNotify('Не удалось удалить из избранного', 'error')
        }
        return
      }

      const itemsData = selectedItems.map((item, idx) => ({
        wardrobe_item_id: item.id,
        order: idx + 1,
      }))

      const descParts = [
        ratingResult?.verdict ? `Оценка AI: ${ratingResult.overall_score}/10. ${ratingResult.verdict}` : 'Собрано вручную в конструкторе DressAI',
      ]

      const createRes = await apiRequest(OUTFIT_ENDPOINTS.outfits, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: effectiveTitle,
          description: descParts.join(' '),
          occasion: occasionMeta.db,
          style: 'casual',
          user_id: userId,
          items_data: itemsData,
        }),
      })

      if (!createRes.ok) {
        throw new Error('Ошибка создания образа')
      }
      const created = await createRes.json()
      if (!created?.id) throw new Error('Сервер не вернул ID образа')

      const favRes = await apiRequest(OUTFIT_ENDPOINTS.outfitToggleFavorite(created.id), {
        method: 'POST',
      })
      if (!favRes.ok) {
        throw new Error('Образ создан, но не добавлен в избранное')
      }

      setSavedOutfitId(created.id)
      onNotify('Образ сохранён в избранное! Теперь он есть в Гардеробе, Профиле и Календаре', 'success')
    } catch (err: any) {
      onNotify(err?.message || 'Ошибка сохранения образа', 'error')
    } finally {
      setSavingFavorite(false)
    }
  }

  // 2. Wear Today (Calendar + Cost-Per-Wear)
  const handleWearToday = async () => {
    if (selectedItems.length < 2 || calendarLoading || calendarSaved) return
    setCalendarLoading(true)
    try {
      const now = new Date()
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const res = await apiRequest(USER_ENDPOINTS.calendarEvents, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: today,
          event_type: effectiveTitle.slice(0, 60),
          outfit_id: savedOutfitId || null,
        }),
      })
      if (res.ok) {
        setCalendarSaved(true)
        const ids = selectedItems.map((it) => it.id).filter(Boolean)
        if (ids.length > 0) {
          apiRequest(WARDROBE_ENDPOINTS.markWorn, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ item_ids: ids }),
          }).catch(() => {})
        }
        onNotify('Образ добавлен в Календарь на сегодня!', 'success')
      } else {
        const err = await res.json().catch(() => ({}))
        const msg = err?.date?.[0] || err?.event_type?.[0] || err?.error || 'Не удалось добавить в календарь'
        onNotify(String(msg), 'error')
      }
    } catch {
      onNotify('Ошибка соединения с календарём', 'error')
    } finally {
      setCalendarLoading(false)
    }
  }

  // 3. Honest AI Outfit Rating
  const handleRateOutfit = async () => {
    if (selectedItems.length < 2 || ratingLoading) return
    setRatingLoading(true)
    setRatingError(null)
    setRatingResult(null)
    try {
      const res = await apiRequest(AI_ENDPOINTS.rateOutfit, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wardrobe_items: selectedItems,
          occasion,
          check_wardrobe: true,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.detail || `Ошибка сервера (${res.status})`)
      }
      setRatingResult(data)
    } catch (err: any) {
      setRatingError(err?.message || 'Не удалось оценить сочетание')
    } finally {
      setRatingLoading(false)
    }
  }

  // 4. Virtual Try-On (VTON)
  const handleTryOn = async (extraItems?: any[]) => {
    const itemsForTryOn = extraItems || selectedItems
    if (tryOnLoading || itemsForTryOn.length === 0) return
    if (avatarMode === 'custom' && !avatarPhoto) {
      avatarInputRef.current?.click()
      return
    }
    setTryOnLoading(true)
    setTryOnError(null)
    try {
      const res = await apiRequest(AI_ENDPOINTS.tryOn, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outfit_items: itemsForTryOn,
          avatar_image: avatarMode === 'custom' ? avatarPhoto : null,
          gender: avatarMode === 'female' ? 'female' : 'male',
          occasion,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Ошибка примерки (${res.status})`)
      }
      if (!data.image_data_url) {
        throw new Error('Сервер не вернул изображение примерки')
      }
      setTryOnImage(data.image_data_url)
    } catch (err: any) {
      setTryOnError(err?.message || 'Не удалось выполнить примерку')
    } finally {
      setTryOnLoading(false)
    }
  }

  const handleTryOnMarketplaceProduct = async (product: MarketplaceProduct, slot: string) => {
    const merged = [
      ...selectedItems,
      {
        id: product.id,
        name: product.name,
        category_name: slot,
        image: product.image_url,
      },
    ]
    await handleTryOn(merged)
  }

  // 5. Export Stories 9:16
  const handleShareToFeed = async () => {
    if (selectedItems.length < 2 || sharingToFeed) return
    const confirmed = window.confirm(
      'Опубликовать этот образ в открытую ленту DressAI? Другие пользователи увидят ваш ник, аватар и коллаж образа (артикулы WB, если есть, прикрепятся автоматически). Пост можно удалить в любой момент.'
    )
    if (!confirmed) return

    setSharingToFeed(true)
    try {
      const collageFile = await renderOutfitCollageFile({
        items: selectedItems.map((it) => ({
          name: it.name,
          image: resolveImg(it.image),
        })),
        tryOnImage,
        title: outfitName.trim() || 'Образ из конструктора',
        isDark,
      })

      // Auto-extract WB SKUs from items imported from Wildberries
      const authorItems: Array<{ title: string; wb_sku: string; url: string }> = []
      for (const it of selectedItems) {
        const src = String((it as any).source_url || '')
        const m = src.match(/wildberries\.ru\/catalog\/(\d+)/i)
        if (m && m[1]) {
          authorItems.push({
            title: it.name || `Товар WB #${m[1]}`,
            wb_sku: m[1],
            url: `https://www.wildberries.ru/catalog/${m[1]}/detail.aspx`,
          })
        }
      }

      const occLabel = OCCASIONS.find((o) => o.id === occasion)?.label.split('/')[0].trim() || ''
      const fd = new FormData()
      fd.append('post_type', tryOnImage ? 'photo_look' : 'flatlay')
      fd.append('image', collageFile)
      fd.append('caption', outfitName.trim() || 'Собрано в конструкторе DressAI')
      if (occLabel) fd.append('occasion', occLabel)
      if (savedOutfitId) fd.append('source_outfit_id', savedOutfitId)
      if (authorItems.length > 0) fd.append('author_items', JSON.stringify(authorItems))
      fd.append('public_consent', 'true')

      const res = await apiRequest(FEED_ENDPOINTS.posts, {
        method: 'POST',
        body: fd,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Не удалось опубликовать (${res.status})`)
      }
      setSharedToFeed(true)
      onNotify?.(
        authorItems.length > 0
          ? `Образ опубликован в ленту (+${authorItems.length} товаров WB автора)!`
          : 'Образ опубликован в ленту!',
        'success'
      )
    } catch (err: any) {
      onNotify?.(err?.message || 'Ошибка публикации в ленту', 'error')
    } finally {
      setSharingToFeed(false)
    }
  }

  const handleExportStory = async () => {
    if (selectedItems.length === 0 || exportingStory) return
    setExportingStory(true)
    try {
      const score = ratingResult?.overall_score ? ratingResult.overall_score * 10 : 85
      await exportOutfitStory916({
        outfit: {
          name: effectiveTitle,
          description: ratingResult?.verdict || 'Собрано в конструкторе образов DressAI',
          outfit: selectedItems,
        },
        displayTitle: effectiveTitle,
        score,
        isDark,
        tryOnImage,
        filename: 'dressai-custom-look-story.png',
      })
    } catch {
      onNotify('Не удалось экспортировать Stories', 'error')
    } finally {
      setExportingStory(false)
    }
  }

  const surfaceBg = isDark ? 'rgba(30, 32, 46, 0.92)' : '#FFFFFF'
  const tileBg = isDark ? 'rgba(255, 255, 255, 0.04)' : '#F8F7FC'
  const borderColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(200, 122, 134, 0.14)'
  const textColor = isDark ? '#F3F1FF' : '#1E1B2E'
  const mutedColor = isDark ? 'rgba(243, 241, 255, 0.62)' : 'rgba(30, 27, 46, 0.58)'

  const scoreColor = (s: number) => (s >= 7.5 ? '#10B981' : s >= 5.5 ? '#F59E0B' : '#EF4444')

  return (
    <div
      className="constructor-workspace"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
        gap: 20,
        alignItems: 'start',
      }}
    >
      {/* LEFT COLUMN: Categorized Wardrobe Picker */}
      <div
        style={{
          padding: 20,
          borderRadius: 22,
          background: surfaceBg,
          border: `1px solid ${borderColor}`,
          boxShadow: isDark
            ? '0 10px 30px rgba(0,0,0,0.3)'
            : '0 10px 30px rgba(200, 122, 134,0.06)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: textColor }}>
              👕 Вещи из гардероба
            </h3>
            <div style={{ fontSize: 12.5, color: mutedColor, marginTop: 2 }}>
              Нажимайте на вещи, чтобы собрать образ (поддерживается многослойность)
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                background: isDark ? 'rgba(200, 122, 134,0.25)' : 'rgba(200, 122, 134,0.1)',
                color: isDark ? '#EADCE0' : '#A95C69',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              {selectedIds.length} / 8
            </span>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={clearCanvas}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: `1px solid ${borderColor}`,
                  background: 'transparent',
                  color: mutedColor,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Очистить
              </button>
            )}
          </div>
        </div>

        {/* Search + Slot Filters */}
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="🔍 Поиск по названию, цвету, бренду..."
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '10px 13px',
            borderRadius: 12,
            border: `1px solid ${borderColor}`,
            background: isDark ? 'rgba(15,18,28,0.5)' : '#FAF9FE',
            color: textColor,
            fontSize: 13.5,
            outline: 'none',
          }}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {SLOT_FILTERS.map((f) => {
            const active = slotFilter === f.id
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSlotFilter(f.id)}
                style={{
                  padding: '6px 11px',
                  borderRadius: 999,
                  border: active ? '1.5px solid #C87A86' : `1px solid ${borderColor}`,
                  background: active
                    ? '#C87A86'
                    : tileBg,
                  color: active ? '#FFFFFF' : textColor,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span>{f.icon}</span>
                <span>{f.label}</span>
              </button>
            )
          })}
        </div>

        {/* Wardrobe Items Grid */}
        {wardrobeItems.length === 0 ? (
          <div
            style={{
              padding: 28,
              borderRadius: 16,
              background: tileBg,
              border: `1px dashed ${borderColor}`,
              textAlign: 'center',
              color: mutedColor,
              fontSize: 13.5,
            }}
          >
            В вашем гардеробе пока нет вещей. Добавьте одежду на вкладке «Гардероб».
          </div>
        ) : filteredWardrobe.length === 0 ? (
          <div
            style={{
              padding: 24,
              borderRadius: 16,
              background: tileBg,
              textAlign: 'center',
              color: mutedColor,
              fontSize: 13,
            }}
          >
            По этому фильтру ничего не найдено
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))',
              gap: 10,
              maxHeight: 620,
              overflowY: 'auto',
              paddingRight: 2,
            }}
          >
            {filteredWardrobe.map((item) => {
              const idStr = String(item.id)
              const isPicked = selectedIds.includes(idStr)
              const imgUrl = resolveImg(item.image || item.image_url)
              return (
                <button
                  key={idStr}
                  type="button"
                  onClick={() => toggleItem(idStr)}
                  style={{
                    padding: 8,
                    borderRadius: 14,
                    border: isPicked ? '2px solid #C87A86' : `1px solid ${borderColor}`,
                    background: isPicked
                      ? isDark
                        ? 'rgba(200, 122, 134,0.22)'
                        : 'rgba(200, 122, 134,0.08)'
                      : tileBg,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    textAlign: 'left',
                    position: 'relative',
                    minWidth: 0,
                    transition: 'all 0.14s ease',
                  }}
                >
                  {isPicked && (
                    <span
                      style={{
                        position: 'absolute',
                        top: 6,
                        right: 6,
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        background: '#C87A86',
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 2,
                      }}
                    >
                      ✓
                    </span>
                  )}
                  <div
                    style={{
                      width: '100%',
                      aspectRatio: '1',
                      borderRadius: 10,
                      overflow: 'hidden',
                      background: isDark ? 'rgba(255,255,255,0.04)' : '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <span style={{ fontSize: 24, opacity: 0.4 }}>👕</span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: textColor,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      width: '100%',
                    }}
                    title={item.name}
                  >
                    {item.name}
                  </div>
                  {item.category_name && (
                    <div
                      style={{
                        fontSize: 10,
                        color: mutedColor,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        width: '100%',
                      }}
                    >
                      {item.category_name}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Live Lookbook Canvas & Studio Controls */}
      <div
        style={{
          padding: 20,
          borderRadius: 22,
          background: surfaceBg,
          border: `1px solid ${borderColor}`,
          boxShadow: isDark
            ? '0 10px 30px rgba(0,0,0,0.3)'
            : '0 10px 30px rgba(200, 122, 134,0.06)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          minWidth: 0,
        }}
      >
        {/* Title & Occasion */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: textColor }}>
              🎨 Холст образа
            </h3>
            {palette.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                {palette.map((c) => (
                  <span
                    key={c.hex}
                    title={c.label}
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      background: c.hex,
                      border: '2px solid rgba(200, 122, 134,0.25)',
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          <input
            type="text"
            value={outfitName}
            onChange={(e) => setOutfitName(e.target.value)}
            placeholder="Название образа (например: Офис в пятницу)"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '10px 13px',
              borderRadius: 11,
              border: `1px solid ${borderColor}`,
              background: isDark ? 'rgba(15,18,28,0.5)' : '#FAF9FE',
              color: textColor,
              fontSize: 13.5,
              fontWeight: 600,
              outline: 'none',
            }}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {OCCASIONS.map((occ) => {
              const active = occasion === occ.id
              return (
                <button
                  key={occ.id}
                  type="button"
                  onClick={() => setOccasion(occ.id)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 999,
                    border: active ? '1.5px solid #C87A86' : `1px solid ${borderColor}`,
                    background: active ? 'rgba(200, 122, 134,0.14)' : 'transparent',
                    color: active ? (isDark ? '#EADCE0' : '#A95C69') : mutedColor,
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {occ.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Live Flat-Lay Preview OR Empty Canvas */}
        {selectedItems.length === 0 ? (
          <div
            style={{
              padding: '44px 20px',
              borderRadius: 18,
              background: tileBg,
              border: `1.5px dashed ${borderColor}`,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 38 }}>👗</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: textColor }}>
              Выберите вещи слева
            </div>
            <div style={{ fontSize: 12.5, color: mutedColor, maxWidth: 280, lineHeight: 1.45 }}>
              Они автоматически выстроятся в Flat-Lay раскладку — потом можно примерить на аватара, оценить AI и сохранить
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <OutfitFlatLayCanvas items={selectedItems} isDark={isDark} />

            {/* Selected Items Removable Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {selectedItems.map((it) => (
                <span
                  key={it.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 9px',
                    borderRadius: 999,
                    background: tileBg,
                    border: `1px solid ${borderColor}`,
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: textColor,
                  }}
                >
                  <span style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {it.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleItem(String(it.id))}
                    aria-label="Убрать вещь"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: mutedColor,
                      cursor: 'pointer',
                      fontSize: 13,
                      padding: 0,
                      lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Primary Row: Rate AI + Try On Avatar */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <Button
              type="button"
              onClick={handleRateOutfit}
              disabled={selectedItems.length < 2 || ratingLoading}
              style={{
                background: '#C87A86',
                border: 'none',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 13,
                padding: '10px 12px',
              }}
            >
              {ratingLoading ? '⏳ Оцениваю...' : '⚖️ Оценить AI'}
            </Button>

            <Button
              type="button"
              onClick={() => handleTryOn()}
              disabled={selectedItems.length === 0 || tryOnLoading}
              style={{
                background: '#C87A86',
                border: 'none',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 13,
                padding: '10px 12px',
              }}
            >
              {tryOnLoading ? '⏳ Примеряю...' : '🧍 На аватаре'}
            </Button>
          </div>

          {/* Avatar Mode Quick Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              flexWrap: 'wrap',
              padding: '8px 10px',
              borderRadius: 12,
              background: tileBg,
              border: `1px solid ${borderColor}`,
            }}
          >
            <span style={{ fontSize: 11.5, fontWeight: 700, color: mutedColor }}>Аватар:</span>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {(['male', 'female', 'custom'] as AvatarMode[]).map((mode) => {
                const active = avatarMode === mode
                const label =
                  mode === 'male' ? '👨 Мужчина' : mode === 'female' ? '👩 Женщина' : avatarPhoto ? '📷 Своё фото' : '📷 Загрузить'
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      if (mode === 'custom' && !avatarPhoto) {
                        avatarInputRef.current?.click()
                      } else {
                        selectAvatarMode(mode)
                      }
                    }}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 999,
                      border: active ? '1.5px solid #C87A86' : `1px solid ${borderColor}`,
                      background: active ? 'rgba(200, 122, 134,0.16)' : 'transparent',
                      color: active ? (isDark ? '#EADCE0' : '#A95C69') : textColor,
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {label}
                  </button>
                )
              })}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarUpload}
              />
            </div>
          </div>

          {/* Secondary Row: Save, Calendar, Stories, Complete with AI */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Button
              type="button"
              onClick={handleToggleFavorite}
              disabled={selectedItems.length < 2 || savingFavorite}
              style={{
                flex: '1 1 150px',
                background: savedOutfitId ? '#10B981' : 'var(--color-accent)',
                color: '#FFFFFF',
                border: 'none',
                fontSize: 12.5,
                fontWeight: 700,
              }}
            >
              {savingFavorite
                ? '⏳ Сохраняю...'
                : savedOutfitId
                  ? '✓ В избранном'
                  : '⭐ В избранное'}
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={handleWearToday}
              disabled={selectedItems.length < 2 || calendarLoading || calendarSaved}
              style={{ fontSize: 12.5 }}
            >
              {calendarLoading ? '⏳...' : calendarSaved ? '✓ В календаре' : '📅 Надеть сегодня'}
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={handleExportStory}
              disabled={selectedItems.length === 0 || exportingStory}
              style={{ fontSize: 12.5 }}
            >
              {exportingStory ? '⏳...' : '📱 Stories 9:16'}
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={handleShareToFeed}
              disabled={selectedItems.length < 2 || sharingToFeed || sharedToFeed}
              style={{ fontSize: 12.5, borderColor: 'rgba(200, 122, 134,0.4)' }}
            >
              {sharingToFeed ? '⏳ Публикую...' : sharedToFeed ? '✓ В ленте' : '📤 В ленту'}
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowMarketplace((v) => !v)}
              disabled={selectedItems.length === 0}
              style={{ fontSize: 12.5 }}
            >
              {showMarketplace ? '🛍️ Скрыть подборку' : '🛍️ Что докупить?'}
            </Button>
          </div>
        </div>

        {/* VTON Result Block */}
        {(tryOnError || tryOnImage) && (
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: tileBg,
              border: `1px solid ${borderColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13.5, fontWeight: 800, color: textColor }}>
                🧍 Результат примерки
              </span>
              {tryOnImage && (
                <a
                  href={tryOnImage}
                  download="dressai-constructor-tryon.png"
                  style={{ fontSize: 12, fontWeight: 700, color: '#C87A86', textDecoration: 'none' }}
                >
                  📥 Скачать PNG
                </a>
              )}
            </div>
            {tryOnError && (
              <div style={{ fontSize: 12.5, color: '#EF4444', fontWeight: 600 }}>
                ⚠️ {tryOnError}
              </div>
            )}
            {tryOnImage && (
              <img
                src={tryOnImage}
                alt="Виртуальная примерка"
                style={{
                  width: '100%',
                  maxHeight: 420,
                  objectFit: 'contain',
                  borderRadius: 12,
                  background: isDark ? '#141622' : '#FFFFFF',
                }}
              />
            )}
          </div>
        )}

        {/* AI Rating Result Block */}
        {(ratingError || ratingResult) && (
          <div
            style={{
              padding: 16,
              borderRadius: 16,
              background: tileBg,
              border: `1px solid ${borderColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {ratingError ? (
              <div style={{ fontSize: 13, color: '#EF4444', fontWeight: 600 }}>
                ⚠️ {ratingError}
              </div>
            ) : ratingResult?.status === 'not_an_outfit' ? (
              <div style={{ fontSize: 13, color: '#F59E0B', fontWeight: 600 }}>
                {ratingResult.message || 'Добавьте минимум 2 сочетающиеся вещи для оценки'}
              </div>
            ) : ratingResult ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 16,
                      background: scoreColor(ratingResult.overall_score || 0),
                      color: '#FFFFFF',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ fontSize: 20, fontWeight: 900, lineHeight: 1 }}>
                      {ratingResult.overall_score}
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 700, opacity: 0.9 }}>/ 10</span>
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: textColor, lineHeight: 1.4 }}>
                    {ratingResult.verdict}
                  </div>
                </div>

                {ratingResult.scores && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {METRIC_LABELS.map(({ key, label }) => {
                      const val = ratingResult.scores?.[key] ?? 0
                      return (
                        <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                            <span style={{ color: mutedColor }}>{label}</span>
                            <strong style={{ color: textColor }}>{val}/10</strong>
                          </div>
                          <div style={{ height: 5, borderRadius: 4, background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(200, 122, 134,0.12)', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(100, val * 10)}%`, height: '100%', background: scoreColor(val), borderRadius: 4 }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {ratingResult.strengths && ratingResult.strengths.length > 0 && (
                  <div style={{ fontSize: 12.5, lineHeight: 1.45 }}>
                    <div style={{ fontWeight: 700, color: '#10B981', marginBottom: 3 }}>✅ Что работает хорошо:</div>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {ratingResult.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {ratingResult.quick_fixes && ratingResult.quick_fixes.length > 0 && (
                  <div style={{ fontSize: 12.5, lineHeight: 1.45 }}>
                    <div style={{ fontWeight: 700, color: '#F59E0B', marginBottom: 3 }}>⚡ Что стоит поправить:</div>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {ratingResult.quick_fixes.map((fix, i) => (
                        <li key={i}>{fix}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {ratingResult.wardrobe_swap && (
                  <div
                    style={{
                      padding: '9px 11px',
                      borderRadius: 10,
                      background: isDark ? 'rgba(200, 122, 134,0.16)' : 'rgba(200, 122, 134,0.08)',
                      fontSize: 12.5,
                      lineHeight: 1.4,
                    }}
                  >
                    <b>👕 Совет по гардеробу:</b> {ratingResult.wardrobe_swap}
                  </div>
                )}

                {selectedIds.length > 0 && (
                  <Button
                    type="button"
                    onClick={() => onCompleteWithAI(selectedIds, buildRatingNotes(ratingResult), true)}
                    style={{
                      marginTop: 4,
                      width: '100%',
                      fontSize: 13,
                      fontWeight: 700,
                      background: '#C87A86',
                      color: '#fff',
                      border: 'none',
                    }}
                  >
                    ✨ Дособрать образ по этому совету
                  </Button>
                )}
              </>
            ) : null}
          </div>
        )}

        {/* Marketplace Additions (Optional) */}
        {showMarketplace && selectedItems.length > 0 && (
          <MarketplaceRecommendations
            mode="outfit"
            items={selectedItems}
            isDark={isDark}
            occasion={occasionMeta.label}
            onTryOnProduct={handleTryOnMarketplaceProduct}
          />
        )}
      </div>
    </div>
  )
}
