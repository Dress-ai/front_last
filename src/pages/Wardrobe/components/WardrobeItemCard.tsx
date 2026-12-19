import { useState } from 'react'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import type { WardrobeItem } from '../../../types/wardrobe'

interface WardrobeItemCardProps {
  item: WardrobeItem
  isDark: boolean
  loading: boolean
  onSelect: (item: WardrobeItem) => void
  onRemove: (id: string) => void
}

export default function WardrobeItemCard({
  item,
  isDark,
  loading,
  onSelect,
  onRemove
}: WardrobeItemCardProps) {
  const [showBack, setShowBack] = useState(false)
  const displayedImage = showBack && item.back_image ? item.back_image : item.image

  return (
    <Card
      style={{ cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s', minWidth: 0, overflow: 'hidden', width: '100%' }}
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
      onClick={() => onSelect(item)}
    >
      <div
        style={{
          height: 200,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.1)',
          borderRadius: 12,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {item.back_image && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setShowBack((v) => !v)
            }}
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              padding: '3px 9px',
              borderRadius: 999,
              border: '1px solid rgba(200,122,134,0.3)',
              background: showBack ? '#C87A86' : isDark ? 'rgba(30,33,48,0.86)' : 'rgba(255,255,255,0.92)',
              color: showBack ? '#FFFFFF' : isDark ? '#F8FAFC' : '#1D1A1C',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              zIndex: 2,
            }}
          >
            {showBack ? 'Спина' : 'Перед'}
          </button>
        )}
        {displayedImage ? (
          <img
            className="media"
            src={displayedImage}
            alt={item.name}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        ) : (
          <div style={{ textAlign: 'center', color: 'var(--color-text)', opacity: 0.7 }}>
            <div style={{ fontSize: 48 }}>👕</div>
            <div style={{ fontSize: 12 }}>Нет фото</div>
          </div>
        )}
      </div>
      <div
        style={{
          padding: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontWeight: 700,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {item.name}
          </div>
          <div
            style={{
              opacity: 0.7,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
              fontSize: 12
            }}
          >
            {item.category_name || 'Без категории'}
          </div>
        </div>
        <Button
          variant="ghost"
          onClick={(e) => {
            e.stopPropagation()
            onRemove(item.id)
          }}
          disabled={loading}
          style={{ padding: '4px 8px', fontSize: 12, flexShrink: 0 }}
        >
          Удалить
        </Button>
      </div>
    </Card>
  )
}
