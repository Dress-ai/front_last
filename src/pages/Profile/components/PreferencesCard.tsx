import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import type { UserData } from '../../../types/profile'

interface PreferencesCardProps {
  profileData: UserData
  isDark: boolean
  onEditClick: () => void
}

export default function PreferencesCard({
  profileData,
  isDark,
  onEditClick
}: PreferencesCardProps) {
  return (
    <Card>
      <div style={{ padding: 20 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 700,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            🎯 Предпочтения стиля
          </h2>
          <Button variant="ghost" size="md" onClick={onEditClick} style={{ fontSize: 12.5 }}>
            ✎ Изменить
          </Button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Стили */}
          {profileData.styles && profileData.styles.length > 0 && (
            <div>
              <div
                style={{
                  fontWeight: 700,
                  marginBottom: 8,
                  color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
                }}
              >
                Любимые стили
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {profileData.styles.map((style) => (
                  <span
                    key={style}
                    style={{
                      padding: '8px 14px',
                      border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                      borderRadius: 999,
                      background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)',
                      color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                      fontSize: 14
                    }}
                  >
                    {style}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Регион и религия */}
          {(profileData.region || profileData.religion) && (
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
              {profileData.region && (
                <div>
                  <span style={{ opacity: 0.7, fontSize: 13, marginRight: 6 }}>Регион:</span>
                  <strong>{profileData.region}</strong>
                </div>
              )}
              {profileData.religion && (
                <div>
                  <span style={{ opacity: 0.7, fontSize: 13, marginRight: 6 }}>
                    Религиозная принадлежность:
                  </span>
                  <strong>{profileData.religion}</strong>
                </div>
              )}
            </div>
          )}

          {(!profileData.styles || profileData.styles.length === 0) &&
            !profileData.region &&
            !profileData.religion && (
              <div
                style={{
                  padding: '18px 14px',
                  textAlign: 'center',
                  borderRadius: 12,
                  background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(200, 122, 134,0.04)',
                  border: `1px dashed ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(200, 122, 134,0.22)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 12.5, opacity: 0.78 }}>
                  Укажите любимые стили, чтобы AI точнее попадал в ваш вкус
                </div>
                <Button variant="ghost" onClick={onEditClick} style={{ fontSize: 12.5 }}>
                  + Выбрать стили
                </Button>
              </div>
            )}
        </div>
      </div>
    </Card>
  )
}
