import { useState } from 'react'
import type { CalendarDay, CalendarEvent } from '../../../types/calendar'
import { WEEK_DAYS } from '../hooks/useCalendarEvents'

interface CalendarGridProps {
  calendarDays: CalendarDay[]
  isDark: boolean
  getEventsForDate: (date: Date) => CalendarEvent[]
  onDateClick: (date: Date, isCurrentMonth: boolean) => void
  onEventClick: (event: CalendarEvent, e: React.MouseEvent) => void
}

export function getEventPillTheme(eventType: string, isDark: boolean) {
  const lower = (eventType || '').toLowerCase()
  if (lower.includes('работ') || lower.includes('офис') || lower.includes('встреч') || lower.includes('делов')) {
    return {
      icon: '💼',
      bg: isDark ? 'rgba(200, 122, 134, 0.25)' : 'rgba(200, 122, 134, 0.12)',
      color: isDark ? '#C7D2FE' : '#4338CA',
      border: isDark ? 'rgba(200, 122, 134, 0.4)' : 'rgba(200, 122, 134, 0.25)',
    }
  }
  if (lower.includes('свидан') || lower.includes('вечерин') || lower.includes('праздн') || lower.includes('ужин') || lower.includes('ресторан')) {
    return {
      icon: '✨',
      bg: isDark ? 'rgba(183, 102, 115, 0.24)' : 'rgba(183, 102, 115, 0.12)',
      color: isDark ? '#FBCFE8' : '#BE185D',
      border: isDark ? 'rgba(183, 102, 115, 0.4)' : 'rgba(183, 102, 115, 0.24)',
    }
  }
  if (lower.includes('спорт') || lower.includes('трен') || lower.includes('зал') || lower.includes('бег')) {
    return {
      icon: '🏃',
      bg: isDark ? 'rgba(16, 185, 129, 0.24)' : 'rgba(16, 185, 129, 0.12)',
      color: isDark ? '#A7F3D0' : '#047857',
      border: isDark ? 'rgba(16, 185, 129, 0.4)' : 'rgba(16, 185, 129, 0.25)',
    }
  }
  if (lower.includes('поезд') || lower.includes('путеш') || lower.includes('отпуск')) {
    return {
      icon: '✈️',
      bg: isDark ? 'rgba(245, 158, 11, 0.24)' : 'rgba(245, 158, 11, 0.14)',
      color: isDark ? '#FDE68A' : '#B45309',
      border: isDark ? 'rgba(245, 158, 11, 0.4)' : 'rgba(245, 158, 11, 0.28)',
    }
  }
  return {
    icon: '👗',
    bg: isDark ? 'rgba(200, 122, 134, 0.26)' : 'rgba(200, 122, 134, 0.11)',
    color: isDark ? '#EADCE0' : '#A95C69',
    border: isDark ? 'rgba(200, 122, 134, 0.42)' : 'rgba(200, 122, 134, 0.24)',
  }
}

export default function CalendarGrid({
  calendarDays,
  isDark,
  getEventsForDate,
  onDateClick,
  onEventClick,
}: CalendarGridProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const surfaceBg = isDark ? 'rgba(30, 32, 46, 0.92)' : '#FFFFFF'
  const headerBg = isDark ? 'rgba(255, 255, 255, 0.035)' : '#FAF9FE'
  const gridLine = isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(200, 122, 134, 0.09)'
  const textColor = isDark ? '#F3F1FF' : '#1E1B2E'
  const mutedDayColor = isDark ? 'rgba(243, 241, 255, 0.24)' : 'rgba(30, 27, 46, 0.25)'
  const weekendColor = isDark ? '#F472B6' : '#A35562'

  return (
    <div
      style={{
        width: '100%',
        borderRadius: 22,
        background: surfaceBg,
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.09)' : 'rgba(200, 122, 134,0.12)'}`,
        boxShadow: isDark
          ? '0 10px 30px rgba(0, 0, 0, 0.3)'
          : '0 10px 30px rgba(200, 122, 134, 0.07)',
        overflow: 'hidden',
      }}
    >
      <div
        className="calendar-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          width: '100%',
        }}
      >
        {/* Weekday Headers */}
        {WEEK_DAYS.map((day, idx) => {
          const isWeekend = idx >= 5
          return (
            <div
              key={day}
              style={{
                padding: '13px 8px',
                fontSize: 12,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: 0.8,
                color: isWeekend ? weekendColor : isDark ? 'rgba(243,241,255,0.68)' : '#5B4B8A',
                textAlign: 'center',
                background: headerBg,
                borderBottom: `1px solid ${gridLine}`,
                borderRight: idx < 6 ? `1px solid ${gridLine}` : 'none',
              }}
            >
              {day}
            </div>
          )
        })}

        {/* Day Cells */}
        {calendarDays.map((item, idx) => {
          const col = idx % 7
          const isWeekend = col >= 5
          const isHovered = hoveredIdx === idx && item.isCurrentMonth
          const dayEvents = item.isCurrentMonth ? getEventsForDate(item.date) : []

          const cellBg = item.isToday
            ? isDark
              ? 'rgba(200, 122, 134, 0.18)'
              : 'rgba(200, 122, 134, 0.06)'
            : isHovered
              ? isDark
                ? 'rgba(255, 255, 255, 0.045)'
                : '#F7F5FE'
              : !item.isCurrentMonth
                ? isDark
                  ? 'rgba(0, 0, 0, 0.14)'
                  : 'rgba(248, 247, 252, 0.6)'
                : 'transparent'

          return (
            <div
              key={idx}
              className="calendar-day"
              onClick={() => onDateClick(item.date, item.isCurrentMonth)}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                minHeight: 108,
                padding: '10px 8px 8px',
                background: cellBg,
                borderBottom: idx < 35 ? `1px solid ${gridLine}` : 'none',
                borderRight: col < 6 ? `1px solid ${gridLine}` : 'none',
                boxShadow: item.isToday
                  ? `inset 0 0 0 2px ${isDark ? '#D48894' : '#C87A86'}`
                  : 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                cursor: item.isCurrentMonth ? 'pointer' : 'default',
                transition: 'background 0.15s ease',
                position: 'relative',
                minWidth: 0,
              }}
            >
              {/* Top Row: Day number + subtle + button on hover */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  className="calendar-day-number"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 13.5,
                    fontWeight: item.isToday ? 800 : item.isCurrentMonth ? 700 : 500,
                    background: item.isToday
                      ? '#C87A86'
                      : 'transparent',
                    color: item.isToday
                      ? '#FFFFFF'
                      : !item.isCurrentMonth
                        ? mutedDayColor
                        : isWeekend
                          ? weekendColor
                          : textColor,
                  }}
                >
                  {item.day}
                </div>

                {isHovered && dayEvents.length < 3 && (
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: isDark ? 'rgba(200, 122, 134,0.35)' : 'rgba(200, 122, 134,0.12)',
                      color: isDark ? '#EADCE0' : '#C87A86',
                      fontSize: 14,
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      lineHeight: 1,
                    }}
                  >
                    +
                  </span>
                )}
              </div>

              {/* Event Pills */}
              {dayEvents.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    width: '100%',
                    minWidth: 0,
                  }}
                >
                  {dayEvents.slice(0, 2).map((event) => {
                    const pill = getEventPillTheme(event.event_type, isDark)
                    return (
                      <div
                        key={event.id}
                        onClick={(e) => onEventClick(event, e)}
                        title={event.event_type}
                        style={{
                          padding: '4px 7px',
                          borderRadius: 7,
                          background: pill.bg,
                          border: `1px solid ${pill.border}`,
                          color: pill.color,
                          fontSize: 11,
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          overflow: 'hidden',
                          whiteSpace: 'nowrap',
                          textOverflow: 'ellipsis',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ flexShrink: 0, fontSize: 11 }}>{pill.icon}</span>
                        <span
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {event.event_type}
                        </span>
                      </div>
                    )
                  })}
                  {dayEvents.length > 2 && (
                    <div
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: isDark ? '#C4B5FD' : '#C87A86',
                        paddingLeft: 4,
                      }}
                    >
                      +{dayEvents.length - 2} ещё
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
