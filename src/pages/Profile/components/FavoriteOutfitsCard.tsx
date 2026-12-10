import Card from '../../../components/ui/Card'
import Grid from '../../../components/ui/Grid'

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
  return (
    <Card>
      <div style={{ padding: 20 }}>
        <h2
          style={{
            margin: 0,
            marginBottom: 16,
            fontSize: 20,
            fontWeight: 700,
            color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
          }}
        >
          Избранные образы
        </h2>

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
          <Grid cols={4} gap={16}>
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
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 4,
                      padding: 8,
                      background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                      borderRadius: 12
                    }}
                  >
                    {outfit.outfit.map((outfitItem: any, index: number) => {
                      const item = outfitItem
                      return (
                        <div
                          key={item.id || item.item_id || index}
                          style={{
                            aspectRatio: '1',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)',
                            borderRadius: 6,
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
                                objectFit: 'cover'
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
          </Grid>
        ) : (
          <div
            style={{
              padding: 40,
              textAlign: 'center',
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
              opacity: 0.7
            }}
          >
            Пока нет избранных образов. Создайте образы на странице "Создать образ" и добавьте их в
            избранные.
          </div>
        )}
      </div>
    </Card>
  )
}
