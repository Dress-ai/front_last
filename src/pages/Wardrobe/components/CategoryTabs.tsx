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

  const tabs: Array<{ id: 'clothing' | 'accessories'; icon: string; label: string; count: number }> = [
    { id: 'clothing', icon: '👕', label: 'Одежда', count: clothingCount },
    { id: 'accessories', icon: '👜', label: 'Аксессуары', count: accessoryCount },
  ]

  return (
    <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0 8px' }}>
      <div
        style={{
          display: 'inline-flex',
          padding: 5,
          borderRadius: 16,
          background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.85)',
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(121,69,255,0.16)'}`,
          boxShadow: isDark ? 'none' : '0 4px 14px rgba(78,59,123,0.06)',
          gap: 6,
        }}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              style={{
                padding: '9px 20px',
                borderRadius: 12,
                border: 'none',
                cursor: 'pointer',
                fontSize: 14.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: active
                  ? 'linear-gradient(135deg, #7945ff 0%, #9333ea 100%)'
                  : 'transparent',
                color: active
                  ? '#ffffff'
                  : isDark
                    ? 'rgba(255,255,255,0.75)'
                    : '#4b4566',
                boxShadow: active ? '0 6px 16px rgba(121,69,255,0.28)' : 'none',
                transition: 'all 0.18s ease',
              }}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 800,
                  background: active
                    ? 'rgba(255,255,255,0.22)'
                    : isDark
                      ? 'rgba(255,255,255,0.1)'
                      : 'rgba(121,69,255,0.1)',
                  color: active ? '#fff' : isDark ? '#e2e8f0' : '#7945ff',
                }}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
