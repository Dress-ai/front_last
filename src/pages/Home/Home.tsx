import Card from '../../components/ui/Card'
import { NavLink } from 'react-router-dom'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'

const heroLightImg = '/light.jpg'
const heroDarkImg = '/dark.jpg'

const heroPlaceholderLight =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 390" width="520" height="390"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:%23e8e2ff"/><stop offset="100%" style="stop-color:%23c9b8f6"/></linearGradient></defs><rect width="520" height="390" fill="url(%23g)"/><text x="260" y="200" font-family="Alegreya,Cormorant,serif" font-size="28" font-weight="700" fill="%23692fff" text-anchor="middle">DressAi</text></svg>'
  )
const heroPlaceholderDark =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 390" width="520" height="390"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:%23352a4a"/><stop offset="100%" style="stop-color:%23252135"/></linearGradient></defs><rect width="520" height="390" fill="url(%23g)"/><text x="260" y="200" font-family="Alegreya,Cormorant,serif" font-size="28" font-weight="700" fill="%23a78bfa" text-anchor="middle">DressAi</text></svg>'
  )

/* Иконки для главной (currentColor для темы) */
const IconCalendar = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
)
const IconCursor = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4l7 16 2.5-6.5L20 13 4 4z" />
  </svg>
)
const IconSparkles = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
    <path d="M5 16l1.5 2L9 19.5 6.5 21 5 23l-1.5-2L1 19.5l2.5-1.5L5 16z" />
    <path d="M19 16l1.5 2 2.5 1.5L21 23l-1.5-2L18 19.5l2.5-1.5L19 16z" />
  </svg>
)
const IconClock = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
)
const IconWallet = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
    <line x1="1" y1="10" x2="23" y2="10" />
    <path d="M17 14a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" />
  </svg>
)
const IconDevices = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <line x1="6" y1="10" x2="6.01" y2="10" />
    <line x1="10" y1="10" x2="10.01" y2="10" />
    <line x1="14" y1="10" x2="14.01" y2="10" />
  </svg>
)
const IconShirt = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
  </svg>
)
const IconWeather = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" />
    <line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" />
    <line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
)
const IconUpload = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
)
const IconWand = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 4V2" />
    <path d="M15 16v-2" />
    <path d="M8 9h2" />
    <path d="M20 9h2" />
    <path d="M17.8 11.8L19 13" />
    <path d="M15 9h0" />
    <path d="M17.8 6.2L19 5" />
    <path d="m3 21 9-9" />
    <path d="M12.2 6.2 10 8" />
  </svg>
)

const STATS = [
  { n: '7 дней', d: 'планирования образов', Icon: IconCalendar },
  { n: '3 клика', d: 'до готового лука', Icon: IconCursor },
  { n: '∞ идей', d: 'для вдохновения', Icon: IconSparkles },
]

const BENEFITS = [
  { title: 'Экономия времени', text: 'Больше не нужно тратить утро на выбор одежды. Готовые образы на неделю вперёд.', Icon: IconClock },
  { title: 'Удобство везде', text: 'Доступ к гардеробу и календарю образов с любого устройства. Планируйте на ходу.', Icon: IconDevices },
  { title: 'Персональные рекомендации', text: 'AI подбирает образы под ваш стиль, погоду и событие. Только актуальные решения.', Icon: IconSparkles },
]

const FEATURES = [
  { title: 'Планирование', text: 'Календарь образов на месяц.', Icon: IconCalendar },
  { title: 'Рекомендации', text: 'Подбор под погоду и стиль.', Icon: IconWeather },
  { title: 'Сочетания', text: 'Лучшие комбинации из вашего шкафа.', Icon: IconShirt },
]

const STEPS = [
  { t: 'Добавьте вещи', d: 'Загрузите базовый набор одежды по категориям.', Icon: IconUpload },
  { t: 'Создайте/получите образ', d: 'Соберите вручную или воспользуйтесь AI.', Icon: IconWand },
  { t: 'Запланируйте', d: 'Привяжите лук к дате в календаре.', Icon: IconCalendar },
]

export default function Home() {
  const { theme } = useTheme()
  const { isAuthenticated, isLoading } = useAuth()
  const isDark = theme === 'dark'

  return (
    <section className="home-page">
      <div
        className="hero home-hero"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, rgba(121,69,255,0.12) 0%, rgb(37,43,56) 100%)'
            : 'linear-gradient(180deg, rgba(105,47,255,0.08), rgba(240,235,255,0.5))',
          borderRadius: 24,
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--color-border)',
        }}
      >
        <div style={{ minWidth: 0, width: '100%' }}>
          <div
            className="hero-badge"
            style={{
              display: 'inline-block',
              padding: '6px 12px',
              border: '1px solid',
              borderRadius: 999,
              marginBottom: 14,
              fontSize: '0.875rem',
              fontWeight: 600,
            }}
          >
            Стильно каждый день
          </div>
          <h1
            className="home-section-title"
            style={{
              fontSize: 'clamp(1.5rem, 5vw, 2.25rem)',
              marginTop: 0,
              marginBottom: 12,
            }}
          >
            DressAi — ваш стиль под контролем
          </h1>
          <p
            style={{
              marginBottom: 28,
              color: 'var(--color-text-muted)',
              fontSize: '1.0625rem',
              lineHeight: 1.6,
            }}
          >
            Храните вещи по категориям, создавайте образы и планируйте их на неделю вперёд — всё без лишней суеты.
          </p>
          {!isLoading && (
            isAuthenticated ? (
              <NavLink to="/wardrobe" className="button home-cta" style={{ fontSize: 17, fontWeight: 700 }}>
                Перейти в гардероб
              </NavLink>
            ) : (
              <NavLink to="/register" className="button home-cta" style={{ fontSize: 17, fontWeight: 700 }}>
                Начать работу
              </NavLink>
            )
          )}
        </div>
        <div
          aria-hidden
          style={{
            borderRadius: 20,
            width: '100%',
            maxWidth: 520,
            boxShadow: 'var(--shadow-sm)',
            aspectRatio: '4 / 3',
            border: '1px solid var(--color-border)',
            overflow: 'hidden',
            background: isDark
              ? 'linear-gradient(135deg, rgba(121,69,255,0.2), rgba(209,115,255,0.1))'
              : [
                  'radial-gradient(38% 38% at 72% 28%, rgba(105,47,255,0.12) 0%, rgba(193,70,254,0.08) 35%, transparent 60%)',
                  'radial-gradient(28% 28% at 28% 72%, rgba(105,47,255,0.08) 0%, transparent 70%)',
                  'linear-gradient(135deg, rgba(232,226,255,0.6), rgba(240,235,255,0.4))',
                ].join(', '),
          }}
        >
          <img
            src={isDark ? heroDarkImg : heroLightImg}
            alt=""
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
            onError={(e) => {
              e.currentTarget.src = isDark ? heroPlaceholderDark : heroPlaceholderLight
            }}
          />
        </div>
      </div>

      <Card className="home-section home-section-first">
        <div className="home-stats">
          {STATS.map(({ n, d }, i) => (
            <div key={n} className="home-stat-card">
              <div className="home-stat-number">{n}</div>
              <div className="home-stat-label">{d}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="home-section home-section-why">
        <div className="home-section-header">
          <h2 className="home-section-title">Почему DressAi?</h2>
          <p className="home-section-subtitle">Экономьте время и деньги с умным подходом к стилю</p>
        </div>
        <div className="home-benefits-grid">
          {BENEFITS.map(({ title, text }) => (
            <div key={title} className="home-benefit-card">
              <h3 className="home-benefit-title">{title}</h3>
              <p className="home-benefit-text">{text}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="home-section home-section-features">
        <div className="home-section-header">
          <h2 className="home-section-title">Возможности</h2>
          <p className="home-section-subtitle">Просто. Быстро. Элегантно.</p>
        </div>
        <div className="home-steps-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))' }}>
          {FEATURES.map(({ title, text, Icon }, i) => (
            <div
              key={title}
              className={`home-step-card home-step-card--${['deep', 'magenta', 'deep'][i]}`}
            >
              <div className="home-step-icon">
                <Icon />
              </div>
              <h3 className="home-step-title">{title}</h3>
              <p className="home-step-desc">{text}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="home-section home-section-how">
        <div className="home-section-header">
          <h2 className="home-section-title">Как это работает</h2>
        </div>
        <div className="home-steps-grid">
          {STEPS.map(({ t, d, Icon }, i) => (
            <div
              key={t}
              className={`home-step-card${i === 1 ? ' home-step-card--magenta' : i === 2 ? ' home-step-card--deep' : ''}`}
            >
              <div className="home-step-icon">
                <Icon />
              </div>
              <h3 className="home-step-title">{t}</h3>
              <p className="home-step-desc">{d}</p>
            </div>
          ))}
        </div>
      </Card>

      <div
        className="tile home-cta-block"
        style={{
          borderRadius: 22,
          boxShadow: 'var(--shadow-sm)',
          background: isDark ? 'var(--color-tile)' : 'var(--color-tile)',
          border: '1px solid var(--color-border)',
        }}
      >
        {!isLoading && (
          <>
            <p className="home-cta-text">
              {isAuthenticated
                ? 'Готовы начать? — Откройте гардероб и добавьте первые вещи.'
                : 'Готовы начать? — Зарегистрируйтесь и начните создавать свой гардероб.'}
            </p>
            <div>
              {isAuthenticated ? (
                <NavLink to="/wardrobe" className="button home-cta">
                  Перейти в гардероб
                </NavLink>
              ) : (
                <NavLink to="/register" className="button home-cta">
                  Зарегистрироваться
                </NavLink>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
