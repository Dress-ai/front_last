import { useEffect, useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import Button from '../../../components/ui/Button'
import { AI_ENDPOINTS, USER_ENDPOINTS, WARDROBE_ENDPOINTS, apiRequest } from '../../../config/api'
import type { GeneratedOutfit } from '../../../types/outfit'
import OutfitFlatLayCanvas, { extractColorPalette } from './OutfitFlatLayCanvas'
import MarketplaceRecommendations, { type MarketplaceProduct } from '../../../components/MarketplaceRecommendations'
import { exportOutfitStory916 } from '../../../utils/storyExporter'

const AVATAR_STORAGE_KEY = 'dressai_vton_avatar'
const AVATAR_MODE_KEY = 'dressai_vton_mode'

type AvatarMode = 'male' | 'female' | 'custom'

function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Некорректный формат изображения'))
      img.onload = () => {
        const maxSide = 1024
        let { width, height } = img
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(reader.result as string)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.88))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

interface OutfitDetailsModalProps {
  outfit: GeneratedOutfit | null
  outfitIndex: number | null
  isDark: boolean
  isFavorite: boolean
  feedbackLoading: boolean
  onClose: () => void
  onAddToFavorites: (index: number) => void
  onRegenerateItem: (item: any, fullOutfit: any[], outfitIndex: number) => Promise<void> | void
  onFeedback: (index: number, type: 'like' | 'dislike', modalEl: HTMLElement | null) => void
}

export default function OutfitDetailsModal({
  outfit,
  outfitIndex,
  isDark,
  isFavorite,
  feedbackLoading,
  onClose,
  onAddToFavorites,
  onRegenerateItem,
  onFeedback
}: OutfitDetailsModalProps) {
  const modalRef = useRef<HTMLDivElement>(null)
  const posterRef = useRef<HTMLDivElement>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const [exporting, setExporting] = useState(false)
  const [exportingStory, setExportingStory] = useState(false)
  const [calendarSaved, setCalendarSaved] = useState(false)
  const [calendarLoading, setCalendarLoading] = useState(false)
  const [calendarError, setCalendarError] = useState<string | null>(null)
  const [replacingItem, setReplacingItem] = useState<{ id: string; name: string } | null>(null)

  const handleReplaceClick = async (item: any) => {
    if (!outfit || outfitIndex === null || replacingItem) return
    const id = String(item.id || item.item_id || '')
    setReplacingItem({ id, name: item.name || 'вещь' })
    try {
      await onRegenerateItem(item, outfit.outfit || [], outfitIndex)
    } finally {
      setReplacingItem(null)
    }
  }

  // Virtual Try-On (VTON) state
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
  const [tryOnProvider, setTryOnProvider] = useState<string | null>(null)
  const [tryOnError, setTryOnError] = useState<string | null>(null)

  useEffect(() => {
    setTryOnImage(null)
    setTryOnProvider(null)
    setTryOnError(null)
    setCalendarSaved(false)
    setCalendarError(null)
  }, [outfitIndex])

  if (!outfit || outfitIndex === null) return null

  const score = outfit.confidence ? outfit.confidence * 100 : 75
  const scoreColor = score >= 75 ? '#10B981' : score >= 55 ? '#F59E0B' : '#C87A86'
  const palette = extractColorPalette(outfit.outfit || [])
  const displayTitle = outfit.name && outfit.name !== 'Образ' ? outfit.name : `Образ #${outfitIndex + 1}`

  const handleExportPoster = async () => {
    if (!posterRef.current || exporting) return
    setExporting(true)
    try {
      const canvas = await html2canvas(posterRef.current, {
        useCORS: true,
        allowTaint: true,
        scale: 2,
        backgroundColor: isDark ? '#191826' : '#FAF8FF',
      })
      const link = document.createElement('a')
      link.download = `dressai-look-${outfitIndex + 1}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (e) {
      console.error('Failed to export lookbook poster:', e)
    } finally {
      setExporting(false)
    }
  }

  const handleExportStory = async () => {
    if (exportingStory) return
    setExportingStory(true)
    try {
      await exportOutfitStory916({
        outfit,
        displayTitle,
        score,
        isDark,
        tryOnImage,
        filename: `dressai-story-${outfitIndex + 1}.png`,
      })
    } catch (e) {
      console.error('Failed to export 9:16 story:', e)
    } finally {
      setExportingStory(false)
    }
  }

  const handleScheduleToday = async () => {
    if (calendarLoading || calendarSaved) return
    setCalendarLoading(true)
    setCalendarError(null)
    try {
      const now = new Date()
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const eventLabel = displayTitle.slice(0, 60) || 'Образ дня'

      const res = await apiRequest(USER_ENDPOINTS.calendarEvents, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: today,
          event_type: eventLabel,
        }),
      })
      if (res.ok) {
        setCalendarSaved(true)
        const itemIds = (outfit.outfit || [])
          .map((it: any) => it.id || it.item_id)
          .filter(Boolean)
        if (itemIds.length > 0) {
          apiRequest(WARDROBE_ENDPOINTS.markWorn, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ item_ids: itemIds }),
          }).catch(() => {})
        }
      } else {
        const errData = await res.json().catch(() => ({}))
        const msg =
          errData?.date?.[0] ||
          errData?.event_type?.[0] ||
          errData?.error ||
          errData?.detail ||
          'Не удалось добавить в календарь (возможно, уже 3 события на сегодня)'
        setCalendarError(String(msg))
      }
    } catch (e) {
      console.error('Failed to add outfit to calendar:', e)
      setCalendarError('Ошибка соединения с календарём')
    } finally {
      setCalendarLoading(false)
    }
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
        // Ignore quota errors; avatar still works for current session
      }
    } catch (err: any) {
      setTryOnError(err?.message || 'Не удалось загрузить фото аватара')
    } finally {
      e.target.value = ''
    }
  }

  const handleVirtualTryOn = async () => {
    if (tryOnLoading || !outfit.outfit?.length) return
    if (avatarMode === 'custom' && !avatarPhoto) {
      avatarInputRef.current?.click()
      return
    }
    setTryOnLoading(true)
    setTryOnError(null)
    try {
      const res = await apiRequest(AI_ENDPOINTS.tryOn, {
        method: 'POST',
        body: JSON.stringify({
          outfit_items: outfit.outfit,
          avatar_image: avatarMode === 'custom' ? avatarPhoto : null,
          gender: avatarMode === 'female' ? 'female' : 'male',
          occasion: 'casual',
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Ошибка сервера (${res.status})`)
      }
      if (!data.image_data_url) {
        throw new Error('Сервер не вернул изображение примерки')
      }
      setTryOnImage(data.image_data_url)
      setTryOnProvider(data.provider || null)
    } catch (err: any) {
      setTryOnError(err?.message || 'Не удалось выполнить виртуальную примерку')
    } finally {
      setTryOnLoading(false)
    }
  }

  const handleDownloadTryOn = () => {
    if (!tryOnImage) return
    const link = document.createElement('a')
    link.download = `dressai-tryon-${outfitIndex + 1}.png`
    link.href = tryOnImage
    link.click()
  }

  const handleTryOnMarketplaceProduct = async (product: MarketplaceProduct, slot: string) => {
    if (tryOnLoading) return
    setTryOnLoading(true)
    setTryOnError(null)
    try {
      const categoryMap: Record<string, string> = {
        outerwear: 'Куртка',
        top: 'Верх',
        bottom: 'Брюки',
        shoes: 'Обувь',
        bag: 'Сумка',
        accessory: 'Аксессуар',
      }
      const wbItem = {
        id: `wb-${product.id}`,
        name: product.name,
        category_name: categoryMap[slot] || 'Верх',
        image_url: product.image_url,
      }
      const res = await apiRequest(AI_ENDPOINTS.tryOn, {
        method: 'POST',
        body: JSON.stringify({
          outfit_items: [wbItem],
          avatar_image: avatarMode === 'custom' ? avatarPhoto : null,
          gender: avatarMode === 'female' ? 'female' : 'male',
          occasion: 'casual',
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Ошибка сервера (${res.status})`)
      }
      if (!data.image_data_url) {
        throw new Error('Сервер не вернул изображение примерки')
      }
      setTryOnImage(data.image_data_url)
      setTryOnProvider(`${data.provider || 'vton'} · WB`)
      modalRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err: any) {
      setTryOnError(err?.message || 'Не удалось примерить товар с Wildberries')
    } finally {
      setTryOnLoading(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 16
      }}
      onClick={onClose}
    >
      <div
        ref={modalRef}
        className="outfit-details-modal"
        style={{
          background: isDark ? 'rgba(26, 26, 38, 0.98)' : 'rgba(255, 255, 255, 0.98)',
          borderRadius: 24,
          padding: 24,
          maxWidth: 820,
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: 18
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            background: 'transparent',
            border: 'none',
            fontSize: 24,
            cursor: 'pointer',
            color: 'inherit',
            lineHeight: 1,
            zIndex: 10
          }}
        >
          ×
        </button>

        {/* Exportable Lookbook Poster Card */}
        <div
          ref={posterRef}
          style={{
            borderRadius: 20,
            padding: 16,
            background: isDark ? '#1e1c2e' : '#faf8ff',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingRight: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>{displayTitle}</h2>
              {outfit.confidence && (
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 20,
                    background: isDark ? 'rgba(16, 185, 129, 0.2)' : 'rgba(5, 150, 105, 0.1)',
                    color: isDark ? '#34d399' : '#059669',
                    fontSize: 12,
                    fontWeight: 600
                  }}
                >
                  {score.toFixed(0)}% гармония
                </span>
              )}
            </div>

            {palette.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, opacity: 0.65 }}>Палитра:</span>
                {palette.map((c) => (
                  <span
                    key={c.hex}
                    title={c.label}
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      background: c.hex,
                      border: `1.5px solid ${isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.18)'}`,
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          <OutfitFlatLayCanvas items={outfit.outfit || []} isDark={isDark} />

          {outfit.description && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(200, 122, 134,0.06)',
                fontSize: 13,
                lineHeight: 1.5,
              }}
            >
              <b>💬 Комментарий стилиста:</b> {outfit.description}
            </div>
          )}
        </div>

        {/* Virtual Try-On / AI Lookbook Panel */}
        <div
          style={{
            borderRadius: 16,
            padding: 14,
            background: isDark ? 'rgba(200, 122, 134, 0.08)' : 'rgba(200, 122, 134, 0.05)',
            border: `1px solid ${isDark ? 'rgba(200, 122, 134, 0.28)' : 'rgba(200, 122, 134, 0.2)'}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 48,
                  height: 64,
                  borderRadius: 10,
                  overflow: 'hidden',
                  background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(200, 122, 134,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  border: `1.5px solid ${isDark ? 'rgba(217, 141, 153,0.45)' : 'rgba(200, 122, 134,0.35)'}`,
                }}
              >
                <img
                  src={
                    avatarMode === 'custom' && avatarPhoto
                      ? avatarPhoto
                      : avatarMode === 'female'
                        ? '/avatars/female.jpg'
                        : '/avatars/male.jpg'
                  }
                  alt="Выбранный аватар"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>✨ Виртуальная примерка</div>
                <div style={{ fontSize: 12, opacity: 0.72, marginBottom: 6 }}>
                  Выберите готовую модель или загрузите своё фото в полный рост
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      { id: 'male' as const, label: '👨 Мужчина' },
                      { id: 'female' as const, label: '👩 Женщина' },
                    ]
                  ).map((preset) => {
                    const active = avatarMode === preset.id
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={tryOnLoading}
                        onClick={() => selectAvatarMode(preset.id)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          border: active
                            ? '1.5px solid #C87A86'
                            : `1px solid ${isDark ? 'rgba(255,255,255,0.18)' : 'rgba(200, 122, 134,0.22)'}`,
                          background: active
                            ? isDark
                              ? 'rgba(200, 122, 134,0.3)'
                              : 'rgba(200, 122, 134,0.14)'
                            : 'transparent',
                          color: 'inherit',
                        }}
                      >
                        {preset.label}
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    disabled={tryOnLoading}
                    onClick={() => {
                      if (avatarPhoto && avatarMode !== 'custom') {
                        selectAvatarMode('custom')
                      } else {
                        avatarInputRef.current?.click()
                      }
                    }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      border:
                        avatarMode === 'custom'
                          ? '1.5px solid #C87A86'
                          : `1px solid ${isDark ? 'rgba(255,255,255,0.18)' : 'rgba(200, 122, 134,0.22)'}`,
                      background:
                        avatarMode === 'custom'
                          ? isDark
                            ? 'rgba(200, 122, 134,0.3)'
                            : 'rgba(200, 122, 134,0.14)'
                          : 'transparent',
                      color: 'inherit',
                    }}
                  >
                    {avatarPhoto ? '📷 Своё фото' : '📷 Загрузить своё'}
                  </button>
                  {avatarMode === 'custom' && avatarPhoto && (
                    <button
                      type="button"
                      disabled={tryOnLoading}
                      onClick={() => avatarInputRef.current?.click()}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 999,
                        fontSize: 11,
                        cursor: 'pointer',
                        border: 'none',
                        background: 'transparent',
                        color: 'inherit',
                        opacity: 0.7,
                        textDecoration: 'underline',
                      }}
                    >
                      сменить
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                style={{ display: 'none' }}
              />
              <Button
                onClick={handleVirtualTryOn}
                disabled={tryOnLoading}
                style={{
                  background: '#C87A86',
                  color: '#fff',
                  fontSize: 13,
                }}
              >
                {tryOnLoading ? '⏳ Примеряем (~20-40с)...' : '✨ Примерить на аватаре'}
              </Button>
            </div>
          </div>

          {tryOnError && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: isDark ? 'rgba(239, 68, 68, 0.16)' : 'rgba(239, 68, 68, 0.1)',
                color: isDark ? '#fca5a5' : '#b91c1c',
                fontSize: 12,
                lineHeight: 1.45,
              }}
            >
              ⚠️ {tryOnError}
            </div>
          )}

          {tryOnImage && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
                padding: 12,
                borderRadius: 14,
                background: isDark ? 'rgba(0,0,0,0.28)' : '#ffffff',
              }}
            >
              <img
                src={tryOnImage}
                alt="Результат виртуальной примерки"
                style={{
                  maxHeight: 460,
                  maxWidth: '100%',
                  borderRadius: 12,
                  objectFit: 'contain',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
                }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {tryOnProvider && (
                  <span style={{ fontSize: 11, opacity: 0.65 }}>
                    Провайдер: {tryOnProvider}
                  </span>
                )}
                <Button variant="ghost" onClick={handleDownloadTryOn} style={{ fontSize: 12 }}>
                  📥 Скачать примерку
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Marketplace Recommendations for this Outfit */}
        {outfit.outfit && outfit.outfit.length > 0 && (
          <MarketplaceRecommendations
            mode="outfit"
            items={outfit.outfit}
            isDark={isDark}
            defaultGender={avatarMode === 'female' ? 'female' : 'male'}
            onTryOnProduct={handleTryOnMarketplaceProduct}
            tryOnBusy={tryOnLoading}
          />
        )}

        {/* Interactive items strip (replace individual garment) */}
        {outfit.outfit && outfit.outfit.length > 0 && (
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 10px' }}>Вещи в образе (можно заменить любую)</h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))',
                gap: 10
              }}
            >
              {outfit.outfit.map((item: any, idx: number) => (
                <div
                  key={item.id || item.item_id || idx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    padding: 10,
                    borderRadius: 12,
                    background: isDark ? 'rgba(93,93,114,0.15)' : 'rgba(200,179,253,0.1)',
                    border: `1px solid ${isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.3)'}`
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      aspectRatio: '1',
                      borderRadius: 8,
                      overflow: 'hidden',
                      background: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.7)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 4,
                    }}
                  >
                    {item.image || item.image_url ? (
                      <img
                        src={item.image || item.image_url}
                        alt={item.name || 'Вещь'}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <div style={{ fontSize: 28 }}>👕</div>
                    )}
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 600, textAlign: 'center', lineHeight: 1.2 }}>
                    {item.name || 'Вещь'}
                  </span>
                  {item.category_name && (
                    <span style={{ fontSize: 10, opacity: 0.65 }}>{item.category_name}</span>
                  )}
                  <Button
                    variant="ghost"
                    size="md"
                    disabled={Boolean(replacingItem)}
                    onClick={() => handleReplaceClick(item)}
                    style={{
                      fontSize: 11,
                      padding: '4px 8px',
                      opacity: replacingItem && replacingItem.id !== String(item.id || item.item_id || '') ? 0.5 : 1,
                    }}
                  >
                    {replacingItem?.id === String(item.id || item.item_id || '')
                      ? '⏳ Подбираю...'
                      : '🔄 Заменить'}
                  </Button>
                </div>
              ))}
            </div>
            {replacingItem && (
              <div
                style={{
                  marginTop: 10,
                  padding: '10px 14px',
                  borderRadius: 12,
                  background: isDark ? 'rgba(200, 122, 134, 0.18)' : '#FAF6F7',
                  border: '1px solid rgba(200, 122, 134, 0.35)',
                  color: isDark ? '#F5DCE0' : '#8C4350',
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span>⏳</span>
                <span>AI-стилист подбирает замену для «{replacingItem.name}» — подождите пару секунд...</span>
              </div>
            )}
          </div>
        )}

        {/* Compatibility bar */}
        <div
          style={{
            padding: 14,
            borderRadius: 12,
            background: isDark ? 'rgba(93,93,114,0.1)' : 'rgba(200,179,253,0.1)',
            border: `1px solid ${isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.3)'}`
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Совместимость элементов</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: scoreColor }}>{score.toFixed(0)}%</span>
          </div>
          <div
            style={{
              width: '100%',
              height: 8,
              borderRadius: 4,
              background: isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.2)',
              overflow: 'hidden'
            }}
          >
            <div style={{ width: `${score}%`, height: '100%', background: scoreColor, borderRadius: 4 }} />
          </div>
        </div>

        {/* Actions & Feedback */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <Button
              variant="ghost"
              onClick={handleExportPoster}
              disabled={exporting}
              style={{ fontSize: 13 }}
            >
              {exporting ? '⏳ Сохраняю...' : '📥 Скачать PNG'}
            </Button>
            <Button
              variant="ghost"
              onClick={handleExportStory}
              disabled={exportingStory}
              style={{ fontSize: 13 }}
            >
              {exportingStory ? '⏳ Рендер 9:16...' : '📱 Stories 9:16'}
            </Button>
            <Button
              variant="ghost"
              onClick={handleScheduleToday}
              disabled={calendarLoading || calendarSaved}
              style={{ fontSize: 13 }}
              title={calendarError || undefined}
            >
              {calendarLoading
                ? '⏳ Добавляю...'
                : calendarSaved
                  ? '✓ В календаре на сегодня'
                  : '📅 Надеть сегодня'}
            </Button>
            {calendarError && (
              <span style={{ fontSize: 11.5, color: '#EF4444', fontWeight: 600 }}>
                ⚠️ {calendarError}
              </span>
            )}
          </div>

          <Button
            onClick={() => onAddToFavorites(outfitIndex)}
            style={{
              background: isFavorite ? '#27ae60' : 'var(--color-accent)',
              color: '#fff'
            }}
          >
            {isFavorite ? '✓ В избранном' : '⭐ В избранное'}
          </Button>
        </div>
      </div>
    </div>
  )
}
