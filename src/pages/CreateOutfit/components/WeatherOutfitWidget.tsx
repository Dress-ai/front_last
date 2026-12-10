import { useEffect, useState } from 'react'
import Button from '../../../components/ui/Button'
import { AI_ENDPOINTS, apiRequest } from '../../../config/api'

interface WeatherData {
  city: string
  country: string
  temperature_c: number
  feels_like_c: number
  wind_ms: number
  icon: string
  condition: string
  weather_tag: string
  stylist_hint: string
}

interface WeatherOutfitWidgetProps {
  isDark: boolean
  loadingGeneration: boolean
  onApplyWeatherAndGenerate: (weatherTag: string, stylistHint: string) => void
}

const CITY_STORAGE_KEY = 'dressai_weather_city'

export default function WeatherOutfitWidget({
  isDark,
  loadingGeneration,
  onApplyWeatherAndGenerate,
}: WeatherOutfitWidgetProps) {
  const [city, setCity] = useState<string>(() => {
    try {
      return localStorage.getItem(CITY_STORAGE_KEY) || 'Москва'
    } catch {
      return 'Москва'
    }
  })
  const [editingCity, setEditingCity] = useState(false)
  const [cityInput, setCityInput] = useState(city)
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadWeather = async (targetCity: string) => {
    const trimmed = targetCity.trim() || 'Москва'
    setLoading(true)
    setError(null)
    try {
      const res = await apiRequest(AI_ENDPOINTS.weather(trimmed), { method: 'GET' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Ошибка погоды (${res.status})`)
      }
      setWeather(data)
      setCity(data.city || trimmed)
      setCityInput(data.city || trimmed)
      try {
        localStorage.setItem(CITY_STORAGE_KEY, data.city || trimmed)
      } catch {
        // ignore
      }
    } catch (err: any) {
      setError(err?.message || 'Не удалось загрузить погоду')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadWeather(city)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleCitySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setEditingCity(false)
    loadWeather(cityInput)
  }

  const formatTemp = (t: number) => (t > 0 ? `+${t}°C` : `${t}°C`)

  return (
    <div
      style={{
        borderRadius: 16,
        padding: '14px 18px',
        background: isDark
          ? 'linear-gradient(135deg, rgba(59,130,246,0.14) 0%, rgba(121,69,255,0.12) 100%)'
          : 'linear-gradient(135deg, rgba(59,130,246,0.08) 0%, rgba(121,69,255,0.08) 100%)',
        border: `1px solid ${isDark ? 'rgba(96,165,250,0.28)' : 'rgba(121,69,255,0.2)'}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 30, lineHeight: 1 }}>
          {weather ? weather.icon : '🌤'}
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {editingCity ? (
              <form onSubmit={handleCitySubmit} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="text"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="Введите город..."
                  autoFocus
                  style={{
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.25)' : 'rgba(121,69,255,0.35)'}`,
                    background: isDark ? 'rgba(0,0,0,0.25)' : '#fff',
                    color: 'inherit',
                    fontSize: 13,
                    width: 150,
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#7945ff',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ОК
                </button>
              </form>
            ) : (
              <>
                <span style={{ fontSize: 15, fontWeight: 700 }}>
                  {weather ? `${weather.city} · ${formatTemp(weather.temperature_c)}` : city}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingCity(true)}
                  title="Сменить город"
                  style={{
                    padding: '2px 7px',
                    borderRadius: 999,
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)'}`,
                    background: 'transparent',
                    color: 'inherit',
                    fontSize: 11,
                    cursor: 'pointer',
                    opacity: 0.8,
                  }}
                >
                  ✎ город
                </button>
              </>
            )}
          </div>

          <div style={{ fontSize: 12, opacity: 0.78, marginTop: 2 }}>
            {loading && 'Обновляем погоду...'}
            {!loading && error && <span style={{ color: isDark ? '#fca5a5' : '#b91c1c' }}>{error}</span>}
            {!loading && !error && weather && (
              <>
                {weather.condition} · ощущается {formatTemp(weather.feels_like_c)} · ветер {weather.wind_ms} м/с ·{' '}
                <b>тег: {weather.weather_tag}</b>
              </>
            )}
          </div>
        </div>
      </div>

      {weather && (
        <Button
          onClick={() => onApplyWeatherAndGenerate(weather.weather_tag, weather.stylist_hint)}
          disabled={loadingGeneration}
          style={{
            background: 'linear-gradient(135deg, #3b82f6 0%, #7945ff 100%)',
            color: '#fff',
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {loadingGeneration ? '⏳ Подбираем...' : '✨ Подобрать образ на сегодня'}
        </Button>
      )}
    </div>
  )
}
