import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
import OutfitConstructorPanel from './components/OutfitConstructorPanel'
import OutfitBattlePanel from './components/OutfitBattlePanel'

export default function CreateOutfit() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const { user, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const [activeMode, setActiveMode] = useState<'generate' | 'constructor' | 'mirror' | 'battle' | 'packing'>('generate')
  const [pendingAutoGen, setPendingAutoGen] = useState(false)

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
    favoriteMap,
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
    setSelectedItems,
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

  useEffect(() => {
    if (pendingAutoGen && activeMode === 'generate' && !loading) {
      setPendingAutoGen(false)
      handleGenerate(false)
    }
  }, [pendingAutoGen, activeMode, loading, selectedItems, notes])

  if (isLoading) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-secondary)' }}>
        Загрузка...
      </div>
    )
  }

  const activeOutfit = selectedOutfit !== null ? generatedOutfits[selectedOutfit] || null : null

  const studioModes: Array<{
    id: 'generate' | 'constructor' | 'mirror' | 'battle' | 'packing'
    icon: string
    title: string
    hint: string
    accent: string
    badgeBg: string
  }> = [
    {
      id: 'generate',
      icon: '✨',
      title: 'AI-стилист',
      hint: 'Соберёт образы за вас',
      accent: '#C87A86',
      badgeBg: 'rgba(200, 122, 134, 0.12), rgba(217, 141, 153,0.14))',
    },
    {
      id: 'constructor',
      icon: '🎨',
      title: 'Конструктор',
      hint: 'Сборка вручную + примерка',
      accent: '#B76673',
      badgeBg: 'rgba(200, 122, 134, 0.12), rgba(244,114,182,0.14))',
    },
    {
      id: 'mirror',
      icon: '📸',
      title: 'Оценить фото',
      hint: 'Честный разбор лука',
      accent: '#f59e0b',
      badgeBg: 'rgba(200, 122, 134, 0.12), rgba(251,191,36,0.14))',
    },
    {
      id: 'battle',
      icon: '⚔️',
      title: 'Баттл луков',
      hint: 'Выбор A vs B перед выходом',
      accent: '#3b82f6',
      badgeBg: 'rgba(200, 122, 134, 0.12), rgba(200, 122, 134,0.14))',
    },
    {
      id: 'packing',
      icon: '🧳',
      title: 'Чемодан',
      hint: 'Капсула в поездку',
      accent: '#10b981',
      badgeBg: 'rgba(200, 122, 134, 0.12), rgba(52,211,153,0.14))',
    },
  ]

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 60 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <SectionHeader
          title={
            activeMode === 'generate'
              ? 'Студия стиля'
              : activeMode === 'constructor'
                ? 'Конструктор образов'
                : activeMode === 'mirror'
                  ? 'Оценить фото лука'
                  : activeMode === 'battle'
                    ? 'Баттл луков (A/B)'
                    : 'Собрать чемодан'
          }
          subtitle={
            activeMode === 'generate'
              ? 'Выберите инструмент: автоматический подбор AI-стилистом, ручной конструктор, оценка, баттл или капсула в поездку'
              : activeMode === 'constructor'
                ? 'Соберите образ вручную из своих вещей, примерьте на аватаре, проверьте сочетание через AI и сохраните'
                : activeMode === 'mirror'
                  ? 'Загрузите фото перед выходом — честная оценка силуэта, цветов и деталей без завышения'
                  : activeMode === 'battle'
                    ? 'Сравните два образа (из шкафа, избранного или по 2 фото) — AI честно выберет победителя под повод'
                    : 'AI подберёт компактную капсулу из вашего гардероба под погоду и длительность поездки'
          }
        />

        {/* 5 Bento Studio Mode Cards */}
        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 12,
          }}
        >
          {studioModes.map((m) => {
            const active = activeMode === m.id
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveMode(m.id)}
                style={{
                  position: 'relative',
                  textAlign: 'left',
                  padding: '14px 16px',
                  borderRadius: 18,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  background: active
                    ? isDark
                      ? `#2B1B20 100%)`
                      : `#C87A86`
                    : isDark
                      ? 'rgba(255,255,255,0.04)'
                      : 'rgba(255,255,255,0.82)',
                  border: active
                    ? `1.5px solid ${m.accent}`
                    : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(200, 122, 134,0.14)'}`,
                  boxShadow: active
                    ? `0 10px 26px ${m.accent}26`
                    : isDark
                      ? '0 2px 10px rgba(0,0,0,0.18)'
                      : '0 4px 14px rgba(78,59,123,0.06)',
                  transform: active ? 'translateY(-2px)' : 'none',
                  transition: 'all 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
                  color: isDark ? '#f8fafc' : '#1e1b4b',
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.borderColor = `${m.accent}88`
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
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
                    background: active ? m.accent : m.badgeBg,
                    color: active ? '#fff' : 'inherit',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    flexShrink: 0,
                    boxShadow: active ? `0 4px 12px ${m.accent}55` : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {m.icon}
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
                      {m.title}
                    </span>
                    {active && (
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: m.accent,
                          flexShrink: 0,
                          boxShadow: `0 0 8px ${m.accent}`,
                        }}
                      />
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
                    {m.hint}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {activeMode === 'constructor' ? (
        <OutfitConstructorPanel
          isDark={isDark}
          userId={user?.id}
          wardrobeItems={wardrobeItems}
          onCompleteWithAI={(ids, ratingNotes, autoGenerate) => {
            setSelectedItems(ids)
            if (ratingNotes) {
              setNotes(ratingNotes)
            }
            setActiveMode('generate')
            if (autoGenerate) {
              setPendingAutoGen(true)
              setSnackbar({
                open: true,
                message: `Дособираю образ по совету AI (${ids.length} вещ.)...`,
                type: 'info',
              })
            } else {
              setSnackbar({
                open: true,
                message: `Передано ${ids.length} вещей в AI-стилист — нажмите «Сгенерировать»`,
                type: 'info',
              })
            }
          }}
          onNotify={(message, type = 'success') =>
            setSnackbar({ open: true, message, type })
          }
        />
      ) : activeMode === 'mirror' ? (
        <MirrorCheckPanel
          isDark={isDark}
          wardrobeItems={wardrobeItems}
          onOpenConstructor={() => setActiveMode('constructor')}
        />
      ) : activeMode === 'battle' ? (
        <OutfitBattlePanel isDark={isDark} wardrobeItems={wardrobeItems} />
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
        isFavorite={selectedOutfit !== null && Boolean(favoriteMap[selectedOutfit])}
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

      <div style={{ fontSize: 12, opacity: 0.65, textAlign: 'center' }}>
        В сервисе применяются рекомендательные технологии —{' '}
        <Link to="/recommendations" style={{ color: 'var(--color-accent)', textDecoration: 'underline' }}>
          правила применения (ст. 10.2-2 149-ФЗ)
        </Link>
      </div>
    </div>
  )
}
