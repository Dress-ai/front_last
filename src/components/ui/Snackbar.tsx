import { useEffect, useRef } from 'react'

interface SnackbarProps {
  open: boolean
  message: string
  type?: 'success' | 'error' | 'info' | 'warning'
  onClose: () => void
  duration?: number
}


export default function Snackbar({ open, message, type = 'success', onClose, duration = 3000 }: SnackbarProps) {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])


  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        onCloseRef.current()
      }, duration)
      return () => clearTimeout(timer)
    }
  }, [open, duration])

  // For theme detection
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark'

  const getBackgroundColor = () => {
    switch (type) {
      case 'error':
        return isDark ? 'rgba(245,82,82,0.97)' : 'rgba(245,82,82,0.97)'
      case 'warning':
        return '#F59E0B'
      case 'info':
        return isDark ? '#6550A0' : '#4E3B7B'
      case 'success':
      default:
        return isDark ? 'rgba(46,196,182,0.96)' : 'rgba(46,196,182,0.97)'
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: open ? 32 : -100,
        left: '50%',
        transform: 'translateX(-50%)',
        minWidth: 240,
        maxWidth: 320,
        padding: '18px 24px',
        background: getBackgroundColor(),
        color: '#fff',
        fontWeight: 700,
        borderRadius: 14,
        boxShadow: '0 4px 32px rgba(0,0,0,0.18)',
        zIndex: 10001,
        opacity: open ? 1 : 0,
        pointerEvents: open ? 'auto' : 'none',
        transition: 'bottom 0.4s cubic-bezier(.4,2,.6,1), opacity 0.3s'
      }}
      onClick={onClose}
      role="alert"
      aria-live="assertive"
    >
      {message}
    </div>
  )
}
