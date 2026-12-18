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

// Объявление типов для Telegram Widget
declare global {
  interface Window {
    onTelegramAuth: (user: any) => void
  }
}

export default function Login() {
  const { theme } = useTheme()
  const { login, isAuthenticated, loginWithTelegram } = useAuth()
  const navigate = useNavigate()
  const location = useLocation() as any
  const redirectTo = location?.state?.from?.pathname || '/profile'
  const [snackbar, setSnackbar] = useState<{ open: boolean, message: string, type: 'success' | 'error' }>({ open: false, message: '', type: 'success' })
  const isDark = theme === 'dark'

  const [loading, setLoading] = useState(false)
  const [loginSuccess, setLoginSuccess] = useState(false)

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

  // Редирект после успешного входа
  useEffect(() => {
    if (loginSuccess && isAuthenticated) {
      const timer = setTimeout(() => {
        navigate(redirectTo, { replace: true })
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [loginSuccess, isAuthenticated, navigate, redirectTo])

  const onSubmit: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault()
    setLoading(true)
    const form = e.currentTarget
    const formData = new FormData(form)
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    try {
      await login(email, password)
      console.log('Login successful, user should be set now')
      setLoginSuccess(true)
      setSnackbar({ open: true, message: 'Вы успешно вошли', type: 'success' })
      // Редирект обрабатывается в useEffect при изменении isAuthenticated
      // Также делаем прямой редирект для надежности
      setTimeout(() => {
        navigate(redirectTo, { replace: true })
      }, 50)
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
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Новый пароль (минимум 8 символов)"
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  style={{ padding: '14px 16px', borderRadius: 14, border: '1px solid var(--color-border)', background: 'var(--color-surface)', fontSize: 15 }}
                />
                <input
                  type="password"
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
      <SectionHeader title="Вход" subtitle="Введите email или имя пользователя и пароль, чтобы продолжить." />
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
                  // Stateless OAuth backend handles this without cookies
                  window.location.href = `${API_URL}/auth/google`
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
                  // Stateless OAuth backend handles this without cookies
                  window.location.href = `${API_URL}/auth/vk`
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#0077FF">
                  <path d="M12.515 2.91c-4.69 0-8.483 3.793-8.483 8.483 0 7.588 8.483 13.137 8.483 13.137s8.483-5.549 8.483-13.137c0-4.69-3.793-8.483-8.483-8.483zm0 11.738c-1.795 0-3.255-1.46-3.255-3.255s1.46-3.255 3.255-3.255 3.255 1.46 3.255 3.255-1.46 3.255-3.255 3.255z" />
                  <path d="M15.8 10.5c-.1-.1-.23-.15-.38-.15h-.58c-.1 0-.19.02-.27.06-.08.04-.14.09-.19.16l-1.2 1.56c-.05.07-.12.11-.2.11s-.15-.04-.2-.11l-1.2-1.56c-.05-.07-.11-.12-.19-.16-.08-.04-.17-.06-.27-.06h-.58c-.15 0-.28.05-.38.15-.1.1-.15.23-.15.38v2.24c0 .15.05.28.15.38.1.1.23.15.38.15h.58c.1 0 .19-.02.27-.06.08-.04.14-.09.19-.16l1.2-1.56c.05.07.12-.11.2-.11s.15.04.2.11l1.2 1.56c.05.07.11.12.19.16.08.04.17.06.27.06h.58c.15 0 .28-.05.38-.15.1-.1.15-.23.15-.38v-2.24c0-.15-.05-.28-.15-.38z" />
                </svg>
                <span>Войти через VK</span>
              </button>

              {/* Telegram Login (disabled by default in RF prod per ч. 10 ст. 8 149-ФЗ) */}
              {enableForeignAuth && (
              <div style={{ position: 'relative', width: '100%', height: 48 }}>
                {/* 1. Визуальная кнопка (соответствует стилю Google/VK) */}
                <button
                  type="button"
                  style={{
                    background: isDark ? '#fff' : '#fff',
                    color: isDark ? '#229ED9' : '#229ED9', 
                    border: isDark ? '1px solid rgba(34,158,217,0.3)' : '2px solid #229ED9',
                    padding: '12px 16px',
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    fontWeight: 600,
                    fontSize: 15,
                    width: '100%',
                    height: '100%',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    zIndex: 1,
                    pointerEvents: 'none' // Клики проходят сквозь кнопку на виджет
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#229ED9">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .24z" />
                  </svg>
                  <span>{telegramWidgetReady ? 'Нажмите для входа через Telegram' : 'Подключить вход через Telegram'}</span>
                </button>

                {/* 2. Контейнер виджета Telegram — активируется только по клику пользователя */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }}></div>
            <span style={{ color: 'var(--color-text-muted)' }}>или</span>
            <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }}></div>
          </div>
        </div>
        <form onSubmit={onSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 18, padding: '0 16px 16px' }}>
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
            <input
              id="password"
              name="password"
              type="password"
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
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" style={{ width: 18, height: 18, cursor: 'pointer' }} />
              <span style={{ fontSize: 15 }}>Запомнить меня</span>
            </label>
            <button
              type="button"
              onClick={() => { setStep('forgot'); setResetStage('email') }}
              style={{ background: 'none', border: 'none', padding: 0, color: 'var(--color-accent)', fontSize: 15, fontWeight: 600, cursor: 'pointer' }}
            >
              Забыли пароль?
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--color-border)' }}>
            <Button variant="ghost" onClick={() => navigate('/register')} disabled={loading}>
              Регистрация
            </Button>
            <Button type="submit" size="lg" disabled={loading}>{loading ? 'Входим...' : 'Войти'}</Button>
          </div>
        </form>
        <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(s => ({ ...s, open: false }))} />
      </Card>
    </section>
  )
}

