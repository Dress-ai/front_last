import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SUBSCRIPTION_ENDPOINTS, apiRequest } from '../../../config/api'

interface SubBrief {
  plan: string
  plan_name: string
  vton_total_credits: number
  wardrobe_max_items: number
  expires_at: string | null
}

export default function SubscriptionBannerCard() {
  const navigate = useNavigate()
  const [sub, setSub] = useState<SubBrief | null>(null)

  useEffect(() => {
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
  }, [])

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        padding: '18px 22px',
        borderRadius: 20,
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        boxShadow: 'var(--shadow-sm)',
        marginBottom: 20,
      }}
    >
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-accent)' }}>
          Подписка DressAI
        </div>
        <div style={{ fontSize: 19, fontWeight: 800, marginTop: 2 }}>
          Тариф: {sub?.plan_name || 'Free'} · Примерок VTON: {sub?.vton_total_credits ?? 2}
        </div>
        <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 2 }}>
          Лимит гардероба: до {sub?.wardrobe_max_items ?? 20} вещей
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate('/pricing')}
        style={{
          background: 'var(--color-accent)',
          color: '#ffffff',
          padding: '10px 20px',
          fontSize: 14,
        }}
      >
        {sub?.plan === 'pro' ? 'Управлять PRO' : 'Выбрать тариф STYLE / PRO'}
      </button>
    </div>
  )
}
