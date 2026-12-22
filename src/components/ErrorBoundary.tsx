import React from 'react'

type State = { hasError: boolean; error?: Error }

function isStaleChunkError(error?: Error): boolean {
  const msg = String(error?.message || '').toLowerCase()
  return (
    msg.includes('importing a module script failed') ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('loading chunk') ||
    msg.includes('dynamically imported module')
  )
}

export default class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Auto-reload once on stale lazy-chunk error after a new deploy
    if (isStaleChunkError(error)) {
      const key = 'dressai_chunk_reload_at'
      const last = Number(sessionStorage.getItem(key) || '0')
      if (Date.now() - last > 15_000) {
        sessionStorage.setItem(key, String(Date.now()))
        window.location.reload()
        return
      }
    }
    // eslint-disable-next-line no-console
    console.error('UI error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      if (isStaleChunkError(this.state.error)) {
        return (
          <div className="container" style={{ paddingTop: 48, textAlign: 'center' }}>
            <div
              className="tile"
              style={{
                maxWidth: 460,
                margin: '0 auto',
                padding: 24,
                borderRadius: 18,
                background: '#FAF6F7',
                border: '1px solid rgba(200, 122, 134, 0.28)',
                color: '#1D1A1C',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>
                Доступна новая версия DressAI
              </div>
              <div style={{ fontSize: 13.5, color: '#6E6367', marginBottom: 16 }}>
                Обновляем страницу для загрузки актуального интерфейса...
              </div>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  padding: '10px 18px',
                  borderRadius: 12,
                  border: 'none',
                  background: '#C87A86',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Обновить сейчас
              </button>
            </div>
          </div>
        )
      }
      return (
        <div className="container" style={{ paddingTop: 24 }}>
          <div
            className="tile"
            style={{
              padding: 20,
              borderRadius: 16,
              background: '#FAF6F7',
              border: '1px solid rgba(200, 122, 134, 0.3)',
              color: '#1D1A1C',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <span>Произошла ошибка интерфейса. Обновите страницу. {this.state.error?.message}</span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                border: 'none',
                background: '#C87A86',
                color: '#FFFFFF',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Обновить
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}


