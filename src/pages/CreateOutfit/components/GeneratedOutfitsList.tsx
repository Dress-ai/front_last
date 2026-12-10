import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import type { GeneratedOutfit } from '../../../types/outfit'
import OutfitFlatLayCanvas, { extractColorPalette } from './OutfitFlatLayCanvas'

interface GeneratedOutfitsListProps {
  outfits: GeneratedOutfit[]
  loading: boolean
  isDark: boolean
  onSelectOutfit: (index: number) => void
  onGenerateMore: () => void
}

export default function GeneratedOutfitsList({
  outfits,
  loading,
  isDark,
  onSelectOutfit,
  onGenerateMore
}: GeneratedOutfitsListProps) {
  return (
    <Card
      style={
        isDark
          ? {
              background:
                'linear-gradient(180deg, rgba(121,69,255,0.24) 0%, rgba(58,65,82,0.98) 100%)'
            }
          : undefined
      }
    >
      <div style={{ padding: 18 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12
          }}
        >
          <b style={{ fontSize: 17, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
            ✨ Лукбук от AI-стилиста
          </b>
          {outfits.length > 0 && outfits.length < 18 && (
            <Button
              size="md"
              variant="ghost"
              onClick={onGenerateMore}
              disabled={loading}
              style={{ fontSize: 12, padding: '6px 12px' }}
            >
              {loading ? 'Генерация...' : '➕ Сгенерировать еще'}
            </Button>
          )}
        </div>

        {outfits.length > 0 ? (
          <div
            style={{
              color: isDark ? 'rgba(230,228,245,0.9)' : '#5C4A7A',
              marginBottom: 18,
              fontSize: 13
            }}
          >
            Собрано {outfits.length} образов — нажмите на любой лук, чтобы рассмотреть детали, сохранить или скачать постер.
          </div>
        ) : (
          <div
            style={{
              color: isDark ? 'rgba(230,228,245,0.9)' : '#5C4A7A',
              margin: '24px 0',
              textAlign: 'center',
              fontSize: 14
            }}
          >
            Здесь появятся подобранные образы в формате Flat-Lay после запуска генерации.
          </div>
        )}

        {outfits.length > 0 && (
          <div
            className="outfits-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
              gap: 18
            }}
          >
            {outfits.map((outfit, idx) => {
              const score = outfit.confidence ? Math.round(outfit.confidence * 100) : null
              const scoreBg =
                score === null
                  ? 'rgba(121,69,255,0.12)'
                  : score >= 75
                  ? 'rgba(16, 185, 129, 0.16)'
                  : score >= 55
                  ? 'rgba(245, 158, 11, 0.16)'
                  : 'rgba(121, 69, 255, 0.14)'
              const scoreText =
                score === null
                  ? '#7945ff'
                  : score >= 75
                  ? isDark ? '#34d399' : '#059669'
                  : score >= 55
                  ? isDark ? '#fbbf24' : '#b45309'
                  : isDark ? '#c4b5fd' : '#6d28d9'

              const palette = extractColorPalette(outfit.outfit || [])

              return (
                <div
                  key={idx}
                  onClick={() => onSelectOutfit(idx)}
                  style={{
                    padding: 12,
                    borderRadius: 18,
                    background: isDark ? 'rgba(255,255,255,0.04)' : '#ffffff',
                    cursor: 'pointer',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(121,69,255,0.12)'}`,
                    boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.28)' : '0 8px 22px rgba(78,59,123,0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)'
                    e.currentTarget.style.boxShadow = isDark
                      ? '0 14px 32px rgba(0,0,0,0.45)'
                      : '0 14px 28px rgba(121,69,255,0.18)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = isDark
                      ? '0 8px 24px rgba(0,0,0,0.28)'
                      : '0 8px 22px rgba(78,59,123,0.08)'
                  }}
                >
                  {/* Editorial Flat-Lay Canvas */}
                  <div style={{ position: 'relative' }}>
                    <OutfitFlatLayCanvas items={outfit.outfit || []} isDark={isDark} compact />
                    {score !== null && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          zIndex: 10,
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: scoreBg,
                          backdropFilter: 'blur(6px)',
                          color: scoreText,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {score}% гармония
                      </span>
                    )}
                  </div>

                  {/* Title + Palette */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        color: isDark ? '#fff' : '#1f1635',
                      }}
                    >
                      {outfit.name && outfit.name !== 'Образ' ? outfit.name : `Образ #${idx + 1}`}
                    </div>
                    {palette.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        {palette.slice(0, 4).map((c) => (
                          <span
                            key={c.hex}
                            title={c.label}
                            style={{
                              width: 12,
                              height: 12,
                              borderRadius: '50%',
                              background: c.hex,
                              border: `1px solid ${isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.18)'}`,
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Short stylist commentary */}
                  {outfit.description && (
                    <div
                      style={{
                        fontSize: 12,
                        lineHeight: 1.4,
                        opacity: 0.78,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {outfit.description}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Card>
  )
}
