import { Link } from 'react-router-dom'

export default function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer style={{ padding: '24px 0' }}>
      <div
        className="container"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            fontSize: 13,
          }}
        >
          <Link to="/pricing" style={{ color: 'inherit', opacity: 0.9, textDecoration: 'none' }}>
            Тарифы
          </Link>
          <Link to="/terms" style={{ color: 'inherit', opacity: 0.9, textDecoration: 'none' }}>
            Условия использования
          </Link>
          <Link to="/privacy" style={{ color: 'inherit', opacity: 0.9, textDecoration: 'none' }}>
            Политика обработки ПДн
          </Link>
          <Link to="/refund" style={{ color: 'inherit', opacity: 0.9, textDecoration: 'none' }}>
            Политика возврата
          </Link>
          <Link to="/cookies" style={{ color: 'inherit', opacity: 0.9, textDecoration: 'none' }}>
            Политика cookie
          </Link>
          <Link to="/recommendations" style={{ color: 'inherit', opacity: 0.9, textDecoration: 'none' }}>
            Рекомендательные технологии
          </Link>
          <Link to="/contacts" style={{ color: 'inherit', opacity: 0.9, textDecoration: 'none' }}>
            Контакты
          </Link>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <strong style={{ letterSpacing: 0.4 }}>DressAi</strong>
          <span style={{ opacity: 0.75 }}>© {year}</span>
        </div>
      </div>
    </footer>
  )
}
