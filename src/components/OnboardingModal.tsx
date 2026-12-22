import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { USER_ENDPOINTS, apiRequest } from '../config/api'
import { useEscapeKey } from '../hooks/useEscapeKey'

const STYLES = ['Casual', 'Street', 'Minimal', 'Smart', 'Classic', 'Sport']

export default function OnboardingModal() {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [gender, setGender] = useState<'male' | 'female' | ''>('')
  const [city, setCity] = useState('Москва')
  const [styles, setStyles] = useState<string[]>(['Casual'])
  const [saving, setSaving] = useState(false)
  useEscapeKey(open, () => setOpen(false))

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setOpen(false)
      return
    }
    const key = `dressai_onboarding_done_${user.id}`
    if (localStorage.getItem(key)) return

    // Check if user already filled profile gender/styles
    apiRequest(USER_ENDPOINTS.profileList, { method: 'GET' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.results || []
        const prof = list[0]
        if (prof?.gender) {
          localStorage.setItem(key, '1')
          return
        }
        setOpen(true)
      })
      .catch(() => {})
  }, [isAuthenticated, user?.id])

  if (!open || !user?.id) return null

  const storageKey = `dressai_onboarding_done_${user.id}`

  const finishAndSave = async (targetPath?: string) => {
    setSaving(true)
    try {
      const res = await apiRequest(USER_ENDPOINTS.profileList, { method: 'GET' })
      const data = res.ok ? await res.json() : null
      const list = Array.isArray(data) ? data : data?.results || []
      const prof = list[0]
      const payload: Record<string, any> = {
        region: city.trim() || 'Москва',
        style_preferences: { styles },
      }
      if (gender) payload.gender = gender
      if (prof?.id) {
        await apiRequest(USER_ENDPOINTS.profileDetail(prof.id), {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      }
      if (city.trim()) {
        localStorage.setItem('dressai_weather_city', city.trim())
      }
    } catch {
      // non-blocking
    } finally {
      localStorage.setItem(storageKey, '1')
      setSaving(false)
      setOpen(false)
      if (targetPath) navigate(targetPath)
    }
  }

  const toggleStyle = (s: string) => {
    setStyles((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        background: 'rgba(29, 26, 28, 0.56)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 460,
          background: '#FFFFFF',
          borderRadius: 24,
          padding: 28,
          boxShadow: '0 24px 60px rgba(29, 26, 28, 0.22)',
          border: '1px solid rgba(200, 122, 134, 0.2)',
          color: '#1D1A1C',
        }}
      >
        {/* Stepper */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                style={{
                  width: s === step ? 28 : 10,
                  height: 6,
                  borderRadius: 999,
                  background: s <= step ? '#C87A86' : 'rgba(200, 122, 134, 0.2)',
                  transition: 'all 0.2s ease',
                }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              localStorage.setItem(storageKey, '1')
              setOpen(false)
            }}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#6E6367',
              fontSize: 13,
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            Пропустить
          </button>
        </div>

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#C87A86', letterSpacing: '0.06em' }}>
                ШАГ 1 ИЗ 3 · 30 СЕКУНД
              </div>
              <h2 style={{ margin: '6px 0 4px', fontSize: 22, fontWeight: 800 }}>Настроим AI-стилиста под вас</h2>
              <p style={{ margin: 0, fontSize: 13.5, color: '#6E6367' }}>
                Чтобы подбирать точные фасоны, одежду с WB и образы по реальной погоде.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { id: 'male' as const, label: '👨 Мужской' },
                { id: 'female' as const, label: '👩 Женский' },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGender(g.id)}
                  style={{
                    padding: '14px 12px',
                    borderRadius: 14,
                    border: `2px solid ${gender === g.id ? '#C87A86' : 'rgba(200, 122, 134, 0.2)'}`,
                    background: gender === g.id ? '#FAF6F7' : '#FFFFFF',
                    fontWeight: 700,
                    fontSize: 15,
                    cursor: 'pointer',
                    color: '#1D1A1C',
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#6E6367', marginBottom: 6 }}>
                Ваш город (для погоды и образа дня)
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Например, Москва"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '11px 14px',
                  borderRadius: 12,
                  border: '1px solid rgba(200, 122, 134, 0.28)',
                  background: '#FAF6F7',
                  fontSize: 14,
                  color: '#1D1A1C',
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              style={{
                marginTop: 6,
                padding: '13px 18px',
                borderRadius: 14,
                border: 'none',
                background: '#C87A86',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 15,
                cursor: 'pointer',
              }}
            >
              Далее →
            </button>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#C87A86', letterSpacing: '0.06em' }}>
                ШАГ 2 ИЗ 3
              </div>
              <h2 style={{ margin: '6px 0 4px', fontSize: 22, fontWeight: 800 }}>Какие стили вам ближе?</h2>
              <p style={{ margin: 0, fontSize: 13.5, color: '#6E6367' }}>
                Выберите 1–3 направления — лента и AI-стилист подстроятся автоматически.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {STYLES.map((st) => {
                const active = styles.includes(st)
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => toggleStyle(st)}
                    style={{
                      padding: '10px 16px',
                      borderRadius: 999,
                      border: `1.5px solid ${active ? '#C87A86' : 'rgba(200, 122, 134, 0.25)'}`,
                      background: active ? '#C87A86' : '#FAF6F7',
                      color: active ? '#FFFFFF' : '#1D1A1C',
                      fontWeight: 700,
                      fontSize: 14,
                      cursor: 'pointer',
                    }}
                  >
                    {st}
                  </button>
                )
              })}
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
              <button
                type="button"
                onClick={() => setStep(1)}
                style={{
                  padding: '13px 16px',
                  borderRadius: 14,
                  border: '1px solid rgba(200, 122, 134, 0.3)',
                  background: '#FFFFFF',
                  color: '#1D1A1C',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ← Назад
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                style={{
                  flex: 1,
                  padding: '13px 18px',
                  borderRadius: 14,
                  border: 'none',
                  background: '#C87A86',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: 15,
                  cursor: 'pointer',
                }}
              >
                Почти готово →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#C87A86', letterSpacing: '0.06em' }}>
                ГОТОВО · БЫСТРЫЙ СТАРТ
              </div>
              <h2 style={{ margin: '6px 0 4px', fontSize: 22, fontWeight: 800 }}>С чего начнём?</h2>
              <p style={{ margin: 0, fontSize: 13.5, color: '#6E6367' }}>
                Добавьте первые вещи (можно сразу пачкой до 10 фото или по ссылке WB) или сразу откройте ленту луков.
              </p>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => finishAndSave('/wardrobe')}
              style={{
                padding: '14px 16px',
                borderRadius: 14,
                border: 'none',
                background: '#C87A86',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 15,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              📸 Загрузить первые вещи в шкаф
              <div style={{ fontSize: 12, opacity: 0.88, fontWeight: 500, marginTop: 2 }}>
                Фон вырежется автоматически · работает импорт с Wildberries
              </div>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => finishAndSave('/feed')}
              style={{
                padding: '14px 16px',
                borderRadius: 14,
                border: '1.5px solid rgba(200, 122, 134, 0.35)',
                background: '#FAF6F7',
                color: '#1D1A1C',
                fontWeight: 700,
                fontSize: 15,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              🔥 Открыть ленту образов
              <div style={{ fontSize: 12, color: '#6E6367', fontWeight: 500, marginTop: 2 }}>
                Смотрите луки других и находите вещи с фото в 1 клик
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
