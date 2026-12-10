import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Grid from '../../components/ui/Grid'
import Button from '../../components/ui/Button'
import SectionHeader from '../../components/ui/SectionHeader'
import Snackbar from '../../components/ui/Snackbar'
import MarketplaceRecommendations from '../../components/MarketplaceRecommendations'
import WardrobeAnalyticsPanel from './components/WardrobeAnalyticsPanel'
import { useWishlist } from '../../hooks/useWishlist'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useWardrobe } from './hooks/useWardrobe'
import AddWardrobeItemCard from './components/AddWardrobeItemCard'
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
  const { wishlist } = useWishlist()
  const uploadCardRef = useRef<HTMLDivElement>(null)

  const {
    items,
    allItems,
    categories,
    files,
    loading,
    activeTab,
    setActiveTab,
    loadingMore,
    hasMore,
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

  // Filter items for display
  const filteredItems = items.filter((item: WardrobeItem) => {
    if (item.item_type) {
      return activeTab === 'accessories'
        ? item.item_type === 'accessory'
        : item.item_type === 'clothing'
    }
    const categoryName = (item.category_name || '').toLowerCase()
    const isAcc =
      categoryName.includes('аксессуар') ||
      categoryName.includes('сумка') ||
      categoryName.includes('рюкзак') ||
      categoryName.includes('шапка') ||
      categoryName.includes('шарф') ||
      categoryName.includes('очки') ||
      categoryName.includes('ремень') ||
      categoryName.includes('часы')
    return activeTab === 'accessories' ? isAcc : !isAcc
  })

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
      {/* Header bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 20,
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <SectionHeader
          title="Мой гардероб"
          subtitle="Добавляйте вещи в свой гардероб и управляйте ими."
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Button
            variant="ghost"
            onClick={() => {
              setShowAnalytics((v) => !v)
              if (!showAnalytics) setShowShoppingAdvisor(false)
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: showAnalytics
                ? 'rgba(121, 69, 255, 0.16)'
                : isDark
                  ? 'rgba(93,93,114,0.2)'
                  : 'transparent',
              border: `1px solid ${showAnalytics ? '#7945ff' : isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
              color: isDark ? '#FFFFFF' : 'var(--color-text)',
              fontWeight: 700,
            }}
          >
            <span>📊</span>
            Статистика
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setShowShoppingAdvisor((v) => !v)
              if (!showShoppingAdvisor) setShowAnalytics(false)
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: showShoppingAdvisor
                ? 'rgba(16, 185, 129, 0.16)'
                : isDark
                  ? 'rgba(93,93,114,0.2)'
                  : 'transparent',
              border: `1px solid ${showShoppingAdvisor ? '#10b981' : isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
              color: isDark ? '#FFFFFF' : 'var(--color-text)',
              fontWeight: 700,
            }}
          >
            <span>🛍</span>
            AI-Шопинг{wishlist.length > 0 ? ` · ${wishlist.length}` : ''}
          </Button>
          <Button
            variant="ghost"
            onClick={() => setIsFavoritesModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: isDark ? 'rgba(93,93,114,0.2)' : 'transparent',
              border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
              color: isDark ? '#FFFFFF' : 'var(--color-text)',
              fontWeight: 700,
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              if (isDark) e.currentTarget.style.background = 'rgba(93,93,114,0.3)'
            }}
            onMouseLeave={(e) => {
              if (isDark) e.currentTarget.style.background = 'rgba(93,93,114,0.2)'
            }}
          >
            <span>⭐</span>
            Избранные образы
          </Button>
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
          onDrop={onDrop}
          onWbImported={() => {
            setSnackbar({
              open: true,
              message: 'Товар с Wildberries добавлен! Вырезаем фон (~3 сек)...',
              type: 'success',
            })
            setTimeout(() => window.location.reload(), 3000)
          }}
        />
      </div>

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
            onTabChange={setActiveTab}
          />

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
        />
      )}

      {/* Favorites modal */}
      <FavoritesOutfitsModal
        open={isFavoritesModalOpen}
        isDark={isDark}
        favoriteOutfits={favoriteOutfits}
        favoriteOutfitsLoading={favoriteOutfitsLoading}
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
