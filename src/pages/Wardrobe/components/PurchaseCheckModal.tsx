import { useState, type FormEvent } from 'react'
import Button from '../../../components/ui/Button'
import { AI_ENDPOINTS, API_URL, WARDROBE_ENDPOINTS, apiRequest } from '../../../config/api'
import { useWishlist } from '../../../hooks/useWishlist'
import { useEscapeKey } from '../../../hooks/useEscapeKey'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'

interface PurchaseCheckModalProps {
  open: boolean
  isDark: boolean
  onClose: () => void
  onWishlistAdded?: (title: string) => void
}

interface WbPreviewData {
  nm_id: number
  name: string
  brand: string
  color?: string
  material?: string
  photos: Array<{ index: number; url: string }>
}

interface MatchingItem {
  id: string
  name: string
  category?: string
  color?: string
  image_url: string
}

interface SampleOutfit {
  title: string
  note: string
  items: MatchingItem[]
}

interface PurchaseCheckResult {
  verdict_level: 'buy' | 'consider' | 'skip'
  verdict_label: string
  score: number
  detected_item: string
  summary: string
  color_type_match: {
    score: number
    comment: string
  }
  gap_or_duplicate: string
  matching_items: MatchingItem[]
  matching_count: number
  sample_outfits: SampleOutfit[]
  better_alternative: string | null
  wardrobe_size: number
}

function normalizeWardrobeImg(url?: string): string {
  return normalizeMediaUrl(url)
}

export default function PurchaseCheckModal({
  open,
  isDark,
  onClose,
  onWishlistAdded,
}: PurchaseCheckModalProps) {
  useEscapeKey(open, onClose)
  const { toggleWishlist, isInWishlist } = useWishlist()
  const [inputMode, setInputMode] = useState<'wb' | 'screenshot'>('wb')

  // WB mode state
  const [wbInput, setWbInput] = useState('')
  const [wbPreviewLoading, setWbPreviewLoading] = useState(false)
  const [wbPreview, setWbPreview] = useState<WbPreviewData | null>(null)
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState<number>(1)

  // Screenshot mode state
  const [file, setFile] = useState<File | null>(null)
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null)
  const [customTitle, setCustomTitle] = useState('')

  // Shared state
  const [occasionHint, setOccasionHint] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PurchaseCheckResult | null>(null)

  if (!open) return null

  const surfaceBg = isDark ? '#1e2130' : '#ffffff'
  const cardBg = isDark ? 'rgba(255,255,255,0.05)' : '#f8f7fc'
  const borderCol = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(200, 122, 134,0.16)'
  const textMain = isDark ? '#f8fafc' : '#1e1b4b'
  const textMuted = isDark ? '#cbd5e1' : '#5b5675'

  const handleLoadWbPreview = async (e: FormEvent) => {
    e.preventDefault()
    if (!wbInput.trim() || wbPreviewLoading) return
    setWbPreviewLoading(true)
    setError(null)
    setWbPreview(null)
    setResult(null)
    try {
      const res = await apiRequest(WARDROBE_ENDPOINTS.previewWb, {
        method: 'POST',
        body: JSON.stringify({ url_or_sku: wbInput.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Не удалось загрузить карточку WB (${res.status})`)
      }
      setWbPreview(data)
      setSelectedPhotoIdx(data.photos?.[0]?.index || 1)
    } catch (err: any) {
      setError(err?.message || 'Не удалось загрузить товар Wildberries')
    } finally {
      setWbPreviewLoading(false)
    }
  }

  const handleFileChange = (f: File | null) => {
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl)
    setResult(null)
    setError(null)
    if (!f) {
      setFile(null)
      setFilePreviewUrl(null)
      return
    }
    if (f.size > 12 * 1024 * 1024) {
      setError('Файл больше 12 МБ. Выберите более лёгкий скриншот.')
      return
    }
    setFile(f)
    setFilePreviewUrl(URL.createObjectURL(f))
  }

  const handleRunCheck = async () => {
    setError(null)
    setChecking(true)
    setResult(null)
    try {
      let res: Response
      if (inputMode === 'wb') {
        if (!wbPreview) {
          throw new Error('Сначала загрузите карточку товара по артикулу или ссылке WB')
        }
        const chosenPhoto =
          wbPreview.photos.find((p) => p.index === selectedPhotoIdx)?.url ||
          wbPreview.photos[0]?.url ||
          ''
        res = await apiRequest(AI_ENDPOINTS.checkPurchase, {
          method: 'POST',
          body: JSON.stringify({
            wb_image_url: chosenPhoto,
            candidate_title: wbPreview.name || '',
            candidate_meta: {
              brand: wbPreview.brand || '',
              color: wbPreview.color || '',
              material: wbPreview.material || '',
              nm_id: wbPreview.nm_id,
            },
            occasion_hint: occasionHint.trim(),
          }),
        })
      } else {
        if (!file) {
          throw new Error('Загрузите скриншот вещи с Ozon, Poizon или любого магазина')
        }
        const fd = new FormData()
        fd.append('image', file)
        if (customTitle.trim()) fd.append('candidate_title', customTitle.trim())
        if (occasionHint.trim()) fd.append('occasion_hint', occasionHint.trim())
        res = await apiRequest(AI_ENDPOINTS.checkPurchase, {
          method: 'POST',
          body: fd,
        })
      }

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Ошибка проверки (${res.status})`)
      }
      setResult(data as PurchaseCheckResult)
    } catch (err: any) {
      setError(err?.message || 'Не удалось проверить совместимость покупки')
    } finally {
      setChecking(false)
    }
  }

  const verdictStyle = (level: 'buy' | 'consider' | 'skip') => {
    if (level === 'buy') {
      return {
        bg: isDark ? 'rgba(16, 185, 129, 0.16)' : 'rgba(16, 185, 129, 0.10)',
        border: '#10b981',
        badge: '#10b981',
        icon: '✅',
      }
    }
    if (level === 'skip') {
      return {
        bg: isDark ? 'rgba(239, 68, 68, 0.16)' : 'rgba(239, 68, 68, 0.09)',
        border: '#ef4444',
        badge: '#ef4444',
        icon: '⛔',
      }
    }
    return {
      bg: isDark ? 'rgba(245, 158, 11, 0.16)' : 'rgba(245, 158, 11, 0.10)',
      border: '#f59e0b',
      badge: '#d97706',
      icon: '🤔',
    }
  }

  const wishTitle = result?.detected_item || wbPreview?.name || customTitle || 'Проверенная вещь'
  const wishSlot = 'Покупка'
  const savedInWish = isInWishlist(wishTitle, wishSlot)

  const handleSaveToWishlist = () => {
    if (!result) return
    const q = encodeURIComponent(wishTitle)
    const wbLink = wbPreview?.nm_id
      ? `https://www.wildberries.ru/catalog/${wbPreview.nm_id}/detail.aspx`
      : `https://www.wildberries.ru/catalog/0/search.aspx?search=${q}`
    const added = toggleWishlist({
      title: wishTitle,
      slot: wishSlot,
      color: wbPreview?.color || 'Подобрано AI',
      reason: `${result.verdict_label} (${result.score}/10). ${result.summary}`,
      matching_items: result.matching_items.slice(0, 6).map((m) => ({
        id: m.id,
        name: m.name,
        image_url: normalizeWardrobeImg(m.image_url),
      })),
      links: {
        wb: wbLink,
        ozon: `https://www.ozon.ru/search/?text=${q}`,
        poizon: `https://www.poizon.com/search?keyword=${q}`,
      },
    })
    if (added) {
      onWishlistAdded?.(wishTitle)
    }
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        background: 'rgba(15, 17, 30, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 780,
          maxHeight: '90vh',
          overflowY: 'auto',
          background: surfaceBg,
          borderRadius: 24,
          border: `1px solid ${borderCol}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.32)',
          padding: 24,
          color: textMain,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800 }}>
              🛍️ Подойдёт ли к моему шкафу?
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: textMuted }}>
              Проверьте вещь ДО покупки — AI сверит её с вашим реальным гардеробом и цветотипом, не добавляя в шкаф.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: `1px solid ${borderCol}`,
              background: cardBg,
              color: textMain,
              cursor: 'pointer',
              fontSize: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ×
          </button>
        </div>

        {/* Mode Tabs */}
        <div
          style={{
            display: 'inline-flex',
            padding: 4,
            borderRadius: 12,
            background: cardBg,
            border: `1px solid ${borderCol}`,
            alignSelf: 'flex-start',
            gap: 4,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setInputMode('wb')
              setError(null)
              setResult(null)
            }}
            style={{
              padding: '8px 14px',
              borderRadius: 9,
              border: 'none',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: 13.5,
              background: inputMode === 'wb' ? '#C87A86' : 'transparent',
              color: inputMode === 'wb' ? '#fff' : textMain,
            }}
          >
            🔗 Артикул / ссылка WB
          </button>
          <button
            type="button"
            onClick={() => {
              setInputMode('screenshot')
              setError(null)
              setResult(null)
            }}
            style={{
              padding: '8px 14px',
              borderRadius: 9,
              border: 'none',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: 13.5,
              background: inputMode === 'screenshot' ? '#C87A86' : 'transparent',
              color: inputMode === 'screenshot' ? '#fff' : textMain,
            }}
          >
            📸 Скриншот (Ozon / Poizon / любой)
          </button>
        </div>

        {/* Input Section */}
        {inputMode === 'wb' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <form onSubmit={handleLoadWbPreview} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="text"
                value={wbInput}
                onChange={(e) => setWbInput(e.target.value)}
                placeholder="Вставьте артикул (например, 241856912) или ссылку Wildberries"
                style={{
                  flex: 1,
                  minWidth: 220,
                  padding: '10px 14px',
                  borderRadius: 12,
                  border: `1px solid ${borderCol}`,
                  background: cardBg,
                  color: textMain,
                  fontSize: 14,
                }}
              />
              <Button type="submit" disabled={wbPreviewLoading || !wbInput.trim()}>
                {wbPreviewLoading ? 'Загружаю...' : 'Найти товар'}
              </Button>
            </form>

            {wbPreview && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: cardBg,
                  border: `1px solid ${borderCol}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  {wbPreview.brand ? `${wbPreview.brand} · ` : ''}
                  {wbPreview.name}
                </div>
                <div style={{ fontSize: 12.5, color: textMuted }}>
                  Выберите лучшее фото товара для анализа:
                </div>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                  {wbPreview.photos.slice(0, 6).map((p) => {
                    const active = p.index === selectedPhotoIdx
                    return (
                      <button
                        key={p.index}
                        type="button"
                        onClick={() => setSelectedPhotoIdx(p.index)}
                        style={{
                          padding: 2,
                          borderRadius: 10,
                          border: active ? '2px solid #C87A86' : `1px solid ${borderCol}`,
                          background: 'transparent',
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        <img
                          src={normalizeMediaUrl(p.url)}
                          alt={`Фото ${p.index}`}
                          style={{ width: 68, height: 88, objectFit: 'cover', borderRadius: 8, display: 'block' }}
                        />
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label
              style={{
                border: `2px dashed ${borderCol}`,
                borderRadius: 16,
                padding: 20,
                textAlign: 'center',
                cursor: 'pointer',
                background: cardBg,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
              />
              {filePreviewUrl ? (
                <img
                  src={filePreviewUrl}
                  alt="Превью товара"
                  style={{ maxHeight: 200, maxWidth: '100%', borderRadius: 12, objectFit: 'contain' }}
                />
              ) : (
                <>
                  <span style={{ fontSize: 32 }}>📸</span>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>
                    Нажмите, чтобы загрузить скриншот товара (до 12 МБ)
                  </span>
                  <span style={{ fontSize: 12.5, color: textMuted }}>
                    Подойдёт скриншот с Ozon, Poizon, Lamoda, Zara или фото из примерочной
                  </span>
                </>
              )}
            </label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Название вещи (необязательно, например: графитовое шерстяное пальто)"
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                border: `1px solid ${borderCol}`,
                background: cardBg,
                color: textMain,
                fontSize: 13.5,
              }}
            />
          </div>
        )}

        {/* Occasion + Submit */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            value={occasionHint}
            onChange={(e) => setOccasionHint(e.target.value)}
            placeholder="Для какого повода ищете? (необязательно: офис, осень, база...)"
            style={{
              flex: 1,
              minWidth: 220,
              padding: '10px 14px',
              borderRadius: 12,
              border: `1px solid ${borderCol}`,
              background: cardBg,
              color: textMain,
              fontSize: 13.5,
            }}
          />
          <Button
            onClick={handleRunCheck}
            disabled={checking || (inputMode === 'wb' ? !wbPreview : !file)}
            style={{ minWidth: 200, fontWeight: 700 }}
          >
            {checking ? '✨ Анализирую шкаф...' : '✨ Проверить совместимость'}
          </Button>
        </div>

        <div style={{ fontSize: 11.5, color: textMuted, lineHeight: 1.4 }}>
          ℹ️ Фото товара не сохраняется в ваш гардероб и передаётся внешнему AI-провайдеру только для расчёта совместимости.
        </div>

        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: isDark ? '#fca5a5' : '#b91c1c',
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        {/* Result */}
        {result && (() => {
          const vs = verdictStyle(result.verdict_level)
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 4 }}>
              {/* Verdict Banner */}
              <div
                style={{
                  padding: 18,
                  borderRadius: 16,
                  background: vs.bg,
                  border: `1.5px solid ${vs.border}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 26 }}>{vs.icon}</span>
                    <div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                        {result.verdict_label}
                      </div>
                      {result.detected_item && (
                        <div style={{ fontSize: 12.5, color: textMuted }}>{result.detected_item}</div>
                      )}
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '6px 14px',
                      borderRadius: 999,
                      background: vs.badge,
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: 16,
                    }}
                  >
                    {result.score.toFixed(1)} / 10
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>{result.summary}</p>
              </div>

              {/* Color type & Gap/Duplicate */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
                <div style={{ padding: 14, borderRadius: 14, background: cardBg, border: `1px solid ${borderCol}` }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#C87A86', marginBottom: 4 }}>
                    🎨 Цветотип и палитра · {result.color_type_match.score.toFixed(1)}/10
                  </div>
                  <div style={{ fontSize: 13.5, lineHeight: 1.45 }}>{result.color_type_match.comment}</div>
                </div>
                <div style={{ padding: 14, borderRadius: 14, background: cardBg, border: `1px solid ${borderCol}` }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#C87A86', marginBottom: 4 }}>
                    🧩 Пробел или дубль в шкафу
                  </div>
                  <div style={{ fontSize: 13.5, lineHeight: 1.45 }}>
                    {result.gap_or_duplicate || 'Проанализировано относительно вашего текущего гардероба.'}
                  </div>
                </div>
              </div>

              {/* Matching Wardrobe Items */}
              {result.matching_items.length > 0 && (
                <div style={{ padding: 16, borderRadius: 16, background: cardBg, border: `1px solid ${borderCol}` }}>
                  <div style={{ fontWeight: 800, fontSize: 14.5, marginBottom: 10 }}>
                    👕 Сочетается с {result.matching_count} вещами из вашего шкафа:
                  </div>
                  <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
                    {result.matching_items.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          width: 96,
                          flexShrink: 0,
                          borderRadius: 12,
                          padding: 6,
                          background: surfaceBg,
                          border: `1px solid ${borderCol}`,
                          textAlign: 'center',
                        }}
                      >
                        {item.image_url ? (
                          <img
                            src={normalizeWardrobeImg(item.image_url)}
                            alt={item.name}
                            style={{ width: 82, height: 82, objectFit: 'contain', borderRadius: 8 }}
                          />
                        ) : (
                          <div style={{ width: 82, height: 82, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>
                            👕
                          </div>
                        )}
                        <div
                          style={{
                            marginTop: 4,
                            fontSize: 11.5,
                            fontWeight: 600,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={item.name}
                        >
                          {item.name}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sample Outfits */}
              {result.sample_outfits.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontWeight: 800, fontSize: 14.5 }}>✨ Готовые сочетания с этой вещью:</div>
                  {result.sample_outfits.map((combo, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: 12,
                        borderRadius: 14,
                        background: cardBg,
                        border: `1px solid ${borderCol}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{combo.title}</div>
                        <div style={{ fontSize: 12.5, color: textMuted, marginTop: 2 }}>{combo.note}</div>
                      </div>
                      {combo.items.length > 0 && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          {combo.items.slice(0, 4).map((it) => (
                            <img
                              key={it.id}
                              src={normalizeWardrobeImg(it.image_url)}
                              alt={it.name}
                              title={it.name}
                              style={{
                                width: 44,
                                height: 44,
                                objectFit: 'contain',
                                borderRadius: 8,
                                background: surfaceBg,
                                border: `1px solid ${borderCol}`,
                                padding: 2,
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Alternative tip */}
              {result.better_alternative && (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: isDark ? 'rgba(200, 122, 134, 0.14)' : 'rgba(200, 122, 134, 0.08)',
                    border: '1px solid rgba(200, 122, 134, 0.3)',
                    fontSize: 13.5,
                    lineHeight: 1.45,
                  }}
                >
                  <strong>💡 Совет стилиста:</strong> {result.better_alternative}
                </div>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                <Button variant="ghost" onClick={handleSaveToWishlist}>
                  {savedInWish ? '❤️ Уже в вишлисте' : '🤍 Сохранить в вишлист'}
                </Button>
                <Button onClick={onClose}>Готово</Button>
              </div>
            </div>
          )
        })()}
      </div>
    </div>
  )
}
