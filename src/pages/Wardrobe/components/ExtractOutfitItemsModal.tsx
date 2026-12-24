import { useEffect, useState } from 'react'
import {
  Sparkles,
  X,
  Check,
  Wand2,
  Image as ImageIcon,
  Heart,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  Upload,
  Scissors,
  RotateCcw,
} from 'lucide-react'
import { AI_ENDPOINTS, OUTFIT_ENDPOINTS, WARDROBE_ENDPOINTS, apiRequest } from '../../../config/api'
import { useEscapeKey } from '../../../hooks/useEscapeKey'
import type { Category } from '../../../types/wardrobe'

export interface ExtractedDraftItem {
  temp_id: string
  name: string
  category_id: string
  category_slug: string
  category_name: string
  subcategory: string
  brand: string
  color: string
  material: string
  season: string
  style: string
  features: string
  detailed_analysis: string
  item_type: 'clothing' | 'accessory'
  view_side?: 'front' | 'back'
  x: number
  y: number
  image_data_url: string
}

interface ExtractOutfitItemsModalProps {
  open: boolean
  isDark: boolean
  userId?: string
  poseView?: 'front' | 'back' | 'side'
  outfitTitle: string
  originalPreview: string
  initialItems: ExtractedDraftItem[]
  categories: Category[]
  onClose: () => void
  onConfirmed: (createdCount: number, savedOutfit: boolean) => void
}

const SEASONS = [
  { id: 'spring', label: 'Весна' },
  { id: 'summer', label: 'Лето' },
  { id: 'autumn', label: 'Осень' },
  { id: 'winter', label: 'Зима' },
  { id: 'demi', label: 'Демисезон' },
  { id: 'all', label: 'Всесезон' },
]

const STYLES = [
  { id: 'casual', label: 'Casual' },
  { id: 'street', label: 'Street' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'smart', label: 'Smart Casual' },
  { id: 'classic', label: 'Classic' },
  { id: 'formal', label: 'Деловой' },
  { id: 'sport', label: 'Спорт' },
  { id: 'romantic', label: 'Романтичный' },
  { id: 'evening', label: 'Вечерний' },
  { id: 'boho', label: 'Boho' },
]

export default function ExtractOutfitItemsModal({
  open,
  isDark,
  userId,
  poseView = 'front',
  outfitTitle,
  originalPreview,
  initialItems,
  categories,
  onClose,
  onConfirmed,
}: ExtractOutfitItemsModalProps) {
  const [drafts, setDrafts] = useState<Array<ExtractedDraftItem & { selected: boolean; original_image_data_url: string }>>([])
  const [showOriginal, setShowOriginal] = useState(true)
  const [saveAsFavoriteOutfit, setSaveAsFavoriteOutfit] = useState(false)
  const [customOutfitName, setCustomOutfitName] = useState(outfitTitle || 'Образ с фото')
  const [cleaningId, setCleaningId] = useState<string | null>(null)
  const [cleanErrors, setCleanErrors] = useState<Record<string, string>>({})
  const [trimmingId, setTrimmingId] = useState<string | null>(null)
  const [trimEdges, setTrimEdges] = useState({ top: 0, bottom: 0, left: 0, right: 0 })
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEscapeKey(open, () => {
    if (!saving) onClose()
  })

  useEffect(() => {
    if (open) {
      setDrafts(initialItems.map((it) => ({ ...it, selected: true, original_image_data_url: it.image_data_url })))
      setCustomOutfitName(outfitTitle || 'Образ с фото')
      setSaveAsFavoriteOutfit(false)
      setCleanErrors({})
      setTrimmingId(null)
      setTrimEdges({ top: 0, bottom: 0, left: 0, right: 0 })
      setSubmitError(null)
      setShowOriginal(true)
    }
  }, [open, initialItems, outfitTitle])

  if (!open) return null

  const selectedCount = drafts.filter((d) => d.selected).length

  const updateDraft = (tempId: string, patch: Partial<ExtractedDraftItem & { selected: boolean }>) => {
    setDrafts((prev) => prev.map((d) => (d.temp_id === tempId ? { ...d, ...patch } : d)))
  }

  const handleReplaceImage = (tempId: string, file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDrafts((prev) =>
          prev.map((d) =>
            d.temp_id === tempId
              ? { ...d, image_data_url: reader.result as string, original_image_data_url: reader.result as string }
              : d
          )
        )
      }
    }
    reader.readAsDataURL(file)
  }

  const applyEdgeTrim = (draft: ExtractedDraftItem & { original_image_data_url: string }) => {
    const { top, bottom, left, right } = trimEdges
    if (top === 0 && bottom === 0 && left === 0 && right === 0) {
      setTrimmingId(null)
      return
    }
    const img = new window.Image()
    img.onload = () => {
      const sx = Math.round((left / 100) * img.width)
      const sy = Math.round((top / 100) * img.height)
      const sw = Math.max(20, Math.round(((100 - left - right) / 100) * img.width))
      const sh = Math.max(20, Math.round(((100 - top - bottom) / 100) * img.height))

      const padX = Math.max(8, Math.round(sw * 0.05))
      const padY = Math.max(8, Math.round(sh * 0.05))
      const canvas = document.createElement('canvas')
      canvas.width = sw + padX * 2
      canvas.height = sh + padY * 2
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, sx, sy, sw, sh, padX, padY, sw, sh)
      const trimmedUrl = canvas.toDataURL('image/png')
      updateDraft(draft.temp_id, { image_data_url: trimmedUrl })
      setTrimmingId(null)
      setTrimEdges({ top: 0, bottom: 0, left: 0, right: 0 })
    }
    img.src = draft.image_data_url
  }

  const handleStudioCleanup = async (draft: ExtractedDraftItem) => {
    if (cleaningId) return
    setCleaningId(draft.temp_id)
    setCleanErrors((prev) => {
      const next = { ...prev }
      delete next[draft.temp_id]
      return next
    })
    try {
      const res = await apiRequest(AI_ENDPOINTS.studioCleanupItem, {
        method: 'POST',
        body: JSON.stringify({
          image_data_url: draft.image_data_url,
          name: draft.name,
          color: draft.color,
          category_name: draft.category_name,
          material: draft.material,
          view_side: draft.view_side || (poseView === 'back' ? 'back' : 'front'),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.image_data_url) {
        throw new Error(data.error || 'Не удалось выполнить студийную обработку')
      }
      updateDraft(draft.temp_id, { image_data_url: data.image_data_url })
    } catch (err: any) {
      setCleanErrors((prev) => ({
        ...prev,
        [draft.temp_id]: err?.message || 'Ошибка студийной обработки',
      }))
    } finally {
      setCleaningId(null)
    }
  }

  const handleConfirmSave = async () => {
    const chosen = drafts.filter((d) => d.selected)
    if (chosen.length === 0 || saving) return

    setSaving(true)
    setSubmitError(null)
    try {
      const res = await apiRequest(WARDROBE_ENDPOINTS.confirmExtracted, {
        method: 'POST',
        body: JSON.stringify({
          items: chosen.map((d) => ({
            name: d.name,
            category_id: d.category_id,
            category_slug: d.category_slug,
            subcategory: d.subcategory,
            brand: d.brand,
            color: d.color,
            material: d.material,
            season: d.season,
            style: d.style,
            features: d.features,
            item_type: d.item_type,
            view_side: d.view_side || (poseView === 'back' ? 'back' : 'front'),
            image_data_url: d.image_data_url,
          })),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.detail || `Ошибка сохранения (${res.status})`)
      }

      const createdItems: any[] = data.items || []
      let outfitSaved = false

      // Optionally also create a favorite Outfit linking these newly saved standalone WardrobeItems
      if (saveAsFavoriteOutfit && createdItems.length >= 2 && userId) {
        try {
          const outfitRes = await apiRequest(OUTFIT_ENDPOINTS.outfits, {
            method: 'POST',
            body: JSON.stringify({
              user_id: userId,
              name: customOutfitName.trim() || outfitTitle || 'Образ с фото',
              description: `Собран из вещей, извлечённых с фото (${createdItems.length} шт.)`,
              is_favorite: true,
              items: createdItems.map((it: any, idx: number) => ({
                wardrobe_item_id: it.id,
                order: idx,
              })),
            }),
          })
          outfitSaved = outfitRes.ok
        } catch {
          // Non-blocking: items are already saved in wardrobe
        }
      }

      onConfirmed(createdItems.length || chosen.length, outfitSaved)
    } catch (err: any) {
      setSubmitError(err?.message || 'Не удалось сохранить вещи в гардероб')
    } finally {
      setSaving(false)
    }
  }

  const surfaceBg = isDark ? '#1B181B' : '#FFFFFF'
  const softBg = isDark ? '#262125' : '#FAF6F7'
  const textPrimary = isDark ? '#F5F0F2' : '#1D1A1C'
  const textMuted = isDark ? '#B2A6AA' : '#6E6367'
  const borderCol = isDark ? 'rgba(200, 122, 134, 0.25)' : 'rgba(200, 122, 134, 0.22)'
  const accent = '#C87A86'

  const inputStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '8px 10px',
    borderRadius: 10,
    border: `1px solid ${borderCol}`,
    background: surfaceBg,
    color: textPrimary,
    fontSize: 13,
    fontWeight: 500,
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Проверка извлечённых вещей перед добавлением"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2300,
        background: 'rgba(29, 26, 28, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 780,
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          background: surfaceBg,
          borderRadius: 24,
          border: `1px solid ${borderCol}`,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.28)',
          color: textPrimary,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: `1px solid ${borderCol}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, color: accent, letterSpacing: '0.06em' }}>
              <Sparkles size={14} /> AI-РАЗБОР ОБРАЗА
            </div>
            <h3 style={{ margin: '3px 0 0', fontSize: 19, fontWeight: 800 }}>
              Найдено {drafts.length} {drafts.length === 1 ? 'вещь' : drafts.length < 5 ? 'вещи' : 'вещей'} — проверьте перед добавлением
            </h3>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Закрыть"
            title="Отменить и закрыть"
            style={{
              width: 36,
              height: 36,
              padding: 0,
              borderRadius: 999,
              border: `1.5px solid ${borderCol}`,
              background: softBg,
              color: textPrimary,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              lineHeight: 1,
            }}
          >
            <X size={18} color={textPrimary} strokeWidth={2.4} style={{ flexShrink: 0 }} />
          </button>
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {poseView === 'back' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '11px 14px',
                borderRadius: 14,
                background: 'rgba(200, 122, 134, 0.12)',
                border: `1px solid ${borderCol}`,
                fontSize: 13,
                lineHeight: 1.45,
                color: textPrimary,
              }}
            >
              <AlertCircle size={17} color={accent} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <strong>Человек на фото стоит спиной.</strong> Вещи извлечены со стороны спины и помечены как <em>вид сзади</em> (при «Студийном виде» сохранится принт спины, а фото спереди можно будет добавить позже в карточке вещи).
              </div>
            </div>
          )}
          {/* Collapsible original outfit photo with numbered pins */}
          {originalPreview && (
            <div style={{ borderRadius: 16, background: softBg, border: `1px solid ${borderCol}`, overflow: 'hidden' }}>
              <button
                type="button"
                onClick={() => setShowOriginal((v) => !v)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: 'none',
                  background: 'transparent',
                  color: textPrimary,
                  fontWeight: 700,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ImageIcon size={15} color={accent} /> Исходное фото образа ({drafts.length} меток)
                </span>
                {showOriginal ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {showOriginal && (
                <div style={{ padding: '0 14px 14px', display: 'flex', justifyContent: 'center' }}>
                  <div style={{ position: 'relative', display: 'inline-block', maxHeight: 260 }}>
                    <img
                      src={originalPreview}
                      alt="Исходный образ"
                      style={{ maxHeight: 260, maxWidth: '100%', borderRadius: 12, display: 'block', objectFit: 'contain' }}
                    />
                    {drafts.map((d, idx) => (
                      <div
                        key={d.temp_id}
                        style={{
                          position: 'absolute',
                          left: `${d.x}%`,
                          top: `${d.y}%`,
                          transform: 'translate(-50%, -50%)',
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          background: d.selected ? accent : 'rgba(110, 99, 103, 0.75)',
                          color: '#FFFFFF',
                          border: '2px solid #FFFFFF',
                          fontSize: 11.5,
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 3px 10px rgba(0,0,0,0.3)',
                        }}
                      >
                        {idx + 1}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Editable Draft Item Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {drafts.map((draft, idx) => {
              const isCleaning = cleaningId === draft.temp_id
              return (
                <div
                  key={draft.temp_id}
                  style={{
                    borderRadius: 18,
                    padding: 14,
                    background: softBg,
                    border: `1.5px solid ${draft.selected ? accent : borderCol}`,
                    opacity: draft.selected ? 1 : 0.55,
                    transition: 'all 0.16s ease',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                    gap: 14,
                    alignItems: 'start',
                  }}
                >
                  {/* Left: Checkbox + Cutout preview + Studio Cleanup */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                        <input
                          type="checkbox"
                          checked={draft.selected}
                          onChange={(e) => updateDraft(draft.temp_id, { selected: e.target.checked })}
                          style={{ width: 17, height: 17, accentColor: accent, cursor: 'pointer' }}
                        />
                        <span>{draft.name?.trim() || `Предмет ${idx + 1}`}</span>
                      </label>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: 'rgba(200, 122, 134, 0.14)',
                          color: accent,
                        }}
                      >
                        {draft.item_type === 'accessory' ? 'Аксессуар' : 'Одежда'}
                      </span>
                    </div>

                    <div
                      style={{
                        width: '100%',
                        height: 168,
                        borderRadius: 14,
                        background: isDark ? '#171417' : '#FFFFFF',
                        border: `1px solid ${borderCol}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        position: 'relative',
                        padding: 8,
                      }}
                    >
                      <div style={{ position: 'relative', display: 'inline-flex', maxWidth: '100%', maxHeight: '100%' }}>
                        <img
                          src={draft.image_data_url}
                          alt={draft.name}
                          style={{ maxWidth: '100%', maxHeight: 152, objectFit: 'contain', display: 'block' }}
                        />
                        {trimmingId === draft.temp_id && (
                          <>
                            {trimEdges.top > 0 && (
                              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `${trimEdges.top}%`, background: 'rgba(200, 122, 134, 0.45)', borderBottom: '2px dashed #C87A86', pointerEvents: 'none' }} />
                            )}
                            {trimEdges.bottom > 0 && (
                              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: `${trimEdges.bottom}%`, background: 'rgba(200, 122, 134, 0.45)', borderTop: '2px dashed #C87A86', pointerEvents: 'none' }} />
                            )}
                            {trimEdges.left > 0 && (
                              <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${trimEdges.left}%`, background: 'rgba(200, 122, 134, 0.45)', borderRight: '2px dashed #C87A86', pointerEvents: 'none' }} />
                            )}
                            {trimEdges.right > 0 && (
                              <div style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: `${trimEdges.right}%`, background: 'rgba(200, 122, 134, 0.45)', borderLeft: '2px dashed #C87A86', pointerEvents: 'none' }} />
                            )}
                          </>
                        )}
                      </div>
                      {isCleaning && (
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'rgba(29, 26, 28, 0.55)',
                            color: '#FFFFFF',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          <Loader2 size={22} className="spin" />
                          <span>Студийная обработка...</span>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          if (trimmingId === draft.temp_id) {
                            setTrimmingId(null)
                          } else {
                            setTrimEdges({ top: 0, bottom: 0, left: 0, right: 0 })
                            setTrimmingId(draft.temp_id)
                          }
                        }}
                        style={{
                          padding: '7px 10px',
                          borderRadius: 10,
                          border: `1px solid ${trimmingId === draft.temp_id ? accent : borderCol}`,
                          background: trimmingId === draft.temp_id ? accent : surfaceBg,
                          color: trimmingId === draft.temp_id ? '#FFFFFF' : textPrimary,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                        }}
                      >
                        <Scissors size={13} color={trimmingId === draft.temp_id ? '#FFFFFF' : accent} /> Подрезать
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(cleaningId) || saving}
                        onClick={() => handleStudioCleanup(draft)}
                        style={{
                          flex: 1,
                          padding: '7px 10px',
                          borderRadius: 10,
                          border: `1px solid ${borderCol}`,
                          background: surfaceBg,
                          color: textPrimary,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: cleaningId ? 'wait' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                        }}
                      >
                        <Wand2 size={13} color={accent} /> Студийный вид
                      </button>
                      {draft.image_data_url !== draft.original_image_data_url && (
                        <button
                          type="button"
                          title="Вернуть исходную вырезку"
                          onClick={() => updateDraft(draft.temp_id, { image_data_url: draft.original_image_data_url })}
                          style={{
                            padding: '7px 9px',
                            borderRadius: 10,
                            border: `1px solid ${borderCol}`,
                            background: surfaceBg,
                            color: textMuted,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <RotateCcw size={13} />
                        </button>
                      )}
                      <label
                        title="Заменить фото этой вещи"
                        style={{
                          padding: '7px 9px',
                          borderRadius: 10,
                          border: `1px solid ${borderCol}`,
                          background: surfaceBg,
                          color: textMuted,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Upload size={13} />
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => handleReplaceImage(draft.temp_id, e.target.files?.[0])}
                        />
                      </label>
                    </div>

                    {trimmingId === draft.temp_id && (
                      <div
                        style={{
                          padding: 10,
                          borderRadius: 12,
                          background: surfaceBg,
                          border: `1px solid ${borderCol}`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                          fontSize: 11.5,
                        }}
                      >
                        {([
                          { key: 'top', label: 'Сверху' },
                          { key: 'bottom', label: 'Снизу' },
                          { key: 'left', label: 'Слева' },
                          { key: 'right', label: 'Справа' },
                        ] as const).map((side) => (
                          <div key={side.key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ width: 48, fontWeight: 700, color: textMuted }}>{side.label}</span>
                            <input
                              type="range"
                              min={0}
                              max={45}
                              value={trimEdges[side.key]}
                              onChange={(e) => setTrimEdges((prev) => ({ ...prev, [side.key]: Number(e.target.value) }))}
                              style={{ flex: 1, accentColor: accent }}
                            />
                            <span style={{ width: 28, textAlign: 'right', fontWeight: 700 }}>{trimEdges[side.key]}%</span>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => applyEdgeTrim(draft)}
                          style={{
                            marginTop: 4,
                            padding: '7px 12px',
                            borderRadius: 9,
                            border: 'none',
                            background: accent,
                            color: '#FFFFFF',
                            fontWeight: 700,
                            fontSize: 12,
                            cursor: 'pointer',
                          }}
                        >
                          Применить обрезку
                        </button>
                      </div>
                    )}

                    {cleanErrors[draft.temp_id] && (
                      <div style={{ fontSize: 11.5, color: isDark ? '#FCA5A5' : '#B91C1C', fontWeight: 600 }}>
                        {cleanErrors[draft.temp_id]}
                      </div>
                    )}
                  </div>

                  {/* Right: Editable Fields */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: textMuted, marginBottom: 3 }}>
                        Название
                      </label>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) => updateDraft(draft.temp_id, { name: e.target.value })}
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: textMuted, marginBottom: 3 }}>
                        Категория
                      </label>
                      <select
                        value={draft.category_id}
                        onChange={(e) => {
                          const cat = categories.find((c) => c.id === e.target.value)
                          updateDraft(draft.temp_id, {
                            category_id: e.target.value,
                            category_slug: cat?.slug || draft.category_slug,
                            category_name: cat?.name || draft.category_name,
                          })
                        }}
                        style={inputStyle}
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: textMuted, marginBottom: 3 }}>
                        Подкатегория
                      </label>
                      <input
                        type="text"
                        value={draft.subcategory}
                        onChange={(e) => updateDraft(draft.temp_id, { subcategory: e.target.value })}
                        placeholder="Например, Косуха"
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: textMuted, marginBottom: 3 }}>
                        Цвет
                      </label>
                      <input
                        type="text"
                        value={draft.color}
                        onChange={(e) => updateDraft(draft.temp_id, { color: e.target.value })}
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: textMuted, marginBottom: 3 }}>
                        Материал
                      </label>
                      <input
                        type="text"
                        value={draft.material}
                        onChange={(e) => updateDraft(draft.temp_id, { material: e.target.value })}
                        placeholder="Хлопок, кожа..."
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: textMuted, marginBottom: 3 }}>
                        Сезон
                      </label>
                      <select
                        value={draft.season}
                        onChange={(e) => updateDraft(draft.temp_id, { season: e.target.value })}
                        style={inputStyle}
                      >
                        {SEASONS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: textMuted, marginBottom: 3 }}>
                        Стиль
                      </label>
                      <select
                        value={draft.style}
                        onChange={(e) => updateDraft(draft.temp_id, { style: e.target.value })}
                        style={inputStyle}
                      >
                        {STYLES.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: `1px solid ${borderCol}`,
            background: softBg,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          {submitError && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 10,
                background: 'rgba(220, 38, 38, 0.1)',
                color: isDark ? '#FCA5A5' : '#B91C1C',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <AlertCircle size={15} /> {submitError}
            </div>
          )}

          {selectedCount >= 2 && (
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={saveAsFavoriteOutfit}
                  onChange={(e) => setSaveAsFavoriteOutfit(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: accent, cursor: 'pointer' }}
                />
                <Heart size={14} color={accent} />
                <span>Также сохранить этот образ в Избранное (вещи добавятся по отдельности)</span>
              </label>
              {saveAsFavoriteOutfit && (
                <input
                  type="text"
                  value={customOutfitName}
                  onChange={(e) => setCustomOutfitName(e.target.value)}
                  placeholder="Название образа"
                  style={{ ...inputStyle, width: 220, padding: '6px 10px' }}
                />
              )}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              style={{
                padding: '11px 18px',
                borderRadius: 12,
                border: `1px solid ${borderCol}`,
                background: surfaceBg,
                color: textPrimary,
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              Отмена
            </button>

            <button
              type="button"
              disabled={selectedCount === 0 || saving}
              onClick={handleConfirmSave}
              style={{
                padding: '11px 22px',
                borderRadius: 12,
                border: 'none',
                background: selectedCount > 0 ? accent : 'rgba(200, 122, 134, 0.4)',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 14.5,
                cursor: selectedCount > 0 && !saving ? 'pointer' : 'not-allowed',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="spin" /> Сохраняем...
                </>
              ) : (
                <>
                  <Check size={16} /> Добавить в гардероб ({selectedCount})
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
