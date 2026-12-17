import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { MONTH_NAMES, useCalendarEvents } from './hooks/useCalendarEvents'
import CalendarHeader from './components/CalendarHeader'
import CalendarGrid from './components/CalendarGrid'
import CalendarSidebar from './components/CalendarSidebar'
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
  } = useCalendarEvents({ userId: user?.id, isAuthenticated })

  const uniqueEventTypesCount = new Set(events.map((e) => e.event_type)).size
  const eventsForSelectedDate = selectedDate ? getEventsForDate(selectedDate) : []

  // Events inside the currently viewed month
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}-`
  const monthEventsCount = events.filter((e) => e.date.startsWith(monthPrefix)).length

  // Next upcoming event label
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const nextEvent = [...events]
    .filter((e) => e.date >= todayKey)
    .sort((a, b) => a.date.localeCompare(b.date))[0]

  const nextEventLabel = nextEvent
    ? (() => {
        const [, m, d] = nextEvent.date.split('-').map(Number)
        return `${d} ${MONTH_NAMES[(m || 1) - 1].slice(0, 3).toLowerCase()} · ${nextEvent.event_type}`
      })()
    : null

  const handlePlanToday = () => {
    const now = new Date()
    handleDateClick(now, true)
  }

  return (
    <section
      style={{
        width: '100%',
        maxWidth: 1120,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        paddingBottom: 48,
      }}
    >
      <CalendarHeader
        year={year}
        month={month}
        canGoToPreviousMonth={canGoToPreviousMonth}
        isDark={isDark}
        monthEventsCount={monthEventsCount}
        totalEvents={events.length}
        uniqueEventTypesCount={uniqueEventTypesCount}
        nextEventLabel={nextEventLabel}
        onPreviousMonth={goToPreviousMonth}
        onNextMonth={goToNextMonth}
        onToday={goToToday}
        onQuickAdd={handlePlanToday}
      />

      {/* 2-Column Workspace: Calendar Grid + Upcoming Sidebar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(280px, 320px)',
          gap: 20,
          alignItems: 'start',
        }}
        className="calendar-workspace"
      >
        <CalendarGrid
          calendarDays={calendarDays}
          isDark={isDark}
          getEventsForDate={getEventsForDate}
          onDateClick={handleDateClick}
          onEventClick={handleEventClick}
        />

        <CalendarSidebar
          events={events}
          isDark={isDark}
          onEventClick={(ev) => handleEventClick(ev)}
          onPlanToday={handlePlanToday}
        />
      </div>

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
