import React from 'react'

type State = { hasError: boolean; error?: Error }

export default class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('UI error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ paddingTop: 24 }}>
          <div className="tile" style={{ background: '#fce8e8', color: '#4E3B7B' }}>
            Произошла ошибка интерфейса. Обновите страницу. {this.state.error?.message}
          </div>
        </div>
      )
    }
    return this.props.children
  }
}


