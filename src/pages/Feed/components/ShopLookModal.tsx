import { useEffect, useState } from 'react'
import Button from '../../../components/ui/Button'
import { AI_ENDPOINTS, FEED_ENDPOINTS, apiRequest } from '../../../config/api'
import { useWishlist } from '../../../hooks/useWishlist'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'
import { sanitizeHttpsUrl } from '../../../utils/urlSanitizer'

interface ShopLookModalProps {
  postId: string | null
  initialSlot?: string | null
  isDark: boolean
  onClose: () => void
  onWishlistAdded?: (title: string) => void
}

const SLOT_LABELS: Record<string, string> = {
  outerwear: '🧥 Верхняя одежда',
  top: '👕 Верх',
  bottom: '👖 Низ',
  shoes: '👟 Обувь',
  bag: '👜 Сумка',
  accessory: '🕶 Аксессуар',
  dress: '👗 Платье',
}

export default function ShopLookModal({
  postId,
  initialSlot,
  isDark,
  onClose,
  onWishlistAdded,
}: ShopLookModalProps) {
  const { toggleWishlist, isInWishlist } = useWishlist()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<any>(null)
  const [adaptGender, setAdaptGender] = useState<'none' | 'male' | 'female'>('none')

  // Inline Pre-Purchase Check state
  const [checkingProdKey, setCheckingProdKey] = useState<string | null>(null)
  const [checkResult, setCheckResult] = useState<{ prodName: string; data: any } | null>(null)
  const [checkError, setCheckError] = useState<string | null>(null)

  // Inline VTON Try-On state
  const [tryOnKey, setTryOnKey] = useState<string | null>(null)
  const [tryOnResult, setTryOnResult] = useState<{ prodName: string; image: string } | null>(null)
  const [tryOnError, setTryOnError] = useState<string | null>(null)

  useEffect(() => {
    if (!postId) return
    let cancelled = false
    setLoading(true)
    setError(null)
    setData(null)
    setCheckResult(null)
    setCheckError(null)
    setTryOnResult(null)
    setTryOnError(null)

    const params = new URLSearchParams()
    if (initialSlot) params.set('slot', initialSlot)
    if (adaptGender !== 'none') params.set('adapt_gender', adaptGender)
    const qs = params.toString()
    const url = qs ? `${FEED_ENDPOINTS.postShop(postId)}?${qs}` : FEED_ENDPOINTS.postShop(postId)

    apiRequest(url, { method: 'GET' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(json.error || `Ошибка поиска (${res.status})`)
        if (!cancelled) setData(json)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Не удалось найти похожие товары')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [postId, initialSlot, adaptGender])

  if (!postId) return null

  const surfaceBg = isDark ? '#1e2130' : '#ffffff'
  const cardBg = isDark ? 'rgba(255,255,255,0.04)' : '#f8f7fc'
  const borderCol = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(121,69,255,0.18)'
  const textMain = isDark ? '#f8fafc' : '#1e1b4b'
  const textMuted = isDark ? '#cbd5e1' : '#5b5675'

  const authorItems: any[] = data?.author_items || []
  const shopResults: any[] = data?.shop?.results || []

  const handleCheckPurchase = async (key: string, prod: any, slotLabel: string) => {
    setCheckingProdKey(key)
    setCheckError(null)
    setCheckResult(null)
    try {
      const res = await apiRequest(AI_ENDPOINTS.checkPurchase, {
        method: 'POST',
        body: JSON.stringify({
          wb_image_url: prod.image || '',
          candidate_title: `${prod.brand ? `${prod.brand} ` : ''}${prod.name || slotLabel}`,
          candidate_meta: {
            brand: prod.brand || '',
            price_rub: prod.price_rub || undefined,
          },
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Не удалось проверить совместимость')
      setCheckResult({ prodName: prod.name || slotLabel, data: json })
    } catch (err: any) {
      setCheckError(err?.message || 'Ошибка проверки совместимости со шкафом')
    } finally {
      setCheckingProdKey(null)
    }
  }

  const handleTryOn = async (key: string, prod: any, slot: string) => {
    setTryOnKey(key)
    setTryOnError(null)
    setTryOnResult(null)
    try {
      let personImage = ''
      try {
        personImage =
          localStorage.getItem('dressai_vton_avatar_v1') ||
          localStorage.getItem('dressai_vton_avatar') ||
          ''
      } catch {
        personImage = ''
      }
      if (!personImage) {
        throw new Error('Сначала загрузите свой аватар для примерки в разделе «Профиль» или «Конструктор»')
      }

      const res = await apiRequest(AI_ENDPOINTS.tryOn, {
        method: 'POST',
        body: JSON.stringify({
          person_image: personImage,
          garments: [
            {
              name: prod.name || 'Товар WB',
              category: slot || 'top',
              image_url: prod.image || '',
            },
          ],
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Не удалось выполнить примерку')
      const outImg = json.image || json.result_image || json.image_url
      if (!outImg) throw new Error('Сервис примерки не вернул изображение')
      setTryOnResult({ prodName: prod.name || 'Товар', image: outImg })
    } catch (err: any) {
      setTryOnError(err?.message || 'Ошибка виртуальной примерки')
    } finally {
      setTryOnKey(null)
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
          maxWidth: 800,
          maxHeight: '90vh',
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
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>🛍 Найти вещи с этого фото</h2>
            <div style={{ fontSize: 12.5, color: textMuted, marginTop: 2 }}>
              Проверяйте совместимость со своим шкафом, примеряйте на аватаре или открывайте на WB / Ozon / Poizon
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

        {/* Inline Compatibility Result Banner */}
        {checkError && (
          <div style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(239,68,68,0.12)', color: isDark ? '#fca5a5' : '#b91c1c', fontSize: 13, fontWeight: 600 }}>
            {checkError}
          </div>
        )}
        {checkResult && (
          <div
            style={{
              padding: 16,
              borderRadius: 16,
              background: isDark ? 'rgba(121,69,255,0.14)' : 'rgba(121,69,255,0.08)',
              border: '1.5px solid #7945ff',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#7945ff' }}>
                  🔎 Совместимость со шкафом · {checkResult.prodName}
                </div>
                <div style={{ fontSize: 16, fontWeight: 800, marginTop: 2 }}>
                  {checkResult.data.verdict_label} · {Number(checkResult.data.score || 0).toFixed(1)}/10
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckResult(null)}
                style={{ border: 'none', background: 'transparent', color: textMuted, cursor: 'pointer', fontSize: 18 }}
              >
                ×
              </button>
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.45 }}>{checkResult.data.summary}</div>
            {Array.isArray(checkResult.data.matching_items) && checkResult.data.matching_items.length > 0 && (
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingTop: 2 }}>
                {checkResult.data.matching_items.slice(0, 6).map((m: any) => (
                  <img
                    key={m.id}
                    src={normalizeMediaUrl(m.image_url)}
                    alt={m.name}
                    title={m.name}
                    style={{
                      width: 52,
                      height: 52,
                      objectFit: 'contain',
                      borderRadius: 10,
                      background: surfaceBg,
                      border: `1px solid ${borderCol}`,
                      padding: 3,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Inline VTON Try-On Result */}
        {tryOnError && (
          <div style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(239,68,68,0.12)', color: isDark ? '#fca5a5' : '#b91c1c', fontSize: 13, fontWeight: 600 }}>
            {tryOnError}
          </div>
        )}
        {tryOnResult && (
          <div
            style={{
              padding: 16,
              borderRadius: 16,
              background: cardBg,
              border: '1.5px solid #ec4899',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14 }}>👗 Примерка: {tryOnResult.prodName}</strong>
              <button
                type="button"
                onClick={() => setTryOnResult(null)}
                style={{ border: 'none', background: 'transparent', color: textMuted, cursor: 'pointer', fontSize: 18 }}
              >
                ×
              </button>
            </div>
            <img
              src={tryOnResult.image}
              alt={tryOnResult.prodName}
              style={{ maxHeight: 360, maxWidth: '100%', borderRadius: 14, objectFit: 'contain' }}
            />
          </div>
        )}

        {loading && (
          <div style={{ padding: 36, textAlign: 'center', color: textMuted, fontWeight: 600 }}>
            ✨ Нейросеть подбирает похожие товары на маркетплейсах...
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

        {!loading && !error && data && (
          <>
            {(data.look_gender === 'female' || data.look_gender === 'male') && (
              <div
                style={{
                  padding: '9px 14px',
                  borderRadius: 14,
                  background: cardBg,
                  border: `1px solid ${borderCol}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8,
                  fontSize: 12.5,
                }}
              >
                <span style={{ color: textMuted }}>
                  На фото <strong>{data.look_gender === 'female' ? 'женский' : 'мужской'}</strong> образ
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => setAdaptGender('none')}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      border: `1px solid ${adaptGender === 'none' ? '#7945ff' : borderCol}`,
                      background: adaptGender === 'none' ? '#7945ff' : 'transparent',
                      color: adaptGender === 'none' ? '#fff' : textMain,
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Оригинал с фото
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdaptGender(data.look_gender === 'female' ? 'male' : 'female')}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      border: `1px solid ${adaptGender !== 'none' ? '#7945ff' : borderCol}`,
                      background: adaptGender !== 'none' ? '#7945ff' : 'transparent',
                      color: adaptGender !== 'none' ? '#fff' : textMain,
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {data.look_gender === 'female' ? '👨 Мужские аналоги' : '👩 Женские аналоги'}
                  </button>
                </div>
              </div>
            )}
            {authorItems.length > 0 && (
              <div style={{ padding: 14, borderRadius: 16, background: 'rgba(16,185,129,0.10)', border: '1px solid rgba(16,185,129,0.35)' }}>
                <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 8 }}>✅ Товары от автора поста</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {authorItems.map((it, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: 13.5 }}>{it.title}</span>
                      {it.url && sanitizeHttpsUrl(it.url) !== '#' && (
                        <a
                          href={sanitizeHttpsUrl(it.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '6px 12px',
                            borderRadius: 10,
                            background: '#cb11ab',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: 12.5,
                            textDecoration: 'none',
                          }}
                        >
                          Открыть оригинал →
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {shopResults.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: textMuted }}>
                Не удалось выделить отдельные вещи на этом фото.
              </div>
            ) : (
              shopResults.map((entry, idx) => {
                const slotLabel = SLOT_LABELS[entry.slot] || '👕 Вещь'
                const saved = isInWishlist(entry.label, slotLabel)
                return (
                  <div
                    key={idx}
                    style={{
                      padding: 16,
                      borderRadius: 18,
                      background: cardBg,
                      border: `1px solid ${borderCol}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <span style={{ fontSize: 11.5, fontWeight: 800, color: '#7945ff', textTransform: 'uppercase' }}>
                          {slotLabel}
                        </span>
                        <div style={{ fontSize: 15.5, fontWeight: 800 }}>{entry.label}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <Button
                          variant="ghost"
                          disabled={checkingProdKey === `slot-${idx}`}
                          onClick={() =>
                            handleCheckPurchase(
                              `slot-${idx}`,
                              {
                                name: entry.label,
                                brand: '',
                                image: entry.products?.[0]?.image || '',
                              },
                              slotLabel
                            )
                          }
                          style={{ fontSize: 12.5, padding: '6px 12px', fontWeight: 700, borderColor: 'rgba(121,69,255,0.4)' }}
                        >
                          {checkingProdKey === `slot-${idx}` ? '⏳ Проверяю...' : '🔎 К шкафу?'}
                        </Button>
                        {entry.products?.[0]?.image && (
                          <Button
                            disabled={tryOnKey === `slot-${idx}`}
                            onClick={() => handleTryOn(`slot-${idx}`, entry.products[0], entry.slot)}
                            style={{
                              fontSize: 12.5,
                              padding: '6px 12px',
                              fontWeight: 700,
                              background: 'linear-gradient(135deg, #7945ff, #ec4899)',
                            }}
                          >
                            {tryOnKey === `slot-${idx}` ? '⏳ Примеряю...' : '👗 Примерить'}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          onClick={() => {
                            const added = toggleWishlist({
                              title: entry.label,
                              slot: slotLabel,
                              color: entry.color || '',
                              reason: 'Найдено из ленты образов DressAI',
                              links: entry.links || { wb: '', ozon: '', poizon: '' },
                            })
                            if (added) onWishlistAdded?.(entry.label)
                          }}
                          style={{ fontSize: 12.5, padding: '6px 12px', fontWeight: 700 }}
                        >
                          {saved ? '❤️ В вишлисте' : '🤍 В вишлист'}
                        </Button>
                      </div>
                    </div>

                    {/* Live WB products with Check-Purchase & VTON Try-On buttons */}
                    {Array.isArray(entry.products) && entry.products.length > 0 && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 10 }}>
                        {entry.products.map((prod: any, pIdx: number) => {
                          const pKey = `${idx}-${pIdx}`
                          return (
                            <div
                              key={pKey}
                              style={{
                                padding: 10,
                                borderRadius: 14,
                                background: surfaceBg,
                                border: `1px solid ${borderCol}`,
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: 8,
                              }}
                            >
                              <a
                                href={sanitizeHttpsUrl(prod.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ textDecoration: 'none', color: textMain, display: 'flex', flexDirection: 'column', gap: 6 }}
                              >
                                {prod.image && (
                                  <img
                                    src={sanitizeHttpsUrl(prod.image) === '#' ? '' : sanitizeHttpsUrl(prod.image)}
                                    alt={prod.name}
                                    style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: 10 }}
                                  />
                                )}
                                <div style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.3 }}>
                                  {prod.brand ? `${prod.brand} · ` : ''}
                                  {prod.name}
                                </div>
                                {prod.price_rub && (
                                  <div style={{ fontSize: 14, fontWeight: 800, color: '#cb11ab' }}>
                                    {Number(prod.price_rub).toLocaleString('ru-RU')} ₽
                                  </div>
                                )}
                              </a>

                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  type="button"
                                  disabled={checkingProdKey === pKey}
                                  onClick={() => handleCheckPurchase(pKey, prod, slotLabel)}
                                  style={{
                                    flex: 1,
                                    padding: '6px 6px',
                                    borderRadius: 9,
                                    border: `1px solid ${borderCol}`,
                                    background: cardBg,
                                    color: textMain,
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {checkingProdKey === pKey ? '⏳...' : '🔎 К шкафу?'}
                                </button>
                                <button
                                  type="button"
                                  disabled={tryOnKey === pKey}
                                  onClick={() => handleTryOn(pKey, prod, entry.slot)}
                                  style={{
                                    flex: 1,
                                    padding: '6px 6px',
                                    borderRadius: 9,
                                    border: 'none',
                                    background: 'linear-gradient(135deg, #7945ff, #ec4899)',
                                    color: '#fff',
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {tryOnKey === pKey ? '⏳...' : '👗 Примерить'}
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {/* Direct smart search links */}
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {entry.links?.wb && sanitizeHttpsUrl(entry.links.wb) !== '#' && (
                        <a
                          href={sanitizeHttpsUrl(entry.links.wb)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '7px 14px',
                            borderRadius: 10,
                            background: '#cb11ab',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: 12.5,
                            textDecoration: 'none',
                          }}
                        >
                          Найти на Wildberries →
                        </a>
                      )}
                      {entry.links?.ozon && sanitizeHttpsUrl(entry.links.ozon) !== '#' && (
                        <a
                          href={sanitizeHttpsUrl(entry.links.ozon)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '7px 14px',
                            borderRadius: 10,
                            background: '#005bff',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: 12.5,
                            textDecoration: 'none',
                          }}
                        >
                          Найти на Ozon →
                        </a>
                      )}
                      {entry.links?.poizon && sanitizeHttpsUrl(entry.links.poizon) !== '#' && (
                        <a
                          href={sanitizeHttpsUrl(entry.links.poizon)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '7px 14px',
                            borderRadius: 10,
                            background: '#111827',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: 12.5,
                            textDecoration: 'none',
                          }}
                        >
                          Найти на Poizon →
                        </a>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </>
        )}
      </div>
    </div>
  )
}
