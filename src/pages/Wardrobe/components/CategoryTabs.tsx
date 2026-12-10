import type { WardrobeItem } from '../../../types/wardrobe'

interface CategoryTabsProps {
  activeTab: 'clothing' | 'accessories'
  allItems: WardrobeItem[]
  isDark: boolean
  onTabChange: (tab: 'clothing' | 'accessories') => void
}

export default function CategoryTabs({
  activeTab,
  allItems,
  isDark,
  onTabChange
}: CategoryTabsProps) {
  const isAccessory = (item: any) => {
    if (item.item_type) {
      return item.item_type === 'accessory'
    }
    const categoryName = (item.category_name || '').toLowerCase()
    return (
      categoryName.includes('аксессуар') ||
      categoryName.includes('сумка') ||
      categoryName.includes('рюкзак') ||
      categoryName.includes('шапка') ||
      categoryName.includes('шарф') ||
      categoryName.includes('очки') ||
      categoryName.includes('ремень') ||
      categoryName.includes('часы')
    )
  }

  const clothingCount = allItems.filter((i) => !isAccessory(i)).length
  const accessoryCount = allItems.filter((i) => isAccessory(i)).length

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        gap: 12,
        marginTop: 16,
        marginBottom: 16,
        borderBottom: `2px solid ${isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.2)'}`,
        paddingBottom: 8
      }}
    >
      <button
        onClick={() => onTabChange('clothing')}
        style={{
          padding: '10px 20px',
          fontSize: 16,
          fontWeight: 600,
          border: 'none',
          background: 'transparent',
          color:
            activeTab === 'clothing'
              ? isDark
                ? '#fff'
                : 'var(--color-accent)'
              : isDark
                ? 'rgba(255,255,255,0.6)'
                : 'var(--color-text-muted)',
          cursor: 'pointer',
          position: 'relative',
          borderBottom: activeTab === 'clothing' ? '3px solid var(--color-accent)' : 'none',
          marginBottom: '-10px'
        }}
      >
        👕 Одежда ({clothingCount})
      </button>

      <button
        onClick={() => onTabChange('accessories')}
        style={{
          padding: '10px 20px',
          fontSize: 16,
          fontWeight: 600,
          border: 'none',
          background: 'transparent',
          color:
            activeTab === 'accessories'
              ? isDark
                ? '#fff'
                : 'var(--color-accent)'
              : isDark
                ? 'rgba(255,255,255,0.6)'
                : 'var(--color-text-muted)',
          cursor: 'pointer',
          position: 'relative',
          borderBottom: activeTab === 'accessories' ? '3px solid var(--color-accent)' : 'none',
          marginBottom: '-10px'
        }}
      >
        👜 Аксессуары ({accessoryCount})
      </button>
    </div>
  )
}
