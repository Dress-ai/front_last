import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Grid from '../../components/ui/Grid'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { USER_ENDPOINTS, OUTFIT_ENDPOINTS, WARDROBE_ENDPOINTS, apiRequest, API_URL } from '../../config/api'
import {
  getUserLocation,
  getWeatherData,
  getWeatherRecommendations,
  getWeatherIconUrl,
  type WeatherData,
  type WeatherRecommendation
} from '../../utils/weather'

interface CalendarEvent {
  id: string
  date: string // YYYY-MM-DD format
  event_type: string
  outfitId?: string | null
  createdAt: Date
}

export default function Calendar() {
  const { theme } = useTheme()
  const { user, isAuthenticated, isLoading } = useAuth()
  const isDark = theme === 'dark'

  const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
  const monthNames = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ]

  const today = new Date()
  const [currentDate, setCurrentDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [eventType, setEventType] = useState('')
  const [selectedOutfit, setSelectedOutfit] = useState<string | null>(null)
  const [favoriteOutfits, setFavoriteOutfits] = useState<any[]>([])
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)
  const [weatherRecommendations, setWeatherRecommendations] = useState<WeatherRecommendation | null>(null)
  const [loadingWeather, setLoadingWeather] = useState(false)
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null)
  const [loadingEvents, setLoadingEvents] = useState(false)

  const navigate = useNavigate()

  // Редирект на страницу входа, если пользователь не авторизован
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true })
    }
  }, [isAuthenticated, isLoading, navigate])

  const loadEvents = async () => {
    if (!user?.id || !isAuthenticated) {
      setEvents([])
      return
    }

    try {
      setLoadingEvents(true)
      const url = `${USER_ENDPOINTS.calendarEvents}?user_id=${user?.id}`
      const response = await apiRequest(url, {
        method: 'GET',
      })

      if (response.ok) {
        const data = await response.json()
        const eventsList = data.results || (Array.isArray(data) ? data : [])
        const formattedEvents: CalendarEvent[] = eventsList.map((event: any) => ({
          id: event.id,
          date: event.date,
          event_type: event.event_type || '',
          outfitId: event.outfit_id || null,
          createdAt: new Date(event.created_at)
        }))
        setEvents(formattedEvents)
      }
    } catch (e) {
      console.error('Error loading calendar events:', e)
    } finally {
      setLoadingEvents(false)
    }
  }

  useEffect(() => {
    loadEvents()
  }, [user?.id, isAuthenticated])

  // Загружаем избранные образы из API при открытии модального окна
  useEffect(() => {
    const loadFavoriteOutfits = async () => {
      if (!user?.id || !isAuthenticated || !isModalOpen) {
        setFavoriteOutfits([])
        return
      }

      try {
        // Передаем user_id в query params для OAuth пользователей
        const favoritesUrl = `${OUTFIT_ENDPOINTS.outfitFavorites}${user?.id ? `?user_id=${user.id}` : ''}`
        const response = await apiRequest(favoritesUrl, {
          method: 'GET',
        })

        if (response.ok) {
          const data = await response.json()
          const outfitsList = data.results || (Array.isArray(data) ? data : [])

          // Загружаем все вещи пользователя для получения полных данных
          const wardrobeItemsMap = new Map<string, any>()
          try {
            const wardrobeResponse = await apiRequest(`${WARDROBE_ENDPOINTS.items}?user_id=${user.id}`, {
              method: 'GET',
            })
            if (wardrobeResponse.ok) {
              const wardrobeData = await wardrobeResponse.json()
              const allWardrobeItems: any[] = []
              let nextUrl: string | null = `${WARDROBE_ENDPOINTS.items}?user_id=${user.id}`

              // Загружаем все страницы вещей
              while (nextUrl) {
                const pageResponse = await apiRequest(nextUrl, { method: 'GET' })
                if (pageResponse.ok) {
                  const pageData = await pageResponse.json()
                  allWardrobeItems.push(...(pageData.results || []))
                  nextUrl = pageData.next || null
                } else {
                  break
                }
              }

              // Создаем карту для быстрого поиска
              allWardrobeItems.forEach(item => {
                wardrobeItemsMap.set(item.id, item)
              })
            }
          } catch (wardrobeError) {
            console.error('Error loading wardrobe items for outfits:', wardrobeError)
          }

          const formattedOutfits = outfitsList.map((outfit: any) => {
            // Формируем URL изображения
            let imageUrl = undefined
            if (outfit.image) {
              imageUrl = outfit.image.startsWith('http')
                ? outfit.image
                : (outfit.image.startsWith('/')
                  ? `${API_URL}${outfit.image}`
                  : `${API_URL}/media/${outfit.image}`)
            }

            // Преобразуем items - загружаем полные данные о вещах из wardrobe service
            const items = (outfit.items || []).map((outfitItem: any) => {
              const wardrobeItem = wardrobeItemsMap.get(outfitItem.wardrobe_item_id)
              if (wardrobeItem) {
                return {
                  id: wardrobeItem.id,
                  item_id: outfitItem.wardrobe_item_id,
                  name: wardrobeItem.name,
                  image: wardrobeItem.image ? (wardrobeItem.image.startsWith('http')
                    ? wardrobeItem.image
                    : (wardrobeItem.image.startsWith('/')
                      ? `${API_URL}${wardrobeItem.image}`
                      : `${API_URL}/media/${wardrobeItem.image}`)) : undefined,
                  color: wardrobeItem.color,
                  style: wardrobeItem.style,
                  category_name: wardrobeItem.category_name,
                }
              }
              // Если вещь не найдена, возвращаем базовую информацию
              return {
                id: outfitItem.id,
                item_id: outfitItem.wardrobe_item_id,
                name: 'Вещь',
                image: undefined,
              }
            })

            return {
              id: outfit.id,
              name: outfit.name,
              description: outfit.description || '',
              image: imageUrl,
              occasion: outfit.occasion,
              style: outfit.style,
              outfit: items, // Массив вещей образа с полными данными
              createdAt: new Date(outfit.created_at),
              compatibility_analysis: outfit.compatibility_analysis,
              confidence: outfit.confidence,
            }
          })

          setFavoriteOutfits(formattedOutfits)
        }
      } catch (e) {
        console.error('Error loading favorite outfits:', e)
        setFavoriteOutfits([])
      }
    }

    if (isModalOpen) {
      loadFavoriteOutfits()
    }
  }, [isModalOpen, user?.id, isAuthenticated])

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  // Первый день месяца и день недели
  const firstDayOfMonth = new Date(year, month, 1)
  const firstDayWeekday = firstDayOfMonth.getDay()
  // Преобразуем воскресенье (0) в 6 для нашей недели (Пн-Вс)
  const adjustedFirstDay = firstDayWeekday === 0 ? 6 : firstDayWeekday - 1

  // Количество дней в текущем месяце
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  // Количество дней в предыдущем месяце
  const daysInPrevMonth = new Date(year, month, 0).getDate()

  // Формируем массив дней для отображения
  const calendarDays: Array<{ day: number; isCurrentMonth: boolean; isToday: boolean; date: Date }> = []

  // Дни предыдущего месяца
  for (let i = adjustedFirstDay - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i
    const date = new Date(year, month - 1, day)
    calendarDays.push({
      day,
      isCurrentMonth: false,
      isToday: false,
      date
    })
  }

  // Дни текущего месяца
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day)
    const isToday =
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()

    calendarDays.push({
      day,
      isCurrentMonth: true,
      isToday,
      date
    })
  }

  // Дни следующего месяца (до заполнения сетки 6x7 = 42 дня)
  const remainingDays = 42 - calendarDays.length
  for (let day = 1; day <= remainingDays; day++) {
    const date = new Date(year, month + 1, day)
    calendarDays.push({
      day,
      isCurrentMonth: false,
      isToday: false,
      date
    })
  }

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
  }

  // Проверка, можно ли листать назад (нельзя листать в прошлое от текущего месяца)
  const canGoToPreviousMonth = year > today.getFullYear() ||
    (year === today.getFullYear() && month > today.getMonth())

  // Форматирование даты в YYYY-MM-DD
  const formatDateKey = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  // Получение событий для даты
  const getEventsForDate = (date: Date): CalendarEvent[] => {
    const dateKey = formatDateKey(date)
    return events.filter(e => e.date === dateKey)
  }

  // Проверка, находится ли дата в пределах 10 дней от сегодня
  const isDateWithin10Days = (date: Date): boolean => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const targetDate = new Date(date)
    targetDate.setHours(0, 0, 0, 0)

    const diffTime = targetDate.getTime() - today.getTime()
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24))

    // Проверяем, что дата в будущем и не более чем через 10 дней
    return diffDays >= 0 && diffDays <= 10
  }

  // Загрузка погоды для выбранной даты
  const loadWeather = async (date: Date) => {
    // Проверяем, что дата в пределах 10 дней
    if (!isDateWithin10Days(date)) {
      setWeatherData(null)
      setWeatherRecommendations(null)
      setLoadingWeather(false)
      return
    }

    setLoadingWeather(true)
    setWeatherData(null)
    setWeatherRecommendations(null)
    try {
      // Получаем геолокацию, если еще не получена
      let location = userLocation
      if (!location) {
        try {
          location = await getUserLocation()
          setUserLocation(location)
        } catch (error) {
          console.error('Error getting location:', error)
          // Используем координаты по умолчанию (Москва)
          location = { lat: 55.7558, lon: 37.6173 }
        }
      }

      // Получаем данные о погоде
      const weather = await getWeatherData(location.lat, location.lon, date)
      setWeatherData(weather)

      // Генерируем рекомендации
      const recommendations = getWeatherRecommendations(weather)
      setWeatherRecommendations(recommendations)
    } catch (error) {
      console.error('Error loading weather:', error)
      setWeatherData(null)
      setWeatherRecommendations(null)
    } finally {
      setLoadingWeather(false)
    }
  }

  // Обработка клика на дату
  const handleDateClick = (date: Date, isCurrentMonth: boolean) => {
    if (!isCurrentMonth) return

    // Открываем модальное окно для создания нового события или просмотра существующих
    setEditingEvent(null)
    setEventType('')
    setSelectedOutfit(null)
    setSelectedDate(date)
    setIsModalOpen(true)

    // Загружаем погоду для выбранной даты
    loadWeather(date)
  }

  // Обработка клика на событие для редактирования
  const handleEventClick = (event: CalendarEvent, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation() // Предотвращаем клик на дату
    }
    // Парсим дату из строки формата YYYY-MM-DD
    const [year, month, day] = event.date.split('-').map(Number)
    const eventDate = new Date(year, month - 1, day)

    setEditingEvent(event)
    setEventType(event.event_type)
    setSelectedOutfit(event.outfitId || null)
    setSelectedDate(eventDate)
    setIsModalOpen(true)
  }

  // Сохранение события
  const handleSaveEvent = async () => {
    if (!selectedDate || !eventType || !user?.id || !isAuthenticated) return

    const dateKey = formatDateKey(selectedDate)
    const dateEvents = getEventsForDate(selectedDate)

    try {
      if (editingEvent) {
        // Обновляем существующее событие через API
        const response = await apiRequest(USER_ENDPOINTS.calendarEventDetail(editingEvent.id), {
          method: 'PATCH',
          body: JSON.stringify({
            date: dateKey,
            event_type: eventType,
            outfit_id: selectedOutfit || null
          }),
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (response.ok) {
          await loadEvents() // Перезагружаем события
        } else {
          const errorData = await response.json()
          alert(errorData.error || 'Ошибка обновления события')
          return
        }
      } else {
        // Проверяем, не превышен ли лимит в 3 события
        if (dateEvents.length >= 3) {
          alert('На одну дату можно добавить максимум 3 события')
          return
        }

        // Создаем новое событие через API
        const response = await apiRequest(USER_ENDPOINTS.calendarEvents, {
          method: 'POST',
          body: JSON.stringify({
            user_id: user?.id,
            date: dateKey,
            event_type: eventType,
            outfit_id: selectedOutfit || null
          }),
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (response.ok) {
          await loadEvents() // Перезагружаем события
        } else {
          const errorData = await response.json()
          alert(errorData.error || 'Ошибка создания события')
          return
        }
      }

      setIsModalOpen(false)
      setSelectedDate(null)
      setEventType('')
      setSelectedOutfit(null)
      setEditingEvent(null)
    } catch (error) {
      console.error('Error saving event:', error)
      alert('Ошибка сохранения события')
    }
  }

  // Удаление события
  const handleDeleteEvent = async () => {
    if (!editingEvent || !user?.id || !isAuthenticated) return

    try {
      const response = await apiRequest(USER_ENDPOINTS.calendarEventDetail(editingEvent.id), {
        method: 'DELETE',
      })

      if (response.ok || response.status === 204) {
        await loadEvents() // Перезагружаем события
        setIsModalOpen(false)
        setSelectedDate(null)
        setEventType('')
        setSelectedOutfit(null)
        setEditingEvent(null)
      } else {
        alert('Ошибка удаления события')
      }
    } catch (error) {
      console.error('Error deleting event:', error)
      alert('Ошибка удаления события')
    }
  }

  // Форматирование даты для отображения
  const formatDate = (date: Date) => {
    return `${date.getDate()} ${monthNames[date.getMonth()]} ${date.getFullYear()}`
  }

  return (
    <section style={{
      width: '100%',
      maxWidth: '100%',
      margin: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: 24
    }}>
      {/* Header с заголовком, селектором месяца и карточками статистики */}
      <div className="calendar-header" style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 20,
        padding: '24px 28px',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        {/* Заголовок */}
        <h1 style={{
          margin: 0,
          fontSize: 32,
          fontWeight: 600,
          color: isDark ? '#FFFFFF' : 'var(--color-text)'
        }}>
          Календарь стиля
        </h1>

        {/* Одна строка: селектор месяца + карточки статистики (квадратики — фиксированного размера) */}
        <div style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
          width: '100%'
        }}>
          {/* Селектор месяца — компактный, по ширине содержимого */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 0,
            borderRadius: 10,
            overflow: 'hidden',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`,
            boxShadow: isDark ? '0 2px 6px rgba(0,0,0,0.1)' : '0 2px 6px rgba(78,59,123,0.1)',
            background: isDark ? '#4F4B66' : '#fff'
          }}>
            <button
              onClick={canGoToPreviousMonth ? goToPreviousMonth : undefined}
              disabled={!canGoToPreviousMonth}
              style={{
                width: 36,
                height: 36,
                border: 'none',
                background: canGoToPreviousMonth
                  ? (isDark ? '#444559' : '#4E3B7B')
                  : (isDark ? 'rgba(68,69,89,0.3)' : 'rgba(78,59,123,0.3)'),
                color: '#fff',
                cursor: canGoToPreviousMonth ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 14,
                transition: 'all 0.2s',
                opacity: canGoToPreviousMonth ? 1 : 0.5
              }}
              onMouseEnter={(e) => {
                if (canGoToPreviousMonth) {
                  e.currentTarget.style.background = isDark ? '#555569' : '#5E4B8B'
                }
              }}
              onMouseLeave={(e) => {
                if (canGoToPreviousMonth) {
                  e.currentTarget.style.background = isDark ? '#444559' : '#4E3B7B'
                }
              }}
            >
              ←
            </button>
            <div style={{
              padding: '8px 16px',
              background: isDark ? '#4F4B66' : '#fff',
              color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
              fontWeight: 700,
              fontSize: 14,
              minWidth: 120,
              textAlign: 'center'
            }}>
              {monthNames[month]} {year}
            </div>
            <button
              onClick={goToNextMonth}
              style={{
                width: 36,
                height: 36,
                border: 'none',
                background: isDark ? '#444559' : '#4E3B7B',
                color: '#fff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 14,
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = isDark ? '#555569' : '#5E4B8B'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = isDark ? '#444559' : '#4E3B7B'
              }}
            >
              →
            </button>
          </div>

          {/* Карточки статистики — фиксированный размер, не растягиваются */}
          <div className="calendar-stats" style={{
            display: 'flex',
            flexDirection: 'row',
            gap: 8,
            flexShrink: 0
          }}>
            {/* Всего событий */}
            <div style={{
              padding: '6px 10px',
              borderRadius: 8,
              width: 100,
              minWidth: 100,
              maxWidth: 100,
              boxSizing: 'border-box',
              background: isDark ? '#4F4B66' : 'rgba(200,179,253,0.15)',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.15)'}`,
              boxShadow: isDark ? '0 2px 6px rgba(0,0,0,0.08)' : '0 2px 6px rgba(78,59,123,0.08)'
            }}>
              <div style={{
                fontSize: 11,
                fontWeight: 700,
                color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                marginBottom: 4
              }}>
                Всего событий
              </div>
              <div style={{
                width: 40,
                height: 26,
                borderRadius: 6,
                background: isDark ? '#5A566E' : '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
                fontWeight: 700,
                color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B'
              }}>
                {events.length}
              </div>
            </div>

            {/* Типов событий */}
            <div style={{
              padding: '6px 10px',
              borderRadius: 8,
              width: 100,
              minWidth: 100,
              maxWidth: 100,
              boxSizing: 'border-box',
              background: isDark ? '#4F4B66' : 'rgba(200,179,253,0.15)',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.15)'}`,
              boxShadow: isDark ? '0 2px 6px rgba(0,0,0,0.08)' : '0 2px 6px rgba(78,59,123,0.08)'
            }}>
              <div style={{
                fontSize: 11,
                fontWeight: 700,
                color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                marginBottom: 4
              }}>
                Типов событий
              </div>
              <div style={{
                width: 40,
                height: 26,
                borderRadius: 6,
                background: isDark ? '#5A566E' : '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
                fontWeight: 700,
                color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B'
              }}>
                {new Set(events.map(e => e.event_type)).size}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Календарная сетка */}
      <Card style={{
        padding: 0,
        borderRadius: 16,
        background: isDark ? '#4F4B66' : 'rgba(200,179,253,0.12)',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.15)'}`,
        boxShadow: isDark ? '0 4px 16px rgba(0,0,0,0.15)' : '0 4px 16px rgba(78,59,123,0.12)',
        overflow: 'hidden'
      }}>
        <div className="calendar-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 0
        }}>
          {/* Заголовки дней недели */}
          {weekDays.map((day, idx) => (
            <div
              key={day}
              style={{
                padding: 16,
                fontWeight: 700,
                color: isDark ? '#ffffff' : '#4E3B7B',
                textAlign: 'center',
                borderBottom: `1px solid ${isDark ? 'rgba(240,230,255,0.45)' : 'rgba(78,59,123,0.15)'}`,
                borderRight: idx < 6 ? `1px solid ${isDark ? 'rgba(240,230,255,0.45)' : 'rgba(78,59,123,0.15)'}` : 'none',
                background: isDark ? '#6E617A' : 'rgba(200,179,253,0.08)'
              }}
            >
              {day}
            </div>
          ))}

          {/* Дни календаря */}
          {calendarDays.map((item, idx) => {
            const col = idx % 7
            const dayEvents = getEventsForDate(item.date)
            return (
              <div
                key={idx}
                className="calendar-day"
                onClick={() => handleDateClick(item.date, item.isCurrentMonth)}
                style={{
                  minHeight: 100,
                  padding: 12,
                  background: item.isToday
                    ? (isDark ? 'rgba(230,220,255,0.75)' : 'rgba(200,179,253,0.3)')
                    : isDark
                      ? (item.isCurrentMonth ? '#6E617A' : '#5A5468')
                      : (item.isCurrentMonth ? 'transparent' : 'transparent'),
                  borderBottom: item.isToday
                    ? 'none'
                    : `1px solid ${isDark ? 'rgba(240,230,255,0.45)' : 'rgba(78,59,123,0.1)'}`,
                  borderRight: item.isToday
                    ? 'none'
                    : (col < 6 ? `1px solid ${isDark ? 'rgba(240,230,255,0.45)' : 'rgba(78,59,123,0.1)'}` : 'none'),
                  border: item.isToday
                    ? (isDark
                      ? '2px solid rgba(200,179,253,0.8)'
                      : '2px solid rgba(78,59,123,0.6)')
                    : 'none',
                  borderRadius: item.isToday ? 8 : 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  cursor: item.isCurrentMonth ? 'pointer' : 'default',
                  transition: 'all 0.2s',
                  position: 'relative'
                }}
                onMouseEnter={(e) => {
                  if (item.isCurrentMonth && !item.isToday) {
                    e.currentTarget.style.background = isDark
                      ? 'rgba(126,118,160,0.9)'
                      : 'rgba(200,179,253,0.1)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (item.isCurrentMonth) {
                    e.currentTarget.style.background = item.isToday
                      ? (isDark ? 'rgba(230,220,255,0.75)' : 'rgba(200,179,253,0.3)')
                      : isDark ? (item.isCurrentMonth ? '#6E617A' : '#5A5468') : 'transparent'
                  }
                }}
              >
                <div style={{
                  fontWeight: item.isToday ? 900 : item.isCurrentMonth ? 800 : 400,
                  color: item.isToday
                    ? (isDark ? '#4E3B7B' : '#4E3B7B')
                    : item.isCurrentMonth
                      ? (isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B')
                      : (isDark ? 'rgba(240,238,252,0.4)' : 'rgba(78,59,123,0.2)'),
                  fontSize: item.isToday ? 20 : item.isCurrentMonth ? 18 : 14,
                  textAlign: 'center',
                  width: '100%',
                  marginBottom: dayEvents.length > 0 ? 4 : 0
                }}>
                  {item.isCurrentMonth ? item.day : ''}
                </div>
                {dayEvents.length > 0 && item.isCurrentMonth && (
                  <div style={{
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2
                  }}>
                    {dayEvents.slice(0, 3).map((event) => (
                      <div
                        key={event.id}
                        onClick={(e) => handleEventClick(event, e)}
                        style={{
                          width: '100%',
                          padding: '3px 6px',
                          borderRadius: 4,
                          background: isDark ? 'rgba(78,59,123,0.3)' : 'rgba(200,179,253,0.3)',
                          fontSize: 9,
                          fontWeight: 600,
                          color: isDark ? '#4E3B7B' : '#4E3B7B',
                          textAlign: 'center',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = isDark ? 'rgba(78,59,123,0.5)' : 'rgba(200,179,253,0.5)'
                          e.currentTarget.style.transform = 'scale(1.05)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = isDark ? 'rgba(78,59,123,0.3)' : 'rgba(200,179,253,0.3)'
                          e.currentTarget.style.transform = 'scale(1)'
                        }}
                      >
                        {event.event_type}
                      </div>
                    ))}
                    {dayEvents.length >= 3 && (
                      <div style={{
                        fontSize: 8,
                        color: isDark ? 'rgba(68,69,89,0.6)' : 'rgba(78,59,123,0.6)',
                        textAlign: 'center',
                        marginTop: 2
                      }}>
                        +{dayEvents.length - 3} еще
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Card>

      {/* Модальное окно для добавления события */}
      {isModalOpen && selectedDate && (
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
              setIsModalOpen(false)
            }
          }}
        >
          <Card className="calendar-modal-content" style={{
            maxWidth: 700,
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            position: 'relative',
            background: isDark ? '#4F4B66' : '#fff',
            borderRadius: 16
          }}>
            <div style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                <div>
                  <h2 style={{
                    margin: 0,
                    fontSize: 24,
                    fontWeight: 700,
                    color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B'
                  }}>
                    {editingEvent ? 'Редактировать событие' : 'Добавить событие'}
                  </h2>
                  <div style={{
                    fontSize: 16,
                    fontWeight: 600,
                    color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                    marginTop: 4,
                    opacity: 0.8
                  }}>
                    {formatDate(selectedDate)}
                  </div>
                  {selectedDate && !editingEvent && (
                    <div style={{
                      fontSize: 12,
                      fontWeight: 500,
                      color: isDark ? 'rgba(240,238,252,0.9)' : '#4E3B7B',
                      marginTop: 4,
                      opacity: 0.6
                    }}>
                      Событий на эту дату: {getEventsForDate(selectedDate).length} / 3
                    </div>
                  )}
                </div>
                <button
                  onClick={() => {
                    setIsModalOpen(false)
                    setEditingEvent(null)
                    setWeatherData(null)
                    setWeatherRecommendations(null)
                  }}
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

              {/* Список существующих событий на эту дату (если не редактируем) */}
              {selectedDate && !editingEvent && getEventsForDate(selectedDate).length > 0 && (
                <div style={{
                  marginBottom: 20,
                  padding: 16,
                  background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                  borderRadius: 12,
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`
                }}>
                  <div style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                    marginBottom: 12
                  }}>
                    События на эту дату ({getEventsForDate(selectedDate).length} / 3):
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {getEventsForDate(selectedDate).map((event) => {
                      const outfit = favoriteOutfits.find(o => o.id === event.outfitId)
                      return (
                        <div
                          key={event.id}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEventClick(event, e)
                          }}
                          style={{
                            padding: 12,
                            borderRadius: 8,
                            background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)',
                            border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`,
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.3)'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)'
                          }}
                        >
                          <div style={{
                            fontWeight: 600,
                            fontSize: 14,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                            marginBottom: 4
                          }}>
                            {event.event_type}
                          </div>
                          {outfit && (
                            <div style={{
                              fontSize: 11,
                              color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                              opacity: 0.7
                            }}>
                              Образ: {outfit.name}
                            </div>
                          )}
                          <div style={{
                            fontSize: 10,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                            opacity: 0.5,
                            marginTop: 4
                          }}>
                            Нажмите для редактирования
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Блок с погодой и рекомендациями (только для дат в пределах 10 дней) */}
              {!editingEvent && selectedDate && isDateWithin10Days(selectedDate) && weatherData && (
                <div style={{
                  marginBottom: 20,
                  padding: 16,
                  borderRadius: 12,
                  background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`
                }}>
                  <div style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                    marginBottom: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}>
                    🌤️ Погода на {formatDate(selectedDate!)}
                  </div>

                  {loadingWeather ? (
                    <div style={{ textAlign: 'center', padding: 20, color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B' }}>
                      Загрузка погоды...
                    </div>
                  ) : weatherData ? (
                    <>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        marginBottom: 12
                      }}>
                        {weatherData.icon && (
                          <img
                            src={getWeatherIconUrl(weatherData.icon)}
                            alt={weatherData.description}
                            style={{ width: 50, height: 50 }}
                          />
                        )}
                        <div>
                          <div style={{
                            fontSize: 24,
                            fontWeight: 700,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B'
                          }}>
                            {weatherData.temperature}°C
                          </div>
                          <div style={{
                            fontSize: 14,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                            opacity: 0.8
                          }}>
                            {weatherData.description}
                          </div>
                          <div style={{
                            fontSize: 12,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                            opacity: 0.6
                          }}>
                            Ощущается как {weatherData.feelsLike}°C • {weatherData.city}
                          </div>
                        </div>
                      </div>

                      {weatherRecommendations && (
                        <div style={{
                          marginTop: 16,
                          paddingTop: 16,
                          borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`
                        }}>
                          <div style={{
                            fontSize: 14,
                            fontWeight: 700,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                            marginBottom: 8
                          }}>
                            💡 Рекомендации по образу:
                          </div>
                          <div style={{
                            fontSize: 12,
                            color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                            marginBottom: 8
                          }}>
                            <strong>Стиль:</strong> {weatherRecommendations.style === 'casual' ? 'Casual' : weatherRecommendations.style === 'classic' ? 'Classic' : 'Smart'}
                          </div>
                          {weatherRecommendations.recommendations.length > 0 && (
                            <div style={{
                              fontSize: 12,
                              color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                              marginBottom: 8
                            }}>
                              <strong>Рекомендации:</strong>
                              <ul style={{ marginTop: 4, paddingLeft: 20, opacity: 0.8 }}>
                                {weatherRecommendations.recommendations.map((rec, idx) => (
                                  <li key={idx}>{rec}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {weatherRecommendations.colors.length > 0 && (
                            <div style={{
                              fontSize: 12,
                              color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B'
                            }}>
                              <strong>Рекомендуемые цвета:</strong> {weatherRecommendations.colors.join(', ')}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  ) : null}
                </div>
              )}

              {/* Показываем форму для редактирования или создания (если меньше 3 событий) */}
              {editingEvent || (selectedDate && getEventsForDate(selectedDate).length < 3) ? (
                <form onSubmit={(e) => {
                  e.preventDefault()
                  handleSaveEvent()
                }} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {/* Тип мероприятия */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{
                      color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                      fontWeight: 700,
                      fontSize: 15
                    }}>
                      Тип мероприятия
                    </label>
                    <input
                      type="text"
                      value={eventType}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[0-9]/g, '')
                        setEventType(value)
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
                      onFocus={(e) => {
                        if (isDark) {
                          e.currentTarget.style.borderBottomColor = '#444559'
                          e.currentTarget.style.borderBottomWidth = '3px'
                        } else {
                          e.currentTarget.style.borderColor = '#4E3B7B'
                          e.currentTarget.style.boxShadow = '0 0 0 3px rgba(78,59,123,0.1)'
                        }
                      }}
                      onBlur={(e) => {
                        if (isDark) {
                          e.currentTarget.style.borderBottomColor = '#D0D0D0'
                          e.currentTarget.style.borderBottomWidth = '2px'
                        } else {
                          e.currentTarget.style.borderColor = 'rgba(78,59,123,0.2)'
                          e.currentTarget.style.boxShadow = 'none'
                        }
                      }}
                    />
                  </div>

                  {/* Выбор образа */}
                  {favoriteOutfits.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <label style={{
                        color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                        fontWeight: 700,
                        fontSize: 15
                      }}>
                        Выбрать образ из избранных (необязательно)
                      </label>
                      <Grid cols={2} gap={12}>
                        {favoriteOutfits.map((outfit) => (
                          <div
                            key={outfit.id}
                            onClick={() => setSelectedOutfit(selectedOutfit === outfit.id ? null : outfit.id)}
                            style={{
                              padding: 16,
                              borderRadius: 12,
                              border: `2px solid ${selectedOutfit === outfit.id
                                ? (isDark ? '#444559' : '#4E3B7B')
                                : (isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)')
                                }`,
                              background: selectedOutfit === outfit.id
                                ? (isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.2)')
                                : (isDark ? '#fff' : '#fff'),
                              cursor: 'pointer',
                              transition: 'all 0.2s'
                            }}
                          >
                            {/* Отображаем фотографии вещей вместо одного изображения */}
                            {outfit.outfit && outfit.outfit.length > 0 ? (
                              <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(3, 1fr)',
                                gap: 4,
                                marginBottom: 12
                              }}>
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
                                        background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)',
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
                              <div style={{
                                width: '100%',
                                height: 120,
                                borderRadius: 8,
                                marginBottom: 12,
                                overflow: 'hidden',
                                background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}>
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
                              <div style={{
                                width: '100%',
                                height: 120,
                                borderRadius: 8,
                                marginBottom: 12,
                                background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 48
                              }}>
                                👔
                              </div>
                            )}
                            <div style={{
                              fontWeight: 700,
                              fontSize: 14,
                              color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                              textAlign: 'center',
                              marginBottom: 4
                            }}>
                              {outfit.name}
                            </div>
                            <div style={{
                              fontSize: 12,
                              color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                              textAlign: 'center',
                              opacity: 0.7
                            }}>
                              {outfit.description}
                            </div>
                            {outfit.occasion && (
                              <div style={{
                                fontSize: 11,
                                color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                                textAlign: 'center',
                                opacity: 0.6,
                                marginTop: 4
                              }}>
                                {outfit.occasion}
                              </div>
                            )}
                          </div>
                        ))}
                      </Grid>
                    </div>
                  ) : (
                    <div style={{
                      padding: 24,
                      borderRadius: 12,
                      background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                      border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`,
                      textAlign: 'center'
                    }}>
                      <div style={{
                        fontSize: 48,
                        marginBottom: 12
                      }}>
                        👔
                      </div>
                      <div style={{
                        fontWeight: 700,
                        fontSize: 14,
                        color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                        marginBottom: 8
                      }}>
                        Пока нет избранных образов
                      </div>
                      <div style={{
                        fontSize: 12,
                        color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                        opacity: 0.7
                      }}>
                        Создайте образы на странице "Создать образ" и добавьте их в избранные
                      </div>
                    </div>
                  )}

                  {/* Кнопки */}
                  <div style={{
                    display: 'flex',
                    gap: 12,
                    justifyContent: 'flex-end',
                    marginTop: 8,
                    paddingTop: 20,
                    borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.1)'}`
                  }}>
                    {editingEvent && (
                      <Button
                        variant="ghost"
                        type="button"
                        onClick={handleDeleteEvent}
                        style={{
                          color: isDark ? '#d32f2f' : '#d32f2f'
                        }}
                      >
                        Удалить
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      type="button"
                      onClick={() => {
                        setIsModalOpen(false)
                        setEditingEvent(null)
                      }}
                    >
                      Отмена
                    </Button>
                    <Button
                      type="submit"
                      size="lg"
                      disabled={!eventType || (selectedDate && !editingEvent && getEventsForDate(selectedDate).length >= 3)}
                    >
                      {editingEvent ? 'Сохранить изменения' : 'Сохранить'}
                    </Button>
                  </div>
                </form>
              ) : (
                <div style={{
                  padding: 24,
                  borderRadius: 12,
                  background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`,
                  textAlign: 'center'
                }}>
                  <div style={{
                    fontSize: 48,
                    marginBottom: 12
                  }}>
                    ✅
                  </div>
                  <div style={{
                    fontWeight: 700,
                    fontSize: 14,
                    color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                    marginBottom: 8
                  }}>
                    На эту дату уже добавлено 3 события
                  </div>
                  <div style={{
                    fontSize: 12,
                    color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                    opacity: 0.7
                  }}>
                    Вы можете редактировать существующие события, нажав на них выше
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </section>
  )
}
