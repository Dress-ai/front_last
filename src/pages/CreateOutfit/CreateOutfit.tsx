import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import SectionHeader from '../../components/ui/SectionHeader'
import Snackbar from '../../components/ui/Snackbar'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useOutfitGeneration } from './hooks/useOutfitGeneration'
import OutfitGenerationForm from './components/OutfitGenerationForm'
import WardrobeItemSelector from './components/WardrobeItemSelector'
import GeneratedOutfitsList from './components/GeneratedOutfitsList'
import OutfitDetailsModal from './components/OutfitDetailsModal'

export default function CreateOutfit() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const { user, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login')
    }
  }, [isLoading, isAuthenticated, navigate])

  const {
    occasion,
    style,
    weather,
    colors,
    notes,
    useImages,
    includeAccessories,
    includeOuterwear,
    wardrobeItems,
    selectedItems,
    generatedOutfits,
    selectedOutfit,
    isFavorite,
    loading,
    feedbackLoading,
    generationElapsedTime,
    snackbar,
    setSnackbar,
    setStyle,
    setWeather,
    setNotes,
    setUseImages,
    setIncludeAccessories,
    setIncludeOuterwear,
    setSelectedOutfit,
    toggleOccasion,
    toggleColor,
    toggleItem,
    clearSelection,
    handleGenerate,
    cancelGeneration,
    handleRegenerateItem,
    handleAddToFavorites,
    handleFeedback
  } = useOutfitGeneration({ userId: user?.id, isAuthenticated })

  if (isLoading) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-secondary)' }}>
        Загрузка...
      </div>
    )
  }

  const activeOutfit = selectedOutfit !== null ? generatedOutfits[selectedOutfit] || null : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 60 }}>
      <SectionHeader
        title="Собрать образ"
        subtitle="Искусственный интеллект подберет стильный образ из вашего гардероба с учетом повода, погоды и стиля"
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>
        <OutfitGenerationForm
          occasion={occasion}
          style={style}
          weather={weather}
          colors={colors}
          notes={notes}
          useImages={useImages}
          includeAccessories={includeAccessories}
          includeOuterwear={includeOuterwear}
          loading={loading}
          generationElapsedTime={generationElapsedTime}
          isDark={isDark}
          onToggleOccasion={toggleOccasion}
          onSelectStyle={setStyle}
          onSelectWeather={setWeather}
          onToggleColor={toggleColor}
          onNotesChange={setNotes}
          onToggleUseImages={setUseImages}
          onToggleIncludeAccessories={setIncludeAccessories}
          onToggleIncludeOuterwear={setIncludeOuterwear}
          onGenerate={handleGenerate}
          onCancel={cancelGeneration}
        />

        <WardrobeItemSelector
          wardrobeItems={wardrobeItems}
          selectedItems={selectedItems}
          isDark={isDark}
          onToggleItem={toggleItem}
          onClearSelection={clearSelection}
        />

        <GeneratedOutfitsList
          outfits={generatedOutfits}
          loading={loading}
          isDark={isDark}
          onSelectOutfit={setSelectedOutfit}
          onGenerateMore={handleGenerate}
        />
      </div>

      <OutfitDetailsModal
        outfit={activeOutfit}
        outfitIndex={selectedOutfit}
        isDark={isDark}
        isFavorite={isFavorite}
        feedbackLoading={feedbackLoading}
        onClose={() => setSelectedOutfit(null)}
        onAddToFavorites={handleAddToFavorites}
        onRegenerateItem={handleRegenerateItem}
        onFeedback={handleFeedback}
      />

      <Snackbar
        open={snackbar.open}
        message={snackbar.message}
        type={snackbar.type}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      />
    </div>
  )
}
