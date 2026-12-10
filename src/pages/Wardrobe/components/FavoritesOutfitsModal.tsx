import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import Grid from '../../../components/ui/Grid'

interface FavoritesOutfitsModalProps {
  open: boolean
  isDark: boolean
  favoriteOutfits: any[]
  favoriteOutfitsLoading: boolean
  onClose: () => void
  onRemoveFavorite: (outfitId: string) => void
}

export default function FavoritesOutfitsModal({
  open,
  isDark,
  favoriteOutfits,
  favoriteOutfitsLoading,
  onClose,
  onRemoveFavorite
}: FavoritesOutfitsModalProps) {
  if (!open) return null

  const getCategoryIcon = (cat: string) => {
    const catLower = (cat || '').toLowerCase()
    if (catLower.includes('верхняя') || catLower.includes('верхняя_одежда')) return '🧥'
    if (
      catLower.includes('верх') ||
      catLower.includes('футболка') ||
      catLower.includes('рубашка') ||
      catLower.includes('блузка')
    )
      return '👕'
    if (
      catLower.includes('низ') ||
      catLower.includes('джинсы') ||
      catLower.includes('брюки') ||
      catLower.includes('юбка')
    )
      return '👖'
    if (
      catLower.includes('обувь') ||
      catLower.includes('кроссовки') ||
      catLower.includes('туфли') ||
      catLower.includes('ботинки')
    )
      return '👟'
    return '👕'
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 20
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <Card
        className="wardrobe-modal-content"
        style={{
          maxWidth: 900,
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          position: 'relative',
          background: isDark ? '#E8E8E8' : '#fff',
          borderRadius: 16
        }}
      >
        <div style={{ padding: 24 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 24
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: 24,
                fontWeight: 700,
                color: isDark ? '#444559' : '#4E3B7B'
              }}
            >
              Избранные образы
            </h2>
            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                fontSize: 24,
                cursor: 'pointer',
                color: isDark ? '#444559' : '#4E3B7B',
                padding: '4px 8px',
                lineHeight: 1
              }}
            >
              ×
            </button>
          </div>

          {favoriteOutfitsLoading ? (
            <div
              style={{
                padding: 40,
                textAlign: 'center',
                color: isDark ? '#444559' : '#4E3B7B',
                opacity: 0.7
              }}
            >
              Загрузка избранных образов...
            </div>
          ) : favoriteOutfits.length > 0 ? (
            <Grid cols={3} gap={16}>
              {favoriteOutfits.map((outfit) => (
                <Card key={outfit.id}>
                  {outfit.outfit && outfit.outfit.length > 0 ? (
                    <div
                      className="wardrobe-items-grid"
                      style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${outfit.outfit.length}, 1fr)`,
                        gap: 8,
                        padding: 12,
                        background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                        borderRadius: 12,
                        marginBottom: 12,
                        maxWidth: '100%'
                      }}
                    >
                      {outfit.outfit.map((outfitItem: any, index: number) => {
                        const item = outfitItem
                        const rawCategory =
                          item.category_name ||
                          outfitItem.category ||
                          outfitItem.features?.garment_type ||
                          'Вещь'
                        const categoryIcon = getCategoryIcon(rawCategory)

                        return (
                          <div
                            key={item.id || item.item_id || index}
                            style={{
                              aspectRatio: '1',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: isDark
                                ? 'rgba(93,93,114,0.2)'
                                : 'rgba(200,179,253,0.2)',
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
                                  objectFit: 'cover'
                                }}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none'
                                }}
                              />
                            ) : (
                              <div style={{ fontSize: 24, opacity: 0.5 }}>{categoryIcon}</div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  ) : outfit.image ? (
                    <div
                      style={{
                        height: 200,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                        borderRadius: 12,
                        marginBottom: 12,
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
                        height: 200,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                        borderRadius: 12,
                        marginBottom: 12
                      }}
                    >
                      <div
                        style={{
                          textAlign: 'center',
                          color: isDark ? 'var(--color-text)' : 'var(--color-text)'
                        }}
                      >
                        <div style={{ fontSize: 64, marginBottom: 8 }}>👔</div>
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
                        marginBottom: 4
                      }}
                    >
                      {outfit.name}
                    </div>
                    {outfit.occasion && (
                      <div
                        style={{
                          fontSize: 11,
                          opacity: 0.6,
                          color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                          marginBottom: 8
                        }}
                      >
                        {outfit.occasion}
                      </div>
                    )}
                    <Button
                      variant="ghost"
                      onClick={() => onRemoveFavorite(outfit.id)}
                      style={{
                        fontSize: 12,
                        padding: '6px 12px',
                        width: '100%'
                      }}
                    >
                      Удалить из избранного
                    </Button>
                  </div>
                </Card>
              ))}
            </Grid>
          ) : (
            <div
              style={{
                padding: 60,
                textAlign: 'center',
                borderRadius: 12,
                background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.2)'}`
              }}
            >
              <div style={{ fontSize: 64, marginBottom: 16 }}>⭐</div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 16,
                  color: isDark ? '#444559' : '#4E3B7B',
                  marginBottom: 8
                }}
              >
                Пока нет избранных образов
              </div>
              <div
                style={{
                  fontSize: 14,
                  color: isDark ? '#444559' : '#4E3B7B',
                  opacity: 0.7
                }}
              >
                Создайте образы на странице "Создать образ" и добавьте их в избранные
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
