import { useState, useEffect, useRef } from 'react'
import Card from '../ui/Card'
import Button from '../ui/Button'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { sanitizeOAuthUrl } from '../../utils/urlSanitizer'
import { apiRequest, API_URL } from '../../config/api'
import { handleTelegramAuth, initiateVKAuth, initiateGoogleAuth } from '../../utils/oauth'
import type { TelegramAuthData } from '../../utils/oauth'

interface LinkedAccount {
    telegram_id: number | null
    telegram_username: string | null
    telegram_profile_url: string | null
    telegram_linked_at: string | null
    vk_id: number | null
    vk_username: string | null
    vk_profile_url: string | null
    vk_linked_at: string | null
    google_id: string | null
    google_email: string | null
    google_profile_url: string | null
    google_linked_at: string | null
    linked_accounts: string[]
}

export default function LinkedAccounts() {
    const { theme } = useTheme()
    const { user } = useAuth()
    const isDark = theme === 'dark'

    const [linkedAccounts, setLinkedAccounts] = useState<LinkedAccount | null>(null)
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null)
    const telegramContainerRef = useRef<HTMLDivElement>(null)

    // Загрузка статуса привязанных аккаунтов
    const loadLinkedAccounts = async () => {
        if (!user?.id) return

        try {
            setLoading(true)
            const response = await apiRequest(`${API_URL}/api/social/linked-accounts/`, {
                method: 'GET',
            })

            if (response.ok) {
                const data = await response.json()
                setLinkedAccounts(data)
            }
        } catch (error) {
            console.error('Error loading linked accounts:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadLinkedAccounts()
    }, [user?.id])

    const telegramBotName = import.meta.env.VITE_TELEGRAM_BOT_NAME || "dressairubot"
    const enableForeignAuth = import.meta.env.VITE_ENABLE_FOREIGN_AUTH === 'true'

    // Инициализация Telegram виджета только при явно включённом флаге (по умолчанию отключено по ч. 10 ст. 8 149-ФЗ)
    useEffect(() => {
        if (!enableForeignAuth) return
        const container = telegramContainerRef.current
        if (!container || linkedAccounts?.telegram_id) return

        container.innerHTML = ''
        const script = document.createElement('script')
        script.async = true
        script.src = 'https://telegram.org/js/telegram-widget.js?22'
        script.setAttribute('data-telegram-login', telegramBotName)
        script.setAttribute('data-size', 'large')
        script.setAttribute('data-onauth', 'onTelegramAuth(user)')
        script.setAttribute('data-request-access', 'write')
        container.appendChild(script)

        // Handle Telegram auth callback
        // @ts-ignore
        window.onTelegramAuth = async (authData: TelegramAuthData) => {
            if (!user?.id) return

            try {
                setLoading(true)
                const result = await handleTelegramAuth(authData)
                if (result.success) {
                    setMessage({ text: 'Telegram успешно привязан', type: 'success' })
                    await loadLinkedAccounts()
                } else {
                    setMessage({ text: result.error || 'Ошибка привязки Telegram', type: 'error' })
                }
            } catch (error) {
                setMessage({ text: 'Ошибка привязки Telegram', type: 'error' })
            } finally {
                setLoading(false)
                setTimeout(() => setMessage(null), 3000)
            }
        }

        return () => {
            if (container && script.parentNode === container) {
                container.removeChild(script)
            }
            delete (window as any).onTelegramAuth
        }
    }, [linkedAccounts?.telegram_id, telegramBotName, user?.id])


    const [isVerifyingTelegram, setIsVerifyingTelegram] = useState(false)
    const [telegramCode, setTelegramCode] = useState('')

    // Отвязка аккаунта
    const handleUnlink = async (accountType: string) => {
        if (accountType === 'telegram') {
            try {
                setLoading(true)
                const response = await apiRequest(`${API_URL}/api/social/request-telegram-unlink/`, {
                    method: 'POST',
                })

                if (response.ok) {
                    setIsVerifyingTelegram(true)
                    setMessage({ text: 'Код подтверждения отправлен в Telegram', type: 'success' })
                } else {
                    const error = await response.json()
                    setMessage({ text: error.error || 'Ошибка запроса отвязки', type: 'error' })
                }
            } catch (error) {
                setMessage({ text: 'Ошибка запроса отвязки', type: 'error' })
            } finally {
                setLoading(false)
                setTimeout(() => setMessage(null), 3000)
            }
            return
        }

        if (!confirm(`Вы уверены, что хотите отвязать ${accountType}?`)) return

        try {
            setLoading(true)
            const response = await apiRequest(`${API_URL}/api/social/unlink/${accountType}/`, {
                method: 'DELETE',
            })

            if (response.ok) {
                setMessage({ text: `${accountType} успешно отвязан`, type: 'success' })
                await loadLinkedAccounts()
            } else {
                const error = await response.json()
                setMessage({ text: error.error || 'Ошибка отвязки', type: 'error' })
            }
        } catch (error) {
            setMessage({ text: 'Ошибка отвязки аккаунта', type: 'error' })
        } finally {
            setLoading(false)
            setTimeout(() => setMessage(null), 3000)
        }
    }

    const handleVerifyTelegramUnlink = async () => {
        if (!telegramCode || telegramCode.length < 4) {
            setMessage({ text: 'Введите корректный код', type: 'error' })
            return
        }

        try {
            setLoading(true)
            const response = await apiRequest(`${API_URL}/api/social/verify-telegram-unlink/`, {
                method: 'POST',
                body: JSON.stringify({ code: telegramCode })
            })

            if (response.ok) {
                setMessage({ text: 'Telegram успешно отвязан', type: 'success' })
                setIsVerifyingTelegram(false)
                setTelegramCode('')
                await loadLinkedAccounts()
            } else {
                const error = await response.json()
                setMessage({ text: error.error || 'Неверный код', type: 'error' })
            }
        } catch (error) {
            setMessage({ text: 'Ошибка подтверждения отвязки', type: 'error' })
        } finally {
            setLoading(false)
            setTimeout(() => setMessage(null), 3000)
        }
    }

    if (!user) return null

    return (
        <Card style={{ marginTop: 32 }}>
            <div style={{ padding: 24 }}>
                <h2 style={{
                    margin: '0 0 16px 0',
                    fontSize: 20,
                    fontWeight: 700,
                    color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
                }}>
                    Привязанные соц.сети
                </h2>

                <p style={{
                    margin: '0 0 24px 0',
                    fontSize: 14,
                    color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)'
                }}>
                    Привяжите соц.сети для удобного входа и восстановления доступа
                </p>

                {message && (
                    <div style={{
                        padding: '12px 16px',
                        borderRadius: 8,
                        marginBottom: 16,
                        background: message.type === 'success'
                            ? 'rgba(76, 175, 80, 0.1)'
                            : 'rgba(244, 67, 54, 0.1)',
                        color: message.type === 'success' ? '#4CAF50' : '#F44336',
                        fontSize: 14
                    }}>
                        {message.text}
                    </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Telegram (hidden when foreign auth is disabled per ч. 10 ст. 8 149-ФЗ) */}
                    {enableForeignAuth && (
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 16,
                        borderRadius: 12,
                        border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.1)'}`,
                        background: isDark ? 'rgba(93,93,114,0.1)' : 'rgba(255,255,255,0.5)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{
                                width: 40,
                                height: 40,
                                borderRadius: 8,
                                background: 'linear-gradient(135deg, #2AABEE 0%, #229ED9 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                            }}>
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM16.64 8.8C16.49 10.38 15.84 14.22 15.51 15.99C15.37 16.74 15.09 16.99 14.83 17.01C14.25 17.07 13.81 16.64 13.25 16.27C12.37 15.69 11.87 15.33 11.02 14.77C10.03 14.12 10.67 13.76 11.24 13.18C11.39 13.03 13.95 10.7 14 10.49C14.0069 10.4582 14.006 10.4252 13.9973 10.3938C13.9886 10.3624 13.9724 10.3337 13.95 10.31C13.89 10.26 13.81 10.28 13.74 10.29C13.65 10.31 12.25 11.24 9.52 13.08C9.12 13.35 8.76 13.49 8.44 13.48C8.08 13.47 7.4 13.28 6.89 13.11C6.26 12.91 5.77 12.8 5.81 12.45C5.83 12.27 6.08 12.09 6.55 11.9C9.47 10.63 11.41 9.79 12.38 9.39C15.16 8.23 15.73 8.03 16.11 8.03C16.19 8.03 16.38 8.05 16.5 8.15C16.6 8.23 16.63 8.34 16.64 8.42C16.63 8.48 16.65 8.66 16.64 8.8Z" fill="white" />
                                </svg>
                            </div>
                            <div>
                                <div style={{
                                    fontWeight: 600,
                                    color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                                    marginBottom: 4
                                }}>
                                    Telegram
                                </div>
                                {linkedAccounts?.telegram_id ? (
                                    <div style={{ fontSize: 13, color: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)' }}>
                                        @{linkedAccounts.telegram_username || linkedAccounts.telegram_id}
                                    </div>
                                ) : (
                                    <div style={{ fontSize: 13, color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)' }}>
                                        Не привязан
                                    </div>
                                )}
                            </div>
                        </div>
                        {linkedAccounts?.telegram_id ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                                {isVerifyingTelegram ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                                        <input
                                            type="text"
                                            placeholder="Код из бота"
                                            value={telegramCode}
                                            onChange={(e) => setTelegramCode(e.target.value)}
                                            style={{
                                                padding: '8px 12px',
                                                borderRadius: 8,
                                                border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.2)'}`,
                                                background: isDark ? 'rgba(0,0,0,0.2)' : 'white',
                                                color: isDark ? 'white' : 'black',
                                                width: 120,
                                                fontSize: 14,
                                                textAlign: 'center'
                                            }}
                                        />
                                        <div style={{ display: 'flex', gap: 8 }}>
                                            <Button
                                                variant="ghost"
                                                onClick={() => {
                                                    setIsVerifyingTelegram(false);
                                                    setTelegramCode('');
                                                }}
                                                disabled={loading}
                                            >
                                                Отмена
                                            </Button>
                                            <Button
                                                onClick={handleVerifyTelegramUnlink}
                                                disabled={loading || telegramCode.length < 4}
                                            >
                                                Подтвердить
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <Button
                                        variant="ghost"
                                        onClick={() => handleUnlink('telegram')}
                                        disabled={loading}
                                    >
                                        Отвязать
                                    </Button>
                                )}
                            </div>
                        ) : (
                            <div style={{ position: 'relative', width: 120, height: 40, flexShrink: 0 }}>
                                {/* Видимая кнопка «Привязать» */}
                                <Button 
                                    disabled={loading} 
                                    style={{ 
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        height: '100%',
                                        zIndex: 1,
                                        pointerEvents: 'none' 
                                    }}
                                >
                                    Привязать
                                </Button>
                                {/* Telegram виджет поверх — кликабелен, почти невидим */}
                                <div
                                    ref={telegramContainerRef}
                                    style={{ 
                                        position: 'absolute', 
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        height: '100%',
                                        opacity: 0.01, 
                                        overflow: 'hidden', 
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'center', 
                                        cursor: 'pointer', 
                                        zIndex: 2 
                                    }}
                                />
                            </div>
                        )}
                    </div>
                    )}

                        {/* VK */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: 16,
                            borderRadius: 12,
                            border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.1)'}`,
                            background: isDark ? 'rgba(93,93,114,0.1)' : 'rgba(255,255,255,0.5)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: 8,
                                    background: 'linear-gradient(135deg, #5181B8 0%, #4A76A8 100%)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0
                                }}>
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12.785 16.241s.288-.032.436-.193c.136-.148.132-.427.132-.427s-.019-1.304.574-1.497c.584-.19 1.33 1.26 2.124 1.818.6.422 1.056.329 1.056.329l2.123-.03s1.11-.07.584-.96c-.043-.073-.307-.66-1.58-1.866-1.332-1.263-1.154-1.058.451-3.246.978-1.332 1.368-2.145 1.247-2.493-.116-.332-.832-.244-.832-.244l-2.386.015s-.177-.025-.308.056c-.128.078-.21.262-.21.262s-.376 1.02-.877 1.888c-1.057 1.832-1.48 1.929-1.653 1.815-.403-.267-.302-1.073-.302-1.645 0-1.788.265-2.532-.517-2.725-.26-.064-.45-.106-1.111-.113-.85-.009-1.567.003-1.974.206-.271.135-.48.436-.353.453.157.022.513.098.702.36.244.338.235 1.098.235 1.098s.14 2.105-.327 2.367c-.32.18-.76-.187-1.704-1.866-.483-.85-.848-1.79-.848-1.79s-.07-.176-.196-.27c-.152-.115-.365-.152-.365-.152l-2.267.015s-.34.01-.465.16c-.111.134-.009.41-.009.41s1.763 4.207 3.759 6.328c1.832 1.948 3.911 1.82 3.911 1.82h.943z" fill="white" />
                                    </svg>
                                </div>
                                <div>
                                    <div style={{
                                        fontWeight: 600,
                                        color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                                        marginBottom: 4
                                    }}>
                                        VK
                                    </div>
                                    {linkedAccounts?.vk_id ? (
                                        <div style={{ fontSize: 13, color: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)' }}>
                                            {linkedAccounts.vk_username || `ID: ${linkedAccounts.vk_id}`}
                                        </div>
                                    ) : (
                                        <div style={{ fontSize: 13, color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)' }}>
                                            Не привязан
                                        </div>
                                    )}
                                </div>
                            </div>
                            {linkedAccounts?.vk_id ? (
                                <Button
                                    variant="ghost"
                                    onClick={() => handleUnlink('vk')}
                                    disabled={loading}
                                >
                                    Отвязать
                                </Button>
                            ) : (
                                <Button
                                    onClick={async () => {
                                        const result = await initiateVKAuth()
                                        const safeUrl = sanitizeOAuthUrl(result.authUrl)
                                        if (result.success && safeUrl) {
                                            window.location.href = safeUrl
                                        } else {
                                            setMessage({ text: result.error || 'Ошибка инициализации VK OAuth', type: 'error' })
                                            setTimeout(() => setMessage(null), 3000)
                                        }
                                    }}
                                    disabled={loading}
                                >
                                    Привязать
                                </Button>
                            )}
                        </div>

                        {/* Google (hidden when foreign auth is disabled per ч. 10 ст. 8 149-ФЗ) */}
                        {enableForeignAuth && (
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: 16,
                            borderRadius: 12,
                            border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.1)'}`,
                            background: isDark ? 'rgba(93,93,114,0.1)' : 'rgba(255,255,255,0.5)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: 8,
                                    background: 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                    border: '1px solid rgba(0,0,0,0.1)'
                                }}>
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                    </svg>
                                </div>
                                <div>
                                    <div style={{
                                        fontWeight: 600,
                                        color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                                        marginBottom: 4
                                    }}>
                                        Google
                                    </div>
                                    {linkedAccounts?.google_id ? (
                                        <div style={{ fontSize: 13, color: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)' }}>
                                            {linkedAccounts.google_email || linkedAccounts.google_id}
                                        </div>
                                    ) : (
                                        <div style={{ fontSize: 13, color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)' }}>
                                            Не привязан
                                        </div>
                                    )}
                                </div>
                            </div>
                            {linkedAccounts?.google_id ? (
                                <Button
                                    variant="ghost"
                                    onClick={() => handleUnlink('google')}
                                    disabled={loading}
                                >
                                    Отвязать
                                </Button>
                            ) : (
                                <Button
                                    onClick={async () => {
                                        const result = await initiateGoogleAuth()
                                        const safeUrl = sanitizeOAuthUrl(result.authUrl)
                                        if (result.success && safeUrl) {
                                            window.location.href = safeUrl
                                        } else {
                                            setMessage({ text: result.error || 'Ошибка инициализации Google OAuth', type: 'error' })
                                            setTimeout(() => setMessage(null), 3000)
                                        }
                                    }}
                                    disabled={loading}
                                >
                                    Привязать
                                </Button>
                            )}
                        </div>
                        )}
                    </div>
                </div>
            </Card>
    )
}
