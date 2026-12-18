import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { SUBSCRIPTION_ENDPOINTS, apiRequest } from '../../config/api'
import { useAuth } from '../../context/AuthContext'

interface SubState {
  plan: 'free' | 'style' | 'pro'
  plan_name: string
  vton_total_credits: number
}

export default function SubscriptionHeaderPill() {
  const { isAuthenticated } = useAuth()
  const [sub, setSub] = useState<SubState | null>(null)

  useEffect(() => {
    if (!isAuthenticated) {
      setSub(null)
      return
    }
    let mounted = true
    apiRequest(SUBSCRIPTION_ENDPOINTS.me, { method: 'GET' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (mounted && d) setSub(d)
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [isAuthenticated])

  const isPaid = sub && sub.plan !== 'free'

  return (
    <NavLink
      to="/pricing"
      title={isPaid ? `Тариф ${sub.plan_name} · Примерок VTON: ${sub.vton_total_credits}` : 'Тарифы STYLE и PRO'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 13px',
        borderRadius: 999,
        fontSize: 12.5,
        fontWeight: 700,
        letterSpacing: '0.03em',
        whiteSpace: 'nowrap',
        textDecoration: 'none',
        background: isPaid ? 'var(--color-accent-soft)' : 'var(--color-accent)',
        color: isPaid ? 'var(--color-accent)' : '#ffffff',
        border: isPaid ? '1px solid var(--color-border)' : '1px solid transparent',
        transition: 'opacity 0.18s ease, transform 0.12s ease',
      }}
    >
      <span>{isPaid ? sub.plan_name : '✦ PRO'}</span>
      {isPaid && (
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            padding: '1px 6px',
            borderRadius: 999,
            background: 'var(--color-accent)',
            color: '#ffffff',
          }}
        >
          {sub.vton_total_credits}
        </span>
      )}
    </NavLink>
  )
}
