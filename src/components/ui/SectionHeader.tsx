import { useEffect, useState } from 'react'

export default function SectionHeader({ title, subtitle, right }: { title: string, subtitle?: string, right?: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false)
  
  useEffect(() => {
    const checkTheme = () => {
      setIsDark(document.documentElement.getAttribute('data-theme') === 'dark')
    }
    checkTheme()
    const observer = new MutationObserver(checkTheme)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, margin: '6px 0 14px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: 600, color: 'var(--color-text)' }}>{title}</h1>
        {subtitle ? <div style={{ color: isDark ? 'rgba(255,255,255,0.7)' : '#6f6b88' }}>{subtitle}</div> : null}
      </div>
      {right}
    </div>
  )
}


