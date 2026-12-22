import { useState, useEffect, useCallback } from 'react'
import { USER_ENDPOINTS, OUTFIT_ENDPOINTS, WARDROBE_ENDPOINTS, AI_ENDPOINTS, apiRequest } from '../../../config/api'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'
import { fetchWithQueryCache } from '../../../utils/queryCache'
import {
  getWeatherRecommendations,
  type WeatherData,
  type WeatherRecommendation
} from '../../../utils/weather'
import type { CalendarEvent, CalendarDay } from '../../../types/calendar'

export const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
]

export const WEEK_DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

interface UseCalendarEventsProps {
  userId?: string
  isAuthenticated: boolean
}

export function useCalendarEvents({ userId, isAuthenticated }: UseCalendarEventsProps) {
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
  const [loadingEvents, setLoadingEvents] = useState(false)

  const loadEvents = useCallback(async () => {
    if (!userId || !isAuthenticated) {
      setEvents([])
      return
    }

    try {
      setLoadingEvents(true)
      const url = `${USER_ENDPOINTS.calendarEvents}?user_id=${userId}`
      const response = await apiRequest(url, { method: 'GET' })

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
  }, [userId, isAuthenticated])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  // Load favorite outfits when modal opens
  useEffect(() => {
    const loadFavoriteOutfits = async () => {
      if (!userId || !isAuthenticated || !isModalOpen) {
        setFavoriteOutfits([])
        return
      }

      try {
        const favoritesUrl = `${OUTFIT_ENDPOINTS.outfitFavorites}${userId ? `?user_id=${userId}` : ''}`
        const response = await apiRequest(favoritesUrl, { method: 'GET' })

        if (response.ok) {
          const data = await response.json()
          const outfitsList = data.results || (Array.isArray(data) ? data : [])

          const normalizeGatewayUrl = (raw?: string | null): string | undefined =>
            normalizeMediaUrl(raw) || undefined

          const wardrobeItemsMap = new Map<string, any>()
          try {
            const cachedItems = await fetchWithQueryCache<any[]>(
              `wardrobe:items:${userId}`,
              async () => {
                const list: any[] = []
                let nextUrl: string | null = `${WARDROBE_ENDPOINTS.items}?user_id=${userId}`
                while (nextUrl) {
                  const pageResponse = await apiRequest(nextUrl, { method: 'GET' })
                  if (pageResponse.ok) {
                    const pageData = await pageResponse.json()
                    const pageItems = pageData.results || (Array.isArray(pageData) ? pageData : [])
                    list.push(...pageItems)
                    nextUrl = pageData.next ? normalizeGatewayUrl(pageData.next) || null : null
                  } else {
                    break
                  }
                }
                return list
              },
              60_000
            )
            cachedItems.forEach((item: any) => wardrobeItemsMap.set(item.id, item))
          } catch (wardrobeError) {
            console.error('Error loading wardrobe items for outfits:', wardrobeError)
          }

          const formattedOutfits = outfitsList.map((outfit: any) => {
            const imageUrl = normalizeGatewayUrl(outfit.image)

            const items = (outfit.items || []).map((outfitItem: any) => {
              const lookupId = outfitItem.wardrobe_item_id || outfitItem.id
              const wardrobeItem = wardrobeItemsMap.get(lookupId)
              if (wardrobeItem) {
                return {
                  id: wardrobeItem.id,
                  item_id: lookupId,
                  name: wardrobeItem.name,
                  image: normalizeGatewayUrl(wardrobeItem.image),
                  color: wardrobeItem.color,
                  style: wardrobeItem.style,
                  category_name: wardrobeItem.category_name
                }
              }
              return {
                id: outfitItem.id,
                item_id: lookupId,
                name: 'Вещь',
                image: undefined
              }
            })

            return {
              id: outfit.id,
              name: outfit.name,
              description: outfit.description || '',
              image: imageUrl,
              occasion: outfit.occasion,
              style: outfit.style,
              outfit: items,
              createdAt: new Date(outfit.created_at),
              compatibility_analysis: outfit.compatibility_analysis,
              confidence: outfit.confidence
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
  }, [isModalOpen, userId, isAuthenticated])

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDayOfMonth = new Date(year, month, 1)
  const firstDayWeekday = firstDayOfMonth.getDay()
  const adjustedFirstDay = firstDayWeekday === 0 ? 6 : firstDayWeekday - 1

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()

  const calendarDays: CalendarDay[] = []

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

  const goToToday = () => {
    const now = new Date()
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1))
  }

  const canGoToPreviousMonth =
    year > today.getFullYear() || (year === today.getFullYear() && month > today.getMonth())

  const formatDateKey = (date: Date): string => {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  const getEventsForDate = (date: Date): CalendarEvent[] => {
    const dateKey = formatDateKey(date)
    return events.filter((e) => e.date === dateKey)
  }

  const isDateWithin10Days = (date: Date): boolean => {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const targetDate = new Date(date)
    targetDate.setHours(0, 0, 0, 0)

    const diffTime = targetDate.getTime() - now.getTime()
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24))

    return diffDays >= 0 && diffDays <= 10
  }

  const loadWeather = async (date: Date) => {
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
      const savedCity = (localStorage.getItem('dressai_weather_city') || 'Москва').trim() || 'Москва'
      const res = await apiRequest(AI_ENDPOINTS.weather(savedCity), { method: 'GET' })
      if (!res.ok) {
        throw new Error(`Weather API error ${res.status}`)
      }
      const data = await res.json()

      const wmoCode = Number(data.weather_code ?? 3)
      const mapWmoIcon = (code: number): string => {
        if (code === 0) return '01d'
        if (code === 1) return '02d'
        if (code === 2) return '03d'
        if (code === 3) return '04d'
        if (code === 45 || code === 48) return '50d'
        if ((code >= 51 && code <= 57) || (code >= 80 && code <= 82)) return '09d'
        if (code >= 61 && code <= 67) return '10d'
        if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '13d'
        if (code >= 95) return '11d'
        return '04d'
      }

      const weather: WeatherData = {
        temperature: Math.round(Number(data.temperature_c ?? 0)),
        feelsLike: Math.round(Number(data.feels_like_c ?? data.temperature_c ?? 0)),
        description: String(data.condition || 'Облачно'),
        icon: mapWmoIcon(wmoCode),
        humidity: 60,
        windSpeed: Number(data.wind_ms ?? 0),
        city: String(data.city || savedCity)
      }
      setWeatherData(weather)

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

  const handleDateClick = (date: Date, isCurrentMonth: boolean) => {
    if (!isCurrentMonth) return

    setEditingEvent(null)
    setEventType('')
    setSelectedOutfit(null)
    setSelectedDate(date)
    setIsModalOpen(true)
    loadWeather(date)
  }

  const handleEventClick = (event: CalendarEvent, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation()
    }
    const [y, m, d] = event.date.split('-').map(Number)
    const eventDate = new Date(y, m - 1, d)

    setEditingEvent(event)
    setEventType(event.event_type)
    setSelectedOutfit(event.outfitId || null)
    setSelectedDate(eventDate)
    setIsModalOpen(true)
  }

  const handleSaveEvent = async () => {
    if (!selectedDate || !eventType || !userId || !isAuthenticated) return

    const dateKey = formatDateKey(selectedDate)
    const dateEvents = getEventsForDate(selectedDate)

    try {
      if (editingEvent) {
        const response = await apiRequest(USER_ENDPOINTS.calendarEventDetail(editingEvent.id), {
          method: 'PATCH',
          body: JSON.stringify({
            date: dateKey,
            event_type: eventType,
            outfit_id: selectedOutfit || null
          }),
          headers: {
            'Content-Type': 'application/json'
          }
        })

        if (response.ok) {
          await loadEvents()
        } else {
          const errorData = await response.json()
          alert(errorData.error || 'Ошибка обновления события')
          return
        }
      } else {
        if (dateEvents.length >= 3) {
          alert('На одну дату можно добавить максимум 3 события')
          return
        }

        const response = await apiRequest(USER_ENDPOINTS.calendarEvents, {
          method: 'POST',
          body: JSON.stringify({
            user_id: userId,
            date: dateKey,
            event_type: eventType,
            outfit_id: selectedOutfit || null
          }),
          headers: {
            'Content-Type': 'application/json'
          }
        })

        if (response.ok) {
          await loadEvents()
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

  const handleDeleteEvent = async () => {
    if (!editingEvent || !userId || !isAuthenticated) return

    try {
      const response = await apiRequest(USER_ENDPOINTS.calendarEventDetail(editingEvent.id), {
        method: 'DELETE'
      })

      if (response.ok || response.status === 204) {
        await loadEvents()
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

  const formatDate = (date: Date) => {
    return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingEvent(null)
    setWeatherData(null)
    setWeatherRecommendations(null)
  }

  return {
    year,
    month,
    currentDate,
    selectedDate,
    isModalOpen,
    eventType,
    selectedOutfit,
    favoriteOutfits,
    events,
    editingEvent,
    weatherData,
    weatherRecommendations,
    loadingWeather,
    loadingEvents,
    calendarDays,
    canGoToPreviousMonth,
    goToPreviousMonth,
    goToNextMonth,
    goToToday,
    formatDate,
    getEventsForDate,
    isDateWithin10Days,
    handleDateClick,
    handleEventClick,
    handleSaveEvent,
    handleDeleteEvent,
    setEventType,
    setSelectedOutfit,
    closeModal
  }
}
