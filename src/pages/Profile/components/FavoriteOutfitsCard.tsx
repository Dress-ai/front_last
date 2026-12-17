import { useNavigate } from 'react-router-dom'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'

interface FavoriteOutfitsCardProps {
  favoriteOutfits: any[]
  loading: boolean
  isDark: boolean
  onSelectOutfit: (outfit: any) => void
}

export default function FavoriteOutfitsCard({
  favoriteOutfits,
  loading,
  isDark,
  onSelectOutfit
}: FavoriteOutfitsCardProps) {
  const navigate = useNavigate()
  return (
    <Card>
      <div style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 700,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            ⭐ Избранные образы {favoriteOutfits.length > 0 ? `(${favoriteOutfits.length})` : ''}
          </h2>
          <Button variant="ghost" onClick={() => navigate('/create')} style={{ fontSize: 12 }}>
            + Новый образ
          </Button>
        </div>

        {loading ? (
          <div
            style={{
              padding: 40,
              textAlign: 'center',
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
              opacity: 0.7
            }}
          >
            Загрузка избранных образов...
          </div>
        ) : favoriteOutfits.length > 0 ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
              gap: 14,
            }}
          >
            {favoriteOutfits.map((outfit) => (
              <Card
                key={outfit.id}
                style={{
                  cursor: 'pointer',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = isDark
                    ? '0 15px 40px rgba(93,93,114,0.4)'
                    : '0 15px 40px rgba(78,59,123,0.2)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = isDark
                    ? '0 10px 30px rgba(93,93,114,0.3)'
                    : 'var(--shadow-sm)'
                }}
                onClick={() => onSelectOutfit(outfit)}
              >
                {outfit.outfit && outfit.outfit.length > 0 ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        outfit.outfit.length === 4 || outfit.outfit.length === 2
                          ? 'repeat(2, 1fr)'
                          : 'repeat(3, 1fr)',
                      gap: 5,
                      padding: 10,
                      background: isDark ? 'rgba(68,69,89,0.14)' : 'rgba(200,179,253,0.12)',
                      borderRadius: 12
                    }}
                  >
                    {outfit.outfit.slice(0, 6).map((outfitItem: any, index: number) => {
                      const item = outfitItem
                      return (
                        <div
                          key={item.id || item.item_id || index}
                          style={{
                            aspectRatio: '1',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                            borderRadius: 8,
                            overflow: 'hidden'
                          }}
                        >
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name || 'Вещь'}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'contain'
                              }}
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                              }}
                            />
                          ) : (
                            <div style={{ fontSize: 16, opacity: 0.5 }}>👕</div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : outfit.image ? (
                  <div
                    style={{
                      height: 180,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                      borderRadius: 12,
                      overflow: 'hidden'
                    }}
                  >
                    <img
                      src={outfit.image}
                      alt={outfit.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover'
                      }}
                    />
                  </div>
                ) : (
                  <div
                    style={{
                      height: 180,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                      borderRadius: 12
                    }}
                  >
                    <div
                      style={{
                        textAlign: 'center',
                        color: isDark ? 'var(--color-text)' : 'var(--color-text)'
                      }}
                    >
                      <div style={{ fontSize: 48, marginBottom: 8 }}>👔</div>
                      <div style={{ fontSize: 14, opacity: 0.7 }}>Образ</div>
                    </div>
                  </div>
                )}
                <div style={{ padding: 12 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 14,
                      color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                      marginBottom: 4,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {outfit.name}
                  </div>
                  {outfit.occasion && (
                    <div
                      style={{
                        fontSize: 11,
                        opacity: 0.6,
                        color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
                      }}
                    >
                      {outfit.occasion}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div
            style={{
              padding: '28px 18px',
              textAlign: 'center',
              borderRadius: 14,
              background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(121,69,255,0.04)',
              border: `1px dashed ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(121,69,255,0.22)'}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 32 }}>✨</div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Пока нет избранных образов</div>
            <div style={{ fontSize: 12, opacity: 0.7, maxWidth: 320 }}>
              Соберите образ с AI-стилистом и нажмите «⭐ В избранное», чтобы сохранить лучшие луки здесь
            </div>
            <Button
              onClick={() => navigate('/create')}
              style={{
                background: 'linear-gradient(135deg, #7945ff 0%, #a855f7 100%)',
                color: '#fff',
                fontSize: 13,
                fontWeight: 700,
                marginTop: 4,
              }}
            >
              ✨ Собрать первый образ
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}
