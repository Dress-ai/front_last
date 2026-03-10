import { useEffect, useState } from 'react'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  style?: React.CSSProperties
}

export default function Card({ children, style, className, ...props }: CardProps) {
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
    <div
      className={['tile', className].filter(Boolean).join(' ')}
      data-card="true"
      style={{
        borderRadius: 16,
        boxShadow: 'var(--shadow-sm)',
        border: '1px solid var(--color-border)',
        background: 'var(--color-surface)',
        color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  )
}


