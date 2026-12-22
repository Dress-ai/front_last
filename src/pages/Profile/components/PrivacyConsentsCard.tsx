import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AUTH_ENDPOINTS, USER_ENDPOINTS, apiRequest } from '../../../config/api'
import { LEGAL_DOC_VERSION } from '../../Legal/LegalPages'

interface ConsentStatusItem {
  purpose: string
  label: string
  granted: boolean
  document_version: string | null
  updated_at: string | null
}

interface ConsentHistoryItem {
  id: string
  purpose: string
  label: string
  document_version: string
  granted: boolean
  created_at: string
}

interface PrivacyConsentsCardProps {
  isDark: boolean
  onLogoutLocal: () => Promise<void>
}

export default function PrivacyConsentsCard({ isDark, onLogoutLocal }: PrivacyConsentsCardProps) {
  const navigate = useNavigate()
  const [current, setCurrent] = useState<Record<string, ConsentStatusItem>>({})
  const [history, setHistory] = useState<ConsentHistoryItem[]>([])
  const [loading, setLoading] = useState(false)
  const [updatingPurpose, setUpdatingPurpose] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const loadConsents = async () => {
    setLoading(true)
    try {
      const res = await apiRequest(USER_ENDPOINTS.consents, { method: 'GET' })
      if (res.ok) {
        const data = await res.json()
        setCurrent(data.current || {})
        setHistory(data.history || [])
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadConsents()
  }, [])

  const toggleConsent = async (purpose: string, nextGranted: boolean) => {
    setUpdatingPurpose(purpose)
    setStatusMessage(null)
    try {
      const res = await apiRequest(USER_ENDPOINTS.consents, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purpose,
          document_version: LEGAL_DOC_VERSION,
          granted: nextGranted,
        }),
      })
      if (res.ok) {
        setStatusMessage(
          nextGranted
            ? 'Согласие зафиксировано на сервере.'
            : 'Согласие отозвано. Основные функции сервиса продолжают работать.'
        )
        await loadConsents()
      }
    } finally {
      setUpdatingPurpose(null)
    }
  }

  const handleDeleteAccount = async () => {
    setDeleting(true)
    try {
      const res = await apiRequest(AUTH_ENDPOINTS.user, { method: 'DELETE' })
      if (res.ok) {
        await onLogoutLocal()
        navigate('/', { replace: true })
      } else {
        setStatusMessage('Не удалось удалить аккаунт. Попробуйте позже или напишите на support@dress-ai.ru.')
      }
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  const surfaceBg = isDark ? 'rgba(30, 32, 46, 0.92)' : '#FFFFFF'
  const tileBg = isDark ? 'rgba(255, 255, 255, 0.04)' : '#F8F7FC'
  const borderColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(200, 122, 134, 0.14)'
  const textColor = isDark ? '#F3F1FF' : '#1E1B2E'
  const mutedColor = isDark ? 'rgba(243, 241, 255, 0.62)' : 'rgba(30, 27, 46, 0.58)'

  const manageablePurposes: Array<{ key: string; title: string; desc: string }> = [
    {
      key: 'marketing',
      title: 'Информационные и маркетинговые рассылки',
      desc: 'Необязательно. Отказ не ограничивает доступ к гардеробу, календарю и AI-стилисту.',
    },
    {
      key: 'ai_photo_processing',
      title: 'Передача селфи и фото аватара во внешние AI-сервисы',
      desc: 'Используется только при запуске анализа цветотипа, оценки фото и виртуальной примерки.',
    },
  ]

  return (
    <div
      style={{
        padding: 22,
        borderRadius: 20,
        background: surfaceBg,
        border: `1px solid ${borderColor}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: textColor }}>
            🔐 Конфиденциальность и согласия (152-ФЗ)
          </h3>
          <div style={{ fontSize: 12.5, color: mutedColor, marginTop: 3 }}>
            Управление согласиями, история подтверждений на сервере и удаление учётной записи
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 12.5 }}>
          <Link to="/privacy" style={{ color: '#C87A86', fontWeight: 700 }}>Политика ПДн</Link>
          <Link to="/terms" style={{ color: '#C87A86', fontWeight: 700 }}>Условия</Link>
          <Link to="/contacts" style={{ color: '#C87A86', fontWeight: 700 }}>Контакты</Link>
        </div>
      </div>

      {statusMessage && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 12,
            background: isDark ? 'rgba(16,185,129,0.16)' : 'rgba(16,185,129,0.1)',
            color: isDark ? '#A7F3D0' : '#047857',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* Manageable Consents */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {manageablePurposes.map((item) => {
          const st = current[item.key]
          const isGranted = Boolean(st?.granted)
          const busy = updatingPurpose === item.key
          return (
            <div
              key={item.key}
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                background: tileBg,
                border: `1px solid ${borderColor}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: textColor }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 12, color: mutedColor, marginTop: 2 }}>{item.desc}</div>
                {st?.updated_at && (
                  <div style={{ fontSize: 11, color: mutedColor, marginTop: 4 }}>
                    Статус: <strong>{isGranted ? 'Предоставлено' : 'Отозвано'}</strong> · v{st.document_version || '1.0'} ·{' '}
                    {new Date(st.updated_at).toLocaleString('ru-RU')}
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={busy || loading}
                onClick={() => toggleConsent(item.key, !isGranted)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  border: isGranted ? '1px solid rgba(239,68,68,0.35)' : 'none',
                  background: isGranted
                    ? 'rgba(239,68,68,0.1)'
                    : '#C87A86',
                  color: isGranted ? '#EF4444' : '#FFFFFF',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {busy ? 'Сохраняю...' : isGranted ? 'Отозвать согласие' : 'Предоставить'}
              </button>
            </div>
          )
        })}
      </div>

      {/* Audit History */}
      {history.length > 0 && (
        <details style={{ fontSize: 12.5, color: mutedColor }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, color: textColor }}>
            Журнал фиксации согласий на сервере ({history.length})
          </summary>
          <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {history.slice(0, 8).map((h) => (
              <div
                key={h.id}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  background: tileBg,
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <span>
                  {h.granted ? '✓ Предоставлено' : '✕ Отозвано'}: <strong>{h.label}</strong> (v{h.document_version})
                </span>
                <span>{new Date(h.created_at).toLocaleString('ru-RU')}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Logout All Devices */}
      <div
        style={{
          paddingTop: 14,
          borderTop: `1px solid ${borderColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: textColor }}>
            Безопасность сессий
          </div>
          <div style={{ fontSize: 12, color: mutedColor }}>
            Завершить все активные сессии на всех устройствах (Web и iOS).
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            if (!window.confirm('Завершить все активные сессии на всех устройствах? Вам потребуется войти снова.')) return
            try {
              const res = await apiRequest(AUTH_ENDPOINTS.logoutAll, { method: 'POST' })
              if (res.ok) {
                await onLogoutLocal()
                navigate('/login', { replace: true })
              }
            } catch {
              // ignore
            }
          }}
          style={{
            padding: '8px 14px',
            borderRadius: 999,
            border: `1px solid ${borderColor}`,
            background: tileBg,
            color: textColor,
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Выйти со всех устройств
        </button>
      </div>

      {/* Account Deletion */}
      <div
        style={{
          paddingTop: 14,
          borderTop: `1px solid ${borderColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ fontSize: 12.5, color: mutedColor }}>
          Вы можете полностью удалить аккаунт и обезличить персональные данные в любое время.
        </div>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: '1px solid rgba(239,68,68,0.4)',
              background: 'rgba(239,68,68,0.08)',
              color: '#EF4444',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Удалить аккаунт и данные
          </button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDeleteAccount}
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                border: 'none',
                background: '#EF4444',
                color: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {deleting ? 'Удаление...' : 'Подтвердить удаление'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                border: `1px solid ${borderColor}`,
                background: 'transparent',
                color: textColor,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Отмена
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
