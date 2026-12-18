import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const SHOWCASE_CARDS = [
  {
    badge: 'AI STYLIST',
    title: 'Умный стилист',
    subtitle: '3 образа за секунды под погоду, повод и ваш цветотип',
    cta: 'Подобрать образ',
    to: '/create',
    accent: '#E9C5CC',
    icon: (
      <svg viewBox="0 0 120 120" className="rc-arch-svg">
        <defs>
          <linearGradient id="rcCoat" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#E9CDD2" />
            <stop offset="100%" stopColor="#B87A85" />
          </linearGradient>
        </defs>
        <path
          d="M36 22 L50 17 L60 28 L70 17 L84 22 L101 50 L87 59 L81 46 L81 102 L39 102 L39 46 L33 59 L19 50 Z"
          fill="url(#rcCoat)"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line x1="60" y1="28" x2="60" y2="102" stroke="rgba(120,66,77,0.45)" strokeWidth="2" />
        <circle cx="53" cy="50" r="2.4" fill="rgba(120,66,77,0.55)" />
        <circle cx="53" cy="66" r="2.4" fill="rgba(120,66,77,0.55)" />
      </svg>
    ),
  },
  {
    badge: 'SHOP THE LOOK',
    title: 'Лента образов',
    subtitle: 'Делитесь луками и находите вещи с фото на WB, Ozon и Poizon',
    cta: 'Открыть ленту',
    to: '/feed',
    accent: '#2B2428',
    icon: (
      <svg viewBox="0 0 120 120" className="rc-arch-svg">
        <defs>
          <linearGradient id="rcBag" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5C5257" />
            <stop offset="40%" stopColor="#1E1A1D" />
            <stop offset="80%" stopColor="#8A7E84" />
            <stop offset="100%" stopColor="#1A1618" />
          </linearGradient>
        </defs>
        <path d="M42 46 C42 22 78 22 78 46" fill="none" stroke="#F4DFE3" strokeWidth="4.2" strokeLinecap="round" />
        <rect x="20" y="45" width="80" height="52" rx="20" fill="url(#rcBag)" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
        <path d="M23 63 Q60 79 97 63" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
        <circle cx="60" cy="70" r="4.5" fill="#F2CFD5" />
      </svg>
    ),
  },
  {
    badge: 'VTON & WARDROBE',
    title: 'Гардероб и примерка',
    subtitle: 'Импорт с WB, проверка «К шкафу?» и примерка на аватаре',
    cta: 'Мой гардероб',
    to: '/wardrobe',
    accent: '#F5DDE1',
    icon: (
      <svg viewBox="0 0 120 120" className="rc-arch-svg">
        <defs>
          <linearGradient id="rcShoe" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF7F8" />
            <stop offset="50%" stopColor="#E6B8C1" />
            <stop offset="100%" stopColor="#C87A86" />
          </linearGradient>
        </defs>
        <path
          d="M20 74 C20 53 39 41 53 43 L66 56 L96 64 C104 66 106 79 99 85 L22 85 C18 85 18 78 20 74 Z"
          fill="url(#rcShoe)"
          stroke="#FFFFFF"
          strokeWidth="2.2"
        />
        <rect x="18" y="83" width="85" height="11" rx="5.5" fill="#FFFFFF" />
        <line x1="55" y1="53" x2="67" y2="58" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="51" y1="60" x2="63" y2="65" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
]

const PILLARS = [
  {
    num: '01',
    title: 'Оцифровка за 2 минуты',
    text: 'Загружайте фото или вставляйте артикул Wildberries — AI удалит фон, определит состав, цвет и сезон.',
  },
  {
    num: '02',
    title: 'Студия стиля 5-в-1',
    text: 'AI-стилист, ручной Конструктор с VTON-примеркой, Оценка образа по фото, Баттл A/B и Умный чемодан.',
  },
  {
    num: '03',
    title: 'Анти-импульсивный шопинг',
    text: 'Проверка «Подойдёт ли к шкафу?» до оплаты + поиск аналогов с любого образа в ленте под ваш пол и цветотип.',
  },
]

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth()

  return (
    <section className="rc-home">
      {/* 1. CRISP STUDIO HERO (VYNE Rose Chrome Editorial) */}
      <div className="rc-hero-card">
        <div className="rc-hero-top-meta">
          <span className="rc-micro-label">AI FASHION PLATFORM · 2026</span>
          <span className="rc-micro-label">WARDROBE · VTON · SOCIAL FEED</span>
        </div>

        {/* Sculptural Rose Chrome Hero Artwork */}
        <div className="rc-hero-stage">
          <img
            src="/images/hero-rose-chrome.jpg"
            alt="DressAI Rose Chrome Editorial"
            className="rc-hero-artwork"
          />
          <div className="rc-hero-wordmark" aria-hidden="true">
            DRESS.AI
          </div>
        </div>

        {/* Bottom Editorial Caption + Pill CTA with ↗ circle */}
        <div className="rc-hero-footer">
          <div className="rc-hero-side-links">
            <NavLink to="/wardrobe">Мой гардероб</NavLink>
            <NavLink to="/feed">Лента луков</NavLink>
            <NavLink to="/create">Студия стиля</NavLink>
          </div>

          <div className="rc-hero-cta-col">
            <p className="rc-hero-lead">
              <strong>DressAI — идеальный баланс технологии и личного стиля.</strong>{' '}
              Умный гардероб, виртуальная примерка и живая лента образов в одном пространстве.
            </p>
            <div className="rc-hero-actions">
              <NavLink
                to={isAuthenticated ? '/create' : '/register'}
                className="rc-pill-cta"
              >
                <span>{isAuthenticated ? 'Открыть студию' : 'Начать бесплатно'}</span>
                <span className="rc-pill-arrow">↗</span>
              </NavLink>
              {!isLoading && !isAuthenticated && (
                <NavLink to="/login" className="rc-pill-ghost">
                  Войти
                </NavLink>
              )}
              {isAuthenticated && (
                <NavLink to="/feed" className="rc-pill-ghost">
                  Лента образов
                </NavLink>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. DUSTY ROSE SIGNATURE BAND (Inspired by VYNE "NEW ARRIVALS" Arches) */}
      <div className="rc-rose-band">
        <div className="rc-band-header">
          <span className="rc-band-side">AI-Гардероб</span>
          <h2 className="rc-band-title">NEW GENERATION STYLING</h2>
          <span className="rc-band-side">Shop the Look</span>
        </div>

        <div className="rc-arch-grid">
          {SHOWCASE_CARDS.map((card) => (
            <div key={card.title} className="rc-arch-item">
              <div className="rc-arch-frame">
                <span className="rc-arch-badge">{card.badge}</span>
                <div className="rc-arch-visual">{card.icon}</div>
              </div>
              <div className="rc-arch-footer">
                <div>
                  <h3 className="rc-arch-title">{card.title}</h3>
                  <p className="rc-arch-sub">{card.subtitle}</p>
                </div>
                <NavLink to={card.to} className="rc-white-pill">
                  {card.cta}
                </NavLink>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. EDITORIAL MANIFESTO & 3 PILLARS */}
      <div className="rc-manifesto-card">
        <div className="rc-manifesto-left">
          <span className="rc-micro-label" style={{ color: 'var(--color-accent)' }}>
            ФИЛОСОФИЯ DRESS.AI
          </span>
          <h2 className="rc-manifesto-title">
            Одежда — это не просто вещи в шкафу, а ваш ежедневный визуальный язык.
          </h2>
          <p className="rc-manifesto-text">
            Мы объединили компьютерное зрение, персональный анализ цветотипа, виртуальную примерку и
            открытую ленту образов, чтобы каждый выход из дома был точным, уверенным и без импульсивных покупок.
          </p>
          <div className="rc-hero-actions" style={{ marginTop: 20 }}>
            <NavLink to="/wardrobe" className="rc-pill-cta">
              <span>Перейти в гардероб</span>
              <span className="rc-pill-arrow">↗</span>
            </NavLink>
          </div>
        </div>

        <div className="rc-pillars-col">
          {PILLARS.map((p) => (
            <div key={p.num} className="rc-pillar-row">
              <span className="rc-pillar-num">{p.num}</span>
              <div>
                <h3 className="rc-pillar-title">{p.title}</h3>
                <p className="rc-pillar-text">{p.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
