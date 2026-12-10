import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useCalendarEvents } from './hooks/useCalendarEvents'
import CalendarHeader from './components/CalendarHeader'
import CalendarGrid from './components/CalendarGrid'
import DayOutfitModal from './components/DayOutfitModal'

export default function Calendar() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const { user, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true })
    }
  }, [isAuthenticated, isLoading, navigate])

  const {
    year,
    month,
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
    calendarDays,
    canGoToPreviousMonth,
    goToPreviousMonth,
    goToNextMonth,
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
  } = useCalendarEvents({ userId: user?.id, isAuthenticated })

  const uniqueEventTypesCount = new Set(events.map((e) => e.event_type)).size
  const eventsForSelectedDate = selectedDate ? getEventsForDate(selectedDate) : []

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
      <CalendarHeader
        year={year}
        month={month}
        canGoToPreviousMonth={canGoToPreviousMonth}
        isDark={isDark}
        totalEvents={events.length}
        uniqueEventTypesCount={uniqueEventTypesCount}
        onPreviousMonth={goToPreviousMonth}
        onNextMonth={goToNextMonth}
      />

      <CalendarGrid
        calendarDays={calendarDays}
        isDark={isDark}
        getEventsForDate={getEventsForDate}
        onDateClick={handleDateClick}
        onEventClick={handleEventClick}
      />

      <DayOutfitModal
        isOpen={isModalOpen}
        isDark={isDark}
        selectedDate={selectedDate}
        editingEvent={editingEvent}
        eventsForDate={eventsForSelectedDate}
        weatherData={weatherData}
        weatherRecommendations={weatherRecommendations}
        loadingWeather={loadingWeather}
        isWithin10Days={selectedDate ? isDateWithin10Days(selectedDate) : false}
        eventType={eventType}
        selectedOutfit={selectedOutfit}
        favoriteOutfits={favoriteOutfits}
        formatDate={formatDate}
        onClose={closeModal}
        onEventTypeChange={setEventType}
        onSelectOutfit={setSelectedOutfit}
        onSaveEvent={handleSaveEvent}
        onDeleteEvent={handleDeleteEvent}
        onEditExistingEvent={(ev) => handleEventClick(ev)}
      />
    </section>
  )
}
