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
import PasswordInput from '../../components/ui/PasswordInput'
import { JUST_REGISTERED_KEY } from '../../components/OnboardingModal'

// Объявление типов для Telegram Widget
declare global {
  interface Window {
    onTelegramAuth: (user: any) => void
  }
}

export default function Register() {
  const { theme } = useTheme()
  const { register, verifyEmail, resendVerificationCode, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation() as any
  const rawFrom = location?.state?.from?.pathname
  const redirectTo =
    rawFrom && rawFrom !== '/login' && rawFrom !== '/register' ? rawFrom : '/profile'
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

  // Редирект после успешной регистрации или если пользователь уже авторизован
  useEffect(() => {
    if (!isLoading && isAuthenticated && (registrationSuccess || step === 'register')) {
      navigate(redirectTo, { replace: true })
    }
  }, [registrationSuccess, isAuthenticated, isLoading, step, navigate, redirectTo])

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
      <SectionHeader title="Регистрация" subtitle="Создайте аккаунт по email и паролю — без привязки к VK." />
      <Card>
        {/* Переключатель Вход / Регистрация */}
        <div style={{ padding: '16px 16px 0' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 6,
              padding: 4,
              borderRadius: 14,
              background: isDark ? 'rgba(255,255,255,0.07)' : '#FAF6F7',
              border: '1px solid var(--color-border)',
            }}
          >
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                border: 'none',
                background: 'transparent',
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text-muted)',
                fontWeight: 600,
                fontSize: 14.5,
                cursor: 'pointer',
              }}
            >
              Вход
            </button>
            <button
              type="button"
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                border: 'none',
                background: '#C87A86',
                color: '#fff',
                fontWeight: 700,
                fontSize: 14.5,
                cursor: 'default',
              }}
            >
              Регистрация
            </button>
          </div>
          <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 12 }}>
            Регистрация по почте и паролю — аккаунт VK не требуется.
          </div>
        </div>
        <form
          onSubmit={onRegisterSubmit}
          noValidate
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, padding: '16px' }}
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
            <PasswordInput
              id="password"
              name="password"
              placeholder="••••••••"
              required
              style={{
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
            <PasswordInput
              id="confirm"
              name="confirm"
              placeholder="••••••••"
              required
              style={{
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
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              disabled={loading}
              style={{
                background: 'none',
                border: 'none',
                padding: '4px 0',
                color: 'var(--color-accent)',
                fontSize: 13.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Уже есть аккаунт? Войти
            </button>
            <Button type="submit" size="lg" disabled={loading}>{loading ? 'Регистрируем...' : 'Зарегистрироваться'}</Button>
          </div>
        </form>

        {/* Альтернативная регистрация через VK ID — внизу */}
        <div style={{ padding: '0 16px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }}></div>
            <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>или быстрая регистрация через соцсети</span>
            <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }}></div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {enableForeignAuth && (
            <button
              type="button"
              style={{
                background: '#fff',
                color: '#4285F4',
                border: isDark ? '1px solid rgba(66,133,244,0.3)' : '1.5px solid #4285F4',
                padding: '11px 16px',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                fontWeight: 600,
                fontSize: 14.5,
                cursor: 'pointer',
                width: '100%'
              }}
              onClick={() => {
                window.location.href = `${OAUTH_BACKEND_URL}/auth/google`
              }}
            >
              <span>Продолжить через Google</span>
            </button>
            )}
            <button
              type="button"
              style={{
                background: '#fff',
                color: '#0077FF',
                border: isDark ? '1px solid rgba(0,119,255,0.3)' : '1.5px solid rgba(0,119,255,0.45)',
                padding: '11px 16px',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                fontWeight: 600,
                fontSize: 14.5,
                cursor: 'pointer',
                width: '100%'
              }}
              onClick={(e) => {
                e.preventDefault()
                window.location.href = `${API_URL}/auth/vk`
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#0077FF">
                <path d="M12.515 2.91c-4.69 0-8.483 3.793-8.483 8.483 0 7.588 8.483 13.137 8.483 13.137s8.483-5.549 8.483-13.137c0-4.69-3.793-8.483-8.483-8.483zm0 11.738c-1.795 0-3.255-1.46-3.255-3.255s1.46-3.255 3.255-3.255 3.255 1.46 3.255 3.255-1.46 3.255-3.255 3.255z" />
              </svg>
              <span>Создать аккаунт через VK ID</span>
            </button>
          </div>
        </div>
        <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(s => ({ ...s, open: false }))} />
      </Card>
    </section>
  )
}
