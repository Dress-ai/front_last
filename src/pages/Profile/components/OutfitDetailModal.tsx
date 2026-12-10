import Button from '../../../components/ui/Button'

interface OutfitDetailModalProps {
  selectedOutfit: any
  isDark: boolean
  onClose: () => void
  onRemoveFavorite: (outfitId: string) => void
}

export default function OutfitDetailModal({
  selectedOutfit,
  isDark,
  onClose,
  onRemoveFavorite
}: OutfitDetailModalProps) {
  if (!selectedOutfit) return null

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#4caf50'
    if (score >= 60) return '#ff9800'
    return '#f44336'
  }

  const score =
    selectedOutfit.confidence !== undefined
      ? selectedOutfit.confidence * 100
      : selectedOutfit.compatibility_score !== undefined
        ? selectedOutfit.compatibility_score * 100
        : 75

  const scoreColor = getScoreColor(score)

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
        zIndex: 1001,
        padding: 20
      }}
      onClick={onClose}
    >
      <div
        className="outfit-details-modal"
        style={{
          background: isDark ? 'var(--color-surface)' : 'var(--color-surface)',
          borderRadius: 16,
          padding: 24,
          maxWidth: 600,
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          position: 'relative'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            background: 'transparent',
            border: 'none',
            fontSize: 24,
            cursor: 'pointer',
            color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
            padding: 8,
            lineHeight: 1
          }}
        >
          ✕
        </button>

        <h2
          style={{
            margin: 0,
            marginBottom: 8,
            fontSize: 24,
            fontWeight: 700,
            color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
          }}
        >
          {selectedOutfit.name}
        </h2>

        {selectedOutfit.description && (
          <p
            style={{
              margin: 0,
              marginBottom: 20,
              color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(78,59,123,0.7)',
              fontSize: 14
            }}
          >
            {selectedOutfit.description}
          </p>
        )}

        {/* Сетка вещей */}
        {selectedOutfit.outfit && selectedOutfit.outfit.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <h3
              style={{
                fontSize: 16,
                fontWeight: 600,
                marginBottom: 12,
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
              }}
            >
              Предметы образа
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                gap: 12
              }}
            >
              {selectedOutfit.outfit.map((item: any, idx: number) => (
                <div
                  key={item.id || item.item_id || idx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      aspectRatio: '1',
                      background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)',
                      borderRadius: 8,
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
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
                      />
                    ) : (
                      <div style={{ fontSize: 24, opacity: 0.5 }}>👕</div>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: 12,
                      textAlign: 'center',
                      color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
                    }}
                  >
                    {item.name || 'Вещь'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Анализ совместимости */}
        <div
          style={{
            marginBottom: 20,
            padding: 16,
            borderRadius: 12,
            background: isDark ? 'rgba(93,93,114,0.1)' : 'rgba(200,179,253,0.1)',
            border: `1px solid ${isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.3)'}`
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 8
            }}
          >
            <span
              style={{
                fontSize: 14,
                fontWeight: 600,
                color: isDark ? 'rgba(255,255,255,0.8)' : 'rgba(78,59,123,0.8)'
              }}
            >
              Общая совместимость
            </span>
            <span style={{ fontSize: 20, fontWeight: 700, color: scoreColor }}>
              {score.toFixed(1)}%
            </span>
          </div>
          <div
            style={{
              width: '100%',
              height: 8,
              borderRadius: 4,
              background: isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.2)',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                width: `${score}%`,
                height: '100%',
                background: scoreColor,
                borderRadius: 4
              }}
            />
          </div>
        </div>

        {selectedOutfit.occasion && (
          <div
            style={{
              marginBottom: 20,
              fontSize: 14,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            <strong>Повод:</strong> {selectedOutfit.occasion}
          </div>
        )}

        <Button
          variant="ghost"
          onClick={() => onRemoveFavorite(selectedOutfit.id)}
          style={{ width: '100%', marginTop: 16 }}
        >
          Удалить из избранного
        </Button>
      </div>
    </div>
  )
}
