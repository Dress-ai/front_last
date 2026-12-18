import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button'
import { WARDROBE_ENDPOINTS, apiRequest } from '../../../config/api'

interface AnalyticsResponse {
  total_items: number
  priced_items_count: number
  total_value_rub: number
  best_cost_per_wear: Array<{
    id: string
    name: string
    category_name: string
    image: string
    price: number
    wear_count: number
    cost_per_wear: number
  }>
  most_worn: Array<{
    id: string
    name: string
    category_name: string
    image: string
    wear_count: number
    last_worn_at: string | null
  }>
  dead_items: Array<{
    id: string
    name: string
    category_name: string
    color: string
    image: string
    wear_count: number
    last_worn_at: string | null
  }>
  dead_items_count: number
  categories: Array<{ name: string; count: number }>
  colors: Array<{ name: string; count: number }>
}

interface WardrobeAnalyticsPanelProps {
  isDark: boolean
}

export default function WardrobeAnalyticsPanel({ isDark }: WardrobeAnalyticsPanelProps) {
  const navigate = useNavigate()
  const [data, setData] = useState<AnalyticsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const res = await apiRequest(WARDROBE_ENDPOINTS.analytics, { method: 'GET' })
        const json = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(json.error || `Ошибка (${res.status})`)
        if (mounted) setData(json)
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Не удалось загрузить статистику')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  if (loading) {
    return (
      <div style={{ padding: 20, borderRadius: 16, background: isDark ? 'rgba(255,255,255,0.04)' : '#fff', textAlign: 'center', fontSize: 13 }}>
        ⏳ Считаем статистику гардероба...
      </div>
    )
  }

  if (error || !data) {
    return (
      <div style={{ padding: 14, borderRadius: 14, background: 'rgba(239,68,68,0.1)', color: isDark ? '#fca5a5' : '#b91c1c', fontSize: 13 }}>
        ⚠️ {error || 'Нет данных'}
      </div>
    )
  }

  const statBoxStyle: React.CSSProperties = {
    padding: 14,
    borderRadius: 14,
    background: isDark ? 'rgba(255,255,255,0.05)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(200, 122, 134,0.14)'}`,
  }

  return (
    <div
      style={{
        borderRadius: 18,
        padding: 18,
        background: isDark ? 'rgba(200, 122, 134,0.08)' : 'rgba(200, 122, 134,0.04)',
        border: `1px solid ${isDark ? 'rgba(200, 122, 134,0.25)' : 'rgba(200, 122, 134,0.18)'}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <div style={{ fontSize: 16, fontWeight: 800 }}>📊 Аналитика гардероба & Cost-per-Wear</div>

      {/* Top KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: 11.5, opacity: 0.7 }}>Всего вещей</div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{data.total_items}</div>
        </div>
        <div style={statBoxStyle}>
          <div style={{ fontSize: 11.5, opacity: 0.7 }}>Стоимость гардероба</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#10B981' }}>
            {data.total_value_rub > 0 ? `${data.total_value_rub.toLocaleString('ru-RU')} ₽` : '—'}
          </div>
          <div style={{ fontSize: 10.5, opacity: 0.6 }}>
            указана цена у {data.priced_items_count} из {data.total_items}
          </div>
        </div>
        <div style={statBoxStyle}>
          <div style={{ fontSize: 11.5, opacity: 0.7 }}>Лежат без дела</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: data.dead_items_count > 0 ? '#F59E0B' : '#10B981' }}>
            {data.dead_items_count}
          </div>
          <div style={{ fontSize: 10.5, opacity: 0.6 }}>0 выходов или &gt; 60 дней</div>
        </div>
      </div>

      {/* Categories & Colors distribution */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>📂 По категориям</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {data.categories.map((c) => (
              <div key={c.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <span style={{ minWidth: 95, opacity: 0.85 }}>{c.name}</span>
                <div style={{ flex: 1, height: 6, borderRadius: 4, background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.max(8, (c.count / Math.max(1, data.total_items)) * 100)}%`,
                      height: '100%',
                      background: '#C87A86',
                    }}
                  />
                </div>
                <span style={{ fontWeight: 700 }}>{c.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>🎨 Главные цвета</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {data.colors.length === 0 ? (
              <span style={{ fontSize: 12, opacity: 0.65 }}>Цвета определятся после AI-анализа вещей</span>
            ) : (
              data.colors.map((c) => (
                <span
                  key={c.name}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 600,
                    background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(200, 122, 134,0.08)',
                  }}
                >
                  {c.name} · {c.count}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Best Cost-per-Wear */}
      {data.best_cost_per_wear.length > 0 && (
        <div style={statBoxStyle}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>💸 Самые выгодные покупки (Цена за 1 выход)</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {data.best_cost_per_wear.map((it) => (
              <div
                key={it.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 10px',
                  borderRadius: 10,
                  background: isDark ? 'rgba(16,185,129,0.12)' : 'rgba(16,185,129,0.08)',
                  fontSize: 12,
                }}
              >
                {it.image && <img src={it.image} alt={it.name} style={{ width: 32, height: 32, objectFit: 'contain' }} />}
                <div>
                  <div style={{ fontWeight: 700 }}>{it.name}</div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>
                    <b>{it.cost_per_wear.toLocaleString('ru-RU')} ₽/выход</b> ({it.wear_count} раз)
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dead Items */}
      {data.dead_items.length > 0 && (
        <div style={statBoxStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>
              🕸 Вещи без выходов (можно вдохнуть в них новую жизнь!)
            </div>
            <Button variant="ghost" onClick={() => navigate('/create-outfit')} style={{ fontSize: 12 }}>
              ✨ Собрать образ с ними →
            </Button>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {data.dead_items.slice(0, 8).map((it) => (
              <div
                key={it.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px 4px 4px',
                  borderRadius: 999,
                  background: isDark ? 'rgba(255,255,255,0.06)' : '#faf9ff',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
                  fontSize: 12,
                }}
              >
                {it.image && <img src={it.image} alt={it.name} style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'contain' }} />}
                <span>{it.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ fontSize: 11.5, opacity: 0.65 }}>
        💡 Совет: укажите цену покупки в карточке любой вещи и нажимайте «📅 Надеть сегодня» в образах — статистика «₽ за выход» будет считаться автоматически.
      </div>
    </div>
  )
}
