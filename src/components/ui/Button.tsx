import { useEffect, useState } from 'react'
import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost'
  size?: 'md' | 'lg'
}

export default function Button({ variant = 'primary', size = 'md', style, className, ...rest }: Props) {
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
  
  const base: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    border: '1px solid transparent',
  }
  const sizes: Record<string, React.CSSProperties> = {
    md: { padding: '10px 16px', fontSize: 16, fontWeight: 700 },
    lg: { padding: '14px 22px', fontSize: 18, fontWeight: 700 },
  }
  const variants: Record<string, React.CSSProperties> = {
    primary: { background: 'var(--color-accent)', color: '#fff' },
    ghost: { 
      background: 'transparent', 
      color: 'var(--color-accent)', 
      borderColor: 'var(--color-border)' 
    },
  }
  return (
    <button
      className={className}
      style={{ ...base, ...sizes[size], ...variants[variant], ...style }}
      {...rest}
    />
  )
}


