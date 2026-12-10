import Card from '../../../components/ui/Card'
import Grid from '../../../components/ui/Grid'
import Button from '../../../components/ui/Button'
import type { WardrobeItem } from '../../../types/wardrobe'

interface WardrobeItemSelectorProps {
  wardrobeItems: WardrobeItem[]
  selectedItems: string[]
  isDark: boolean
  onToggleItem: (id: string) => void
  onClearSelection: () => void
}

export default function WardrobeItemSelector({
  wardrobeItems,
  selectedItems,
  isDark,
  onToggleItem,
  onClearSelection
}: WardrobeItemSelectorProps) {
  if (!wardrobeItems.length) return null

  return (
    <Card>
      <div style={{ padding: 24 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 700,
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
              }}
            >
              Собрать образ вокруг конкретных вещей
            </h3>
            <p
              style={{
                margin: '4px 0 0 0',
                fontSize: 13,
                opacity: 0.7,
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
              }}
            >
              Выберите одну или несколько вещей (например, любимые брюки или туфли), и ИИ подберет
              остальное:
            </p>
          </div>

          {selectedItems.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-accent)' }}>
                Выбрано: {selectedItems.length}
              </span>
              <Button variant="ghost" size="md" onClick={onClearSelection} style={{ fontSize: 12 }}>
                Очистить выбор
              </Button>
            </div>
          )}
        </div>

        <Grid cols={6} gap={12}>
          {wardrobeItems.map((item) => {
            const isSelected = selectedItems.includes(item.id)
            return (
              <div
                key={item.id}
                onClick={() => onToggleItem(item.id)}
                style={{
                  cursor: 'pointer',
                  position: 'relative',
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: isSelected
                    ? '3px solid var(--color-accent)'
                    : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                  background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.1)',
                  aspectRatio: '1',
                  transition: 'all 0.15s ease',
                  transform: isSelected ? 'scale(0.97)' : 'scale(1)'
                }}
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    style={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 8,
                      textAlign: 'center'
                    }}
                  >
                    <div style={{ fontSize: 24, marginBottom: 4 }}>👕</div>
                    <div style={{ fontSize: 11, fontWeight: 600 }}>{item.name}</div>
                  </div>
                )}

                {/* Selected check badge */}
                {isSelected && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      background: 'var(--color-accent)',
                      color: '#fff',
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
                    }}
                  >
                    ✓
                  </div>
                )}
              </div>
            )
          })}
        </Grid>
      </div>
    </Card>
  )
}
