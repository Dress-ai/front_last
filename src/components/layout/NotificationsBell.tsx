import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { USER_ENDPOINTS, apiRequest } from '../../config/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../theme/ThemeContext'

interface NotificationItem {
  id: string
  title: string
  message: string
  is_read: boolean
  related_object_id?: string | null
  created_at: string
}

export default function NotificationsBell() {
  const { isAuthenticated } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const navigate = useNavigate()

  const [open, setOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return
    try {
      const res = await apiRequest(USER_ENDPOINTS.notificationsUnreadCount, { method: 'GET' })
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        setUnreadCount(Number(data.unread_count || 0))
      }
    } catch {
      // ignore transient network errors
    }
  }, [isAuthenticated])

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return
    setLoading(true)
    try {
      const res = await apiRequest(USER_ENDPOINTS.notifications, { method: 'GET' })
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        const list: NotificationItem[] = Array.isArray(data) ? data : data.results || []
        setItems(list.slice(0, 25))
        setUnreadCount(list.filter((n) => !n.is_read).length)
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0)
      setItems([])
      return
    }
    fetchUnreadCount()
    const timer = setInterval(fetchUnreadCount, 25_000)
    return () => clearInterval(timer)
  }, [isAuthenticated, fetchUnreadCount])

  useEffect(() => {
    if (!open) return
    fetchNotifications()
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open, fetchNotifications])

  if (!isAuthenticated) return null

  const handleMarkAllRead = async () => {
    try {
      const res = await apiRequest(USER_ENDPOINTS.notificationsReadAll, { method: 'POST' })
      if (res.ok) {
        setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
        setUnreadCount(0)
      }
    } catch {
      // ignore
    }
  }

  const handleClickItem = async (n: NotificationItem) => {
    if (!n.is_read) {
      apiRequest(USER_ENDPOINTS.notificationRead(n.id), { method: 'PATCH' }).catch(() => {})
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)))
      setUnreadCount((c) => Math.max(0, c - 1))
    }
    setOpen(false)
    const lowerTitle = (n.title || '').toLowerCase()
    if (lowerTitle.includes('доброе утро') || lowerTitle.includes('образ дня') || lowerTitle.includes('образ готов')) {
      navigate('/create')
    } else if (lowerTitle.includes('подписчик') && n.related_object_id) {
      navigate(`/feed/author/${n.related_object_id}`)
    } else {
      navigate('/feed')
    }
  }

  const surfaceBg = isDark ? '#1e2130' : '#ffffff'
  const borderCol = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(200, 122, 134,0.18)'
  const textMain = isDark ? '#f8fafc' : '#1e1b4b'
  const textMuted = isDark ? '#cbd5e1' : '#5b5675'

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Уведомления"
        title="Уведомления"
        style={{
          position: 'relative',
          width: 40,
          height: 40,
          borderRadius: 12,
          border: `1px solid ${open ? '#C87A86' : 'var(--color-border)'}`,
          background: open
            ? isDark
              ? 'rgba(200, 122, 134,0.2)'
              : 'rgba(200, 122, 134,0.1)'
            : isDark
              ? 'var(--color-surface)'
              : 'transparent',
          color: 'var(--color-text)',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0,
        }}
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -4,
              right: -4,
              minWidth: 18,
              height: 18,
              padding: '0 5px',
              borderRadius: 999,
              background: '#C87A86',
              color: '#fff',
              fontSize: 10.5,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 6px rgba(183, 102, 115,0.45)',
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 48,
            width: 340,
            maxWidth: '90vw',
            maxHeight: 420,
            overflowY: 'auto',
            borderRadius: 18,
            background: surfaceBg,
            border: `1px solid ${borderCol}`,
            boxShadow: '0 18px 48px rgba(0,0,0,0.28)',
            zIndex: 1200,
            color: textMain,
          }}
        >
          <div
            style={{
              padding: '12px 16px',
              borderBottom: `1px solid ${borderCol}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 800, fontSize: 14 }}>Уведомления</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#C87A86',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                Прочитать все
              </button>
            )}
          </div>

          {loading ? (
            <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: textMuted }}>Загрузка...</div>
          ) : items.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', fontSize: 13, color: textMuted }}>
              Пока нет уведомлений
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleClickItem(n)}
                  style={{
                    textAlign: 'left',
                    padding: '12px 16px',
                    border: 'none',
                    borderBottom: `1px solid ${borderCol}`,
                    background: n.is_read
                      ? 'transparent'
                      : isDark
                        ? 'rgba(200, 122, 134,0.14)'
                        : 'rgba(200, 122, 134,0.06)',
                    color: textMain,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontWeight: 800, fontSize: 13 }}>{n.title}</span>
                    {!n.is_read && (
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#C87A86', flexShrink: 0 }} />
                    )}
                  </div>
                  <div style={{ fontSize: 12.5, color: textMuted, lineHeight: 1.35 }}>{n.message}</div>
                  <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2 }}>
                    {new Date(n.created_at).toLocaleString('ru-RU', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
