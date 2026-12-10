import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import Grid from '../../../components/ui/Grid'
import { getWeatherIconUrl, type WeatherData, type WeatherRecommendation } from '../../../utils/weather'
import type { CalendarEvent } from '../../../types/calendar'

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
  onEditExistingEvent
}: DayOutfitModalProps) {
  if (!isOpen || !selectedDate) return null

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
        zIndex: 1000,
        padding: 20
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <Card
        className="calendar-modal-content"
        style={{
          maxWidth: 700,
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          position: 'relative',
          background: isDark ? '#4F4B66' : '#fff',
          borderRadius: 16
        }}
      >
        <div style={{ padding: 24 }}>
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 24
            }}
          >
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 24,
                  fontWeight: 700,
                  color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B'
                }}
              >
                {editingEvent ? 'Редактировать событие' : 'Добавить событие'}
              </h2>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                  marginTop: 4,
                  opacity: 0.8
                }}
              >
                {formatDate(selectedDate)}
              </div>
              {selectedDate && !editingEvent && (
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: isDark ? 'rgba(240,238,252,0.9)' : '#4E3B7B',
                    marginTop: 4,
                    opacity: 0.6
                  }}
                >
                  Событий на эту дату: {eventsForDate.length} / 3
                </div>
              )}
            </div>

            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                fontSize: 24,
                cursor: 'pointer',
                color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                padding: '4px 8px',
                lineHeight: 1
              }}
            >
              ×
            </button>
          </div>

          {/* Existing Events on this Date */}
          {selectedDate && !editingEvent && eventsForDate.length > 0 && (
            <div
              style={{
                marginBottom: 20,
                padding: 16,
                background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                borderRadius: 12,
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`
              }}
            >
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                  marginBottom: 12
                }}
              >
                События на эту дату ({eventsForDate.length} / 3):
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {eventsForDate.map((event) => {
                  const outfit = favoriteOutfits.find((o) => o.id === event.outfitId)
                  return (
                    <div
                      key={event.id}
                      onClick={() => onEditExistingEvent(event)}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)',
                        border: `1px solid ${
                          isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'
                        }`,
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = isDark
                          ? 'rgba(93,93,114,0.3)'
                          : 'rgba(200,179,253,0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = isDark
                          ? 'rgba(93,93,114,0.2)'
                          : 'rgba(200,179,253,0.2)'
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 14,
                          color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                          marginBottom: 4
                        }}
                      >
                        {event.event_type}
                      </div>
                      {outfit && (
                        <div
                          style={{
                            fontSize: 11,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                            opacity: 0.7
                          }}
                        >
                          Образ: {outfit.name}
                        </div>
                      )}
                      <div
                        style={{
                          fontSize: 10,
                          color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                          opacity: 0.5,
                          marginTop: 4
                        }}
                      >
                        Нажмите для редактирования
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Weather Widget */}
          {!editingEvent && selectedDate && isWithin10Days && weatherData && (
            <div
              style={{
                marginBottom: 20,
                padding: 16,
                borderRadius: 12,
                background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`
              }}
            >
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                  marginBottom: 12,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                🌤️ Погода на {formatDate(selectedDate)}
              </div>

              {loadingWeather ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: 20,
                    color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B'
                  }}
                >
                  Загрузка погоды...
                </div>
              ) : weatherData ? (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      marginBottom: 12
                    }}
                  >
                    {weatherData.icon && (
                      <img
                        src={getWeatherIconUrl(weatherData.icon)}
                        alt={weatherData.description}
                        style={{ width: 50, height: 50 }}
                      />
                    )}
                    <div>
                      <div
                        style={{
                          fontSize: 24,
                          fontWeight: 700,
                          color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B'
                        }}
                      >
                        {weatherData.temperature}°C
                      </div>
                      <div
                        style={{
                          fontSize: 14,
                          color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                          opacity: 0.8
                        }}
                      >
                        {weatherData.description}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                          opacity: 0.6
                        }}
                      >
                        Ощущается как {weatherData.feelsLike}°C • {weatherData.city}
                      </div>
                    </div>
                  </div>

                  {weatherRecommendations && (
                    <div
                      style={{
                        marginTop: 16,
                        paddingTop: 16,
                        borderTop: `1px solid ${
                          isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'
                        }`
                      }}
                    >
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 700,
                          color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                          marginBottom: 8
                        }}
                      >
                        💡 Рекомендации по образу:
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                          marginBottom: 8
                        }}
                      >
                        <strong>Стиль:</strong>{' '}
                        {weatherRecommendations.style === 'casual'
                          ? 'Casual'
                          : weatherRecommendations.style === 'classic'
                          ? 'Classic'
                          : 'Smart'}
                      </div>
                      {weatherRecommendations.recommendations.length > 0 && (
                        <div
                          style={{
                            fontSize: 12,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                            marginBottom: 8
                          }}
                        >
                          <strong>Рекомендации:</strong>
                          <ul style={{ marginTop: 4, paddingLeft: 20, opacity: 0.8 }}>
                            {weatherRecommendations.recommendations.map((rec, idx) => (
                              <li key={idx}>{rec}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {weatherRecommendations.colors.length > 0 && (
                        <div
                          style={{
                            fontSize: 12,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B'
                          }}
                        >
                          <strong>Рекомендуемые цвета:</strong>{' '}
                          {weatherRecommendations.colors.join(', ')}
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : null}
            </div>
          )}

          {/* Form */}
          {editingEvent || (selectedDate && eventsForDate.length < 3) ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                onSaveEvent()
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label
                  style={{
                    color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                    fontWeight: 700,
                    fontSize: 15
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
                    padding: '14px 16px',
                    borderRadius: isDark ? 0 : 12,
                    border: isDark ? 'none' : '2px solid rgba(78,59,123,0.2)',
                    borderBottom: isDark ? '2px solid #D0D0D0' : 'none',
                    background: isDark ? 'transparent' : '#fff',
                    fontSize: 15,
                    color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                    transition: 'all 0.2s'
                  }}
                />
              </div>

              {/* Outfit Picker */}
              {favoriteOutfits.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <label
                    style={{
                      color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                      fontWeight: 700,
                      fontSize: 15
                    }}
                  >
                    Выбрать образ из избранных (необязательно)
                  </label>
                  <Grid cols={2} gap={12}>
                    {favoriteOutfits.map((outfit) => (
                      <div
                        key={outfit.id}
                        onClick={() =>
                          onSelectOutfit(selectedOutfit === outfit.id ? null : outfit.id)
                        }
                        style={{
                          padding: 16,
                          borderRadius: 12,
                          border: `2px solid ${
                            selectedOutfit === outfit.id
                              ? isDark
                                ? '#444559'
                                : '#4E3B7B'
                              : isDark
                              ? 'rgba(255,255,255,0.12)'
                              : 'rgba(78,59,123,0.2)'
                          }`,
                          background:
                            selectedOutfit === outfit.id
                              ? isDark
                                ? 'rgba(68,69,89,0.1)'
                                : 'rgba(200,179,253,0.2)'
                              : isDark
                              ? '#fff'
                              : '#fff',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        {outfit.outfit && outfit.outfit.length > 0 ? (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(3, 1fr)',
                              gap: 4,
                              marginBottom: 12
                            }}
                          >
                            {outfit.outfit.map((outfitItem: any, index: number) => {
                              const item = outfitItem
                              return (
                                <div
                                  key={item.id || item.item_id || index}
                                  style={{
                                    aspectRatio: '1',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: isDark
                                      ? 'rgba(93,93,114,0.2)'
                                      : 'rgba(200,179,253,0.2)',
                                    borderRadius: 6,
                                    overflow: 'hidden'
                                  }}
                                >
                                  {item.image ? (
                                    <img
                                      src={item.image}
                                      alt={item.name || 'Вещь'}
                                      style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover'
                                      }}
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none'
                                      }}
                                    />
                                  ) : (
                                    <div style={{ fontSize: 16, opacity: 0.5 }}>👕</div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        ) : outfit.image ? (
                          <div
                            style={{
                              width: '100%',
                              height: 120,
                              borderRadius: 8,
                              marginBottom: 12,
                              overflow: 'hidden',
                              background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <img
                              src={outfit.image}
                              alt={outfit.name}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          </div>
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              height: 120,
                              borderRadius: 8,
                              marginBottom: 12,
                              background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 48
                            }}
                          >
                            👔
                          </div>
                        )}
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: 14,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                            textAlign: 'center',
                            marginBottom: 4
                          }}
                        >
                          {outfit.name}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                            textAlign: 'center',
                            opacity: 0.7
                          }}
                        >
                          {outfit.description}
                        </div>
                        {outfit.occasion && (
                          <div
                            style={{
                              fontSize: 11,
                              color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                              textAlign: 'center',
                              opacity: 0.6,
                              marginTop: 4
                            }}
                          >
                            {outfit.occasion}
                          </div>
                        )}
                      </div>
                    ))}
                  </Grid>
                </div>
              ) : (
                <div
                  style={{
                    padding: 24,
                    borderRadius: 12,
                    background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                    border: `1px solid ${
                      isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'
                    }`,
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: 48, marginBottom: 12 }}>👔</div>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 14,
                      color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                      marginBottom: 8
                    }}
                  >
                    Пока нет избранных образов
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                      opacity: 0.7
                    }}
                  >
                    Создайте образы на странице "Создать образ" и добавьте их в избранные
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div
                style={{
                  display: 'flex',
                  gap: 12,
                  justifyContent: 'flex-end',
                  marginTop: 8,
                  paddingTop: 20,
                  borderTop: `1px solid ${
                    isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.1)'
                  }`
                }}
              >
                {editingEvent && (
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={onDeleteEvent}
                    style={{ color: '#d32f2f' }}
                  >
                    Удалить
                  </Button>
                )}
                <Button variant="ghost" type="button" onClick={onClose}>
                  Отмена
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={
                    !eventType || (!editingEvent && selectedDate && eventsForDate.length >= 3)
                  }
                >
                  {editingEvent ? 'Сохранить изменения' : 'Сохранить'}
                </Button>
              </div>
            </form>
          ) : (
            <div
              style={{
                padding: 24,
                borderRadius: 12,
                background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`,
                textAlign: 'center'
              }}
            >
              <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 14,
                  color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                  marginBottom: 8
                }}
              >
                На эту дату уже добавлено 3 события
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                  opacity: 0.7
                }}
              >
                Вы можете редактировать существующие события, нажав на них выше
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
