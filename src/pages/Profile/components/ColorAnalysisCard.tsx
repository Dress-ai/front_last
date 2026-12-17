import { useEffect, useRef, useState } from 'react'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import { AI_ENDPOINTS, USER_ENDPOINTS, apiRequest } from '../../../config/api'

interface ColorSwatch {
  name: string
  hex: string
}

export interface ColorProfileData {
  season_type: string
  undertone: string
  contrast: string
  metals: string
  lighting_quality?: string
  lighting_warning?: string
  best_colors: ColorSwatch[]
  avoid_colors: ColorSwatch[]
  summary: string
}

interface ColorAnalysisCardProps {
  isDark: boolean
}

export default function ColorAnalysisCard({ isDark }: ColorAnalysisCardProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [profileId, setProfileId] = useState<string | null>(null)
  const [colorProfile, setColorProfile] = useState<ColorProfileData | null>(null)
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const loadProfile = async () => {
      try {
        const res = await apiRequest(USER_ENDPOINTS.profileList, { method: 'GET' })
        if (!res.ok) return
        const data = await res.json()
        const prof = Array.isArray(data) ? data[0] : (data.results?.[0] || data)
        if (mounted && prof) {
          setProfileId(prof.id || null)
          if (prof.color_profile && prof.color_profile.season_type) {
            setColorProfile(prof.color_profile)
          }
        }
      } catch {
        // ignore
      } finally {
        if (mounted) setInitialLoading(false)
      }
    }
    loadProfile()
    return () => {
      mounted = false
    }
  }, [])

  const handleSelfieUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setLoading(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append('image', file)
      const res = await apiRequest(AI_ENDPOINTS.colorAnalysis, {
        method: 'POST',
        body: formData,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.detail || `Ошибка сервера (${res.status})`)
      }
      if (data.status === 'no_face') {
        setError(data.message || 'На фото не видно лица. Попробуйте другое селфи при дневном свете.')
        return
      }
      if (data.color_profile) {
        setColorProfile(data.color_profile)
        if (!data.saved_to_profile && profileId) {
          await apiRequest(USER_ENDPOINTS.profileDetail(profileId), {
            method: 'PATCH',
            body: JSON.stringify({ color_profile: data.color_profile }),
          }).catch(() => {})
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Не удалось определить цветотип')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async () => {
    setColorProfile(null)
    setError(null)
    if (!profileId) return
    try {
      await apiRequest(USER_ENDPOINTS.profileDetail(profileId), {
        method: 'PATCH',
        body: JSON.stringify({ color_profile: null }),
      })
    } catch {
      // ignore
    }
  }

  return (
    <Card>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>🎨 Мой цветотип (AI Color Analysis)</h3>
            <div style={{ fontSize: 12.5, opacity: 0.72, marginTop: 3 }}>
              Учитывается автоматически при генерации образов и подборе вещей на маркетплейсах
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleSelfieUpload}
              style={{ display: 'none' }}
            />
            <Button
              onClick={() => inputRef.current?.click()}
              disabled={loading}
              style={{
                background: 'linear-gradient(135deg, #7945ff 0%, #ec4899 100%)',
                color: '#fff',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {loading
                ? '⏳ Анализируем...'
                : colorProfile
                  ? '🔄 Перепройти по селфи'
                  : '📷 Определить по селфи'}
            </Button>
            {colorProfile && (
              <Button variant="ghost" onClick={handleReset} disabled={loading} style={{ fontSize: 12 }}>
                ✕ Сбросить
              </Button>
            )}
          </div>
        </div>

        <div style={{ fontSize: 11.5, opacity: 0.65 }}>
          🔒 Селфи не сохраняется в БД DressAI и не используется для идентификации личности, но передаётся во внешний AI-сервис на время анализа. Для лучшей точности снимите фото у окна при дневном свете без фильтров.
        </div>

        {error && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: isDark ? 'rgba(239,68,68,0.16)' : 'rgba(239,68,68,0.1)',
              color: isDark ? '#fca5a5' : '#b91c1c',
              fontSize: 12.5,
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {!initialLoading && colorProfile && (
          <div
            style={{
              borderRadius: 14,
              padding: 16,
              background: isDark ? 'rgba(255,255,255,0.04)' : '#faf8ff',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(121,69,255,0.16)'}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {colorProfile.lighting_quality && colorProfile.lighting_quality !== 'good' && colorProfile.lighting_warning && (
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: isDark ? 'rgba(245,158,11,0.16)' : 'rgba(245,158,11,0.12)',
                  color: isDark ? '#fcd34d' : '#92400e',
                  fontSize: 12,
                }}
              >
                💡 {colorProfile.lighting_warning}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 18, fontWeight: 800 }}>{colorProfile.season_type}</span>
              <span
                style={{
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 11.5,
                  fontWeight: 600,
                  background: isDark ? 'rgba(121,69,255,0.25)' : 'rgba(121,69,255,0.12)',
                  color: isDark ? '#c4b5fd' : '#6d28d9',
                }}
              >
                Подтон: {colorProfile.undertone}
              </span>
              <span
                style={{
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 11.5,
                  fontWeight: 600,
                  background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                }}
              >
                Контраст: {colorProfile.contrast}
              </span>
              <span style={{ fontSize: 12, opacity: 0.75 }}>✨ Металлы: {colorProfile.metals}</span>
            </div>

            {colorProfile.summary && (
              <div style={{ fontSize: 13, lineHeight: 1.5, opacity: 0.88 }}>{colorProfile.summary}</div>
            )}

            {/* Best colors */}
            {colorProfile.best_colors?.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: '#10B981' }}>
                  ✅ Твои идеальные цвета:
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {colorProfile.best_colors.map((c, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 10px 4px 5px',
                        borderRadius: 999,
                        background: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'}`,
                        fontSize: 12,
                      }}
                    >
                      <span
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: c.hex,
                          border: '1px solid rgba(0,0,0,0.18)',
                        }}
                      />
                      {c.name}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Avoid colors */}
            {colorProfile.avoid_colors?.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: '#EF4444' }}>
                  ⛔ Лучше избегать у лица:
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {colorProfile.avoid_colors.map((c, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 10px 4px 5px',
                        borderRadius: 999,
                        background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.7)',
                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
                        fontSize: 12,
                        opacity: 0.85,
                      }}
                    >
                      <span
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: c.hex,
                          border: '1px solid rgba(0,0,0,0.18)',
                        }}
                      />
                      {c.name}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}
