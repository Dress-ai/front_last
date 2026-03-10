import { useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import './App.css'
import { ThemeProvider, useTheme } from './theme/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import Home from './pages/Home/Home'
import Wardrobe from './pages/Wardrobe/Wardrobe'
import CreateOutfit from './pages/CreateOutfit/CreateOutfit'
import Calendar from './pages/Calendar/Calendar'
import Profile from './pages/Profile/Profile'
import Register from './pages/Auth/Register'
import Login from './pages/Auth/Login'
import Footer from './components/layout/Footer'
import OAuthCallback from './pages/OAuthCallback'

function Header() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  return (
    <header>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        height: 64,
        position: 'relative'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flex: 1, justifyContent: 'space-between' }}>
          <NavLink to="/" className="logo-dressai" aria-label="На главную">
            <span className="logo-dressai-text">DressAi</span>
          </NavLink>
          <nav
            className="desktop-nav"
            style={{
              flex: 1,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              marginTop: 2,
            }}
          >
            <ul
              style={{
                display: 'flex',
                gap: 24,
                margin: 0,
                padding: 0,
                listStyle: 'none',
                justifyContent: 'space-between',
                maxWidth: 580,
                width: '100%',
              }}
            >
              <li><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/wardrobe">Гардероб</NavLink></li>
              <li><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/create">Создать образ</NavLink></li>
              <li><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/calendar">Календарь</NavLink></li>
              <li><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/profile">Профиль</NavLink></li>
            </ul>
          </nav>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={toggleTheme}
            aria-label="Переключить тему"
            className="button theme-toggle"
            style={{
              background: isDark ? 'var(--color-surface)' : 'transparent',
              color: 'var(--color-text)',
              border: `1px solid var(--color-border)`,
              whiteSpace: 'nowrap'
            }}
          >
            <span className="theme-toggle-text">{theme === 'light' ? 'Тёмная' : 'Светлая'}</span>
            <span className="theme-toggle-icon">{theme === 'light' ? '🌙' : '☀️'}</span>
          </button>
          <button
            className="mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Меню"
            style={{
              display: 'none',
              background: isDark ? 'var(--color-surface)' : 'transparent',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
              padding: '8px 12px',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 20
            }}
          >
            {isMobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
        {isMobileMenuOpen && (
          <nav className="mobile-nav" style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            background: 'var(--color-bg)',
            borderTop: '1px solid var(--color-border)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            zIndex: 100,
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8
          }}>
            <NavLink
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              to="/wardrobe"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Гардероб
            </NavLink>
            <NavLink
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              to="/create"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Создать образ
            </NavLink>
            <NavLink
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              to="/calendar"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Календарь
            </NavLink>
            <NavLink
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              to="/profile"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Профиль
            </NavLink>
          </nav>
        )}
      </div>
    </header>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/wardrobe" element={<Wardrobe />} />
      <Route path="/create" element={<CreateOutfit />} />
      <Route path="/calendar" element={<Calendar />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route path="/oauth/vk/callback" element={<OAuthCallback />} />
      <Route path="/oauth/google/callback" element={<OAuthCallback />} />
    </Routes>
  )
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Header />
          <main className="container" style={{ paddingTop: 24 }}>
            <AppRoutes />
          </main>
          <Footer />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
