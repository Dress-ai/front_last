import { useEffect, useState } from 'react'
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
import MirrorCheckPanel from './components/MirrorCheckPanel'
import WeatherOutfitWidget from './components/WeatherOutfitWidget'
import PackingListPanel from './components/PackingListPanel'

export default function CreateOutfit() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const { user, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const [activeMode, setActiveMode] = useState<'generate' | 'mirror' | 'packing'>('generate')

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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
        <SectionHeader
          title={
            activeMode === 'generate'
              ? 'Собрать образ'
              : activeMode === 'mirror'
                ? 'Оценить мой лук'
                : 'Собрать чемодан'
          }
          subtitle={
            activeMode === 'generate'
              ? 'Искусственный интеллект подберет стильный образ из вашего гардероба с учетом повода, погоды и стиля'
              : activeMode === 'mirror'
                ? 'Загрузите фото перед выходом или соберите сочетание из своих вещей — честная оценка без завышения'
                : 'AI подберёт компактную капсулу из вашего гардероба под погоду и длительность поездки'
          }
        />

        <div
          style={{
            display: 'inline-flex',
            padding: 4,
            borderRadius: 14,
            background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(121,69,255,0.08)',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(121,69,255,0.15)'}`,
            gap: 4,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveMode('generate')}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 700,
              background: activeMode === 'generate' ? 'var(--color-accent)' : 'transparent',
              color: activeMode === 'generate' ? '#fff' : 'inherit',
            }}
          >
            ✨ Собрать образ
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('mirror')}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 700,
              background: activeMode === 'mirror' ? 'var(--color-accent)' : 'transparent',
              color: activeMode === 'mirror' ? '#fff' : 'inherit',
            }}
          >
            📸 Оценить лук
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('packing')}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 700,
              background: activeMode === 'packing' ? 'var(--color-accent)' : 'transparent',
              color: activeMode === 'packing' ? '#fff' : 'inherit',
            }}
          >
            🧳 Чемодан
          </button>
        </div>
      </div>

      {activeMode === 'mirror' ? (
        <MirrorCheckPanel isDark={isDark} wardrobeItems={wardrobeItems} />
      ) : activeMode === 'packing' ? (
        <PackingListPanel isDark={isDark} />
      ) : (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>
        <WeatherOutfitWidget
          isDark={isDark}
          loadingGeneration={loading}
          onApplyWeatherAndGenerate={(weatherTag, stylistHint) => {
            setWeather(weatherTag)
            setNotes(stylistHint)
            setTimeout(() => handleGenerate(), 60)
          }}
        />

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
      )}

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
