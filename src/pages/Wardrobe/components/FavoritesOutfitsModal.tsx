import { useMemo } from 'react'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import Grid from '../../../components/ui/Grid'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'
import type { WardrobeItem } from '../../../types/wardrobe'

interface FavoritesOutfitsModalProps {
  open: boolean
  isDark: boolean
  favoriteOutfits: any[]
  favoriteOutfitsLoading: boolean
  wardrobeItems?: WardrobeItem[]
  onClose: () => void
  onRemoveFavorite: (outfitId: string) => void
}

export default function FavoritesOutfitsModal({
  open,
  isDark,
  favoriteOutfits,
  favoriteOutfitsLoading,
  wardrobeItems = [],
  onClose,
  onRemoveFavorite
}: FavoritesOutfitsModalProps) {
  const wardrobeMap = useMemo(() => {
    const map = new Map<string, WardrobeItem>()
    for (const w of wardrobeItems) {
      if (w?.id) map.set(String(w.id), w)
    }
    return map
  }, [wardrobeItems])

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

  const resolveOutfitItems = (outfit: any) => {
    const rawList: any[] =
      (Array.isArray(outfit.outfit) && outfit.outfit.length > 0 && outfit.outfit) ||
      (Array.isArray(outfit.items) && outfit.items.length > 0 && outfit.items) ||
      []

    return rawList.map((entry: any) => {
      const refId = String(entry?.wardrobe_item_id || entry?.item_id || entry?.id || '')
      const matched = refId ? wardrobeMap.get(refId) : undefined
      const rawImg = entry?.image_url || entry?.image || matched?.image || ''
      return {
        id: refId || entry?.id,
        name: entry?.name || matched?.name || 'Вещь',
        category:
          entry?.category_name ||
          entry?.category ||
          entry?.features?.garment_type ||
          matched?.category_name ||
          'Вещь',
        image: rawImg ? normalizeMediaUrl(rawImg) : ''
      }
    })
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(29, 26, 28, 0.52)',
        backdropFilter: 'blur(4px)',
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
          background: isDark ? 'var(--color-surface)' : '#fff',
          borderRadius: 20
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
                fontSize: 22,
                fontWeight: 700,
                color: isDark ? 'var(--color-text)' : '#1D1A1C'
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
                color: isDark ? 'var(--color-text)' : '#1D1A1C',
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
                color: isDark ? 'var(--color-text)' : '#6E6367'
              }}
            >
              Загрузка избранных образов...
            </div>
          ) : favoriteOutfits.length > 0 ? (
            <Grid cols={3} gap={16}>
              {favoriteOutfits.map((outfit) => {
                const resolvedItems = resolveOutfitItems(outfit)
                const outfitImg = outfit.image ? normalizeMediaUrl(outfit.image) : ''

                return (
                  <Card key={outfit.id}>
                    {outfitImg ? (
                      <div
                        style={{
                          height: 210,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: isDark ? 'var(--color-tile)' : '#FAF6F7',
                          borderRadius: 12,
                          marginBottom: 12,
                          overflow: 'hidden'
                        }}
                      >
                        <img
                          src={outfitImg}
                          alt={outfit.name}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      </div>
                    ) : resolvedItems.length > 0 ? (
                      <div
                        className="wardrobe-items-grid"
                        style={{
                          display: 'grid',
                          gridTemplateColumns: resolvedItems.length === 1 ? '1fr' : 'repeat(2, 1fr)',
                          gap: 8,
                          padding: 10,
                          minHeight: 210,
                          background: isDark ? 'var(--color-tile)' : '#FAF6F7',
                          borderRadius: 12,
                          marginBottom: 12,
                          maxWidth: '100%',
                          alignContent: 'center'
                        }}
                      >
                        {resolvedItems.slice(0, 4).map((item, index) => (
                          <div
                            key={item.id || index}
                            style={{
                              aspectRatio: '1',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                              border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(200,122,134,0.16)'}`,
                              borderRadius: 10,
                              overflow: 'hidden',
                              padding: 4
                            }}
                          >
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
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
                              <div style={{ fontSize: 24, opacity: 0.55 }}>
                                {getCategoryIcon(item.category)}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        style={{
                          height: 210,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: isDark ? 'var(--color-tile)' : '#FAF6F7',
                          borderRadius: 12,
                          marginBottom: 12
                        }}
                      >
                        <div style={{ textAlign: 'center', color: 'var(--color-text)' }}>
                          <div style={{ fontSize: 48, marginBottom: 8 }}>👔</div>
                          <div style={{ fontSize: 13, opacity: 0.65 }}>Образ</div>
                        </div>
                      </div>
                    )}
                    <div style={{ padding: 12 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: isDark ? 'var(--color-text-on-surface)' : '#1D1A1C',
                          marginBottom: 4
                        }}
                      >
                        {outfit.name}
                      </div>
                      {outfit.occasion && (
                        <div
                          style={{
                            fontSize: 11,
                            opacity: 0.65,
                            color: isDark ? 'var(--color-text-on-surface)' : '#6E6367',
                            marginBottom: 10
                          }}
                        >
                          {outfit.occasion}
                          {resolvedItems.length > 0 ? ` · ${resolvedItems.length} вещ.` : ''}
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
                )
              })}
            </Grid>
          ) : (
            <div
              style={{
                padding: 60,
                textAlign: 'center',
                borderRadius: 12,
                background: isDark ? 'var(--color-tile)' : '#FAF6F7',
                border: '1px solid rgba(200,122,134,0.2)'
              }}
            >
              <div style={{ fontSize: 56, marginBottom: 16 }}>⭐</div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 16,
                  color: isDark ? 'var(--color-text)' : '#1D1A1C',
                  marginBottom: 8
                }}
              >
                Пока нет избранных образов
              </div>
              <div
                style={{
                  fontSize: 14,
                  color: isDark ? 'var(--color-text)' : '#6E6367'
                }}
              >
                Создайте образы на странице «Создать образ» и добавьте их в избранные
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
