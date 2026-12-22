import { useRef, useState } from 'react'
import { Camera, Check, RefreshCw, RotateCcw, Shirt, Sparkles, Tag, Trash2 } from 'lucide-react'
import Button from '../../../components/ui/Button'
import EditableField from './EditableField'
import InfoField from './InfoField'
import type { WardrobeItem, Category } from '../../../types/wardrobe'
import { SEASON_OPTIONS, STYLE_OPTIONS } from '../../../constants/wardrobe'
import { WARDROBE_ENDPOINTS, apiRequest } from '../../../config/api'
import { useEscapeKey } from '../../../hooks/useEscapeKey'

interface WardrobeDetailModalProps {
  item: WardrobeItem
  isDark: boolean
  categories: Category[]
  detailedAnalysis: string | null
  loadingAnalysis: boolean
  loading: boolean
  onClose: () => void
  onRemove: (id: string) => void
  onRetryAnalysis: () => void
  onUpdateField: (fieldName: string, value: string, fieldLabel: string) => void
  onItemUpdated?: (item: WardrobeItem) => void
}

const ANALYSIS_KEY_ICONS: Record<string, string> = {
  'КАТЕГОРИЯ': '🏷',
  'ПОДКАТЕГОРИЯ': '📌',
  'ВИД СЗАДИ': '🔄',
  'ТИП ОДЕЖДЫ': '👕',
  'ТИП АКСЕССУАРА': '👜',
  'БРЕНД': '🏷',
  'БРЕНД И МОДЕЛЬ': '🏷',
  'ЦВЕТ': '🎨',
  'МАТЕРИАЛ': '🧵',
  'ДЛЯ КАКОЙ ПОГОДЫ': '🌤',
  'СТИЛЬ/ФАСОН': '✨',
  'СТИЛЬ': '✨',
  'ОСОБЕННОСТИ': '📌',
  'СЕЗОН': '🍂',
}

function parseAnalysisLines(text: string): Array<{ key: string; value: string }> {
  const rows: Array<{ key: string; value: string }> = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const idx = line.indexOf(':')
    if (idx > 1 && idx < 32) {
      const key = line.slice(0, idx).replace(/^[-•*]\s*/, '').trim()
      const value = line.slice(idx + 1).trim()
      if (key && value) {
        rows.push({ key, value })
      }
    }
  }
  return rows
}

export default function WardrobeDetailModal({
  item,
  isDark,
  categories,
  detailedAnalysis,
  loadingAnalysis,
  loading,
  onClose,
  onRemove,
  onRetryAnalysis,
  onUpdateField,
  onItemUpdated
}: WardrobeDetailModalProps) {
  useEscapeKey(true, onClose)
  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front')
  const [uploadingBack, setUploadingBack] = useState(false)
  const [backError, setBackError] = useState<string | null>(null)
  const [backSuccess, setBackSuccess] = useState<string | null>(null)
  const backInputRef = useRef<HTMLInputElement>(null)

  const [priceDraft, setPriceDraft] = useState<string>(() =>
    (item as any).price != null ? String(Math.round(Number((item as any).price))) : ''
  )
  const [wearCount, setWearCount] = useState<number>(() => Number((item as any).wear_count || 0))
  const [wornLoading, setWornLoading] = useState(false)
  const [wornMarked, setWornMarked] = useState(false)
  const [priceSaved, setPriceSaved] = useState(false)

  const handleBackFileSelected = async (file?: File) => {
    if (!file || uploadingBack) return
    setBackError(null)
    setBackSuccess(null)
    setUploadingBack(true)
    try {
      const formData = new FormData()
      formData.append('back_image', file)
      const res = await apiRequest(`${WARDROBE_ENDPOINTS.itemDetail(item.id)}upload_back_image/`, {
        method: 'POST',
        body: formData,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setBackError(data.error || 'Фото не прошло AI-модерацию')
        return
      }
      if (data.item && onItemUpdated) {
        onItemUpdated(data.item)
      }
      setActiveSide('back')
      setBackSuccess('Вид сзади прошёл AI-модерацию и сохранён!')
      // Refresh item after 3s to show cutout without background
      setTimeout(async () => {
        try {
          const r = await apiRequest(WARDROBE_ENDPOINTS.itemDetail(item.id), { method: 'GET' })
          if (r.ok && onItemUpdated) {
            onItemUpdated(await r.json())
          }
        } catch {
          // ignore
        }
      }, 3000)
    } catch {
      setBackError('Ошибка сети при загрузке фото спины')
    } finally {
      setUploadingBack(false)
      if (backInputRef.current) backInputRef.current.value = ''
    }
  }

  const handleRemoveBackImage = async () => {
    if (uploadingBack) return
    setBackError(null)
    setBackSuccess(null)
    setUploadingBack(true)
    try {
      const res = await apiRequest(`${WARDROBE_ENDPOINTS.itemDetail(item.id)}remove_back_image/`, {
        method: 'DELETE',
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.item && onItemUpdated) {
        onItemUpdated(data.item)
        setActiveSide('front')
      }
    } finally {
      setUploadingBack(false)
    }
  }

  const handleSavePrice = async () => {
    const num = Number(priceDraft.replace(/[^\d.]/g, ''))
    if (!Number.isFinite(num) || num < 0) return
    try {
      const res = await apiRequest(WARDROBE_ENDPOINTS.itemDetail(item.id), {
        method: 'PATCH',
        body: JSON.stringify({ price: num }),
      })
      if (res.ok) {
        setPriceSaved(true)
        setTimeout(() => setPriceSaved(false), 2000)
      }
    } catch {
      // ignore
    }
  }

  const handleMarkWornToday = async () => {
    if (wornLoading || wornMarked) return
    setWornLoading(true)
    try {
      const res = await apiRequest(`${WARDROBE_ENDPOINTS.items}mark_worn/`, {
        method: 'POST',
        body: JSON.stringify({ item_ids: [item.id] }),
      })
      if (res.ok) {
        setWearCount((c) => c + 1)
        setWornMarked(true)
      }
    } finally {
      setWornLoading(false)
    }
  }

  const cpw =
    Number(priceDraft) > 0 && wearCount > 0 ? Math.round(Number(priceDraft) / wearCount) : null

  const isError =
    detailedAnalysis &&
    (detailedAnalysis.trim().startsWith('❌') ||
      detailedAnalysis.includes('Превышен лимит') ||
      detailedAnalysis.includes('❌ Превышен лимит') ||
      (detailedAnalysis.includes('Ошибка') && detailedAnalysis.length < 200) ||
      (detailedAnalysis.includes('Error') && detailedAnalysis.length < 200) ||
      detailedAnalysis.toLowerCase().includes('request limit exceeded') ||
      detailedAnalysis.toLowerCase().includes('rate limit'))

  const hasAnalysis = Boolean(detailedAnalysis && !isError)
  const parsedAnalysis = hasAnalysis && detailedAnalysis ? parseAnalysisLines(detailedAnalysis) : []

  const CANONICAL_SLUGS = [
    'top',
    'bottom',
    'dresses',
    'outerwear',
    'formal',
    'underwear',
    'homewear',
    'sport',
    'beachwear',
    'shoes',
    'headwear',
    'bags',
    'accessories',
    'jewelry',
    'traditional',
  ]
  const canonicalCategories = CANONICAL_SLUGS
    .map((slug) => categories.find((c) => c.slug === slug))
    .filter((c): c is Category => Boolean(c))
  const categoryOptions = (canonicalCategories.length > 0 ? canonicalCategories : categories).map((cat) => ({
    value: cat.id,
    label: cat.name
  }))

  const categoryValue =
    typeof item.category === 'object' && item.category !== null
      ? (item.category as any).id
      : item.category || ''

  const surfaceBg = isDark ? '#1e2130' : '#ffffff'
  const borderCol = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(200, 122, 134,0.16)'
  const textMain = isDark ? '#f8fafc' : '#1e1b4b'
  const textMuted = isDark ? '#cbd5e1' : '#645c82'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Карточка вещи: ${item.name}`}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 17, 30, 0.62)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 16
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        style={{
          maxWidth: 720,
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          position: 'relative',
          background: surfaceBg,
          borderRadius: 24,
          border: `1px solid ${borderCol}`,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.34)',
          color: textMain,
        }}
      >
        {/* Soft gradient header */}
        <div
          style={{
            padding: '20px 24px 18px',
            background: isDark
              ? 'rgba(200, 122, 134, 0.12) 0%, rgba(183, 102, 115,0.08) 100%)'
              : 'rgba(200, 122, 134, 0.12) 0%, rgba(183, 102, 115,0.04) 100%)',
            borderBottom: `1px solid ${borderCol}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.7, color: '#C87A86' }}>
              Карточка вещи
            </div>
            <h2
              style={{
                margin: '3px 0 0',
                fontSize: 22,
                fontWeight: 800,
                color: textMain,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {item.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
              border: `1px solid ${borderCol}`,
              fontSize: 20,
              cursor: 'pointer',
              color: textMain,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Studio photo stage */}
          <div
            style={{
              height: 290,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: isDark
                ? 'radial-gradient(circle at 50% 45%, rgba(200, 122, 134,0.16) 0%, rgba(255,255,255,0.03) 72%)'
                : 'radial-gradient(circle at 50% 45%, rgba(200, 122, 134,0.08) 0%, #f8f7fc 72%)',
              border: `1px solid ${borderCol}`,
              borderRadius: 18,
              padding: 18,
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {item.category_name && (
              <span
                style={{
                  position: 'absolute',
                  top: 12,
                  left: 12,
                  padding: '5px 12px',
                  borderRadius: 999,
                  background: isDark ? 'rgba(30,33,48,0.85)' : 'rgba(255,255,255,0.92)',
                  border: `1px solid ${borderCol}`,
                  fontSize: 12,
                  fontWeight: 700,
                  color: textMain,
                  zIndex: 2,
                }}
              >
                {item.category_name}
              </span>
            )}

            {/* Front / Back toggle pill when back_image exists */}
            {item.back_image && (
              <div
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: 3,
                  borderRadius: 999,
                  background: isDark ? 'rgba(30,33,48,0.88)' : 'rgba(255,255,255,0.94)',
                  border: `1px solid ${borderCol}`,
                  zIndex: 2,
                }}
              >
                {(['front', 'back'] as const).map((side) => {
                  const isAct = activeSide === side
                  return (
                    <button
                      key={side}
                      type="button"
                      onClick={() => setActiveSide(side)}
                      style={{
                        padding: '4px 11px',
                        borderRadius: 999,
                        border: 'none',
                        background: isAct ? '#C87A86' : 'transparent',
                        color: isAct ? '#FFFFFF' : textMain,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {side === 'front' ? 'Перед' : 'Спина'}
                    </button>
                  )
                })}
                <button
                  type="button"
                  title="Удалить вид сзади"
                  disabled={uploadingBack}
                  onClick={handleRemoveBackImage}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    border: 'none',
                    background: 'transparent',
                    color: textMuted,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}

            {/* Hidden file input for back_image upload */}
            <input
              ref={backInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => handleBackFileSelected(e.target.files?.[0])}
            />

            {/* Upload / Replace back image button */}
            {item.image && (
              <button
                type="button"
                disabled={uploadingBack}
                onClick={() => backInputRef.current?.click()}
                style={{
                  position: 'absolute',
                  bottom: 12,
                  right: 12,
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.16)' : 'rgba(200,122,134,0.3)'}`,
                  background: isDark ? 'rgba(30,33,48,0.9)' : 'rgba(255,255,255,0.95)',
                  color: '#C87A86',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: uploadingBack ? 'wait' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  zIndex: 2,
                }}
              >
                {uploadingBack ? (
                  <>
                    <RotateCcw size={13} />
                    AI проверяет совпадение...
                  </>
                ) : (
                  <>
                    <Camera size={13} />
                    {item.back_image ? 'Заменить спину' : '+ Вид сзади'}
                  </>
                )}
              </button>
            )}

            {(activeSide === 'back' && item.back_image ? item.back_image : item.image) ? (
              <img
                src={activeSide === 'back' && item.back_image ? item.back_image : item.image}
                alt={activeSide === 'back' ? `${item.name} (спина)` : item.name}
                onError={(e) => {
                  const target = e.target as HTMLImageElement
                  target.style.display = 'none'
                }}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 12px 24px rgba(30,27,75,0.14))',
                }}
              />
            ) : (
              <div style={{ textAlign: 'center', color: textMuted }}>
                <div style={{ fontSize: 64 }}>👕</div>
                <div style={{ fontSize: 14 }}>Нет фото</div>
              </div>
            )}
          </div>

          {/* AI Moderation feedback banner for back_image */}
          {backError && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: isDark ? 'rgba(239,68,68,0.16)' : '#FEF2F2',
                border: '1px solid rgba(239,68,68,0.35)',
                color: isDark ? '#FCA5A5' : '#B91C1C',
                fontSize: 13,
                fontWeight: 600,
                lineHeight: 1.4,
              }}
            >
              Модерация отклонила фото: {backError}
            </div>
          )}
          {backSuccess && !backError && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5',
                border: '1px solid rgba(16,185,129,0.35)',
                color: isDark ? '#6EE7B7' : '#047857',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {backSuccess}
            </div>
          )}

          {/* AI-паспорт вещи */}
          {item.image && (
            <div
              style={{
                padding: 16,
                borderRadius: 18,
                background: isDark ? 'rgba(200, 122, 134,0.09)' : 'rgba(200, 122, 134,0.04)',
                border: `1px solid ${isDark ? 'rgba(200, 122, 134,0.28)' : 'rgba(200, 122, 134,0.18)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 10,
                      background: '#C87A86',
                      color: '#fff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 15,
                    }}
                  >
                    <Sparkles size={15} strokeWidth={2} />
                  </span>
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 800, color: textMain }}>
                      AI-паспорт вещи
                    </div>
                    <div style={{ fontSize: 11.5, color: textMuted }}>
                      Автоматический разбор фасона, ткани и деталей
                    </div>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="md"
                  onClick={onRetryAnalysis}
                  disabled={loadingAnalysis}
                  style={{
                    fontSize: 12.5,
                    padding: '6px 12px',
                    fontWeight: 700,
                    borderRadius: 10,
                  }}
                >
                  {loadingAnalysis ? (
                    'Анализирую...'
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <RefreshCw size={13} />
                      <span>{hasAnalysis ? 'Переанализировать' : 'Запустить анализ'}</span>
                    </span>
                  )}
                </Button>
              </div>

              {hasAnalysis ? (
                parsedAnalysis.length >= 2 ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: 8,
                    }}
                  >
                    {parsedAnalysis.map((row, idx) => {
                      const icon = ANALYSIS_KEY_ICONS[row.key.toUpperCase()] || '•'
                      return (
                        <div
                          key={idx}
                          style={{
                            padding: '9px 12px',
                            borderRadius: 12,
                            background: isDark ? 'rgba(255,255,255,0.04)' : '#ffffff',
                            border: `1px solid ${borderCol}`,
                          }}
                        >
                          <div
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: '#C87A86',
                              textTransform: 'uppercase',
                              letterSpacing: 0.4,
                              marginBottom: 2,
                            }}
                          >
                            {icon} {row.key}
                          </div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: textMain, lineHeight: 1.35 }}>
                            {row.value}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div
                    style={{
                      fontSize: 13,
                      color: textMain,
                      lineHeight: 1.65,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {detailedAnalysis}
                  </div>
                )
              ) : (
                <div style={{ color: textMuted, fontSize: 13.5 }}>
                  Детальный AI-анализ ещё не выполнен — нажмите «Запустить анализ», чтобы распознать ткань, цвет и сезон.
                </div>
              )}
            </div>
          )}

          {/* Характеристики (нажмите на любое поле, чтобы изменить) */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.6, color: '#C87A86' }}>
                Характеристики
              </span>
              <span style={{ fontSize: 11.5, color: textMuted }}>
                ✎ Нажмите на поле, чтобы отредактировать
              </span>
            </div>

            <div
              className="wardrobe-modal-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 10,
              }}
            >
              <EditableField
                label="Категория"
                value={categoryValue}
                isDark={isDark}
                onChange={(value) => onUpdateField('category', value, 'Категория')}
                type="select"
                options={categoryOptions}
                placeholder="Не указана"
              />
              <EditableField
                label="Подкатегория"
                value={item.subcategory || ''}
                isDark={isDark}
                onChange={(value) => onUpdateField('subcategory', value, 'Подкатегория')}
                placeholder="Напр. Шапка-бини, Шарф"
              />
              <EditableField
                label="Цвет"
                value={item.color || ''}
                isDark={isDark}
                onChange={(value) => onUpdateField('color', value, 'Цвет')}
                placeholder="Не указан"
              />
              <EditableField
                label="Сезон"
                value={item.season || ''}
                isDark={isDark}
                onChange={(value) => onUpdateField('season', value, 'Сезон')}
                type="select"
                options={SEASON_OPTIONS}
                placeholder="Не указан"
              />
              <EditableField
                label="Стиль"
                value={item.style || ''}
                isDark={isDark}
                onChange={(value) => onUpdateField('style', value, 'Стиль')}
                type="select"
                options={STYLE_OPTIONS}
                placeholder="Не указан"
              />
              <EditableField
                label="Материал"
                value={item.material || ''}
                isDark={isDark}
                onChange={(value) => onUpdateField('material', value, 'Материал')}
                placeholder="Не указан"
                fieldName="material"
              />
              <EditableField
                label="Бренд"
                value={item.brand || ''}
                isDark={isDark}
                onChange={(value) => onUpdateField('brand', value, 'Бренд')}
                placeholder="Не указан"
                fieldName="brand"
              />
              <EditableField
                label="Размер"
                value={item.size || ''}
                isDark={isDark}
                onChange={(value) => onUpdateField('size', value, 'Размер')}
                placeholder="Не указан"
                fieldName="size"
              />
              <EditableField
                label="Цена покупки (₽)"
                value={(item as any).price ? String(Math.round(Number((item as any).price))) : ''}
                isDark={isDark}
                onChange={(value) => onUpdateField('price', value.replace(/[^\d.]/g, ''), 'Цена')}
                placeholder="Не указана"
                fieldName="price"
              />
              <InfoField
                label="Выходов (из календаря)"
                value={
                  (item as any).wear_count
                    ? `${(item as any).wear_count} раз${
                        (item as any).price && Number((item as any).price) > 0
                          ? ` (~${Math.round(Number((item as any).price) / Number((item as any).wear_count)).toLocaleString('ru-RU')} ₽/выход)`
                          : ''
                      }`
                    : 'Пока 0 раз'
                }
                isDark={isDark}
              />
              {item.created_at && (
                <InfoField
                  label="Дата добавления"
                  value={new Date(item.created_at).toLocaleDateString('ru-RU', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                  isDark={isDark}
                />
              )}
            </div>
          </div>

          {/* Cost-Per-Wear & Mark Worn Today */}
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: isDark ? 'rgba(200, 122, 134, 0.08)' : '#FAF6F7',
              border: `1px solid ${borderCol}`,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: textMain, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Tag size={14} color="#C87A86" />
                <span>Цена (₽):</span>
              </span>
              <input
                type="number"
                min={0}
                value={priceDraft}
                onChange={(e) => setPriceDraft(e.target.value)}
                placeholder="Напр. 4500"
                style={{
                  width: 110,
                  padding: '6px 10px',
                  borderRadius: 10,
                  border: `1px solid ${borderCol}`,
                  background: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                  color: textMain,
                  fontSize: 13,
                }}
              />
              <Button
                variant="ghost"
                onClick={handleSavePrice}
                style={{ fontSize: 12, padding: '6px 10px' }}
              >
                {priceSaved ? '✓ Сохранено' : 'Сохранить'}
              </Button>
              {cpw !== null && (
                <span style={{ fontSize: 12, fontWeight: 700, color: '#C87A86' }}>
                  · {cpw} ₽ / выход ({wearCount} раз)
                </span>
              )}
            </div>

            <Button
              variant="ghost"
              disabled={wornLoading || wornMarked}
              onClick={handleMarkWornToday}
              style={{
                fontSize: 12.5,
                padding: '7px 14px',
                fontWeight: 700,
                borderColor: '#C87A86',
                color: wornMarked ? '#10b981' : '#C87A86',
              }}
            >
              {wornMarked ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Check size={14} />
                  <span>Надето сегодня ({wearCount})</span>
                </span>
              ) : wornLoading ? (
                'Сохраняю...'
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Shirt size={14} />
                  <span>Надел сегодня ({wearCount})</span>
                </span>
              )}
            </Button>
          </div>

          {/* Футер действий */}
          <div
            style={{
              display: 'flex',
              gap: 12,
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              paddingTop: 12,
              borderTop: `1px solid ${borderCol}`,
            }}
          >
            <Button
              variant="ghost"
              onClick={() => {
                onRemove(item.id)
                onClose()
              }}
              disabled={loading}
              style={{
                fontSize: 13.5,
                padding: '9px 16px',
                color: '#ef4444',
                borderColor: 'rgba(239,68,68,0.35)',
                background: isDark ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.05)',
                fontWeight: 700,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Trash2 size={14} />
                <span>Удалить вещь</span>
              </span>
            </Button>

            <Button
              onClick={onClose}
              style={{
                fontSize: 14,
                padding: '9px 24px',
                fontWeight: 700,
                background: '#C87A86',
              }}
            >
              Готово
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
