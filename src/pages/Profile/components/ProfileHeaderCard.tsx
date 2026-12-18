import { useNavigate } from 'react-router-dom'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import type { UserData } from '../../../types/profile'
import { API_URL } from '../../../config/api'

export interface ProfileStats {
  wardrobeCount: number
  categoriesCount: number
  totalValueRub: number
  favoritesCount: number
  wishlistCount: number
  hasColorProfile: boolean
}

interface ProfileHeaderCardProps {
  user: any
  profileData: UserData
  isDark: boolean
  loading: boolean
  justSaved: boolean
  avatarJustUploaded: boolean
  avatarUpdateKey: number
  stats?: ProfileStats
  onEditClick: () => void
  onLogout: () => void
}

const normalizeAvatarUrl = (url: string | undefined | null): string => {
  if (!url) return ''
  if (url.startsWith('data:image')) return url
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  if (url.startsWith('/')) {
    return `${API_URL}${url}`
  }
  return `${API_URL}/media/${url}`
}

export default function ProfileHeaderCard({
  user,
  profileData,
  isDark,
  loading,
  justSaved,
  avatarJustUploaded,
  avatarUpdateKey,
  stats,
  onEditClick,
  onLogout,
}: ProfileHeaderCardProps) {
  const navigate = useNavigate()
  const avatarUrl = profileData.avatar || user?.profile?.avatar || ''
  const normalizedUrl = normalizeAvatarUrl(avatarUrl)
  const hasAvatar = Boolean(avatarUrl && avatarUrl.trim() !== '')

  const getFinalAvatarUrl = () => {
    if (!avatarUrl || !normalizedUrl) return ''
    if (normalizedUrl.startsWith('data:')) return normalizedUrl
    const cleanUrl = normalizedUrl.split('?')[0]
    const cacheBuster = avatarJustUploaded || justSaved ? Date.now() : avatarUpdateKey || 1
    return `${cleanUrl}?t=${cacheBuster}`
  }

  // Honest AI Style DNA readiness calculation (5 real signals)
  const checks = [
    { done: hasAvatar, label: 'аватар' },
    { done: Boolean(profileData.clothingSize || profileData.height || profileData.shoeSize), label: 'параметры' },
    { done: Boolean(profileData.styles && profileData.styles.length > 0), label: 'предпочтения стиля' },
    { done: Boolean(stats?.hasColorProfile), label: 'цветотип' },
    { done: (stats?.wardrobeCount || 0) >= 3, label: 'гардероб (3+ вещи)' },
  ]
  const completedCount = checks.filter((c) => c.done).length
  const readinessPct = Math.round((completedCount / checks.length) * 100)
  const missingLabels = checks.filter((c) => !c.done).map((c) => c.label)

  const pillStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '5px 11px',
    borderRadius: 999,
    fontSize: 12.5,
    fontWeight: 600,
    background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(200, 122, 134,0.08)',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(200, 122, 134,0.16)'}`,
    color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
  }

  const kpiTileStyle: React.CSSProperties = {
    padding: '12px 14px',
    borderRadius: 14,
    background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(245, 242, 255, 0.85)',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(200, 122, 134,0.12)'}`,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  }

  return (
    <Card style={{ overflow: 'hidden', padding: 0 }}>
      {/* Editorial Gradient Cover Banner */}
      <div
        style={{
          height: 112,
          background: isDark
            ? '#C87A86'
            : '#C87A86',
          position: 'relative',
          padding: '16px 24px',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 12px',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.18)',
            backdropFilter: 'blur(8px)',
            color: '#fff',
            fontSize: 11.5,
            fontWeight: 700,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          ✨ Style Passport · DressAI
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <Button
            onClick={onEditClick}
            style={{
              background: 'rgba(255,255,255,0.94)',
              color: '#4c1d95',
              fontSize: 13,
              fontWeight: 700,
              padding: '7px 14px',
            }}
          >
            {loading ? 'Сохранение...' : '✎ Редактировать'}
          </Button>
          <Button
            variant="ghost"
            onClick={onLogout}
            style={{
              background: 'rgba(0,0,0,0.22)',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#fff',
              fontSize: 13,
              fontWeight: 600,
              padding: '7px 14px',
            }}
          >
            Выйти
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ padding: '0 24px 22px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Avatar overlapping banner + Identity */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, marginTop: -46, flexWrap: 'wrap', position: 'relative', zIndex: 2 }}>
          <div
            style={{
              width: 104,
              height: 104,
              borderRadius: '50%',
              overflow: 'hidden',
              border: `4px solid ${isDark ? '#1e1c2e' : '#ffffff'}`,
              boxShadow: '0 10px 28px rgba(200, 122, 134,0.28)',
              flexShrink: 0,
              background: isDark ? '#4c1d95' : '#EADCE0',
            }}
          >
            {hasAvatar ? (
              <img
                src={getFinalAvatarUrl()}
                alt="avatar"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                key={`avatar-main-${avatarUrl}-${avatarUpdateKey}-${avatarJustUploaded ? 'u' : 'n'}-${justSaved ? 's' : 'n'}`}
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#C87A86',
                  color: '#fff',
                  fontSize: 40,
                  fontWeight: 800,
                }}
              >
                {(user?.username || user?.email || 'U').charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 200, paddingTop: 48 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1
                style={{
                  margin: 0,
                  fontWeight: 800,
                  fontSize: 26,
                  lineHeight: 1.15,
                  color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                }}
              >
                {user?.username || user?.email || 'Пользователь'}
              </h1>
              {profileData.customBadge && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '4px 11px',
                    borderRadius: 999,
                    background: '#C87A86',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 800,
                    letterSpacing: '0.03em',
                  }}
                >
                  ✦ {profileData.customBadge}
                </span>
              )}
              {justSaved && (
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.16)',
                    color: '#10B981',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  ✓ Сохранено
                </span>
              )}
            </div>
            {user?.email && (
              <div
                style={{
                  opacity: 0.7,
                  fontSize: 13.5,
                  marginTop: 3,
                  color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                }}
              >
                {user.email}
              </div>
            )}
          </div>
        </div>

        {/* Parameter Pills */}
        {(profileData.clothingSize || profileData.height || profileData.shoeSize || profileData.region) && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {profileData.clothingSize && <span style={pillStyle}>👕 Размер {profileData.clothingSize}</span>}
            {profileData.height && <span style={pillStyle}>📏 {profileData.height} см</span>}
            {profileData.shoeSize && <span style={pillStyle}>👟 Обувь {profileData.shoeSize}</span>}
            {profileData.region && <span style={pillStyle}>📍 {profileData.region}</span>}
          </div>
        )}

        {/* Style DNA Progress Bar */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 14,
            background: isDark ? 'rgba(200, 122, 134,0.1)' : 'rgba(200, 122, 134,0.06)',
            border: `1px solid ${isDark ? 'rgba(200, 122, 134,0.25)' : 'rgba(200, 122, 134,0.15)'}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
            <span style={{ fontWeight: 700 }}>🧬 Готовность AI-профиля стиля</span>
            <span style={{ fontWeight: 800, color: readinessPct === 100 ? '#10B981' : '#C87A86' }}>
              {readinessPct}%
            </span>
          </div>
          <div
            style={{
              height: 7,
              borderRadius: 999,
              background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(200, 122, 134,0.14)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${readinessPct}%`,
                height: '100%',
                borderRadius: 999,
                background:
                  readinessPct === 100
                    ? '#C87A86'
                    : '#C87A86',
                transition: 'width 0.35s ease',
              }}
            />
          </div>
          {missingLabels.length > 0 && (
            <div style={{ fontSize: 11.5, opacity: 0.72 }}>
              Добавьте для максимальной точности AI: <b>{missingLabels.join(', ')}</b>
            </div>
          )}
        </div>

        {/* 4 Live Bento KPI Tiles */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}>
          <div
            style={{ ...kpiTileStyle, cursor: 'pointer' }}
            onClick={() => navigate('/wardrobe')}
            title="Перейти в гардероб"
          >
            <span style={{ fontSize: 11.5, opacity: 0.7 }}>👕 Вещей в шкафу</span>
            <span style={{ fontSize: 22, fontWeight: 800 }}>{stats?.wardrobeCount ?? '—'}</span>
          </div>
          <div style={kpiTileStyle}>
            <span style={{ fontSize: 11.5, opacity: 0.7 }}>⭐ Избранных луков</span>
            <span style={{ fontSize: 22, fontWeight: 800 }}>{stats?.favoritesCount ?? 0}</span>
          </div>
          <div
            style={{ ...kpiTileStyle, cursor: 'pointer' }}
            onClick={() => navigate('/wardrobe')}
            title="Открыть вишлист в гардеробе"
          >
            <span style={{ fontSize: 11.5, opacity: 0.7 }}>❤️ В вишлисте</span>
            <span style={{ fontSize: 22, fontWeight: 800, color: '#B76673' }}>{stats?.wishlistCount ?? 0}</span>
          </div>
          <div style={kpiTileStyle}>
            <span style={{ fontSize: 11.5, opacity: 0.7 }}>
              {(stats?.totalValueRub || 0) > 0 ? '💰 Стоимость шкафа' : '📂 Категорий вещей'}
            </span>
            <span style={{ fontSize: 20, fontWeight: 800, color: '#10B981' }}>
              {(stats?.totalValueRub || 0) > 0
                ? `${stats!.totalValueRub.toLocaleString('ru-RU')} ₽`
                : stats?.categoriesCount ?? '—'}
            </span>
          </div>
        </div>
      </div>
    </Card>
  )
}
