import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import SectionHeader from '../../components/ui/SectionHeader'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useLocation, useNavigate } from 'react-router-dom'
import Snackbar from '../../components/ui/Snackbar'
import { useState, useEffect } from 'react'
import { OAUTH_BACKEND_URL, API_URL } from '../../config/api'
import VerificationInput from '../../components/ui/VerificationInput'
import PasswordInput from '../../components/ui/PasswordInput'

// Объявление типов для Telegram Widget
declare global {
  interface Window {
    onTelegramAuth: (user: any) => void
  }
}

export default function Login() {
  const { theme } = useTheme()
  const { login, isAuthenticated, isLoading, loginWithTelegram } = useAuth()
  const navigate = useNavigate()
  const location = useLocation() as any
  const rawFrom = location?.state?.from?.pathname
  const redirectTo =
    rawFrom && rawFrom !== '/login' && rawFrom !== '/register' ? rawFrom : '/profile'
  const [snackbar, setSnackbar] = useState<{ open: boolean, message: string, type: 'success' | 'error' }>({ open: false, message: '', type: 'success' })
  const isDark = theme === 'dark'

  const [loading, setLoading] = useState(false)
  const [loginSuccess, setLoginSuccess] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  const telegramBotName = import.meta.env.VITE_TELEGRAM_BOT_NAME || "dressairubot"

  // Новые состояния для верификации и сброса пароля
  const [step, setStep] = useState<'login' | 'verify' | 'forgot'>('login')
  const [resetStage, setResetStage] = useState<'email' | 'confirm'>('email')
  const [resetEmail, setResetEmail] = useState('')
  const [resetCode, setResetCode] = useState('')
  const [resetNewPass, setResetNewPass] = useState('')
  const [resetNewPassConfirm, setResetNewPassConfirm] = useState('')
  const [emailForVerification, setEmailForVerification] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [resendTimer, setResendTimer] = useState(0)
  const [telegramWidgetReady, setTelegramWidgetReady] = useState(false)
  const enableForeignAuth = import.meta.env.VITE_ENABLE_FOREIGN_AUTH === 'true'

  // Загружаем telegram-widget.js ТОЛЬКО если явно включён флаг и пользователь кликнул
  useEffect(() => {
    if (!enableForeignAuth || step !== 'login' || !telegramWidgetReady) return

    // Создаем скрипт
    const script = document.createElement('script')
    script.src = "https://telegram.org/js/telegram-widget.js?22"
    script.setAttribute('data-telegram-login', telegramBotName)
    script.setAttribute('data-size', 'large')
    script.setAttribute('data-onauth', 'onTelegramAuth(user)')
    script.setAttribute('data-request-access', 'write')
    script.async = true

    // Находим контейнер и добавляем скрипт
    const container = document.getElementById('telegram-widget-container')
    if (container) {
      container.appendChild(script)
    }

    // Глобальный колбэк
    window.onTelegramAuth = async (user: any) => {
      setLoading(true)
      try {
        await loginWithTelegram(user)
        setLoginSuccess(true)
        setSnackbar({ open: true, message: 'Успешный вход через Telegram', type: 'success' })
      } catch (error) {
        setSnackbar({ open: true, message: error instanceof Error ? error.message : 'Ошибка входа через Telegram', type: 'error' })
      } finally {
        setLoading(false)
      }
    }

    return () => {
      if (container && script.parentNode === container) {
        container.removeChild(script)
      }
      delete (window as any).onTelegramAuth
    }
  }, [telegramBotName, loginWithTelegram, step, telegramWidgetReady])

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

  // Редирект после успешного входа (или если пользователь уже авторизован)
  useEffect(() => {
    if (!isLoading && isAuthenticated && (loginSuccess || step === 'login')) {
      navigate(redirectTo, { replace: true })
    }
  }, [loginSuccess, isAuthenticated, isLoading, step, navigate, redirectTo])

  const onSubmit: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault()
    setLoading(true)
    const form = e.currentTarget
    const formData = new FormData(form)
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    try {
      await login(email, password, rememberMe)
      setLoginSuccess(true)
      setSnackbar({ open: true, message: 'Вы успешно вошли', type: 'success' })
    } catch (error) {
      setLoginSuccess(false)
      const errorMsg = error instanceof Error ? error.message : 'Ошибка входа'

      // Если ошибка связана с неподтвержденным email
      if (errorMsg.includes('Email не подтвержден')) {
        setSnackbar({ open: true, message: errorMsg, type: 'error' })
        const resolvedEmail = (error as any)?.data?.email || email
        setEmailForVerification(resolvedEmail)
        setStep('verify')

        // Пытаемся автоматически отправить код повторно
        try {
          await resendVerificationCode(resolvedEmail)
          setResendTimer(60)
          setSnackbar({ open: true, message: 'Код подтверждения отправлен на ваш email', type: 'success' })
        } catch (resendError) {
          console.error('Auto resend failed', resendError)
        }
      } else {
        setSnackbar({
          open: true,
          message: errorMsg,
          type: 'error'
        })
      }
    } finally {
      setLoading(false)
    }
  }

  const { verifyEmail, resendVerificationCode } = useAuth()

  const onVerificationSubmit: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      await verifyEmail(emailForVerification, verificationCode)
      setLoginSuccess(true)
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

  if (step === 'verify') {
    return (
      <section style={{ maxWidth: 640, margin: '0 auto' }}>
        <SectionHeader title="Подтверждение Email" subtitle={`Мы отправили код на ${emailForVerification}`} />
        <Card>
          <div style={{ padding: 24 }}>
            <form onSubmit={onVerificationSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>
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
                    onClick={() => setStep('login')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                      opacity: 0.7,
                      cursor: 'pointer',
                      fontSize: 14
                    }}
                  >
                    Вернуться ко входу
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

  if (step === 'forgot') {
    const handleRequestReset = async (e: React.FormEvent) => {
      e.preventDefault()
      setLoading(true)
      try {
        const res = await fetch(`${API_URL}/api/auth/password-reset/request/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: resetEmail.trim() }),
        })
        const data = await res.json()
        if (!res.ok) {
          setSnackbar({ open: true, message: data.error || 'Ошибка запроса', type: 'error' })
        } else {
          setResetStage('confirm')
          setSnackbar({ open: true, message: data.message || 'Код отправлен на email', type: 'success' })
        }
      } catch {
        setSnackbar({ open: true, message: 'Ошибка соединения с сервером', type: 'error' })
      } finally {
        setLoading(false)
      }
    }

    const handleConfirmReset = async (e: React.FormEvent) => {
      e.preventDefault()
      setLoading(true)
      try {
        const res = await fetch(`${API_URL}/api/auth/password-reset/confirm/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: resetEmail.trim(),
            code: resetCode.trim(),
            new_password: resetNewPass,
            new_password_confirm: resetNewPassConfirm,
          }),
        })
        const data = await res.json()
        if (!res.ok) {
          setSnackbar({ open: true, message: data.error || 'Не удалось обновить пароль', type: 'error' })
        } else {
          setSnackbar({ open: true, message: data.message || 'Пароль обновлён! Войдите снова.', type: 'success' })
          setStep('login')
          setResetStage('email')
          setResetCode('')
          setResetNewPass('')
          setResetNewPassConfirm('')
        }
      } catch {
        setSnackbar({ open: true, message: 'Ошибка соединения с сервером', type: 'error' })
      } finally {
        setLoading(false)
      }
    }

    return (
      <section style={{ maxWidth: 520, margin: '0 auto' }}>
        <SectionHeader
          title="Восстановление пароля"
          subtitle={
            resetStage === 'email'
              ? 'Введите email от вашего аккаунта — мы отправим 6-значный код.'
              : `Введите 6-значный код, отправленный на ${resetEmail}, и придумайте новый пароль.`
          }
        />
        <Card>
          <div style={{ padding: 24 }}>
            {resetStage === 'email' ? (
              <form onSubmit={handleRequestReset} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <input
                  type="email"
                  required
                  placeholder="example@mail.ru"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  style={{ padding: '14px 16px', borderRadius: 14, border: '1px solid var(--color-border)', background: 'var(--color-surface)', fontSize: 15 }}
                />
                <Button type="submit" size="lg" disabled={loading || !resetEmail.trim()}>
                  {loading ? 'Отправляем...' : 'Отправить код'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="6-значный код из письма"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  style={{ padding: '14px 16px', borderRadius: 14, border: '1px solid var(--color-border)', background: 'var(--color-surface)', fontSize: 15 }}
                />
                <PasswordInput
                  required
                  minLength={8}
                  placeholder="Новый пароль (минимум 8 символов)"
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  style={{ padding: '14px 16px', borderRadius: 14, border: '1px solid var(--color-border)', background: 'var(--color-surface)', fontSize: 15 }}
                />
                <PasswordInput
                  required
                  minLength={8}
                  placeholder="Повторите новый пароль"
                  value={resetNewPassConfirm}
                  onChange={(e) => setResetNewPassConfirm(e.target.value)}
                  style={{ padding: '14px 16px', borderRadius: 14, border: '1px solid var(--color-border)', background: 'var(--color-surface)', fontSize: 15 }}
                />
                <Button type="submit" size="lg" disabled={loading}>
                  {loading ? 'Сохраняем...' : 'Сменить пароль и выйти везде'}
                </Button>
              </form>
            )}
            <div style={{ textAlign: 'center', marginTop: 14 }}>
              <button
                type="button"
                onClick={() => { setStep('login'); setResetStage('email') }}
                style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', fontSize: 14, cursor: 'pointer' }}
              >
                ← Вернуться ко входу
              </button>
            </div>
          </div>
          <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(s => ({ ...s, open: false }))} />
        </Card>
      </section>
    )
  }

  return (
    <section style={{ maxWidth: 640, margin: '0 auto' }}>
      <SectionHeader title="Вход" subtitle="Войдите по email и паролю или через VK ID." />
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
              Вход
            </button>
            <button
              type="button"
              onClick={() => navigate('/register', { replace: true })}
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
              Регистрация
            </button>
          </div>
          <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 12 }}>
            Вход по почте и паролю — аккаунт VK не требуется.
          </div>
        </div>

        <form onSubmit={onSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 18, padding: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label htmlFor="email" style={{ fontWeight: 700, fontSize: 15, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Email или имя пользователя</label>
            <input
              id="email"
              name="email"
              type="text"
              placeholder="email@example.com или username"
              required
              style={{
                padding: '14px 16px',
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label htmlFor="password" style={{ fontWeight: 700, fontSize: 15, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Пароль</label>
            <PasswordInput
              id="password"
              name="password"
              placeholder="••••••••"
              required
              style={{
                padding: '14px 16px',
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ width: 18, height: 18, cursor: 'pointer', accentColor: 'var(--color-accent)' }}
              />
              <span style={{ fontSize: 14.5 }}>Запомнить меня</span>
            </label>
            <button
              type="button"
              onClick={() => { setStep('forgot'); setResetStage('email') }}
              style={{ background: 'none', border: 'none', padding: 0, color: 'var(--color-accent)', fontSize: 14.5, fontWeight: 600, cursor: 'pointer' }}
            >
              Забыли пароль?
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingTop: 8, borderTop: '1px solid var(--color-border)' }}>
            <button
              type="button"
              onClick={() => navigate('/register', { replace: true })}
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
              Нет аккаунта? Регистрация
            </button>
            <Button type="submit" size="lg" disabled={loading}>{loading ? 'Входим...' : 'Войти'}</Button>
          </div>
        </form>

        {/* Альтернативный вход через соцсети — внизу */}
        <div style={{ padding: '0 16px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }}></div>
            <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>или быстрый вход через соцсети</span>
            <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }}></div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {enableForeignAuth && (
            <button
              type="button"
              style={{
                background: '#fff',
                color: '#4285F4',
                border: isDark ? '1px solid rgba(66,133,244,0.3)' : '2px solid #4285F4',
                padding: '12px 16px',
                borderRadius: 12,
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                fontWeight: 600,
                fontSize: 15,
                cursor: 'pointer',
                width: '100%'
              }}
              onClick={() => {
                window.location.href = `${API_URL}/auth/google`
              }}
            >
              <span>Войти через Google</span>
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
                transition: 'all 0.2s',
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
              <span>Войти через VK ID</span>
            </button>
            {enableForeignAuth && (
            <div style={{ position: 'relative', width: '100%', height: 48 }}>
              <button
                type="button"
                style={{
                  background: '#fff',
                  color: '#229ED9',
                  border: isDark ? '1px solid rgba(34,158,217,0.3)' : '1.5px solid #229ED9',
                  padding: '11px 16px',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  fontWeight: 600,
                  fontSize: 14.5,
                  width: '100%',
                  height: '100%',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  zIndex: 1,
                  pointerEvents: 'none'
                }}
              >
                <span>{telegramWidgetReady ? 'Нажмите для входа через Telegram' : 'Подключить вход через Telegram'}</span>
              </button>
              <div
                id="telegram-widget-container"
                onClick={() => {
                  if (!telegramWidgetReady) setTelegramWidgetReady(true)
                }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  opacity: 0.01,
                  zIndex: 2,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer'
                }}
              />
            </div>
            )}
          </div>
        </div>
        <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(s => ({ ...s, open: false }))} />
      </Card>
    </section>
  )
}

