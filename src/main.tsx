import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import ErrorBoundary from './components/ErrorBoundary.tsx'

// Automatically recover when a user has an older tab open after a new frontend deploy
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  const key = 'dressai_chunk_reload_at'
  const last = Number(sessionStorage.getItem(key) || '0')
  if (Date.now() - last > 15_000) {
    sessionStorage.setItem(key, String(Date.now()))
    window.location.reload()
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
