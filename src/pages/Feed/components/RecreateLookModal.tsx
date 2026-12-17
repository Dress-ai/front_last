import { useEffect, useState } from 'react'
import Button from '../../../components/ui/Button'
import { AI_ENDPOINTS, apiRequest } from '../../../config/api'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'

interface RecreateLookModalProps {
  post: {
    id: string
    caption?: string
    style?: string
    season?: string
    occasion?: string
    look_gender?: string
    ai_detected_items?: Array<{ slot: string; label: string; color?: string }>
  } | null
  isDark: boolean
  onClose: () => void
}

interface RecreateResult {
  title: string
  match_score: number
  stylist_note: string
  matched_items: Array<{
    id: string
    name: string
    category_name?: string
    color?: string
    image_url: string
  }>
  missing_piece: string | null
  adapted_for_gender?: boolean
  user_gender?: 'male' | 'female' | null
  wardrobe_size: number
}

export default function RecreateLookModal({ post, isDark, onClose }: RecreateLookModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<RecreateResult | null>(null)

  useEffect(() => {
    if (!post) return
    let cancelled = false
    setLoading(true)
    setError(null)
    setResult(null)

    apiRequest(AI_ENDPOINTS.recreateLook, {
      method: 'POST',
      body: JSON.stringify({
        detected_items: post.ai_detected_items || [],
        caption: post.caption || '',
        style: post.style || '',
        season: post.season || '',
        occasion: post.occasion || '',
        look_gender: post.look_gender || 'unisex',
      }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || `Ошибка подбора (${res.status})`)
        if (!cancelled) setResult(data as RecreateResult)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Не удалось собрать похожий образ из вашего шкафа')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [post])

  if (!post) return null

  const surfaceBg = isDark ? '#1e2130' : '#ffffff'
  const cardBg = isDark ? 'rgba(255,255,255,0.04)' : '#f8f7fc'
  const borderCol = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(121,69,255,0.18)'
  const textMain = isDark ? '#f8fafc' : '#1e1b4b'
  const textMuted = isDark ? '#cbd5e1' : '#5b5675'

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
          maxWidth: 680,
          maxHeight: '88vh',
          overflowY: 'auto',
          background: surfaceBg,
          borderRadius: 24,
          border: `1px solid ${borderCol}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.34)',
          color: textMain,
          padding: 22,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>✨ Повторить из моего шкафа</h2>
            <div style={{ fontSize: 12.5, color: textMuted, marginTop: 2 }}>
              AI подбирает максимально близкую комбинацию из ваших собственных вещей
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

        {loading && (
          <div style={{ padding: 36, textAlign: 'center', color: textMuted, fontWeight: 600 }}>
            ✨ Ищем похожие вещи в вашем гардеробе...
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'rgba(239,68,68,0.12)',
              color: isDark ? '#fca5a5' : '#b91c1c',
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        {!loading && !error && result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                padding: 16,
                borderRadius: 16,
                background: isDark ? 'rgba(121,69,255,0.14)' : 'rgba(121,69,255,0.08)',
                border: '1.5px solid rgba(121,69,255,0.38)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div>
                {result.adapted_for_gender && (
                  <div
                    style={{
                      display: 'inline-block',
                      marginBottom: 6,
                      padding: '3px 10px',
                      borderRadius: 999,
                      background: 'rgba(121,69,255,0.18)',
                      color: isDark ? '#e9d5ff' : '#5b21b6',
                      fontSize: 11.5,
                      fontWeight: 800,
                    }}
                  >
                    ✨ Адаптировано под {result.user_gender === 'male' ? 'мужской' : 'женский'} гардероб
                  </div>
                )}
                <div style={{ fontSize: 17, fontWeight: 800 }}>{result.title}</div>
                <div style={{ fontSize: 13.5, color: textMuted, marginTop: 4, lineHeight: 1.45 }}>
                  {result.stylist_note}
                </div>
              </div>
              <div
                style={{
                  padding: '8px 14px',
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, #7945ff, #ec4899)',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: 15,
                  flexShrink: 0,
                }}
              >
                Совпадение {result.match_score}%
              </div>
            </div>

            {result.matched_items.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
                {result.matched_items.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: 10,
                      borderRadius: 14,
                      background: cardBg,
                      border: `1px solid ${borderCol}`,
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    {item.image_url ? (
                      <img
                        src={normalizeMediaUrl(item.image_url)}
                        alt={item.name}
                        style={{ width: 96, height: 96, objectFit: 'contain', borderRadius: 10 }}
                      />
                    ) : (
                      <div style={{ width: 96, height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>
                        👕
                      </div>
                    )}
                    <div style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.25 }}>{item.name}</div>
                    {item.category_name && (
                      <div style={{ fontSize: 11, color: textMuted }}>{item.category_name}</div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {result.missing_piece && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: isDark ? 'rgba(245,158,11,0.12)' : 'rgba(245,158,11,0.09)',
                  border: '1px solid rgba(245,158,11,0.35)',
                  fontSize: 13.5,
                  lineHeight: 1.45,
                }}
              >
                <strong>💡 Для 100% попадания не хватает:</strong> {result.missing_piece}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button onClick={onClose}>Готово</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
