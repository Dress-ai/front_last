import Card from '../../../components/ui/Card'
import type { CalendarDay, CalendarEvent } from '../../../types/calendar'
import { WEEK_DAYS } from '../hooks/useCalendarEvents'

interface CalendarGridProps {
  calendarDays: CalendarDay[]
  isDark: boolean
  getEventsForDate: (date: Date) => CalendarEvent[]
  onDateClick: (date: Date, isCurrentMonth: boolean) => void
  onEventClick: (event: CalendarEvent, e: React.MouseEvent) => void
}

export default function CalendarGrid({
  calendarDays,
  isDark,
  getEventsForDate,
  onDateClick,
  onEventClick
}: CalendarGridProps) {
  return (
    <Card
      style={{
        padding: 0,
        borderRadius: 16,
        background: isDark ? '#4F4B66' : 'rgba(200,179,253,0.12)',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.15)'}`,
        boxShadow: isDark ? '0 4px 16px rgba(0,0,0,0.15)' : '0 4px 16px rgba(78,59,123,0.12)',
        overflow: 'hidden'
      }}
    >
      <div
        className="calendar-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 0
        }}
      >
        {/* Days of week */}
        {WEEK_DAYS.map((day, idx) => (
          <div
            key={day}
            style={{
              padding: 16,
              fontWeight: 700,
              color: isDark ? '#ffffff' : '#4E3B7B',
              textAlign: 'center',
              borderBottom: `1px solid ${
                isDark ? 'rgba(240,230,255,0.45)' : 'rgba(78,59,123,0.15)'
              }`,
              borderRight:
                idx < 6
                  ? `1px solid ${isDark ? 'rgba(240,230,255,0.45)' : 'rgba(78,59,123,0.15)'}`
                  : 'none',
              background: isDark ? '#6E617A' : 'rgba(200,179,253,0.08)'
            }}
          >
            {day}
          </div>
        ))}

        {/* Calendar Days */}
        {calendarDays.map((item, idx) => {
          const col = idx % 7
          const dayEvents = getEventsForDate(item.date)

          return (
            <div
              key={idx}
              className="calendar-day"
              onClick={() => onDateClick(item.date, item.isCurrentMonth)}
              style={{
                minHeight: 100,
                padding: 12,
                background: item.isToday
                  ? isDark
                    ? 'rgba(230,220,255,0.75)'
                    : 'rgba(200,179,253,0.3)'
                  : isDark
                  ? item.isCurrentMonth
                    ? '#6E617A'
                    : '#5A5468'
                  : 'transparent',
                borderBottom: item.isToday
                  ? 'none'
                  : `1px solid ${isDark ? 'rgba(240,230,255,0.45)' : 'rgba(78,59,123,0.1)'}`,
                borderRight: item.isToday
                  ? 'none'
                  : col < 6
                  ? `1px solid ${isDark ? 'rgba(240,230,255,0.45)' : 'rgba(78,59,123,0.1)'}`
                  : 'none',
                border: item.isToday
                  ? isDark
                    ? '2px solid rgba(200,179,253,0.8)'
                    : '2px solid rgba(78,59,123,0.6)'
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
                    ? isDark
                      ? 'rgba(230,220,255,0.75)'
                      : 'rgba(200,179,253,0.3)'
                    : isDark
                    ? item.isCurrentMonth
                      ? '#6E617A'
                      : '#5A5468'
                    : 'transparent'
                }
              }}
            >
              <div
                style={{
                  fontWeight: item.isToday ? 900 : item.isCurrentMonth ? 800 : 400,
                  color: item.isToday
                    ? '#4E3B7B'
                    : item.isCurrentMonth
                    ? isDark
                      ? 'rgba(240,238,252,0.95)'
                      : '#4E3B7B'
                    : isDark
                    ? 'rgba(240,238,252,0.4)'
                    : 'rgba(78,59,123,0.2)',
                  fontSize: item.isToday ? 20 : item.isCurrentMonth ? 18 : 14,
                  textAlign: 'center',
                  width: '100%',
                  marginBottom: dayEvents.length > 0 ? 4 : 0
                }}
              >
                {item.isCurrentMonth ? item.day : ''}
              </div>

              {dayEvents.length > 0 && item.isCurrentMonth && (
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2
                  }}
                >
                  {dayEvents.slice(0, 3).map((event) => (
                    <div
                      key={event.id}
                      onClick={(e) => onEventClick(event, e)}
                      style={{
                        width: '100%',
                        padding: '3px 6px',
                        borderRadius: 4,
                        background: isDark ? 'rgba(78,59,123,0.3)' : 'rgba(200,179,253,0.3)',
                        fontSize: 9,
                        fontWeight: 600,
                        color: '#4E3B7B',
                        textAlign: 'center',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = isDark
                          ? 'rgba(78,59,123,0.5)'
                          : 'rgba(200,179,253,0.5)'
                        e.currentTarget.style.transform = 'scale(1.05)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = isDark
                          ? 'rgba(78,59,123,0.3)'
                          : 'rgba(200,179,253,0.3)'
                        e.currentTarget.style.transform = 'scale(1)'
                      }}
                    >
                      {event.event_type}
                    </div>
                  ))}
                  {dayEvents.length >= 3 && (
                    <div
                      style={{
                        fontSize: 8,
                        color: isDark ? 'rgba(68,69,89,0.6)' : 'rgba(78,59,123,0.6)',
                        textAlign: 'center',
                        marginTop: 2
                      }}
                    >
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
  )
}
