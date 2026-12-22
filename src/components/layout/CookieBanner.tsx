import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../../theme/ThemeContext'

const STORAGE_KEY = 'dressai_cookie_consent_v1'

export default function CookieBanner() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) setVisible(true)
    } catch {
      setVisible(true)
    }
  }, [])

  const accept = (mode: 'essential' | 'accepted') => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ mode, acceptedAt: new Date().toISOString() })
      )
    } catch {
      // ignore storage errors
    }
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label="Уведомление об использовании cookie"
      style={{
        position: 'fixed',
        bottom: 16,
        left: 16,
        right: 16,
        maxWidth: 640,
        margin: '0 auto',
        zIndex: 950,
        padding: '14px 18px',
        borderRadius: 18,
        background: isDark ? '#1A171E' : '#FFFFFF',
        color: isDark ? '#F7F3F4' : '#1D1A1C',
        border: `1px solid ${isDark ? 'rgba(217,141,153,0.32)' : 'rgba(200,122,134,0.32)'}`,
        boxShadow: isDark
          ? '0 14px 38px rgba(0,0,0,0.55)'
          : '0 14px 36px rgba(74,42,49,0.16)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
      }}
    >
      <div style={{ flex: '1 1 300px', fontSize: 13.5, lineHeight: 1.45 }}>
        Мы используем только <strong>технические cookie</strong> (авторизация и защита сессии) — без рекламных трекеров.{' '}
        <Link
          to="/cookies"
          style={{
            color: isDark ? '#EBB5BE' : '#A95C69',
            fontWeight: 700,
            textDecoration: 'underline',
          }}
        >
          Политика cookie
        </Link>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <button
          type="button"
          onClick={() => accept('essential')}
          style={{
            padding: '8px 14px',
            borderRadius: 12,
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(200,122,134,0.35)'}`,
            background: 'transparent',
            color: isDark ? '#F7F3F4' : '#1D1A1C',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Только технические
        </button>
        <button
          type="button"
          onClick={() => accept('accepted')}
          style={{
            padding: '8px 16px',
            borderRadius: 12,
            border: 'none',
            background: '#C87A86',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Понятно
        </button>
      </div>
    </div>
  )
}
