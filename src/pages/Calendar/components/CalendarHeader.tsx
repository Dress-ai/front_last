import { MONTH_NAMES } from '../hooks/useCalendarEvents'

interface CalendarHeaderProps {
  year: number
  month: number
  canGoToPreviousMonth: boolean
  isDark: boolean
  monthEventsCount: number
  totalEvents: number
  uniqueEventTypesCount: number
  nextEventLabel: string | null
  onPreviousMonth: () => void
  onNextMonth: () => void
  onToday: () => void
  onQuickAdd: () => void
}

export default function CalendarHeader({
  year,
  month,
  canGoToPreviousMonth,
  isDark,
  monthEventsCount,
  totalEvents,
  uniqueEventTypesCount,
  nextEventLabel,
  onPreviousMonth,
  onNextMonth,
  onToday,
  onQuickAdd,
}: CalendarHeaderProps) {
  const surfaceBg = isDark ? 'rgba(30, 32, 46, 0.92)' : '#FFFFFF'
  const tileBg = isDark ? 'rgba(255, 255, 255, 0.04)' : '#F8F7FC'
  const borderColor = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(124, 58, 237, 0.12)'
  const textColor = isDark ? '#F3F1FF' : '#1E1B2E'
  const mutedColor = isDark ? 'rgba(243, 241, 255, 0.62)' : 'rgba(30, 27, 46, 0.58)'

  return (
    <div
      style={{
        width: '100%',
        borderRadius: 22,
        overflow: 'hidden',
        background: surfaceBg,
        border: `1px solid ${borderColor}`,
        boxShadow: isDark
          ? '0 12px 32px rgba(0, 0, 0, 0.35)'
          : '0 12px 32px rgba(124, 58, 237, 0.08)',
      }}
    >
      {/* Gradient Banner */}
      <div
        style={{
          padding: '22px 26px',
          background: isDark
            ? 'linear-gradient(135deg, #2D1F5E 0%, #4C2A85 52%, #6B2158 100%)'
            : 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 48%, #EC4899 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div style={{ minWidth: 220 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: 999,
              background: 'rgba(255, 255, 255, 0.18)',
              backdropFilter: 'blur(6px)',
              color: '#FFFFFF',
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 0.6,
              marginBottom: 8,
            }}
          >
            📅 ПЛАНИРОВЩИК ОБРАЗОВ · DRESSAI
          </div>
          <h1
            style={{
              margin: 0,
              fontSize: 28,
              fontWeight: 800,
              color: '#FFFFFF',
              letterSpacing: -0.4,
            }}
          >
            Календарь стиля
          </h1>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: 13.5,
              color: 'rgba(255, 255, 255, 0.86)',
            }}
          >
            Планируйте луки по дням с учётом прогноза погоды на 10 дней вперёд
          </p>
        </div>

        {/* Right Controls: Month Switcher + Today + Quick Add */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          {/* Month Pill */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              borderRadius: 12,
              background: 'rgba(255, 255, 255, 0.16)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              padding: 3,
              gap: 2,
            }}
          >
            <button
              type="button"
              onClick={canGoToPreviousMonth ? onPreviousMonth : undefined}
              disabled={!canGoToPreviousMonth}
              aria-label="Предыдущий месяц"
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                border: 'none',
                background: canGoToPreviousMonth ? 'rgba(255,255,255,0.2)' : 'transparent',
                color: '#FFFFFF',
                cursor: canGoToPreviousMonth ? 'pointer' : 'not-allowed',
                opacity: canGoToPreviousMonth ? 1 : 0.4,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 15,
                fontWeight: 700,
              }}
            >
              ←
            </button>
            <div
              style={{
                padding: '0 14px',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 14,
                minWidth: 130,
                textAlign: 'center',
                userSelect: 'none',
              }}
            >
              {MONTH_NAMES[month]} {year}
            </div>
            <button
              type="button"
              onClick={onNextMonth}
              aria-label="Следующий месяц"
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                border: 'none',
                background: 'rgba(255,255,255,0.2)',
                color: '#FFFFFF',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 15,
                fontWeight: 700,
              }}
            >
              →
            </button>
          </div>

          <button
            type="button"
            onClick={onToday}
            style={{
              height: 40,
              padding: '0 14px',
              borderRadius: 12,
              border: '1px solid rgba(255, 255, 255, 0.3)',
              background: 'rgba(255, 255, 255, 0.14)',
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              backdropFilter: 'blur(6px)',
            }}
          >
            Сегодня
          </button>

          <button
            type="button"
            onClick={onQuickAdd}
            style={{
              height: 40,
              padding: '0 16px',
              borderRadius: 12,
              border: 'none',
              background: '#FFFFFF',
              color: '#6D28D9',
              fontSize: 13,
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.16)',
            }}
          >
            + Запланировать
          </button>
        </div>
      </div>

      {/* Bottom KPI Strip */}
      <div
        style={{
          padding: '14px 20px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 12,
        }}
      >
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 14,
            background: tileBg,
            border: `1px solid ${borderColor}`,
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 600, color: mutedColor }}>
            📆 В этом месяце
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: textColor, marginTop: 2 }}>
            {monthEventsCount}
          </div>
        </div>

        <div
          style={{
            padding: '10px 14px',
            borderRadius: 14,
            background: tileBg,
            border: `1px solid ${borderColor}`,
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 600, color: mutedColor }}>
            🗓️ Всего событий
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#7C3AED', marginTop: 2 }}>
            {totalEvents}
          </div>
        </div>

        <div
          style={{
            padding: '10px 14px',
            borderRadius: 14,
            background: tileBg,
            border: `1px solid ${borderColor}`,
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 600, color: mutedColor }}>
            🎭 Типов поводов
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#10B981', marginTop: 2 }}>
            {uniqueEventTypesCount}
          </div>
        </div>

        <div
          style={{
            padding: '10px 14px',
            borderRadius: 14,
            background: tileBg,
            border: `1px solid ${borderColor}`,
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 600, color: mutedColor }}>
            ✨ Ближайший план
          </div>
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: nextEventLabel ? '#EC4899' : mutedColor,
              marginTop: 6,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={nextEventLabel || 'Пока нет событий'}
          >
            {nextEventLabel || 'Пока нет планов'}
          </div>
        </div>
      </div>
    </div>
  )
}
