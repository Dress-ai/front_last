import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import SectionHeader from '../../components/ui/SectionHeader'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { LEGAL_DOC_VERSION } from '../Legal/LegalPages'
import { Link } from 'react-router-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import Snackbar from '../../components/ui/Snackbar'
import { useState, useEffect } from 'react'
import { OAUTH_BACKEND_URL, API_URL } from '../../config/api'
import VerificationInput from '../../components/ui/VerificationInput'
import { JUST_REGISTERED_KEY } from '../../components/OnboardingModal'

// Объявление типов для Telegram Widget
declare global {
  interface Window {
    onTelegramAuth: (user: any) => void
  }
}

export default function Register() {
  const { theme } = useTheme()
  const { register, verifyEmail, resendVerificationCode, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation() as any
  const redirectTo = location?.state?.from?.pathname || '/profile'
  const [snackbar, setSnackbar] = useState<{ open: boolean, message: string, type: 'success' | 'error' }>({ open: false, message: '', type: 'success' })
  const isDark = theme === 'dark'

  const [loading, setLoading] = useState(false)
  const [registrationSuccess, setRegistrationSuccess] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false)
  const [ageConfirmed, setAgeConfirmed] = useState(false)
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [termsError, setTermsError] = useState(false)

  // Новые состояния для верификации
  const [step, setStep] = useState<'register' | 'verify'>('register')
  const [emailForVerification, setEmailForVerification] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [resendTimer, setResendTimer] = useState(0)
  const [telegramWidgetReady, setTelegramWidgetReady] = useState(false)
  const enableForeignAuth = import.meta.env.VITE_ENABLE_FOREIGN_AUTH === 'true'

  // Таймер для повторной отправки кода
  useEffect(() => {
    let interval: any
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [resendTimer])

  // Редирект после успешной регистрации и входа
  useEffect(() => {
    if (registrationSuccess && isAuthenticated) {
      // Моментальный редирект (небольшая задержка для обновления стейта)
      const timer = setTimeout(() => {
        navigate(redirectTo, { replace: true })
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [registrationSuccess, isAuthenticated, navigate, redirectTo])

  // Прокрутка наверх при смене шага
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    console.log('Step changed to:', step)
  }, [step])

  // Загружаем telegram-widget.js ТОЛЬКО если явно включён флаг и пользователь кликнул
  useEffect(() => {
    if (!enableForeignAuth || step !== 'register' || !telegramWidgetReady) return

    // Функция обратного вызова для Telegram
    window.onTelegramAuth = async (user) => {
      console.log('Telegram Auth Data:', user)
      setLoading(true)

      try {
        // Отправляем данные на наш бэкенд (используем тот же эндпоинт что и логин)
        const response = await fetch(`${API_URL}/api/social/login/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include', // Важно для отправки/получения cookies
          body: JSON.stringify({
            provider: 'telegram',
            ...user
          }),
        })

        if (response.ok) {
          const data = await response.json()
          console.log('Telegram Registration/Login Success:', data)
          sessionStorage.setItem(JUST_REGISTERED_KEY, '1')
          setRegistrationSuccess(true)
          setSnackbar({ open: true, message: 'Вы успешно вошли через Telegram', type: 'success' })
          // Принудительная перезагрузка для подхватывания сессии
          setTimeout(() => {
            window.location.href = '/profile'
          }, 500)
        } else {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Ошибка входа через Telegram')
        }
      } catch (error: any) {
        console.error('Telegram Login Error:', error)
        setSnackbar({
          open: true,
          message: error.message || 'Ошибка авторизации Telegram',
          type: 'error'
        })
      } finally {
        setLoading(false)
      }
    }

    // Добавляем скрипт виджета
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://telegram.org/js/telegram-widget.js?22'
    script.setAttribute('data-telegram-login', 'dressairubot') // Ваше имя бота
    script.setAttribute('data-size', 'large')
    script.setAttribute('data-radius', '12')
    script.setAttribute('data-request-access', 'write')
    script.setAttribute('data-userpic', 'false')
    script.setAttribute('data-onauth', 'onTelegramAuth(user)')

    const container = document.getElementById('telegram-widget-container-register')
    if (container) {
      container.innerHTML = '' // Очистка перед добавлением
      container.appendChild(script)
    }
    return () => {
      if (container && script.parentNode === container) {
        container.removeChild(script)
      }
      delete (window as any).onTelegramAuth
    }
  }, [step, telegramWidgetReady])

  const onRegisterSubmit: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault()
    e.stopPropagation()

    console.log('Form submitted, termsAccepted:', termsAccepted)

    // Проверка раздельных обязательных подтверждений (условия, политика ПДн, возраст 16+)
    if (!termsAccepted || !privacyAcknowledged || !ageConfirmed) {
      setTermsError(true)
      setSnackbar({
        open: true,
        message: 'Подтвердите возраст (16+), Условия использования и ознакомление с Политикой обработки ПДн',
        type: 'error'
      })
      return
    }

    setTermsError(false)
    setLoading(true)
    const form = e.currentTarget
    const formData = new FormData(form)
    const username = formData.get('name') as string
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const password_confirm = formData.get('confirm') as string

    if (password !== password_confirm) {
      setSnackbar({ open: true, message: 'Пароли не совпадают', type: 'error' })
      setLoading(false)
      return
    }

    try {
      await register(email, username, password, password_confirm, [
        { purpose: 'terms_acceptance', document_version: LEGAL_DOC_VERSION, granted: true },
        { purpose: 'privacy_acknowledgment', document_version: LEGAL_DOC_VERSION, granted: true },
        { purpose: 'marketing', document_version: LEGAL_DOC_VERSION, granted: marketingConsent },
      ])
      console.log('Registration successful, waiting for verification')

      // Переходим к шагу верификации
      setEmailForVerification(email)
      setStep('verify')
      setResendTimer(60) // Таймер на 60 секунд
      setSnackbar({ open: true, message: 'Код подтверждения отправлен на ваш email', type: 'success' })

    } catch (error) {
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Ошибка регистрации',
        type: 'error'
      })
    } finally {
      setLoading(false)
    }
  }

  const onVerificationSubmit: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      await verifyEmail(emailForVerification, verificationCode)
      sessionStorage.setItem(JUST_REGISTERED_KEY, '1')
      setRegistrationSuccess(true)
      setSnackbar({ open: true, message: 'Email подтвержден! Вы успешно вошли.', type: 'success' })
      // Редирект произойдет автоматически через useEffect
    } catch (error) {
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Неверный код',
        type: 'error'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleResendCode = async () => {
    if (resendTimer > 0) return
    setLoading(true)
    try {
      await resendVerificationCode(emailForVerification)
      setResendTimer(60)
      setSnackbar({ open: true, message: 'Код отправлен повторно', type: 'success' })
    } catch (error) {
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Ошибка отправки кода',
        type: 'error'
      })
    } finally {
      setLoading(false)
    }
  }

  // --- Рендер формы верификации ---
  if (step === 'verify') {
    return (
      <section style={{ maxWidth: 640, margin: '0 auto' }}>
        <SectionHeader title="Подтверждение Email" subtitle={`Мы отправили код на ${emailForVerification}`} />
        <Card>
          <div style={{ padding: 24 }}>
            <form onSubmit={onVerificationSubmit} noValidate style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>


                <label htmlFor="code" style={{ fontWeight: 700, fontSize: 15, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', textAlign: 'center' }}>
                  Код подтверждения
                </label>
                <VerificationInput
                  value={verificationCode}
                  onChange={setVerificationCode}
                  length={6}
                  disabled={loading}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Button type="submit" size="lg" disabled={loading || verificationCode.length < 6}>
                  {loading ? 'Проверка...' : 'Подтвердить'}
                </Button>

                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={resendTimer > 0 || loading}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: resendTimer > 0 ? (isDark ? '#888' : '#999') : 'var(--color-accent)',
                      cursor: resendTimer > 0 ? 'default' : 'pointer',
                      fontSize: 14,
                      textDecoration: resendTimer > 0 ? 'none' : 'underline'
                    }}
                  >
                    {resendTimer > 0 ? `Отправить код повторно через ${resendTimer} сек` : 'Отправить код повторно'}
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
                  <button
                    type="button"
                    onClick={() => setStep('register')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                      opacity: 0.7,
                      cursor: 'pointer',
                      fontSize: 14
                    }}
                  >
                    Вернуться к регистрации
                  </button>
                </div>
              </div>
            </form>
          </div>
          <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(s => ({ ...s, open: false }))} />
        </Card>
      </section>
    )
  }

  // --- Рендер формы регистрации ---
  return (
    <section style={{ maxWidth: 840, margin: '0 auto' }}>
      <SectionHeader title="Регистрация" subtitle="Создайте аккаунт, чтобы сохранять вещи и образы." />
      <Card>
        <div style={{ padding: 16 }}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {enableForeignAuth && (
              <button
                type="button"
                style={{
                  background: isDark ? '#fff' : '#fff',
                  color: isDark ? '#4285F4' : '#4285F4',
                  border: isDark ? '1px solid rgba(66,133,244,0.3)' : '2px solid #4285F4',
                  padding: '12px 16px',
                  borderRadius: 12,
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  fontWeight: 600,
                  fontSize: 15,
                  cursor: 'pointer',
                  width: '100%'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.95)' : 'rgba(66,133,244,0.05)' }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#fff' }}
                onClick={() => {
                  window.location.href = `${OAUTH_BACKEND_URL}/auth/google`
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                <span>Войти через Google</span>
              </button>
              )}
              <button
                type="button"
                style={{
                  background: isDark ? '#fff' : '#fff',
                  color: isDark ? '#0077FF' : '#0077FF',
                  border: isDark ? '1px solid rgba(0,119,255,0.3)' : '2px solid #0077FF',
                  padding: '12px 16px',
                  borderRadius: 12,
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  fontWeight: 600,
                  fontSize: 15,
                  cursor: 'pointer',
                  width: '100%'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.95)' : 'rgba(0,119,255,0.05)' }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#fff' }}
                onClick={(e) => {
                  e.preventDefault()
                  window.location.href = `${API_URL}/auth/vk`
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#0077FF">
                  <path d="M12.515 2.91c-4.69 0-8.483 3.793-8.483 8.483 0 7.588 8.483 13.137 8.483 13.137s8.483-5.549 8.483-13.137c0-4.69-3.793-8.483-8.483-8.483zm0 11.738c-1.795 0-3.255-1.46-3.255-3.255s1.46-3.255 3.255-3.255 3.255 1.46 3.255 3.255-1.46 3.255-3.255 3.255z" />
                  <path d="M15.8 10.5c-.1-.1-.23-.15-.38-.15h-.58c-.1 0-.19.02-.27.06-.08.04-.14.09-.19.16l-1.2 1.56c-.05.07-.12.11-.2.11s-.15-.04-.2-.11l-1.2-1.56c-.05-.07-.11-.12-.19-.16-.08-.04-.17-.06-.27-.06h-.58c-.15 0-.28.05-.38.15-.1.1-.15.23-.15.38v2.24c0 .15.05.28.15.38.1.1.23.15.38.15h.58c.1 0 .19-.02.27-.06.08-.04.14-.09.19-.16l1.2-1.56c.05.07.12-.11.2-.11s.15.04.2.11l1.2 1.56c.05.07.11.12.19.16.08.04.17.06.27.06h.58c.15 0 .28-.05.38-.15.1-.1.15-.23.15-.38v-2.24c0-.15-.05-.28-.15-.38z" />
                </svg>
                <span>Войти через VK ID</span>
              </button>
              {/* Telegram Login (disabled by default in RF prod per ч. 10 ст. 8 149-ФЗ) */}
              {enableForeignAuth && (
              <div style={{ position: 'relative', width: '100%', height: 48 }}>
                <button
                  type="button"
                  style={{
                    background: isDark ? '#fff' : '#fff',
                    color: isDark ? '#229ED9' : '#229ED9',
                    border: isDark ? '1px solid rgba(34,158,217,0.3)' : '2px solid #229ED9',
                    padding: '12px 16px',
                    borderRadius: 12,
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    fontWeight: 600,
                    fontSize: 15,
                    cursor: 'pointer',
                    width: '100%',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    height: '100%',
                    zIndex: 1
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#229ED9">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .24z" />
                  </svg>
                  <span>{telegramWidgetReady ? 'Нажмите для входа через Telegram' : 'Подключить вход через Telegram'}</span>
                </button>
                <div
                  id="telegram-widget-container-register"
                  onClick={() => {
                    if (!telegramWidgetReady) setTelegramWidgetReady(true)
                  }}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    zIndex: 2,
                    opacity: 0.01,
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                />
              </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }}></div>
            <span style={{ color: 'var(--color-text-muted)' }}>или</span>
            <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }}></div>
          </div>
        </div>
        <form
          onSubmit={onRegisterSubmit}
          noValidate
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, padding: '0 16px 16px' }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
            <label htmlFor="name" style={{ fontWeight: 700, fontSize: 15, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Имя</label>
            <input
              id="name"
              name="name"
              placeholder="Ваше имя"
              required
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '13px 14px',
                borderRadius: 14,
                border: '2px solid var(--color-border)',
                fontSize: 15,
                transition: 'all 0.2s',
                background: 'var(--color-surface)'
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--color-accent)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--color-accent-soft)' }}
              onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
            <label htmlFor="email" style={{ fontWeight: 700, fontSize: 15, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Email</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              required
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '13px 14px',
                borderRadius: 14,
                border: '2px solid var(--color-border)',
                fontSize: 15,
                transition: 'all 0.2s',
                background: 'var(--color-surface)'
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--color-accent)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--color-accent-soft)' }}
              onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
            <label htmlFor="password" style={{ fontWeight: 700, fontSize: 15, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Пароль</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="••••••••"
              required
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '13px 14px',
                borderRadius: 14,
                border: '2px solid var(--color-border)',
                fontSize: 15,
                transition: 'all 0.2s',
                background: 'var(--color-surface)'
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--color-accent)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--color-accent-soft)' }}
              onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
            <label htmlFor="confirm" style={{ fontWeight: 700, fontSize: 15, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Повторите пароль</label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              placeholder="••••••••"
              required
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '13px 14px',
                borderRadius: 14,
                border: '2px solid var(--color-border)',
                fontSize: 15,
                transition: 'all 0.2s',
                background: 'var(--color-surface)'
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--color-accent)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--color-accent-soft)' }}
              onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>
          <div style={{ gridColumn: '1 / -1', marginTop: 8 }}>
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              marginBottom: 16,
              padding: termsError ? '12px' : '0',
              borderRadius: termsError ? '10px' : '0',
              background: termsError ? (isDark ? 'rgba(244,67,54,0.1)' : 'rgba(244,67,54,0.05)') : 'transparent',
              border: termsError ? '1px solid rgba(244,67,54,0.35)' : 'none',
            }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => {
                    setTermsAccepted(e.target.checked)
                    if (e.target.checked && privacyAcknowledged && ageConfirmed) setTermsError(false)
                  }}
                  style={{ width: 18, height: 18, cursor: 'pointer', marginTop: 2, flexShrink: 0, accentColor: 'var(--color-accent)' }}
                />
                <span style={{ fontSize: 13.5, lineHeight: '1.45', color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                  Я принимаю{' '}
                  <Link to="/terms" target="_blank" style={{ color: 'var(--color-accent)', textDecoration: 'underline' }}>
                    Условия использования сервиса
                  </Link>
                  {' '}<span style={{ opacity: 0.6 }}>(обязательно для создания аккаунта)</span>
                </span>
              </label>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={privacyAcknowledged}
                  onChange={(e) => {
                    setPrivacyAcknowledged(e.target.checked)
                    if (termsAccepted && e.target.checked && ageConfirmed) setTermsError(false)
                  }}
                  style={{ width: 18, height: 18, cursor: 'pointer', marginTop: 2, flexShrink: 0, accentColor: 'var(--color-accent)' }}
                />
                <span style={{ fontSize: 13.5, lineHeight: '1.45', color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                  Я ознакомился(лась) с{' '}
                  <Link to="/privacy" target="_blank" style={{ color: 'var(--color-accent-deep)', textDecoration: 'underline' }}>
                    Политикой обработки персональных данных (152-ФЗ)
                  </Link>
                  {' '}<span style={{ color: 'var(--color-text-muted)' }}>(обязательно)</span>
                </span>
              </label>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(e) => {
                    setAgeConfirmed(e.target.checked)
                    if (termsAccepted && privacyAcknowledged && e.target.checked) setTermsError(false)
                  }}
                  style={{ width: 18, height: 18, cursor: 'pointer', marginTop: 2, flexShrink: 0, accentColor: 'var(--color-accent)' }}
                />
                <span style={{ fontSize: 13.5, lineHeight: '1.45', color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                  Подтверждаю, что мне исполнилось <strong>16 лет</strong> (или имеется согласие законного представителя){' '}
                  <span style={{ color: 'var(--color-text-muted)' }}>(обязательно)</span>
                </span>
              </label>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  style={{ width: 18, height: 18, cursor: 'pointer', marginTop: 2, flexShrink: 0, accentColor: 'var(--color-accent)' }}
                />
                <span style={{ fontSize: 13.5, lineHeight: '1.45', color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                  Я даю согласие на получение информационных и маркетинговых рассылок на email{' '}
                  <span style={{ opacity: 0.6 }}>(необязательно, можно отозвать в профиле в любой момент)</span>
                </span>
              </label>
            </div>
            {termsError && (
              <div style={{
                fontSize: 12,
                color: '#F44336',
                marginTop: -6,
                marginBottom: 8,
                paddingLeft: 4,
                fontWeight: 600
              }}>
                Отметьте подтверждение возраста (16+), принятие Условий использования и ознакомление с Политикой обработки ПДн
              </div>
            )}
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingTop: 10, borderTop: '1px solid var(--color-border)' }}>
            <Button variant="ghost" onClick={() => navigate('/login')} disabled={loading}>
              Войти
            </Button>
            <Button type="submit" size="lg" disabled={loading}>{loading ? 'Регистрируем...' : 'Зарегистрироваться'}</Button>
          </div>
        </form>
        <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(s => ({ ...s, open: false }))} />
      </Card>
    </section>
  )
}
