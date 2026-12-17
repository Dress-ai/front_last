import { useState } from 'react'
import Button from './ui/Button'
import { API_URL, MARKETPLACE_ENDPOINTS, apiRequest } from '../config/api'
import { normalizeMediaUrl } from '../utils/mediaUrl'
import { Link } from 'react-router-dom'
import { useWishlist, type MatchingWardrobeItem } from '../hooks/useWishlist'
import { sanitizeHttpsUrl } from '../utils/urlSanitizer'

export interface MarketplaceProduct {
  id: string
  marketplace: 'wb' | 'ozon' | 'poizon'
  name: string
  brand: string
  price_rub: number | null
  rating: number
  feedbacks: number
  image_url: string
  product_url: string
  can_try_on?: boolean
}

export interface MarketplaceRecommendationItem {
  title: string
  slot: string
  color: string
  reason: string
  matching_items?: MatchingWardrobeItem[]
  wb_query: string
  ozon_query: string
  poizon_query: string
  wb_status: string
  products: MarketplaceProduct[]
  links: {
    wb: string
    ozon: string
    poizon: string
  }
}

interface MarketplaceResponse {
  status: string
  budget: string
  budget_label: string
  summary: string
  impact_badge?: string
  wb_live_available: boolean
  recommendations: MarketplaceRecommendationItem[]
}

interface MarketplaceRecommendationsProps {
  mode: 'outfit' | 'wardrobe'
  items: any[]
  isDark: boolean
  defaultGender?: 'male' | 'female'
  occasion?: string
  onTryOnProduct?: (product: MarketplaceProduct, slot: string) => void
  tryOnBusy?: boolean
  onPurchased?: (title: string) => void
}

const BUDGET_OPTIONS = [
  { id: 'any', label: 'Любой' },
  { id: 'economy', label: 'До 3 000 ₽' },
  { id: 'medium', label: 'До 7 000 ₽' },
  { id: 'comfort', label: 'До 15 000 ₽' },
  { id: 'premium', label: 'Премиум' },
]

const SEASON_OPTIONS = [
  { id: 'any', label: 'Любой' },
  { id: 'spring_autumn', label: 'Весна / Осень' },
  { id: 'summer', label: 'Лето' },
  { id: 'winter', label: 'Зима' },
]

const STYLE_OPTIONS = [
  { id: 'any', label: 'Любой' },
  { id: 'casual', label: 'Casual' },
  { id: 'streetwear', label: 'Streetwear' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'old_money', label: 'Old Money' },
  { id: 'office', label: 'Офис' },
]

const FOCUS_OPTIONS_OUTFIT = [
  { id: 'any', label: 'Всё' },
  { id: 'outerwear', label: 'Верхняя одежда' },
  { id: 'shoes', label: 'Обувь' },
  { id: 'accessory', label: 'Аксессуары' },
]

const FOCUS_OPTIONS_WARDROBE = [
  { id: 'any', label: 'Всё' },
  { id: 'outerwear', label: 'Верхняя одежда' },
  { id: 'top', label: 'Верх' },
  { id: 'bottom', label: 'Низ' },
  { id: 'shoes', label: 'Обувь' },
  { id: 'accessory', label: 'Аксессуары' },
]

const SLOT_LABELS: Record<string, string> = {
  outerwear: '🧥 Верхняя одежда',
  top: '👕 Верх',
  bottom: '👖 Низ',
  shoes: '👟 Обувь',
  bag: '🎒 Сумка',
  accessory: '🕶 Аксессуар',
}

function resolveImgUrl(url?: string): string {
  return normalizeMediaUrl(url)
}

export default function MarketplaceRecommendations({
  mode,
  items,
  isDark,
  defaultGender = 'male',
  occasion = 'casual',
  onTryOnProduct,
  tryOnBusy = false,
  onPurchased,
}: MarketplaceRecommendationsProps) {
  const { wishlist, isInWishlist, toggleWishlist, removeFromWishlist } = useWishlist()
  const [activeTab, setActiveTab] = useState<'advisor' | 'wishlist'>('advisor')
  const [budget, setBudget] = useState<string>('any')
  const [gender, setGender] = useState<'male' | 'female'>(defaultGender)
  const [season, setSeason] = useState<string>('any')
  const [style, setStyle] = useState<string>('any')
  const [focus, setFocus] = useState<string>('any')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<MarketplaceResponse | null>(null)

  const focusOptions = mode === 'wardrobe' ? FOCUS_OPTIONS_WARDROBE : FOCUS_OPTIONS_OUTFIT

  const handleAnalyze = async () => {
    if (loading) return
    setLoading(true)
    setError(null)
    try {
      const endpoint =
        mode === 'outfit'
          ? MARKETPLACE_ENDPOINTS.recommendOutfit
          : MARKETPLACE_ENDPOINTS.recommendWardrobe

      const excludeTitles = data?.recommendations?.map((r) => r.title) || []
      const payload =
        mode === 'outfit'
          ? { outfit_items: items, gender, budget, occasion, focus, count: 6, exclude_titles: excludeTitles }
          : {
              wardrobe_items: items.length > 0 ? items : undefined,
              gender,
              budget,
              season,
              style,
              focus,
              count: 6,
              exclude_titles: excludeTitles,
            }

      const res = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.detail || json.error || `Ошибка сервера (${res.status})`)
      }
      setData(json)
    } catch (err: any) {
      setError(err?.message || 'Не удалось получить рекомендации с маркетплейсов')
    } finally {
      setLoading(false)
    }
  }

  const chipStyle = (active: boolean): React.CSSProperties => ({
    padding: '4px 10px',
    borderRadius: 999,
    fontSize: 11.5,
    fontWeight: 600,
    cursor: 'pointer',
    border: active
      ? '1.5px solid #10b981'
      : `1px solid ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)'}`,
    background: active
      ? isDark
        ? 'rgba(16,185,129,0.22)'
        : 'rgba(16,185,129,0.14)'
      : 'transparent',
    color: 'inherit',
  })

  const renderMatchingStrip = (matching?: MatchingWardrobeItem[]) => {
    if (!matching || matching.length === 0) return null
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          padding: '8px 10px',
          borderRadius: 10,
          background: isDark ? 'rgba(121,69,255,0.08)' : 'rgba(121,69,255,0.05)',
        }}
      >
        <span style={{ fontSize: 11.5, fontWeight: 600, opacity: 0.78 }}>
          🧩 Сочетается с вашими вещами:
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {matching.map((m) => (
            <div
              key={m.id}
              title={m.name}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 8px 3px 3px',
                borderRadius: 999,
                background: isDark ? 'rgba(255,255,255,0.07)' : '#ffffff',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(121,69,255,0.16)'}`,
              }}
            >
              {m.image_url ? (
                <img
                  src={resolveImgUrl(m.image_url)}
                  alt={m.name}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    objectFit: 'contain',
                    background: isDark ? 'rgba(0,0,0,0.25)' : '#f5f3ff',
                  }}
                />
              ) : (
                <span style={{ width: 24, textAlign: 'center', fontSize: 14 }}>👕</span>
              )}
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  maxWidth: 130,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {m.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const renderMarketplaceLinks = (links: { wb: string; ozon: string; poizon: string }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
      <a
        href={sanitizeHttpsUrl(links.wb)}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          padding: '6px 12px',
          borderRadius: 9,
          background: 'rgba(203, 17, 171, 0.12)',
          color: isDark ? '#f0abfc' : '#a21caf',
          fontSize: 12,
          fontWeight: 700,
          textDecoration: 'none',
          border: '1px solid rgba(203, 17, 171, 0.25)',
        }}
      >
        🟣 Wildberries ↗
      </a>
      <a
        href={sanitizeHttpsUrl(links.ozon)}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          padding: '6px 12px',
          borderRadius: 9,
          background: 'rgba(0, 91, 255, 0.12)',
          color: isDark ? '#93c5fd' : '#005bff',
          fontSize: 12,
          fontWeight: 700,
          textDecoration: 'none',
          border: '1px solid rgba(0, 91, 255, 0.25)',
        }}
      >
        🔵 Ozon ↗
      </a>
      <a
        href={sanitizeHttpsUrl(links.poizon)}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          padding: '6px 12px',
          borderRadius: 9,
          background: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(17, 24, 39, 0.08)',
          color: isDark ? '#f3f4f6' : '#111827',
          fontSize: 12,
          fontWeight: 700,
          textDecoration: 'none',
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(17,24,39,0.2)'}`,
        }}
      >
        🖤 Poizon ↗
      </a>
      <div style={{ width: '100%', fontSize: 11, opacity: 0.65, marginTop: 4 }}>
        Покупка оформляется на сайте внешнего продавца; DressAI не является продавцом и не принимает оплату.{' '}
        <Link to="/recommendations" style={{ color: 'var(--color-accent)', textDecoration: 'underline' }}>
          Правила рекомендаций (ст. 10.2-2 149-ФЗ)
        </Link>
      </div>
    </div>
  )

  return (
    <div
      style={{
        borderRadius: 16,
        padding: 16,
        background: isDark ? 'rgba(16, 185, 129, 0.06)' : 'rgba(16, 185, 129, 0.05)',
        border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.25)' : 'rgba(16, 185, 129, 0.22)'}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      {/* Wardrobe mode Tabs: AI-Advisor vs Wishlist */}
      {mode === 'wardrobe' && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(16,185,129,0.18)'}`,
            paddingBottom: 10,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('advisor')}
            style={{
              padding: '7px 14px',
              borderRadius: 10,
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 700,
              background:
                activeTab === 'advisor'
                  ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                  : isDark
                    ? 'rgba(255,255,255,0.06)'
                    : 'rgba(255,255,255,0.75)',
              color: activeTab === 'advisor' ? '#fff' : 'inherit',
            }}
          >
            ✨ Что докупить (AI-анализ)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('wishlist')}
            style={{
              padding: '7px 14px',
              borderRadius: 10,
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 700,
              background:
                activeTab === 'wishlist'
                  ? 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)'
                  : isDark
                    ? 'rgba(255,255,255,0.06)'
                    : 'rgba(255,255,255,0.75)',
              color: activeTab === 'wishlist' ? '#fff' : 'inherit',
            }}
          >
            ❤️ Мой вишлист ({wishlist.length})
          </button>
        </div>
      )}

      {/* TAB 2: WISHLIST (Wardrobe mode) */}
      {mode === 'wardrobe' && activeTab === 'wishlist' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {wishlist.length === 0 ? (
            <div
              style={{
                padding: '24px 16px',
                textAlign: 'center',
                borderRadius: 12,
                background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.7)',
                fontSize: 13,
                opacity: 0.78,
              }}
            >
              Вишлист пока пуст. Нажимайте <b>«🤍 В вишлист»</b> на любых рекомендациях в гардеробе или в окне готового образа — они соберутся здесь.
            </div>
          ) : (
            wishlist.map((w) => (
              <div
                key={w.id}
                style={{
                  borderRadius: 14,
                  padding: 14,
                  background: isDark ? 'rgba(255,255,255,0.04)' : '#ffffff',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 14, fontWeight: 700 }}>{w.title}</span>
                    <span
                      style={{
                        fontSize: 11,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: isDark ? 'rgba(121,69,255,0.22)' : 'rgba(121,69,255,0.1)',
                        color: isDark ? '#c4b5fd' : '#6d28d9',
                        fontWeight: 600,
                      }}
                    >
                      {SLOT_LABELS[w.slot] || w.slot}
                    </span>
                    {w.color && <span style={{ fontSize: 11, opacity: 0.7 }}>Цвет: {w.color}</span>}
                    {w.budget_label && (
                      <span style={{ fontSize: 11, opacity: 0.65 }}>· {w.budget_label}</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => {
                        removeFromWishlist(w.id)
                        onPurchased?.(w.title)
                      }}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 8,
                        border: 'none',
                        background: 'rgba(16,185,129,0.16)',
                        color: isDark ? '#34d399' : '#047857',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      ✅ Купил
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromWishlist(w.id)}
                      title="Удалить из вишлиста"
                      style={{
                        padding: '5px 8px',
                        borderRadius: 8,
                        border: 'none',
                        background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                        color: 'inherit',
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {w.reason && (
                  <div style={{ fontSize: 12.5, opacity: 0.85, lineHeight: 1.45 }}>{w.reason}</div>
                )}

                {renderMatchingStrip(w.matching_items)}
                {renderMarketplaceLinks(w.links)}
              </div>
            ))
          )}
        </div>
      ) : (
        /* TAB 1: AI ADVISOR */
        <>
          {/* Header & Controls */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>
                {mode === 'outfit'
                  ? '🛍 Дополнить образ с маркетплейсов (WB / Ozon / Poizon)'
                  : '🛍 AI-анализ гардероба: что докупить на WB / Ozon / Poizon'}
              </div>
              <div style={{ fontSize: 12, opacity: 0.72, marginTop: 2 }}>
                {mode === 'outfit'
                  ? 'AI-стилист подскажет 6 недостающих вещей и подберёт варианты под бюджет'
                  : 'Нейросеть найдёт пробелы в вашем гардеробе, подберёт 6 покупок и покажет, с чем из ваших вещей их носить'}
              </div>
            </div>

            <Button
              onClick={handleAnalyze}
              disabled={loading}
              style={{
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#fff',
                fontSize: 13,
              }}
            >
              {loading ? '⏳ Анализируем...' : data ? '🔄 Обновить подборку' : '✨ Подобрать вещи'}
            </Button>
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Row 1: Gender + Budget */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['male', 'female'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    disabled={loading}
                    onClick={() => setGender(g)}
                    style={chipStyle(gender === g)}
                  >
                    {g === 'male' ? '👨 Мужской' : '👩 Женский'}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, opacity: 0.65 }}>Бюджет:</span>
                {BUDGET_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={loading}
                    onClick={() => setBudget(opt.id)}
                    style={chipStyle(budget === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 2 (Wardrobe only): Season + Style */}
            {mode === 'wardrobe' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, opacity: 0.65 }}>Сезон:</span>
                  {SEASON_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={loading}
                      onClick={() => setSeason(opt.id)}
                      style={chipStyle(season === opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, opacity: 0.65 }}>Стиль:</span>
                  {STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={loading}
                      onClick={() => setStyle(opt.id)}
                      style={chipStyle(style === opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Row 3: Focus / Category */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, opacity: 0.65 }}>Фокус:</span>
              {focusOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={loading}
                  onClick={() => setFocus(opt.id)}
                  style={chipStyle(focus === opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: isDark ? 'rgba(239, 68, 68, 0.16)' : 'rgba(239, 68, 68, 0.1)',
                color: isDark ? '#fca5a5' : '#b91c1c',
                fontSize: 12,
              }}
            >
              ⚠️ {error}
            </div>
          )}

          {/* Results */}
          {data && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {(data.summary || data.impact_badge) && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 12,
                    background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.85)',
                    fontSize: 13,
                    lineHeight: 1.5,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  {data.impact_badge && (
                    <span
                      style={{
                        alignSelf: 'flex-start',
                        padding: '3px 10px',
                        borderRadius: 999,
                        background: isDark ? 'rgba(16,185,129,0.22)' : 'rgba(16,185,129,0.14)',
                        color: isDark ? '#34d399' : '#047857',
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      🚀 {data.impact_badge}
                    </span>
                  )}
                  <div>
                    <b>💡 Совет стилиста:</b> {data.summary}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {data.recommendations.map((rec, idx) => {
                  const saved = isInWishlist(rec.title, rec.slot)
                  return (
                    <div
                      key={idx}
                      style={{
                        borderRadius: 14,
                        padding: 14,
                        background: isDark ? 'rgba(255,255,255,0.04)' : '#ffffff',
                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 14, fontWeight: 700 }}>{rec.title}</span>
                          <span
                            style={{
                              fontSize: 11,
                              padding: '2px 8px',
                              borderRadius: 999,
                              background: isDark ? 'rgba(121,69,255,0.22)' : 'rgba(121,69,255,0.1)',
                              color: isDark ? '#c4b5fd' : '#6d28d9',
                              fontWeight: 600,
                            }}
                          >
                            {SLOT_LABELS[rec.slot] || rec.slot}
                          </span>
                          {rec.color && (
                            <span style={{ fontSize: 11, opacity: 0.7 }}>Цвет: {rec.color}</span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            toggleWishlist({
                              title: rec.title,
                              slot: rec.slot,
                              color: rec.color,
                              reason: rec.reason,
                              budget_label: data.budget_label,
                              matching_items: mode === 'wardrobe' ? rec.matching_items : undefined,
                              links: rec.links,
                            })
                          }
                          style={{
                            padding: '5px 10px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            border: saved
                              ? '1.5px solid #ec4899'
                              : `1px solid ${isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)'}`,
                            background: saved
                              ? 'rgba(236, 72, 153, 0.16)'
                              : 'transparent',
                            color: saved ? (isDark ? '#f472b6' : '#be185d') : 'inherit',
                          }}
                        >
                          {saved ? '❤️ В вишлисте' : '🤍 В вишлист'}
                        </button>
                      </div>

                      {rec.reason && (
                        <div style={{ fontSize: 12.5, opacity: 0.85, lineHeight: 1.45 }}>{rec.reason}</div>
                      )}

                      {/* Wardrobe mode ONLY: Matching items from user's wardrobe */}
                      {mode === 'wardrobe' && renderMatchingStrip(rec.matching_items)}

                      {/* Live Wildberries Product Cards */}
                      {rec.products && rec.products.length > 0 && (
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))',
                            gap: 10,
                            marginTop: 2,
                          }}
                        >
                          {rec.products.map((prod) => (
                            <div
                              key={prod.id}
                              style={{
                                borderRadius: 12,
                                padding: 8,
                                background: isDark ? 'rgba(0,0,0,0.22)' : '#faf9ff',
                                border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(121,69,255,0.15)'}`,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 6,
                              }}
                            >
                              <div
                                style={{
                                  width: '100%',
                                  aspectRatio: '3 / 4',
                                  borderRadius: 8,
                                  overflow: 'hidden',
                                  background: isDark ? 'rgba(255,255,255,0.05)' : '#f3f4f6',
                                }}
                              >
                                <img
                                  src={prod.image_url}
                                  alt={prod.name}
                                  loading="lazy"
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                              </div>
                              <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.7 }}>
                                {prod.brand || 'Wildberries'}
                              </div>
                              <div
                                style={{
                                  fontSize: 12,
                                  fontWeight: 600,
                                  lineHeight: 1.25,
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                }}
                              >
                                {prod.name}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
                                <span style={{ fontSize: 13, fontWeight: 800, color: '#9333ea' }}>
                                  {prod.price_rub ? `${prod.price_rub.toLocaleString('ru-RU')} ₽` : 'Цена на WB'}
                                </span>
                                {prod.rating > 0 && (
                                  <span style={{ fontSize: 11, opacity: 0.75 }}>⭐ {prod.rating}</span>
                                )}
                              </div>
                              <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                                <a
                                  href={sanitizeHttpsUrl(prod.product_url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    flex: 1,
                                    textAlign: 'center',
                                    padding: '5px 8px',
                                    borderRadius: 8,
                                    background: '#cb11ab',
                                    color: '#fff',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    textDecoration: 'none',
                                  }}
                                >
                                  WB ↗
                                </a>
                                {onTryOnProduct && prod.can_try_on && (
                                  <button
                                    type="button"
                                    disabled={tryOnBusy}
                                    onClick={() => onTryOnProduct(prod, rec.slot)}
                                    style={{
                                      flex: 1,
                                      padding: '5px 8px',
                                      borderRadius: 8,
                                      border: 'none',
                                      background: 'linear-gradient(135deg, #7945ff 0%, #a855f7 100%)',
                                      color: '#fff',
                                      fontSize: 11,
                                      fontWeight: 700,
                                      cursor: tryOnBusy ? 'wait' : 'pointer',
                                    }}
                                  >
                                    ✨ Примерить
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {renderMarketplaceLinks(rec.links)}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
