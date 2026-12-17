import { useRef, useState } from 'react'
import Button from '../../../components/ui/Button'
import { AI_ENDPOINTS, API_URL, apiRequest } from '../../../config/api'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'

interface MirrorCheckResult {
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

interface MirrorCheckPanelProps {
  isDark: boolean
  wardrobeItems?: any[]
  onOpenConstructor?: () => void
}

const OCCASIONS = [
  { id: 'casual', label: 'Прогулка / Casual' },
  { id: 'office', label: 'Офис / Работа' },
  { id: 'date', label: 'Свидание' },
  { id: 'party', label: 'Вечеринка' },
  { id: 'sport', label: 'Спорт' },
  { id: 'travel', label: 'Поездка' },
]

const METRIC_LABELS: Array<{ key: keyof NonNullable<MirrorCheckResult['scores']>; label: string }> = [
  { key: 'silhouette', label: 'Силуэт и пропорции' },
  { key: 'color_harmony', label: 'Гармония цветов' },
  { key: 'shoes_and_details', label: 'Обувь и детали' },
  { key: 'occasion_fit', label: 'Уместность повода' },
]

function resolveImg(url?: string): string {
  return normalizeMediaUrl(url)
}

export default function MirrorCheckPanel({ isDark, wardrobeItems = [], onOpenConstructor }: MirrorCheckPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [sourceMode, setSourceMode] = useState<'photo' | 'wardrobe'>('photo')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [occasion, setOccasion] = useState<string>('casual')
  const [checkWardrobe, setCheckWardrobe] = useState<boolean>(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<MirrorCheckResult | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (!selected) return
    setFile(selected)
    setResult(null)
    setError(null)
    const reader = new FileReader()
    reader.onload = () => setPreview(reader.result as string)
    reader.readAsDataURL(selected)
    e.target.value = ''
  }

  const toggleWardrobeItem = (id: string) => {
    setResult(null)
    setError(null)
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 8) return prev
      return [...prev, id]
    })
  }

  const handleRatePhoto = async () => {
    if (!file || loading) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const formData = new FormData()
      formData.append('image', file)
      formData.append('occasion', occasion)
      formData.append('check_wardrobe', checkWardrobe ? 'true' : 'false')

      const res = await apiRequest(AI_ENDPOINTS.rateOutfit, {
        method: 'POST',
        body: formData,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.detail || `Ошибка сервера (${res.status})`)
      }
      setResult(data)
    } catch (err: any) {
      setError(err?.message || 'Не удалось оценить образ')
    } finally {
      setLoading(false)
    }
  }

  const handleRateCombo = async () => {
    if (selectedIds.length < 2 || loading) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const picked = wardrobeItems.filter((it) => selectedIds.includes(String(it.id)))
      const res = await apiRequest(AI_ENDPOINTS.rateOutfit, {
        method: 'POST',
        body: JSON.stringify({
          wardrobe_items: picked,
          occasion,
          check_wardrobe: checkWardrobe,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.detail || `Ошибка сервера (${res.status})`)
      }
      setResult(data)
    } catch (err: any) {
      setError(err?.message || 'Не удалось оценить сочетание вещей')
    } finally {
      setLoading(false)
    }
  }

  const scoreColor = (score: number) =>
    score >= 7.5 ? '#10B981' : score >= 5.5 ? '#F59E0B' : '#EF4444'

  const renderResultCard = () => {
    if (error) {
      return (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 12,
            background: isDark ? 'rgba(239,68,68,0.16)' : 'rgba(239,68,68,0.1)',
            color: isDark ? '#fca5a5' : '#b91c1c',
            fontSize: 13,
          }}
        >
          ⚠️ {error}
        </div>
      )
    }

    if (result?.status === 'not_an_outfit') {
      return (
        <div
          style={{
            padding: '14px 16px',
            borderRadius: 14,
            background: isDark ? 'rgba(245,158,11,0.16)' : 'rgba(245,158,11,0.1)',
            border: '1px solid rgba(245,158,11,0.3)',
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          <b>🤔 Не похоже на образ:</b> {result.message}
        </div>
      )
    }

    if (result?.status !== 'success' || result.overall_score === undefined) return null

    return (
      <div
        style={{
          borderRadius: 16,
          padding: 18,
          background: isDark ? 'rgba(255,255,255,0.04)' : '#faf8ff',
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(121,69,255,0.18)'}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              minWidth: 68,
              height: 68,
              borderRadius: 18,
              background: scoreColor(result.overall_score),
              color: '#fff',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
            }}
          >
            <span style={{ fontSize: 24, lineHeight: 1 }}>{result.overall_score.toFixed(1)}</span>
            <span style={{ fontSize: 10, opacity: 0.85 }}>из 10</span>
          </div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{result.verdict}</div>
            <div style={{ fontSize: 12, opacity: 0.7, marginTop: 2 }}>
              Честная оценка AI-стилиста DressAI (без завышения)
            </div>
          </div>
        </div>

        {result.scores && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
            {METRIC_LABELS.map(({ key, label }) => {
              const val = result.scores![key]
              return (
                <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ opacity: 0.8 }}>{label}</span>
                    <span style={{ fontWeight: 700, color: scoreColor(val) }}>{val.toFixed(1)}</span>
                  </div>
                  <div
                    style={{
                      height: 6,
                      borderRadius: 4,
                      background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${val * 10}%`,
                        height: '100%',
                        background: scoreColor(val),
                        borderRadius: 4,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {result.strengths && result.strengths.length > 0 && (
          <div style={{ fontSize: 13, lineHeight: 1.5 }}>
            <div style={{ fontWeight: 700, marginBottom: 4, color: '#10B981' }}>✅ Что работает хорошо:</div>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {result.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}

        {result.quick_fixes && result.quick_fixes.length > 0 && (
          <div style={{ fontSize: 13, lineHeight: 1.5 }}>
            <div style={{ fontWeight: 700, marginBottom: 4, color: '#F59E0B' }}>⚡ Что стоит поправить:</div>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {result.quick_fixes.map((fix, i) => (
                <li key={i}>{fix}</li>
              ))}
            </ul>
          </div>
        )}

        {result.wardrobe_swap && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: isDark ? 'rgba(121,69,255,0.16)' : 'rgba(121,69,255,0.09)',
              fontSize: 13,
              lineHeight: 1.45,
            }}
          >
            <b>👕 Совет по твоему гардеробу:</b> {result.wardrobe_swap}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className="tile"
      style={{
        padding: 24,
        borderRadius: 20,
        background: isDark ? 'rgba(30, 28, 46, 0.85)' : '#ffffff',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(121,69,255,0.14)'}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>📸 Честная оценка образа от AI</h2>
          <p style={{ margin: '6px 0 0', fontSize: 13, opacity: 0.75 }}>
            Оцените реальное фото в зеркале или соберите сочетание вручную из своего гардероба — без завышения и лести.
          </p>
        </div>

        {/* Sub-mode switcher: redirect wardrobe combo to full Constructor when available */}
        {onOpenConstructor ? (
          <button
            type="button"
            onClick={onOpenConstructor}
            style={{
              padding: '8px 14px',
              borderRadius: 12,
              border: `1px solid ${isDark ? 'rgba(139,92,246,0.4)' : 'rgba(124,58,237,0.22)'}`,
              background: isDark ? 'rgba(124,58,237,0.18)' : 'rgba(124,58,237,0.08)',
              color: isDark ? '#DDD6FE' : '#6D28D9',
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            🎨 Собрать и оценить из шкафа →
          </button>
        ) : (
        <div
          style={{
            display: 'inline-flex',
            padding: 3,
            borderRadius: 12,
            background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(121,69,255,0.08)',
            gap: 4,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setSourceMode('photo')
              setResult(null)
              setError(null)
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 9,
              border: 'none',
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: 700,
              background: sourceMode === 'photo' ? '#7945ff' : 'transparent',
              color: sourceMode === 'photo' ? '#fff' : 'inherit',
            }}
          >
            🪞 По фото
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceMode('wardrobe')
              setResult(null)
              setError(null)
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 9,
              border: 'none',
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: 700,
              background: sourceMode === 'wardrobe' ? '#7945ff' : 'transparent',
              color: sourceMode === 'wardrobe' ? '#fff' : 'inherit',
            }}
          >
            👕 Из моего гардероба
          </button>
        </div>
        )}
      </div>

      {/* Occasion chips */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.75 }}>Куда идёте:</span>
        {OCCASIONS.map((occ) => {
          const active = occasion === occ.id
          return (
            <button
              key={occ.id}
              type="button"
              disabled={loading}
              onClick={() => setOccasion(occ.id)}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                border: active
                  ? '1.5px solid #7945ff'
                  : `1px solid ${isDark ? 'rgba(255,255,255,0.16)' : 'rgba(121,69,255,0.2)'}`,
                background: active
                  ? isDark
                    ? 'rgba(121,69,255,0.28)'
                    : 'rgba(121,69,255,0.12)'
                  : 'transparent',
                color: 'inherit',
              }}
            >
              {occ.label}
            </button>
          )
        })}
      </div>

      {sourceMode === 'photo' ? (
        /* MODE A: MIRROR PHOTO */
        <>
          <div style={{ fontSize: 11.5, opacity: 0.65, marginTop: -8 }}>
            🔒 Фото не сохраняется в БД DressAI и не используется для идентификации личности, но передаётся во внешний AI-сервис на время оценки.
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: preview ? 'minmax(200px, 260px) 1fr' : '1fr',
              gap: 20,
              alignItems: 'start',
            }}
          >
            <div
              onClick={() => inputRef.current?.click()}
              style={{
                borderRadius: 16,
                border: `2px dashed ${isDark ? 'rgba(168,85,247,0.4)' : 'rgba(121,69,255,0.3)'}`,
                background: isDark ? 'rgba(121,69,255,0.06)' : 'rgba(121,69,255,0.04)',
                padding: preview ? 10 : 32,
                textAlign: 'center',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              {preview ? (
                <>
                  <img
                    src={preview}
                    alt="Ваш образ"
                    style={{ width: '100%', maxHeight: 340, objectFit: 'contain', borderRadius: 12 }}
                  />
                  <span style={{ fontSize: 12, opacity: 0.7 }}>Нажмите, чтобы выбрать другое фото</span>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 36 }}>🪞</div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>Загрузите фото образа в зеркале</div>
                  <div style={{ fontSize: 12, opacity: 0.68 }}>JPG, PNG или HEIC · до 12 МБ</div>
                </>
              )}
            </div>

            {preview && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={checkWardrobe}
                    onChange={(e) => setCheckWardrobe(e.target.checked)}
                    disabled={loading}
                  />
                  Предложить замену из моего гардероба
                </label>

                <div>
                  <Button
                    onClick={handleRatePhoto}
                    disabled={loading}
                    style={{
                      background: 'linear-gradient(135deg, #7945ff 0%, #a855f7 100%)',
                      color: '#fff',
                      padding: '10px 22px',
                      fontSize: 14,
                      fontWeight: 700,
                    }}
                  >
                    {loading ? '⏳ Стилист оценивает образ...' : '✨ Оценить образ'}
                  </Button>
                </div>

                {renderResultCard()}
              </div>
            )}
          </div>
        </>
      ) : (
        /* MODE B: PICK FROM MY WARDROBE */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>
              Выберите от 2 до 8 вещей из вашего гардероба ({selectedIds.length} выбрано):
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {selectedIds.length > 0 && (
                <Button variant="ghost" onClick={() => setSelectedIds([])} disabled={loading} style={{ fontSize: 12 }}>
                  Сбросить
                </Button>
              )}
              <Button
                onClick={handleRateCombo}
                disabled={loading || selectedIds.length < 2}
                style={{
                  background: 'linear-gradient(135deg, #7945ff 0%, #a855f7 100%)',
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 700,
                  opacity: selectedIds.length < 2 ? 0.5 : 1,
                }}
              >
                {loading ? '⏳ Оцениваем сочетание...' : '✨ Оценить сочетание'}
              </Button>
            </div>
          </div>

          {wardrobeItems.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', opacity: 0.7, fontSize: 13 }}>
              В гардеробе пока нет вещей. Добавьте вещи в разделе «Гардероб».
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                gap: 10,
                maxHeight: 320,
                overflowY: 'auto',
                padding: 4,
              }}
            >
              {wardrobeItems.map((it) => {
                const sid = String(it.id)
                const selected = selectedIds.includes(sid)
                const imgSrc = resolveImg(it.image || it.image_url)
                return (
                  <button
                    key={sid}
                    type="button"
                    disabled={loading}
                    onClick={() => toggleWardrobeItem(sid)}
                    style={{
                      padding: 8,
                      borderRadius: 12,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 5,
                      border: selected
                        ? '2px solid #7945ff'
                        : `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)'}`,
                      background: selected
                        ? isDark
                          ? 'rgba(121,69,255,0.22)'
                          : 'rgba(121,69,255,0.1)'
                        : isDark
                          ? 'rgba(255,255,255,0.03)'
                          : '#faf9ff',
                      color: 'inherit',
                      position: 'relative',
                    }}
                  >
                    {selected && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 5,
                          right: 5,
                          width: 18,
                          height: 18,
                          borderRadius: '50%',
                          background: '#7945ff',
                          color: '#fff',
                          fontSize: 11,
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        ✓
                      </span>
                    )}
                    <div
                      style={{
                        width: '100%',
                        aspectRatio: '1',
                        borderRadius: 8,
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {imgSrc ? (
                        <img src={imgSrc} alt={it.name || 'Вещь'} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      ) : (
                        <span style={{ fontSize: 24 }}>👕</span>
                      )}
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        maxWidth: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {it.name || it.category_name || 'Вещь'}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {renderResultCard()}
        </div>
      )}
    </div>
  )
}
