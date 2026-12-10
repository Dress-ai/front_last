import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import type { UserData } from '../../../types/profile'
import { API_URL } from '../../../config/api'

interface ProfileHeaderCardProps {
  user: any
  profileData: UserData
  isDark: boolean
  loading: boolean
  justSaved: boolean
  avatarJustUploaded: boolean
  avatarUpdateKey: number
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
  onEditClick,
  onLogout
}: ProfileHeaderCardProps) {
  const avatarUrl = profileData.avatar || user?.profile?.avatar || ''
  const normalizedUrl = normalizeAvatarUrl(avatarUrl)
  const hasAvatar = Boolean(avatarUrl && avatarUrl.trim() !== '')

  const getFinalAvatarUrl = () => {
    if (!avatarUrl || !normalizedUrl) return ''
    if (normalizedUrl.startsWith('data:')) return normalizedUrl
    const cleanUrl = normalizedUrl.split('?')[0]
    const cacheBuster = avatarJustUploaded || justSaved ? Date.now() : Math.random()
    return `${cleanUrl}?t=${cacheBuster}&v=${Math.random().toString(36).substring(2, 9)}`
  }

  return (
    <Card>
      <div
        className="profile-header-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '140px 1fr auto',
          gap: 20,
          alignItems: 'center',
          padding: 20
        }}
      >
        <div
          style={{
            width: 120,
            height: 120,
            borderRadius: '50%',
            overflow: 'hidden',
            border: `4px solid ${isDark ? '#5D5D72' : '#C8B3FD'}`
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
                background: isDark ? '#5D5D72' : '#C8B3FD',
                color: isDark ? '#fff' : '#4E3B7B',
                fontSize: 48,
                fontWeight: 700
              }}
            >
              {(user?.username || user?.email || 'U').charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div>
          <div
            style={{
              fontWeight: 700,
              fontSize: 24,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            {user?.username || user?.email || 'Пользователь'}
          </div>
          {user?.email && (
            <div
              style={{
                opacity: 0.8,
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                marginTop: 4
              }}
            >
              {user.email}
            </div>
          )}
          {(profileData.clothingSize || profileData.height || profileData.shoeSize) && (
            <div
              style={{
                opacity: 0.7,
                marginTop: 8,
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
              }}
            >
              {profileData.clothingSize && `Размер: ${profileData.clothingSize}`}
              {profileData.height && ` · Рост: ${profileData.height} см`}
              {profileData.shoeSize && ` · Обувь: ${profileData.shoeSize}`}
            </div>
          )}
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {profileData.styles.map((tag) => (
              <span
                key={tag}
                style={{
                  padding: '6px 12px',
                  border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                  borderRadius: 999,
                  fontSize: 13,
                  color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexDirection: 'column' }}>
          <Button onClick={onEditClick}>
            {loading ? 'Сохранение...' : 'Редактировать'}
          </Button>
          {justSaved && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                background: isDark ? 'rgba(76, 175, 80, 0.2)' : 'rgba(76, 175, 80, 0.1)',
                color: isDark ? '#81C784' : '#4CAF50',
                fontSize: 12,
                fontWeight: 600,
                textAlign: 'center',
                border: `1px solid ${isDark ? 'rgba(76, 175, 80, 0.3)' : 'rgba(76, 175, 80, 0.2)'}`
              }}
            >
              ✓ Сохранено
            </div>
          )}
          <Button
            variant="ghost"
            onClick={onLogout}
            style={{ color: isDark ? '#ff6b6b' : '#d63031' }}
          >
            Выйти
          </Button>
        </div>
      </div>
    </Card>
  )
}
