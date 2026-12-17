import { useEffect, useState } from 'react'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'

interface EditPreferencesModalProps {
  open: boolean
  currentStyles: string[]
  isDark: boolean
  loading: boolean
  onClose: () => void
  onSave: (selectedStyles: string[]) => Promise<void>
}

const AVAILABLE_STYLES = [
  'Casual',
  'Smart Casual',
  'Streetwear',
  'Classic',
  'Sport',
  'Minimal',
  'Business',
  'Evening',
  'Vintage',
  'Boho',
  'Grunge',
  'Romantic'
]

export default function EditPreferencesModal({
  open,
  currentStyles,
  isDark,
  loading,
  onClose,
  onSave
}: EditPreferencesModalProps) {
  const [styles, setStyles] = useState<string[]>([...currentStyles])

  useEffect(() => {
    if (open) {
      setStyles([...currentStyles])
    }
  }, [open, currentStyles])

  if (!open) return null

  const toggleStyle = (style: string) => {
    if (styles.includes(style)) {
      setStyles(styles.filter((s) => s !== style))
    } else {
      setStyles([...styles, style])
    }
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
        zIndex: 1001,
        padding: 20
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <Card
        style={{
          maxWidth: 550,
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          position: 'relative',
          padding: 24
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 20
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 700,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            Любимые стили
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: 24,
              cursor: 'pointer',
              color: 'inherit',
              padding: 4,
              lineHeight: 1
            }}
          >
            ×
          </button>
        </div>

        <p
          style={{
            margin: '0 0 16px 0',
            fontSize: 14,
            opacity: 0.7,
            color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
          }}
        >
          Выберите стили, которые вы предпочитаете в повседневных и праздничных образах:
        </p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
          {AVAILABLE_STYLES.map((style) => {
            const isSelected = styles.includes(style)
            return (
              <button
                key={style}
                type="button"
                onClick={() => toggleStyle(style)}
                style={{
                  padding: '8px 16px',
                  borderRadius: 999,
                  border: isSelected
                    ? '2px solid var(--color-accent)'
                    : `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                  background: isSelected
                    ? 'var(--color-accent)'
                    : isDark
                      ? 'rgba(93,93,114,0.2)'
                      : 'rgba(200,179,253,0.1)',
                  color: isSelected ? '#fff' : 'inherit',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                  transition: 'all 0.15s ease'
                }}
              >
                {style}
              </button>
            )
          })}
        </div>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={() => onSave(styles)} disabled={loading}>
            {loading ? 'Сохранение...' : 'Сохранить'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
