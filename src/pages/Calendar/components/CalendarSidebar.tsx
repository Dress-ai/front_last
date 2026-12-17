import type { CalendarEvent } from '../../../types/calendar'
import { MONTH_NAMES } from '../hooks/useCalendarEvents'
import { getEventPillTheme } from './CalendarGrid'

interface CalendarSidebarProps {
  events: CalendarEvent[]
  isDark: boolean
  onEventClick: (event: CalendarEvent) => void
  onPlanToday: () => void
}

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export default function CalendarSidebar({
  events,
  isDark,
  onEventClick,
  onPlanToday,
}: CalendarSidebarProps) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  const todayEvents = events.filter((e) => e.date === todayKey)
  const upcomingEvents = [...events]
    .filter((e) => parseLocalDate(e.date).getTime() >= today.getTime())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6)

  const surfaceBg = isDark ? 'rgba(30, 32, 46, 0.92)' : '#FFFFFF'
  const tileBg = isDark ? 'rgba(255, 255, 255, 0.04)' : '#F8F7FC'
  const borderColor = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(124, 58, 237, 0.12)'
  const textColor = isDark ? '#F3F1FF' : '#1E1B2E'
  const mutedColor = isDark ? 'rgba(243, 241, 255, 0.62)' : 'rgba(30, 27, 46, 0.58)'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Today Card */}
      <div
        style={{
          padding: 18,
          borderRadius: 20,
          background: surfaceBg,
          border: `1px solid ${borderColor}`,
          boxShadow: isDark
            ? '0 10px 28px rgba(0,0,0,0.28)'
            : '0 10px 28px rgba(124,58,237,0.06)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7C3AED', textTransform: 'uppercase', letterSpacing: 0.6 }}>
              Сегодня
            </div>
            <div style={{ fontSize: 16, fontWeight: 800, color: textColor, marginTop: 2 }}>
              {today.getDate()} {MONTH_NAMES[today.getMonth()].toLowerCase()}
            </div>
          </div>
          <button
            type="button"
            onClick={onPlanToday}
            style={{
              padding: '7px 12px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, #7C3AED, #A855F7)',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            + Добавить
          </button>
        </div>

        {todayEvents.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {todayEvents.map((ev) => {
              const pill = getEventPillTheme(ev.event_type, isDark)
              return (
                <div
                  key={ev.id}
                  onClick={() => onEventClick(ev)}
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
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700 }}>
                    {pill.icon} {ev.event_type}
                  </span>
                  {ev.outfitId && (
                    <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.85 }}>
                      Образ ✓
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div
            style={{
              padding: '14px 12px',
              borderRadius: 12,
              background: tileBg,
              border: `1px dashed ${borderColor}`,
              fontSize: 12.5,
              color: mutedColor,
              textAlign: 'center',
            }}
          >
            На сегодня образы не запланированы
          </div>
        )}
      </div>

      {/* Upcoming Events Card */}
      <div
        style={{
          padding: 18,
          borderRadius: 20,
          background: surfaceBg,
          border: `1px solid ${borderColor}`,
          boxShadow: isDark
            ? '0 10px 28px rgba(0,0,0,0.28)'
            : '0 10px 28px rgba(124,58,237,0.06)',
        }}
      >
        <div
          style={{
            fontSize: 15,
            fontWeight: 800,
            color: textColor,
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>📌 Ближайшие планы</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: mutedColor }}>
            {upcomingEvents.length}
          </span>
        </div>

        {upcomingEvents.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {upcomingEvents.map((ev) => {
              const d = parseLocalDate(ev.date)
              const pill = getEventPillTheme(ev.event_type, isDark)
              return (
                <div
                  key={ev.id}
                  onClick={() => onEventClick(ev)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 14,
                    background: tileBg,
                    border: `1px solid ${borderColor}`,
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: isDark ? 'rgba(124,58,237,0.22)' : 'rgba(124,58,237,0.1)',
                      color: isDark ? '#DDD6FE' : '#6D28D9',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ fontSize: 15, fontWeight: 800, lineHeight: 1 }}>
                      {d.getDate()}
                    </span>
                    <span style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', marginTop: 2 }}>
                      {MONTH_NAMES[d.getMonth()].slice(0, 3)}
                    </span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: textColor,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {pill.icon} {ev.event_type}
                    </div>
                    <div style={{ fontSize: 11.5, color: mutedColor, marginTop: 2 }}>
                      {ev.outfitId ? '✓ Привязан образ из избранного' : 'Образ ещё не выбран'}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div
            style={{
              padding: '18px 14px',
              borderRadius: 14,
              background: tileBg,
              border: `1px dashed ${borderColor}`,
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>🗓️</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: textColor, marginBottom: 4 }}>
              Пока нет запланированных дней
            </div>
            <div style={{ fontSize: 12, color: mutedColor, lineHeight: 1.45 }}>
              Нажмите на любую дату в календаре — покажем прогноз погоды на 10 дней и поможем привязать образ
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
