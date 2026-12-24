import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Grid from '../../components/ui/Grid'
import Button from '../../components/ui/Button'
import SectionHeader from '../../components/ui/SectionHeader'
import Snackbar from '../../components/ui/Snackbar'
import MarketplaceRecommendations from '../../components/MarketplaceRecommendations'
import WardrobeAnalyticsPanel from './components/WardrobeAnalyticsPanel'
import PurchaseCheckModal from './components/PurchaseCheckModal'
import { useWishlist } from '../../hooks/useWishlist'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useWardrobe } from './hooks/useWardrobe'
import AddWardrobeItemCard, { type ExtractedOutfitPayload } from './components/AddWardrobeItemCard'
import ExtractOutfitItemsModal from './components/ExtractOutfitItemsModal'
import CategoryTabs from './components/CategoryTabs'
import WardrobeItemCard from './components/WardrobeItemCard'
import WardrobeDetailModal from './components/WardrobeDetailModal'
import FavoritesOutfitsModal from './components/FavoritesOutfitsModal'
import ConfirmChangeModal from './components/ConfirmChangeModal'
import type { WardrobeItem } from '../../types/wardrobe'

export default function Wardrobe() {
  const { theme } = useTheme()
  const { user, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const isDark = theme === 'dark'
  const [showShoppingAdvisor, setShowShoppingAdvisor] = useState(false)
  const [showAnalytics, setShowAnalytics] = useState(false)
  const [showPurchaseCheck, setShowPurchaseCheck] = useState(false)
  const [extractedOutfit, setExtractedOutfit] = useState<ExtractedOutfitPayload | null>(null)
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all')
  const { wishlist } = useWishlist()
  const uploadCardRef = useRef<HTMLDivElement>(null)

  const {
    items,
    allItems,
    categories,
    files,
    setFiles,
    loading,
    activeTab,
    setActiveTab,
    loadingMore,
    hasMore,
    loadItems,
    loadAllItemsForCounters,
    loadMoreItems,
    selectedItem,
    setSelectedItem,
    detailedAnalysis,
    loadingAnalysis,
    isFavoritesModalOpen,
    setIsFavoritesModalOpen,
    favoriteOutfits,
    favoriteOutfitsLoading,
    confirmDialog,
    setConfirmDialog,
    snackbar,
    setSnackbar,
    addBulkItems,
    removeItem,
    updateItemField,
    syncUpdatedItem,
    retryAnalysis,
    loadFavoriteOutfits,
    removeFavoriteOutfit,
    onFilesSelected,
    onDrop
  } = useWardrobe({ userId: user?.id, isAuthenticated })

  // Redirect if unauthenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true })
    }
  }, [isAuthenticated, isLoading, navigate])

  // Intersection observer for infinite scroll
  useEffect(() => {
    if (!hasMore || loadingMore || loading) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMoreItems()
        }
      },
      { root: null, rootMargin: '200px', threshold: 0.1 }
    )

    const triggerElement = document.getElementById('load-more-trigger')
    if (triggerElement) observer.observe(triggerElement)

    return () => {
      if (triggerElement) observer.unobserve(triggerElement)
    }
  }, [hasMore, loadingMore, loading, loadMoreItems])

  // Load favorite outfits when modal opens
  useEffect(() => {
    if (isFavoritesModalOpen && isAuthenticated && user?.id) {
      loadFavoriteOutfits()
    }
  }, [isFavoritesModalOpen, isAuthenticated, user?.id, loadFavoriteOutfits])

  if (isLoading || !isAuthenticated) {
    return null
  }

  // Filter items by active tab (clothing / accessories)
  const tabItems = items.filter((item: WardrobeItem) => {
    if (item.item_type) {
      return activeTab === 'accessories'
        ? item.item_type === 'accessory'
        : item.item_type === 'clothing'
    }
    const categoryName = (item.category_name || '').toLowerCase()
    const isAcc =
      categoryName.includes('аксессуар') ||
      categoryName.includes('сумк') ||
      categoryName.includes('головн') ||
      categoryName.includes('украшен') ||
      categoryName.includes('рюкзак') ||
      categoryName.includes('шапк') ||
      categoryName.includes('шарф') ||
      categoryName.includes('очк') ||
      categoryName.includes('ремен') ||
      categoryName.includes('час')
    return activeTab === 'accessories' ? isAcc : !isAcc
  })

  // Variant A: build category filter chips ONLY for categories that have >= 1 item
  const populatedCategories = (() => {
    const counts = new Map<string, number>()
    for (const it of tabItems) {
      const catName = (it.category_name || '').trim()
      if (catName) {
        counts.set(catName, (counts.get(catName) || 0) + 1)
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  })()

  const activeCategoryFilter =
    selectedCategoryFilter === 'all' || populatedCategories.some((c) => c.name === selectedCategoryFilter)
      ? selectedCategoryFilter
      : 'all'

  const filteredItems =
    activeCategoryFilter === 'all'
      ? tabItems
      : tabItems.filter((item: WardrobeItem) => (item.category_name || '').trim() === activeCategoryFilter)

  return (
    <section
      style={{
        width: '100%',
        maxWidth: '100%',
        margin: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }}
    >
      {/* Header + 4 Bento Tool Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <SectionHeader
          title="Мой гардероб"
          subtitle="Добавляйте вещи, анализируйте палитру и проверяйте покупки на совместимость со шкафом."
        />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 12,
          }}
        >
          {[
            {
              id: 'analytics',
              icon: '📊',
              title: 'Статистика',
              hint: 'Палитра, сезоны и баланс',
              accent: '#C87A86',
              badgeBg: 'rgba(200, 122, 134, 0.12), rgba(217, 141, 153,0.14))',
              active: showAnalytics,
              badge: allItems.length > 0 ? `${allItems.length}` : undefined,
              onClick: () => {
                setShowAnalytics((v) => !v)
                if (!showAnalytics) setShowShoppingAdvisor(false)
              },
            },
            {
              id: 'purchase-check',
              icon: '🔎',
              title: 'Подойдёт ли к шкафу?',
              hint: 'Проверка вещи ДО покупки',
              accent: '#3b82f6',
              badgeBg: 'rgba(200, 122, 134, 0.12), rgba(200, 122, 134,0.14))',
              active: showPurchaseCheck,
              onClick: () => setShowPurchaseCheck(true),
            },
            {
              id: 'shopping',
              icon: '🛍',
              title: 'AI-Шопинг',
              hint: 'Что докупить + вишлист',
              accent: '#10b981',
              badgeBg: 'rgba(200, 122, 134, 0.12), rgba(52,211,153,0.14))',
              active: showShoppingAdvisor,
              badge: wishlist.length > 0 ? `${wishlist.length}` : undefined,
              onClick: () => {
                setShowShoppingAdvisor((v) => !v)
                if (!showShoppingAdvisor) setShowAnalytics(false)
              },
            },
            {
              id: 'favorites',
              icon: '⭐',
              title: 'Избранные образы',
              hint: 'Сохранённые готовые луки',
              accent: '#f59e0b',
              badgeBg: 'rgba(200, 122, 134, 0.12), rgba(251,191,36,0.14))',
              active: isFavoritesModalOpen,
              onClick: () => setIsFavoritesModalOpen(true),
            },
          ].map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={tool.onClick}
              style={{
                textAlign: 'left',
                padding: '14px 16px',
                borderRadius: 18,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                background: tool.active
                  ? isDark
                    ? `#2B1B20 100%)`
                    : `#C87A86`
                  : isDark
                    ? 'rgba(255,255,255,0.04)'
                    : 'rgba(255,255,255,0.85)',
                border: tool.active
                  ? `1.5px solid ${tool.accent}`
                  : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(200, 122, 134,0.14)'}`,
                boxShadow: tool.active
                  ? `0 10px 26px ${tool.accent}26`
                  : isDark
                    ? '0 2px 10px rgba(0,0,0,0.18)'
                    : '0 4px 14px rgba(78,59,123,0.06)',
                transform: tool.active ? 'translateY(-2px)' : 'none',
                transition: 'all 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
                color: isDark ? '#f8fafc' : '#1e1b4b',
              }}
              onMouseEnter={(e) => {
                if (!tool.active) {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.borderColor = `${tool.accent}88`
                }
              }}
              onMouseLeave={(e) => {
                if (!tool.active) {
                  e.currentTarget.style.transform = 'none'
                  e.currentTarget.style.borderColor = isDark
                    ? 'rgba(255,255,255,0.1)'
                    : 'rgba(200, 122, 134,0.14)'
                }
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 13,
                  background: tool.active ? tool.accent : tool.badgeBg,
                  color: tool.active ? '#fff' : 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                  flexShrink: 0,
                  boxShadow: tool.active ? `0 4px 12px ${tool.accent}55` : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                {tool.icon}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 14,
                    lineHeight: 1.2,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {tool.title}
                  </span>
                  {tool.badge && (
                    <span
                      style={{
                        padding: '1px 7px',
                        borderRadius: 999,
                        background: tool.active ? tool.accent : `${tool.accent}22`,
                        color: tool.active ? '#fff' : tool.accent,
                        fontSize: 11,
                        fontWeight: 800,
                        flexShrink: 0,
                      }}
                    >
                      {tool.badge}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    marginTop: 3,
                    opacity: isDark ? 0.72 : 0.68,
                    lineHeight: 1.25,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tool.hint}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {showAnalytics && <WardrobeAnalyticsPanel isDark={isDark} />}

      {showShoppingAdvisor && (
        <MarketplaceRecommendations
          mode="wardrobe"
          items={allItems}
          isDark={isDark}
          onPurchased={(title) => {
            setSnackbar({
              open: true,
              message: `«${title}» отмечено как купленное — загрузите фото вещи в гардероб!`,
              type: 'success',
            })
            uploadCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }}
        />
      )}

      {/* Upload card */}
      <div ref={uploadCardRef}>
        <AddWardrobeItemCard
          files={files}
          loading={loading}
          isDark={isDark}
          itemType={activeTab === 'accessories' ? 'accessory' : 'clothing'}
          onSubmit={(e) => {
            e.preventDefault()
            addBulkItems()
          }}
          onFilesSelected={onFilesSelected}
          onClearFiles={() => setFiles([])}
          onDrop={onDrop}
          onWbImported={() => {
            setSnackbar({
              open: true,
              message: 'Товар с Wildberries добавлен! Вырезаем фон (~3 сек)...',
              type: 'success',
            })
            setTimeout(() => window.location.reload(), 3000)
          }}
          onSingleItemSaved={(item) => {
            setSnackbar({
              open: true,
              message: `Вещь «${item?.name || 'Новая вещь'}» добавлена в гардероб!`,
              type: 'success',
            })
            loadItems(true)
            loadAllItemsForCounters()
          }}
          onOutfitExtracted={(payload) => {
            setExtractedOutfit(payload)
          }}
        />
      </div>

      <ExtractOutfitItemsModal
        open={Boolean(extractedOutfit)}
        isDark={isDark}
        userId={user?.id}
        poseView={extractedOutfit?.poseView || 'front'}
        outfitTitle={extractedOutfit?.outfitTitle || 'Образ с фото'}
        originalPreview={extractedOutfit?.originalPreview || ''}
        initialItems={extractedOutfit?.items || []}
        categories={categories}
        onClose={() => setExtractedOutfit(null)}
        onConfirmed={(createdCount, savedOutfit) => {
          setExtractedOutfit(null)
          setSnackbar({
            open: true,
            message: savedOutfit
              ? `Добавлено вещей: ${createdCount} · образ также сохранён в Избранное!`
              : `Добавлено вещей в гардероб: ${createdCount}!`,
            type: 'success',
          })
          loadItems(true)
          loadAllItemsForCounters()
        }}
      />

      {loading && items.length === 0 ? (
        <div
          className="tile"
          style={{
            opacity: 0.8,
            marginTop: 12,
            padding: 20,
            borderRadius: 16,
            color: 'var(--color-text)',
            background: 'var(--color-tile)',
            textAlign: 'center'
          }}
        >
          Загрузка...
        </div>
      ) : (
        <>
          {/* Tabs */}
          <CategoryTabs
            activeTab={activeTab}
            allItems={allItems}
            isDark={isDark}
            onTabChange={(tab) => {
              setActiveTab(tab)
              setSelectedCategoryFilter('all')
            }}
          />

          {/* Variant A: Dynamic category filter chips (only categories that have items) */}
          {populatedCategories.length > 1 && (
            <div
              style={{
                display: 'flex',
                gap: 8,
                overflowX: 'auto',
                paddingBottom: 4,
                justifyContent: 'center',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedCategoryFilter('all')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 999,
                  border: `1px solid ${activeCategoryFilter === 'all' ? '#C87A86' : isDark ? 'rgba(255,255,255,0.14)' : 'rgba(200,122,134,0.22)'}`,
                  background: activeCategoryFilter === 'all' ? '#C87A86' : isDark ? 'rgba(255,255,255,0.05)' : '#FFFFFF',
                  color: activeCategoryFilter === 'all' ? '#FFFFFF' : isDark ? '#E2E8F0' : '#4B4566',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.16s ease',
                }}
              >
                Все ({tabItems.length})
              </button>
              {populatedCategories.map((cat) => {
                const isSelected = activeCategoryFilter === cat.name
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(cat.name)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 999,
                      border: `1px solid ${isSelected ? '#C87A86' : isDark ? 'rgba(255,255,255,0.14)' : 'rgba(200,122,134,0.22)'}`,
                      background: isSelected ? '#C87A86' : isDark ? 'rgba(255,255,255,0.05)' : '#FFFFFF',
                      color: isSelected ? '#FFFFFF' : isDark ? '#E2E8F0' : '#4B4566',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.16s ease',
                    }}
                  >
                    {cat.name} ({cat.count})
                  </button>
                )
              })}
            </div>
          )}

          {/* Items grid or empty state */}
          {filteredItems.length === 0 ? (
            <div
              className="tile"
              style={{
                opacity: 0.8,
                marginTop: 12,
                padding: 20,
                borderRadius: 16,
                color: 'var(--color-text)',
                background: 'var(--color-tile)',
                textAlign: 'center'
              }}
            >
              {activeTab === 'accessories'
                ? 'Пока нет аксессуаров. Добавьте их через форму выше.'
                : 'Пока пусто. Добавьте первую вещь через форму выше.'}
            </div>
          ) : (
            <Grid cols={4} gap={20} style={{ marginTop: 16 }}>
              {filteredItems.map((item) => (
                <WardrobeItemCard
                  key={item.id}
                  item={item}
                  isDark={isDark}
                  loading={loading}
                  onSelect={setSelectedItem}
                  onRemove={removeItem}
                />
              ))}
            </Grid>
          )}

          {/* Infinite scroll loader & trigger */}
          {hasMore && (
            <div id="load-more-trigger" style={{ height: '1px', marginTop: 20, visibility: 'hidden' }} />
          )}

          {loadingMore && (
            <div
              className="tile"
              style={{
                opacity: 0.8,
                marginTop: 20,
                padding: 20,
                borderRadius: 16,
                color: 'var(--color-text)',
                background: 'var(--color-tile)',
                textAlign: 'center'
              }}
            >
              Загрузка вещей...
            </div>
          )}

          {!hasMore && items.length > 0 && (
            <div
              className="tile"
              style={{
                opacity: 0.6,
                marginTop: 20,
                padding: 16,
                borderRadius: 16,
                color: 'var(--color-text)',
                background: 'var(--color-tile)',
                textAlign: 'center',
                fontSize: 14
              }}
            >
              Все вещи загружены ({filteredItems.length} отображается, {allItems.length} всего)
            </div>
          )}
        </>
      )}

      {/* Item detail modal */}
      {selectedItem && (
        <WardrobeDetailModal
          item={selectedItem}
          isDark={isDark}
          categories={categories}
          detailedAnalysis={detailedAnalysis}
          loadingAnalysis={loadingAnalysis}
          loading={loading}
          onClose={() => setSelectedItem(null)}
          onRemove={removeItem}
          onRetryAnalysis={retryAnalysis}
          onUpdateField={updateItemField}
          onItemUpdated={syncUpdatedItem}
        />
      )}

      {/* Favorites modal */}
      <FavoritesOutfitsModal
        open={isFavoritesModalOpen}
        isDark={isDark}
        favoriteOutfits={favoriteOutfits}
        favoriteOutfitsLoading={favoriteOutfitsLoading}
        wardrobeItems={items}
        onClose={() => setIsFavoritesModalOpen(false)}
        onRemoveFavorite={removeFavoriteOutfit}
      />

      {/* Confirmation dialog */}
      <ConfirmChangeModal
        open={confirmDialog.open}
        fieldLabel={confirmDialog.fieldLabel}
        oldValue={confirmDialog.oldValue}
        newValue={confirmDialog.newValue}
        isDark={isDark}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
      />

      {/* Pre-purchase compatibility modal */}
      <PurchaseCheckModal
        open={showPurchaseCheck}
        isDark={isDark}
        onClose={() => setShowPurchaseCheck(false)}
        onWishlistAdded={(title) =>
          setSnackbar({
            open: true,
            message: `«${title}» добавлено в вишлист`,
            type: 'success',
          })
        }
      />

      {/* Toast notifications */}
      <Snackbar
        open={snackbar.open}
        message={snackbar.message}
        type={snackbar.type}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      />
    </section>
  )
}
