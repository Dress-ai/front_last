import { useEffect, useState } from 'react'
import Button from '../../../components/ui/Button'
import { FEED_ENDPOINTS, apiRequest } from '../../../config/api'

interface CreatePostModalProps {
  open: boolean
  isDark: boolean
  onClose: () => void
  onCreated: (post: any) => void
}

const STYLES = ['Street', 'Casual', 'Minimal', 'Smart', 'Classic']
const SEASONS = ['Зима', 'Демисезон', 'Лето']
const OCCASIONS = ['Прогулка', 'Офис', 'Свидание', 'Вечеринка', 'Спорт']

async function buildPrivacyProcessedBlob(file: File, hideFace: boolean, coverPct: number = 34): Promise<File> {
  if (!hideFace) return file
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const maxDim = 1280
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(url)
          resolve(file)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)

        // Cross-browser (Chrome + Safari + Firefox) frosted pixel-blur on top coverPct% of photo
        const faceH = Math.max(40, Math.round(height * (coverPct / 100)))
        const smallW = Math.max(10, Math.round(width / 26))
        const smallH = Math.max(8, Math.round(faceH / 26))
        const tmp = document.createElement('canvas')
        tmp.width = smallW
        tmp.height = smallH
        const tctx = tmp.getContext('2d')
        if (tctx) {
          tctx.imageSmoothingEnabled = true
          tctx.drawImage(canvas, 0, 0, width, faceH, 0, 0, smallW, smallH)
          ctx.save()
          ctx.imageSmoothingEnabled = true
          ctx.drawImage(tmp, 0, 0, smallW, smallH, 0, 0, width, faceH)
          // Soft translucent veil for a clean editorial look
          ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'
          ctx.fillRect(0, 0, width, faceH)
          ctx.restore()
        }

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(url)
            if (!blob) {
              resolve(file)
              return
            }
            resolve(new File([blob], 'look_private.webp', { type: 'image/webp' }))
          },
          'image/webp',
          0.88
        )
      } catch (err) {
        URL.revokeObjectURL(url)
        reject(err)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(file)
    }
    img.src = url
  })
}

export default function CreatePostModal({
  open,
  isDark,
  onClose,
  onCreated,
}: CreatePostModalProps) {
  const [postType, setPostType] = useState<'photo_look' | 'battle'>('photo_look')
  const [rawFile, setRawFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [rawFileB, setRawFileB] = useState<File | null>(null)
  const [previewUrlB, setPreviewUrlB] = useState<string | null>(null)
  const [hideFace, setHideFace] = useState(false)
  const [faceCoverPct, setFaceCoverPct] = useState(34)
  const [caption, setCaption] = useState('')
  const [style, setStyle] = useState('')
  const [season, setSeason] = useState('')
  const [occasion, setOccasion] = useState('')
  const [wbSku, setWbSku] = useState('')
  const [wbTitle, setWbTitle] = useState('')
  const [publicConsent, setPublicConsent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!rawFile) {
      setPreviewUrl(null)
      return
    }
    let active = true
    let objUrl: string | null = null
    buildPrivacyProcessedBlob(rawFile, hideFace, faceCoverPct).then((processed) => {
      if (!active) return
      objUrl = URL.createObjectURL(processed)
      setPreviewUrl(objUrl)
    })
    return () => {
      active = false
      if (objUrl) URL.revokeObjectURL(objUrl)
    }
  }, [rawFile, hideFace, faceCoverPct])

  useEffect(() => {
    if (!rawFileB) {
      setPreviewUrlB(null)
      return
    }
    let active = true
    let objUrl: string | null = null
    buildPrivacyProcessedBlob(rawFileB, hideFace, faceCoverPct).then((processed) => {
      if (!active) return
      objUrl = URL.createObjectURL(processed)
      setPreviewUrlB(objUrl)
    })
    return () => {
      active = false
      if (objUrl) URL.revokeObjectURL(objUrl)
    }
  }, [rawFileB, hideFace, faceCoverPct])

  if (!open) return null

  const surfaceBg = isDark ? '#1e2130' : '#ffffff'
  const cardBg = isDark ? 'rgba(255,255,255,0.04)' : '#f8f7fc'
  const borderCol = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(121,69,255,0.18)'
  const textMain = isDark ? '#f8fafc' : '#1e1b4b'
  const textMuted = isDark ? '#cbd5e1' : '#5b5675'

  const handleFilePick = (f: File | null, side: 'A' | 'B' = 'A') => {
    setError(null)
    if (!f) {
      if (side === 'A') setRawFile(null)
      else setRawFileB(null)
      return
    }
    if (f.size > 12 * 1024 * 1024) {
      setError('Фото превышает лимит 12 МБ')
      return
    }
    if (side === 'A') setRawFile(f)
    else setRawFileB(f)
  }

  const handleSubmit = async () => {
    if (!rawFile) {
      setError('Загрузите фото вашего лука или полулука')
      return
    }
    if (postType === 'battle' && !rawFileB) {
      setError('Для баттла загрузите оба фото — Образ A и Образ B')
      return
    }
    if (!publicConsent) {
      setError('Подтвердите согласие на публикацию в открытой ленте')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const uploadFile = await buildPrivacyProcessedBlob(rawFile, hideFace, faceCoverPct)
      const fd = new FormData()
      fd.append('post_type', postType)
      fd.append('image', uploadFile)
      if (postType === 'battle' && rawFileB) {
        const uploadFileB = await buildPrivacyProcessedBlob(rawFileB, hideFace, faceCoverPct)
        fd.append('image_b', uploadFileB)
      }
      fd.append('caption', caption.trim())
      if (style) fd.append('style', style)
      if (season) fd.append('season', season)
      if (occasion) fd.append('occasion', occasion)
      fd.append('public_consent', 'true')

      const skuDigits = wbSku.replace(/\D/g, '')
      if (skuDigits || wbTitle.trim()) {
        fd.append(
          'author_items',
          JSON.stringify([
            {
              title: wbTitle.trim() || `Товар WB #${skuDigits}`,
              wb_sku: skuDigits,
            },
          ])
        )
      }

      const res = await apiRequest(FEED_ENDPOINTS.posts, {
        method: 'POST',
        body: fd,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Не удалось опубликовать (${res.status})`)
      }

      // Reset & close
      setPostType('photo_look')
      setRawFile(null)
      setRawFileB(null)
      setCaption('')
      setStyle('')
      setSeason('')
      setOccasion('')
      setWbSku('')
      setWbTitle('')
      setPublicConsent(false)
      onCreated(data)
      onClose()
    } catch (err: any) {
      setError(err?.message || 'Ошибка публикации')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        background: 'rgba(15,17,30,0.65)',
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
          maxWidth: 640,
          maxHeight: '90vh',
          overflowY: 'auto',
          background: surfaceBg,
          borderRadius: 24,
          border: `1px solid ${borderCol}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.34)',
          color: textMain,
        }}
      >
        <div
          style={{
            padding: '18px 22px',
            borderBottom: `1px solid ${borderCol}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>✨ Опубликовать лук в ленту</h2>
            <div style={{ fontSize: 12.5, color: textMuted, marginTop: 2 }}>
              AI проверит фото и автоматически разметит вещи для поиска на WB / Ozon / Poizon
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              padding: 0,
              borderRadius: '50%',
              border: `1px solid ${borderCol}`,
              background: cardBg,
              color: textMain,
              fontSize: 18,
              lineHeight: 1,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Mode toggle: Single look vs Battle A/B */}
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
              onClick={() => setPostType('photo_look')}
              style={{
                padding: '7px 14px',
                borderRadius: 9,
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: 13,
                background: postType === 'photo_look' ? '#7945ff' : 'transparent',
                color: postType === 'photo_look' ? '#fff' : textMain,
              }}
            >
              📸 Обычный лук
            </button>
            <button
              type="button"
              onClick={() => setPostType('battle')}
              style={{
                padding: '7px 14px',
                borderRadius: 9,
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: 13,
                background: postType === 'battle' ? 'linear-gradient(135deg, #7945ff, #ec4899)' : 'transparent',
                color: postType === 'battle' ? '#fff' : textMain,
              }}
            >
              ⚔️ Баттл (2 фото A vs B)
            </button>
          </div>

          {/* Photo upload(s) */}
          <div style={{ display: 'grid', gridTemplateColumns: postType === 'battle' ? '1fr 1fr' : '1fr', gap: 12 }}>
            <label
              style={{
                minHeight: 200,
                borderRadius: 18,
                border: `2px dashed ${borderCol}`,
                background: cardBg,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: 14,
                textAlign: 'center',
                gap: 8,
              }}
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => handleFilePick(e.target.files?.[0] || null, 'A')}
              />
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Превью лука A"
                  style={{ maxHeight: 260, maxWidth: '100%', borderRadius: 14, objectFit: 'contain' }}
                />
              ) : (
                <>
                  <span style={{ fontSize: 32 }}>{postType === 'battle' ? '🅰️' : '📸'}</span>
                  <span style={{ fontWeight: 700, fontSize: 13.5 }}>
                    {postType === 'battle' ? 'Загрузить Образ A' : 'Загрузите фото себя в луке или полулуке (до 12 МБ)'}
                  </span>
                  <span style={{ fontSize: 12, color: textMuted }}>
                    EXIF и GPS автоматически удаляются
                  </span>
                </>
              )}
            </label>

            {postType === 'battle' && (
              <label
                style={{
                  minHeight: 200,
                  borderRadius: 18,
                  border: `2px dashed ${borderCol}`,
                  background: cardBg,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  padding: 14,
                  textAlign: 'center',
                  gap: 8,
                }}
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  style={{ display: 'none' }}
                  onChange={(e) => handleFilePick(e.target.files?.[0] || null, 'B')}
                />
                {previewUrlB ? (
                  <img
                    src={previewUrlB}
                    alt="Превью лука B"
                    style={{ maxHeight: 260, maxWidth: '100%', borderRadius: 14, objectFit: 'contain' }}
                  />
                ) : (
                  <>
                    <span style={{ fontSize: 32 }}>🅱️</span>
                    <span style={{ fontWeight: 700, fontSize: 13.5 }}>Загрузить Образ B</span>
                    <span style={{ fontSize: 12, color: textMuted }}>Лента проголосует за лучший</span>
                  </>
                )}
              </label>
            )}
          </div>

          {/* Privacy hide-face toggle + height slider */}
          {rawFile && (
            <div
              style={{
                borderRadius: 14,
                border: `1px solid ${hideFace ? '#7945ff' : borderCol}`,
                background: hideFace ? 'rgba(121,69,255,0.12)' : cardBg,
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <button
                type="button"
                onClick={() => setHideFace((v) => !v)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  color: textMain,
                  cursor: 'pointer',
                  width: '100%',
                }}
              >
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>🙈 Скрыть лицо (размыть верх фото)</div>
                  <div style={{ fontSize: 11.5, color: textMuted }}>
                    Размытие применяется прямо в браузере ДО отправки на сервер
                  </div>
                </div>
                <span style={{ fontWeight: 800, color: hideFace ? '#7945ff' : textMuted }}>
                  {hideFace ? 'ВКЛ' : 'ВЫКЛ'}
                </span>
              </button>
              {hideFace && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: textMuted }}>
                  <span>Высота размытия: {faceCoverPct}%</span>
                  <input
                    type="range"
                    min={15}
                    max={50}
                    value={faceCoverPct}
                    onChange={(e) => setFaceCoverPct(Number(e.target.value))}
                    style={{ flex: 1, accentColor: '#7945ff' }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Caption */}
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Подпись к образу (например: тёплый стрит на -5°C, пальто брал оверсайз на размер больше...)"
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: 14,
              border: `1px solid ${borderCol}`,
              background: cardBg,
              color: textMain,
              fontSize: 13.5,
              boxSizing: 'border-box',
              resize: 'vertical',
            }}
          />

          {/* Tags */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: textMuted, marginRight: 4 }}>Стиль:</span>
              {STYLES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStyle(style === s ? '' : s)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: 999,
                    border: `1px solid ${style === s ? '#7945ff' : borderCol}`,
                    background: style === s ? '#7945ff' : cardBg,
                    color: style === s ? '#fff' : textMain,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: textMuted, marginRight: 4 }}>Сезон:</span>
              {SEASONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeason(season === s ? '' : s)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: 999,
                    border: `1px solid ${season === s ? '#7945ff' : borderCol}`,
                    background: season === s ? '#7945ff' : cardBg,
                    color: season === s ? '#fff' : textMain,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {s}
                </button>
              ))}
              <span style={{ fontSize: 12, fontWeight: 700, color: textMuted, marginLeft: 8, marginRight: 4 }}>Повод:</span>
              {OCCASIONS.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOccasion(occasion === o ? '' : o)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: 999,
                    border: `1px solid ${occasion === o ? '#7945ff' : borderCol}`,
                    background: occasion === o ? '#7945ff' : cardBg,
                    color: occasion === o ? '#fff' : textMain,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>

          {/* Optional author WB SKU */}
          <div style={{ padding: 12, borderRadius: 14, background: cardBg, border: `1px solid ${borderCol}`, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700 }}>
              🔗 Указать свой товар с WB (необязательно — появится с бейджем «✅ Товар автора»)
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="text"
                value={wbTitle}
                onChange={(e) => setWbTitle(e.target.value)}
                placeholder="Название (например: Пальто серое)"
                style={{
                  flex: '1 1 180px',
                  padding: '8px 12px',
                  borderRadius: 10,
                  border: `1px solid ${borderCol}`,
                  background: surfaceBg,
                  color: textMain,
                  fontSize: 13,
                }}
              />
              <input
                type="text"
                value={wbSku}
                onChange={(e) => setWbSku(e.target.value)}
                placeholder="Артикул WB (цифры)"
                style={{
                  flex: '0 1 170px',
                  padding: '8px 12px',
                  borderRadius: 10,
                  border: `1px solid ${borderCol}`,
                  background: surfaceBg,
                  color: textMain,
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          {/* Explicit 152-FZ / GK RF 152.1 public consent */}
          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: 12,
              borderRadius: 14,
              background: isDark ? 'rgba(121,69,255,0.08)' : 'rgba(121,69,255,0.05)',
              border: `1px solid ${borderCol}`,
              cursor: 'pointer',
              fontSize: 12.5,
              lineHeight: 1.45,
            }}
          >
            <input
              type="checkbox"
              checked={publicConsent}
              onChange={(e) => setPublicConsent(e.target.checked)}
              style={{ marginTop: 3 }}
            />
            <span>
              Я разрешаю опубликовать это фото в открытой ленте DressAI (другие пользователи увидят мой ник, аватар, фото и описание). Пост можно удалить в любой момент. Фото также передаётся AI для проверки безопасности и распознавания одежды.
            </span>
          </label>

          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'rgba(239,68,68,0.12)',
                border: '1px solid rgba(239,68,68,0.35)',
                color: isDark ? '#fca5a5' : '#b91c1c',
                fontSize: 13.5,
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button variant="ghost" onClick={onClose} disabled={submitting}>
              Отмена
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              style={{
                background: 'linear-gradient(135deg, #7945ff 0%, #ec4899 100%)',
                fontWeight: 800,
                minWidth: 190,
                opacity: !rawFile || (postType === 'battle' && !rawFileB) || !publicConsent ? 0.6 : 1,
              }}
            >
              {submitting ? '✨ AI проверяет фото...' : postType === 'battle' ? '⚔️ Запустить баттл' : '🚀 Опубликовать лук'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
