import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button'
import { getWeatherIconUrl, type WeatherData, type WeatherRecommendation } from '../../../utils/weather'
import type { CalendarEvent } from '../../../types/calendar'
import { getEventPillTheme } from './CalendarGrid'

interface DayOutfitModalProps {
  isOpen: boolean
  isDark: boolean
  selectedDate: Date | null
  editingEvent: CalendarEvent | null
  eventsForDate: CalendarEvent[]
  weatherData: WeatherData | null
  weatherRecommendations: WeatherRecommendation | null
  loadingWeather: boolean
  isWithin10Days: boolean
  eventType: string
  selectedOutfit: string | null
  favoriteOutfits: any[]
  formatDate: (date: Date) => string
  onClose: () => void
  onEventTypeChange: (val: string) => void
  onSelectOutfit: (id: string | null) => void
  onSaveEvent: () => void
  onDeleteEvent: () => void
  onEditExistingEvent: (event: CalendarEvent) => void
}

const QUICK_EVENT_PRESETS = [
  { label: 'Работа', icon: '💼' },
  { label: 'Встреча', icon: '☕' },
  { label: 'Свидание', icon: '✨' },
  { label: 'Вечеринка', icon: '🎉' },
  { label: 'Прогулка', icon: '🚶' },
  { label: 'Спорт', icon: '🏃' },
  { label: 'Поездка', icon: '✈️' },
]

export default function DayOutfitModal({
  isOpen,
  isDark,
  selectedDate,
  editingEvent,
  eventsForDate,
  weatherData,
  weatherRecommendations,
  loadingWeather,
  isWithin10Days,
  eventType,
  selectedOutfit,
  favoriteOutfits,
  formatDate,
  onClose,
  onEventTypeChange,
  onSelectOutfit,
  onSaveEvent,
  onDeleteEvent,
  onEditExistingEvent,
}: DayOutfitModalProps) {
  const navigate = useNavigate()

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen || !selectedDate) return null

  const surfaceBg = isDark ? '#1F2333' : '#FFFFFF'
  const sectionBg = isDark ? 'rgba(255,255,255,0.04)' : '#F8F7FC'
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(124,58,237,0.14)'
  const textColor = isDark ? '#F3F1FF' : '#1E1B2E'
  const mutedColor = isDark ? 'rgba(243,241,255,0.62)' : 'rgba(30,27,46,0.58)'

  const canAddMore = Boolean(editingEvent) || eventsForDate.length < 3

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 12, 28, 0.56)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1001,
        padding: 16,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="calendar-modal-content"
        style={{
          maxWidth: 620,
          width: '100%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 22,
          overflow: 'hidden',
          background: surfaceBg,
          color: textColor,
          border: `1px solid ${borderColor}`,
          boxShadow: isDark
            ? '0 24px 64px rgba(0,0,0,0.6)'
            : '0 24px 64px rgba(78,59,123,0.22)',
        }}
      >
        {/* Gradient Header */}
        <div
          style={{
            padding: '18px 24px',
            background: isDark
              ? 'linear-gradient(135deg, rgba(124,58,237,0.24), rgba(236,72,153,0.14))'
              : 'linear-gradient(135deg, rgba(124,58,237,0.09), rgba(236,72,153,0.06))',
            borderBottom: `1px solid ${borderColor}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: textColor }}>
                {editingEvent ? 'Редактировать событие' : 'Запланировать день'}
              </h2>
              {!editingEvent && (
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: 999,
                    background: isDark ? 'rgba(124,58,237,0.28)' : 'rgba(124,58,237,0.12)',
                    color: isDark ? '#DDD6FE' : '#6D28D9',
                    fontSize: 11.5,
                    fontWeight: 700,
                  }}
                >
                  {eventsForDate.length} / 3 событий
                </span>
              )}
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: mutedColor, marginTop: 3 }}>
              📅 {formatDate(selectedDate)}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: `1px solid ${borderColor}`,
              background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.85)',
              color: textColor,
              fontSize: 18,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        {/* Form Wrapper (Scrollable Body + Sticky Footer) */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSaveEvent()
          }}
          style={{
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            flex: 1,
          }}
        >
          <div
            style={{
              padding: '18px 24px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            {/* Existing Events on this Date */}
            {!editingEvent && eventsForDate.length > 0 && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 16,
                  background: sectionBg,
                  border: `1px solid ${borderColor}`,
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: 0.7,
                    color: '#7C3AED',
                    marginBottom: 10,
                  }}
                >
                  Уже запланировано ({eventsForDate.length} / 3)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {eventsForDate.map((event) => {
                    const outfit = favoriteOutfits.find((o) => o.id === event.outfitId)
                    const pill = getEventPillTheme(event.event_type, isDark)
                    return (
                      <div
                        key={event.id}
                        onClick={() => onEditExistingEvent(event)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 12,
                          background: pill.bg,
                          border: `1px solid ${pill.border}`,
                          color: pill.color,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                            {pill.icon} {event.event_type}
                          </div>
                          {outfit && (
                            <div style={{ fontSize: 11.5, opacity: 0.8, marginTop: 2 }}>
                              Образ: {outfit.name}
                            </div>
                          )}
                        </div>
                        <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, flexShrink: 0 }}>
                          Изменить →
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Compact Weather & AI Hints Card */}
            {!editingEvent && isWithin10Days && (loadingWeather || weatherData) && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 16,
                  background: isDark
                    ? 'linear-gradient(135deg, rgba(99,102,241,0.16), rgba(139,92,246,0.1))'
                    : 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(236,72,153,0.05))',
                  border: `1px solid ${isDark ? 'rgba(139,92,246,0.28)' : 'rgba(124,58,237,0.16)'}`,
                }}
              >
                {loadingWeather ? (
                  <div style={{ fontSize: 13, color: mutedColor, textAlign: 'center', padding: 8 }}>
                    🌤️ Загружаем прогноз погоды...
                  </div>
                ) : weatherData ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {weatherData.icon && (
                          <img
                            src={getWeatherIconUrl(weatherData.icon)}
                            alt={weatherData.description}
                            style={{ width: 44, height: 44 }}
                          />
                        )}
                        <div>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                            <span style={{ fontSize: 22, fontWeight: 800, color: textColor }}>
                              {weatherData.temperature > 0 ? `+${weatherData.temperature}` : weatherData.temperature}°C
                            </span>
                            <span style={{ fontSize: 13, fontWeight: 600, color: textColor, opacity: 0.85 }}>
                              {weatherData.description}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: mutedColor }}>
                            Ощущается как {weatherData.feelsLike > 0 ? `+${weatherData.feelsLike}` : weatherData.feelsLike}°C · {weatherData.city}
                          </div>
                        </div>
                      </div>

                      {weatherRecommendations && (
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: 999,
                            background: isDark ? 'rgba(255,255,255,0.1)' : '#FFFFFF',
                            border: `1px solid ${borderColor}`,
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: '#7C3AED',
                          }}
                        >
                          Стиль:{' '}
                          {weatherRecommendations.style === 'casual'
                            ? 'Casual'
                            : weatherRecommendations.style === 'classic'
                              ? 'Classic'
                              : 'Smart'}
                        </span>
                      )}
                    </div>

                    {weatherRecommendations && weatherRecommendations.recommendations.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {weatherRecommendations.recommendations.map((rec, idx) => (
                          <span
                            key={idx}
                            style={{
                              padding: '4px 9px',
                              borderRadius: 8,
                              background: isDark ? 'rgba(15,18,28,0.45)' : 'rgba(255,255,255,0.85)',
                              border: `1px solid ${borderColor}`,
                              fontSize: 11.5,
                              fontWeight: 600,
                              color: textColor,
                            }}
                          >
                            {rec}
                          </span>
                        ))}
                      </div>
                    )}

                    {weatherRecommendations && weatherRecommendations.colors.length > 0 && (
                      <div style={{ fontSize: 11.5, color: mutedColor }}>
                        🎨 Палитра дня:{' '}
                        <strong style={{ color: textColor }}>
                          {weatherRecommendations.colors.join(', ')}
                        </strong>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            )}

            {/* Event Form or Limit Reached */}
            {canAddMore ? (
              <>
                {/* Event Type + Quick Presets */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: 0.7,
                      color: '#7C3AED',
                    }}
                  >
                    Тип мероприятия
                  </label>
                  <input
                    type="text"
                    value={eventType}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[0-9]/g, '')
                      onEventTypeChange(value)
                    }}
                    placeholder="Например: Работа, Встреча, Свидание, Спорт..."
                    required
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '11px 14px',
                      borderRadius: 12,
                      border: `1px solid ${borderColor}`,
                      background: isDark ? 'rgba(15,18,28,0.55)' : '#FFFFFF',
                      fontSize: 14,
                      color: textColor,
                      outline: 'none',
                    }}
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {QUICK_EVENT_PRESETS.map((preset) => {
                      const isSelected = eventType.toLowerCase() === preset.label.toLowerCase()
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => onEventTypeChange(preset.label)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 999,
                            border: isSelected
                              ? '1.5px solid #7C3AED'
                              : `1px solid ${borderColor}`,
                            background: isSelected
                              ? 'linear-gradient(135deg, #7C3AED, #A855F7)'
                              : sectionBg,
                            color: isSelected ? '#FFFFFF' : textColor,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <span>{preset.icon}</span>
                          <span>{preset.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Favorite Outfit Picker */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: 0.7,
                      color: '#7C3AED',
                    }}
                  >
                    Образ из избранного{' '}
                    <span style={{ fontWeight: 500, opacity: 0.65, textTransform: 'none' }}>
                      (необязательно)
                    </span>
                  </div>

                  {favoriteOutfits.length > 0 ? (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                        gap: 10,
                      }}
                    >
                      {favoriteOutfits.map((outfit) => {
                        const isPicked = selectedOutfit === outfit.id
                        return (
                          <div
                            key={outfit.id}
                            onClick={() => onSelectOutfit(isPicked ? null : outfit.id)}
                            style={{
                              padding: 12,
                              borderRadius: 14,
                              border: isPicked
                                ? '2px solid #7C3AED'
                                : `1px solid ${borderColor}`,
                              background: isPicked
                                ? isDark
                                  ? 'rgba(124,58,237,0.2)'
                                  : 'rgba(124,58,237,0.07)'
                                : sectionBg,
                              cursor: 'pointer',
                              position: 'relative',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            {isPicked && (
                              <span
                                style={{
                                  position: 'absolute',
                                  top: 8,
                                  right: 8,
                                  width: 22,
                                  height: 22,
                                  borderRadius: '50%',
                                  background: '#7C3AED',
                                  color: '#FFFFFF',
                                  fontSize: 12,
                                  fontWeight: 800,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                ✓
                              </span>
                            )}

                            {outfit.outfit && outfit.outfit.length > 0 ? (
                              <div
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns:
                                    outfit.outfit.length === 4
                                      ? 'repeat(2, 1fr)'
                                      : outfit.outfit.length === 2
                                        ? 'repeat(2, 1fr)'
                                        : 'repeat(3, 1fr)',
                                  gap: 4,
                                  marginBottom: 8,
                                }}
                              >
                                {outfit.outfit.slice(0, 6).map((item: any, index: number) => (
                                  <div
                                    key={item.id || item.item_id || index}
                                    style={{
                                      aspectRatio: '1',
                                      borderRadius: 8,
                                      overflow: 'hidden',
                                      background: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      position: 'relative',
                                    }}
                                  >
                                    {item.image ? (
                                      <img
                                        src={item.image}
                                        alt={item.name || 'Вещь'}
                                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                        onError={(e) => {
                                          e.currentTarget.style.display = 'none'
                                        }}
                                      />
                                    ) : (
                                      <span style={{ fontSize: 14, opacity: 0.5 }}>👕</span>
                                    )}
                                    {index === 5 && outfit.outfit.length > 6 && (
                                      <div
                                        style={{
                                          position: 'absolute',
                                          inset: 0,
                                          background: 'rgba(30,27,46,0.65)',
                                          color: '#fff',
                                          fontSize: 12,
                                          fontWeight: 800,
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                        }}
                                      >
                                        +{outfit.outfit.length - 6}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : outfit.image ? (
                              <div
                                style={{
                                  height: 92,
                                  borderRadius: 10,
                                  overflow: 'hidden',
                                  marginBottom: 8,
                                  background: isDark ? 'rgba(255,255,255,0.05)' : '#FFFFFF',
                                }}
                              >
                                <img
                                  src={outfit.image}
                                  alt={outfit.name}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                              </div>
                            ) : (
                              <div
                                style={{
                                  height: 76,
                                  borderRadius: 10,
                                  marginBottom: 8,
                                  background: isDark ? 'rgba(255,255,255,0.05)' : '#FFFFFF',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 32,
                                }}
                              >
                                👔
                              </div>
                            )}

                            <div
                              style={{
                                fontWeight: 700,
                                fontSize: 13,
                                color: textColor,
                                textAlign: 'center',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {outfit.name}
                            </div>
                            {outfit.occasion && (
                              <div
                                style={{
                                  fontSize: 11,
                                  color: mutedColor,
                                  textAlign: 'center',
                                  marginTop: 2,
                                }}
                              >
                                {outfit.occasion}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: '18px 16px',
                        borderRadius: 14,
                        background: sectionBg,
                        border: `1px dashed ${borderColor}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 14,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 200 }}>
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 12,
                            background: isDark ? 'rgba(124,58,237,0.22)' : 'rgba(124,58,237,0.1)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 22,
                            flexShrink: 0,
                          }}
                        >
                          👔
                        </div>
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: textColor }}>
                            Пока нет избранных образов
                          </div>
                          <div style={{ fontSize: 12, color: mutedColor, marginTop: 2 }}>
                            Соберите образ с AI-стилистом и добавьте его в избранное
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose()
                          navigate('/create')
                        }}
                        style={{
                          padding: '8px 13px',
                          borderRadius: 10,
                          border: `1px solid ${borderColor}`,
                          background: isDark ? 'rgba(124,58,237,0.25)' : '#FFFFFF',
                          color: isDark ? '#DDD6FE' : '#6D28D9',
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        ✨ Собрать образ
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div
                style={{
                  padding: 20,
                  borderRadius: 14,
                  background: sectionBg,
                  border: `1px solid ${borderColor}`,
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 32, marginBottom: 8 }}>✅</div>
                <div style={{ fontWeight: 700, fontSize: 14, color: textColor, marginBottom: 4 }}>
                  На эту дату уже добавлено 3 события
                </div>
                <div style={{ fontSize: 12.5, color: mutedColor }}>
                  Вы можете отредактировать любое из них, нажав на карточку выше
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div
            style={{
              padding: '14px 24px',
              borderTop: `1px solid ${borderColor}`,
              background: isDark ? 'rgba(255,255,255,0.02)' : '#FAF9FE',
              display: 'flex',
              alignItems: 'center',
              justifyContent: editingEvent ? 'space-between' : 'flex-end',
              gap: 10,
            }}
          >
            {editingEvent && (
              <button
                type="button"
                onClick={onDeleteEvent}
                style={{
                  padding: '9px 14px',
                  borderRadius: 10,
                  border: '1px solid rgba(239,68,68,0.3)',
                  background: 'rgba(239,68,68,0.08)',
                  color: '#EF4444',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Удалить
              </button>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <Button variant="ghost" type="button" onClick={onClose}>
                Отмена
              </Button>
              {canAddMore && (
                <Button
                  type="submit"
                  disabled={!eventType}
                  style={{
                    background: 'linear-gradient(135deg, #7C3AED, #A855F7)',
                    border: 'none',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    padding: '10px 20px',
                    opacity: !eventType ? 0.55 : 1,
                  }}
                >
                  {editingEvent ? 'Сохранить изменения' : 'Сохранить'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
