import { MONTH_NAMES } from '../hooks/useCalendarEvents'

interface CalendarHeaderProps {
  year: number
  month: number
  canGoToPreviousMonth: boolean
  isDark: boolean
  totalEvents: number
  uniqueEventTypesCount: number
  onPreviousMonth: () => void
  onNextMonth: () => void
}

export default function CalendarHeader({
  year,
  month,
  canGoToPreviousMonth,
  isDark,
  totalEvents,
  uniqueEventTypesCount,
  onPreviousMonth,
  onNextMonth
}: CalendarHeaderProps) {
  return (
    <div
      className="calendar-header"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 20,
        padding: '24px 28px',
        width: '100%',
        boxSizing: 'border-box'
      }}
    >
      <h1
        style={{
          margin: 0,
          fontSize: 32,
          fontWeight: 600,
          color: isDark ? '#FFFFFF' : 'var(--color-text)'
        }}
      >
        Календарь стиля
      </h1>

      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
          width: '100%'
        }}
      >
        {/* Month Selector */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 0,
            borderRadius: 10,
            overflow: 'hidden',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.2)'}`,
            boxShadow: isDark ? '0 2px 6px rgba(0,0,0,0.1)' : '0 2px 6px rgba(78,59,123,0.1)',
            background: isDark ? '#4F4B66' : '#fff'
          }}
        >
          <button
            onClick={canGoToPreviousMonth ? onPreviousMonth : undefined}
            disabled={!canGoToPreviousMonth}
            style={{
              width: 36,
              height: 36,
              border: 'none',
              background: canGoToPreviousMonth
                ? isDark
                  ? '#444559'
                  : '#4E3B7B'
                : isDark
                ? 'rgba(68,69,89,0.3)'
                : 'rgba(78,59,123,0.3)',
              color: '#fff',
              cursor: canGoToPreviousMonth ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
              transition: 'all 0.2s',
              opacity: canGoToPreviousMonth ? 1 : 0.5
            }}
          >
            ←
          </button>
          <div
            style={{
              padding: '8px 16px',
              background: isDark ? '#4F4B66' : '#fff',
              color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
              fontWeight: 700,
              fontSize: 14,
              minWidth: 120,
              textAlign: 'center'
            }}
          >
            {MONTH_NAMES[month]} {year}
          </div>
          <button
            onClick={onNextMonth}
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
          >
            →
          </button>
        </div>

        {/* Stats */}
        <div
          className="calendar-stats"
          style={{
            display: 'flex',
            flexDirection: 'row',
            gap: 8,
            flexShrink: 0
          }}
        >
          <div
            style={{
              padding: '6px 10px',
              borderRadius: 8,
              width: 100,
              minWidth: 100,
              maxWidth: 100,
              boxSizing: 'border-box',
              background: isDark ? '#4F4B66' : 'rgba(200,179,253,0.15)',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.15)'}`,
              boxShadow: isDark ? '0 2px 6px rgba(0,0,0,0.08)' : '0 2px 6px rgba(78,59,123,0.08)'
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                marginBottom: 4
              }}
            >
              Всего событий
            </div>
            <div
              style={{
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
              }}
            >
              {totalEvents}
            </div>
          </div>

          <div
            style={{
              padding: '6px 10px',
              borderRadius: 8,
              width: 100,
              minWidth: 100,
              maxWidth: 100,
              boxSizing: 'border-box',
              background: isDark ? '#4F4B66' : 'rgba(200,179,253,0.15)',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(78,59,123,0.15)'}`,
              boxShadow: isDark ? '0 2px 6px rgba(0,0,0,0.08)' : '0 2px 6px rgba(78,59,123,0.08)'
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: isDark ? 'rgba(240,238,252,0.95)' : '#4E3B7B',
                marginBottom: 4
              }}
            >
              Типов событий
            </div>
            <div
              style={{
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
              }}
            >
              {uniqueEventTypesCount}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
