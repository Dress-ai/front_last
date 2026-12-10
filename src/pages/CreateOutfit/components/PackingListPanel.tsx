import { useState } from 'react'
import Button from '../../../components/ui/Button'
import { AI_ENDPOINTS, API_URL, apiRequest } from '../../../config/api'

interface CapsuleItem {
  id: string
  name: string
  category_name: string
  color: string
  image: string
}

interface DailyOutfit {
  day: number
  title: string
  tip: string
  items: CapsuleItem[]
}

interface MissingItem {
  title: string
  reason: string
  wb_url: string
  ozon_url: string
}

interface PackingResponse {
  city: string
  days: number
  luggage: string
  weather_summary: string
  summary: string
  capsule_items: CapsuleItem[]
  daily_outfits: DailyOutfit[]
  missing_to_buy: MissingItem[]
}

interface PackingListPanelProps {
  isDark: boolean
}

const LUGGAGE_OPTIONS = [
  { id: 'backpack', label: '🎒 Рюкзак (5–7 вещей)' },
  { id: 'carry_on', label: '🧳 Ручная кладь (7–10 вещей)' },
  { id: 'suitcase', label: '🛄 Чемодан (9–14 вещей)' },
]

const ACTIVITY_OPTIONS = [
  'Прогулки',
  'Ужин / ресторан',
  'Офис / встречи',
  'Пляж / море',
  'Спорт / трекинг',
  'Вечеринка',
]

function resolveImg(url?: string): string {
  if (!url) return ''
  if (url.startsWith('data:')) return url
  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      const u = new URL(url)
      if (
        u.hostname === 'wardrobe_service' ||
        ((u.hostname === 'localhost' || u.hostname === '127.0.0.1') && u.port === '8011')
      ) {
        return `${API_URL}${u.pathname}${u.search}`
      }
    } catch {
      // ignore
    }
    return url
  }
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`
}

export default function PackingListPanel({ isDark }: PackingListPanelProps) {
  const [city, setCity] = useState('Сочи')
  const [days, setDays] = useState(5)
  const [luggage, setLuggage] = useState('carry_on')
  const [activities, setActivities] = useState<string[]>(['Прогулки', 'Ужин / ресторан'])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PackingResponse | null>(null)
  const [packedIds, setPackedIds] = useState<string[]>([])

  const toggleActivity = (act: string) => {
    setActivities((prev) =>
      prev.includes(act) ? (prev.length > 1 ? prev.filter((a) => a !== act) : prev) : [...prev, act]
    )
  }

  const togglePacked = (id: string) => {
    setPackedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleBuild = async () => {
    if (!city.trim() || loading) return
    setLoading(true)
    setError(null)
    try {
      const res = await apiRequest(AI_ENDPOINTS.packingList, {
        method: 'POST',
        body: JSON.stringify({ city: city.trim(), days, luggage, activities }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.detail || `Ошибка сервера (${res.status})`)
      }
      setResult(data)
      setPackedIds([])
    } catch (err: any) {
      setError(err?.message || 'Не удалось собрать чемодан')
    } finally {
      setLoading(false)
    }
  }

  const chipStyle = (active: boolean): React.CSSProperties => ({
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
  })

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
      <div>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>🧳 Собрать чемодан в поездку</h2>
        <p style={{ margin: '6px 0 0', fontSize: 13, opacity: 0.75 }}>
          AI проверит погоду в городе назначения, отберёт компактную капсулу из вашего гардероба и распишет образы по дням.
        </p>
      </div>

      {/* Form controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 200px' }}>
          <label style={{ fontSize: 12, fontWeight: 600, opacity: 0.8 }}>Куда едете</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Например: Стамбул, Сочи, Дубай..."
            style={{
              padding: '9px 12px',
              borderRadius: 10,
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(121,69,255,0.25)'}`,
              background: isDark ? 'rgba(0,0,0,0.25)' : '#faf9ff',
              color: 'inherit',
              fontSize: 14,
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 120 }}>
          <label style={{ fontSize: 12, fontWeight: 600, opacity: 0.8 }}>Дней (1–14)</label>
          <input
            type="number"
            min={1}
            max={14}
            value={days}
            onChange={(e) => setDays(Math.max(1, Math.min(14, Number(e.target.value) || 1)))}
            style={{
              padding: '9px 12px',
              borderRadius: 10,
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(121,69,255,0.25)'}`,
              background: isDark ? 'rgba(0,0,0,0.25)' : '#faf9ff',
              color: 'inherit',
              fontSize: 14,
            }}
          />
        </div>

        <Button
          onClick={handleBuild}
          disabled={loading || !city.trim()}
          style={{
            background: 'linear-gradient(135deg, #7945ff 0%, #3b82f6 100%)',
            color: '#fff',
            padding: '10px 22px',
            fontSize: 14,
            fontWeight: 700,
          }}
        >
          {loading ? '⏳ Собираем чемодан...' : '✨ Собрать капсулу'}
        </Button>
      </div>

      {/* Luggage pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.75 }}>Багаж:</span>
        {LUGGAGE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            disabled={loading}
            onClick={() => setLuggage(opt.id)}
            style={chipStyle(luggage === opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Activities pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.75 }}>Планы:</span>
        {ACTIVITY_OPTIONS.map((act) => (
          <button
            key={act}
            type="button"
            disabled={loading}
            onClick={() => toggleActivity(act)}
            style={chipStyle(activities.includes(act))}
          >
            {act}
          </button>
        ))}
      </div>

      {error && (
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
      )}

      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Summary + Weather */}
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 14,
              background: isDark ? 'rgba(59,130,246,0.12)' : 'rgba(59,130,246,0.08)',
              border: `1px solid ${isDark ? 'rgba(96,165,250,0.25)' : 'rgba(59,130,246,0.2)'}`,
              fontSize: 13,
              lineHeight: 1.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div>
              <b>🌤 {result.weather_summary}</b>
            </div>
            {result.summary && <div>{result.summary}</div>}
          </div>

          {/* Interactive Packing Checklist */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                ✅ Чек-лист вещей ({packedIds.length} / {result.capsule_items.length} собрано)
              </h3>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))',
                gap: 10,
              }}
            >
              {result.capsule_items.map((item) => {
                const packed = packedIds.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => togglePacked(item.id)}
                    style={{
                      padding: 10,
                      borderRadius: 12,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      border: packed
                        ? '2px solid #10B981'
                        : `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)'}`,
                      background: packed
                        ? isDark
                          ? 'rgba(16,185,129,0.16)'
                          : 'rgba(16,185,129,0.08)'
                        : isDark
                          ? 'rgba(255,255,255,0.03)'
                          : '#faf9ff',
                      color: 'inherit',
                      opacity: packed ? 0.72 : 1,
                    }}
                  >
                    <div style={{ width: '100%', aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {item.image ? (
                        <img
                          src={resolveImg(item.image)}
                          alt={item.name}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <span style={{ fontSize: 28 }}>👕</span>
                      )}
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 600, textDecoration: packed ? 'line-through' : 'none' }}>
                      {packed ? '✓ ' : ''}
                      {item.name}
                    </span>
                    {item.category_name && (
                      <span style={{ fontSize: 10.5, opacity: 0.65 }}>{item.category_name}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Daily Outfits */}
          {result.daily_outfits.length > 0 && (
            <div>
              <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700 }}>📅 Готовые образы по дням</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {result.daily_outfits.map((d) => (
                  <div
                    key={d.day}
                    style={{
                      padding: 14,
                      borderRadius: 14,
                      background: isDark ? 'rgba(255,255,255,0.04)' : '#faf8ff',
                      border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(121,69,255,0.14)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{d.title}</div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      {d.items.map((it) => (
                        <div
                          key={it.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '4px 10px 4px 4px',
                            borderRadius: 999,
                            background: isDark ? 'rgba(255,255,255,0.06)' : '#fff',
                            border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
                            fontSize: 12,
                          }}
                        >
                          {it.image && (
                            <img
                              src={resolveImg(it.image)}
                              alt={it.name}
                              style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'contain' }}
                            />
                          )}
                          <span>{it.name}</span>
                        </div>
                      ))}
                    </div>
                    {d.tip && <div style={{ fontSize: 12, opacity: 0.78 }}>💡 {d.tip}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missing to buy */}
          {result.missing_to_buy.length > 0 && (
            <div>
              <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700 }}>🛍 Что лучше докупить перед поездкой</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {result.missing_to_buy.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: isDark ? 'rgba(16,185,129,0.08)' : 'rgba(16,185,129,0.06)',
                      border: `1px solid ${isDark ? 'rgba(16,185,129,0.22)' : 'rgba(16,185,129,0.2)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>{m.title}</div>
                      <div style={{ fontSize: 12, opacity: 0.78 }}>{m.reason}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <a
                        href={m.wb_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          padding: '5px 10px',
                          borderRadius: 8,
                          background: 'rgba(203,17,171,0.14)',
                          color: isDark ? '#f0abfc' : '#a21caf',
                          fontSize: 12,
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        🟣 WB ↗
                      </a>
                      <a
                        href={m.ozon_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          padding: '5px 10px',
                          borderRadius: 8,
                          background: 'rgba(0,91,255,0.14)',
                          color: isDark ? '#93c5fd' : '#005bff',
                          fontSize: 12,
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        🔵 Ozon ↗
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
