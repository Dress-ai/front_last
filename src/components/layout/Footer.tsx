export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container" style={{ paddingTop: 18, paddingBottom: 18 }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          fontSize: 14,
          opacity: 0.8
        }}>
          <span style={{ fontWeight: 700 }}>DressAi</span>

          <span>© {new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  )
}


