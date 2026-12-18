import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SUBSCRIPTION_ENDPOINTS, apiRequest } from '../../config/api'
import { useAuth } from '../../context/AuthContext'

interface PlanInfo {
  code: 'free' | 'style' | 'pro'
  name: string
  tagline: string
  price_monthly_rub: number
  price_yearly_rub: number
  badge: string | null
  limits: Record<string, any>
  highlights: string[]
}

interface TopupPack {
  code: string
  name: string
  credits: number
  price_rub: number
  pro_price_rub: number
  description: string
}

interface MySubscription {
  plan: 'free' | 'style' | 'pro'
  plan_name: string
  billing_period: string
  expires_at: string | null
  auto_renew: boolean
  vton_monthly_credits: number
  vton_topup_credits: number
  vton_total_credits: number
  wardrobe_max_items: number
  usage: Record<string, { used: number; limit: number; period: string; label: string }>
}

export default function PricingPage() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [plans, setPlans] = useState<PlanInfo[]>([])
  const [packs, setPacks] = useState<TopupPack[]>([])
  const [paymentMode, setPaymentMode] = useState<'demo' | 'yookassa' | 'disabled'>('demo')
  const [mySub, setMySub] = useState<MySubscription | null>(null)
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly')
  const [loading, setLoading] = useState(true)
  const [busyCode, setBusyCode] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const loadAll = async () => {
    setLoading(true)
    try {
      const plansRes = await fetch(SUBSCRIPTION_ENDPOINTS.plans)
      if (plansRes.ok) {
        const data = await plansRes.json()
        setPlans(data.plans || [])
        setPacks(data.topup_packs || [])
        setPaymentMode(data.payment_mode || 'demo')
      }
      if (isAuthenticated) {
        const meRes = await apiRequest(SUBSCRIPTION_ENDPOINTS.me, { method: 'GET' })
        if (meRes.ok) {
          setMySub(await meRes.json())
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [isAuthenticated])

  const handleSelectPlan = async (planCode: 'free' | 'style' | 'pro') => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    setBusyCode(planCode)
    setNotice(null)
    try {
      const res = await apiRequest(SUBSCRIPTION_ENDPOINTS.checkout, {
        method: 'POST',
        body: JSON.stringify({ type: 'plan', plan: planCode, period }),
      })
      const data = await res.json()
      if (!res.ok) {
        setNotice({ type: 'err', text: data.error || 'Не удалось сменить тариф' })
      } else {
        setMySub(data.subscription)
        setNotice({ type: 'ok', text: data.message || 'Тариф обновлён!' })
      }
    } catch {
      setNotice({ type: 'err', text: 'Ошибка соединения с сервером' })
    } finally {
      setBusyCode(null)
    }
  }

  const handleBuyTopup = async (packCode: string) => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    setBusyCode(packCode)
    setNotice(null)
    try {
      const res = await apiRequest(SUBSCRIPTION_ENDPOINTS.checkout, {
        method: 'POST',
        body: JSON.stringify({ type: 'topup', pack: packCode }),
      })
      const data = await res.json()
      if (!res.ok) {
        setNotice({ type: 'err', text: data.error || 'Не удалось активировать пакет' })
      } else {
        setMySub(data.subscription)
        setNotice({ type: 'ok', text: data.message || 'Пакет примерок начислен!' })
      }
    } catch {
      setNotice({ type: 'err', text: 'Ошибка соединения с сервером' })
    } finally {
      setBusyCode(null)
    }
  }

  const handleCancelAutoRenew = async () => {
    setBusyCode('cancel')
    setNotice(null)
    try {
      const res = await apiRequest(SUBSCRIPTION_ENDPOINTS.cancel, { method: 'POST' })
      const data = await res.json()
      if (res.ok) {
        setMySub(data.subscription)
        setNotice({ type: 'ok', text: data.message })
      }
    } finally {
      setBusyCode(null)
    }
  }

  const isPro = mySub?.plan === 'pro'

  return (
    <section style={{ maxWidth: 1080, margin: '0 auto', paddingBottom: 56 }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <span className="rc-micro-label" style={{ color: 'var(--color-accent)' }}>
          ТАРИФЫ И ПОДПИСКИ DRESS.AI
        </span>
        <h1 style={{ fontFamily: "'Cormorant', Georgia, serif", fontSize: 'clamp(2rem, 4.5vw, 3rem)', margin: '8px 0 10px' }}>
          Выберите свой уровень стиля
        </h1>
        <p style={{ margin: '0 auto', maxWidth: 580, fontSize: 15, color: 'var(--color-text-muted)' }}>
          Лента образов, импорт с Wildberries и «Найти вещи с фото» всегда бесплатны. Подписки открывают безлимитный AI-гардероб и виртуальную примерочную.
        </p>

        {/* Billing period switcher */}
        <div
          style={{
            display: 'inline-flex',
            gap: 6,
            padding: 5,
            marginTop: 20,
            borderRadius: 999,
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setPeriod('monthly')}
            style={{
              background: period === 'monthly' ? 'var(--color-accent)' : 'transparent',
              color: period === 'monthly' ? '#ffffff' : 'var(--color-text)',
              padding: '8px 20px',
              fontSize: 14,
            }}
          >
            Ежемесячно
          </button>
          <button
            type="button"
            onClick={() => setPeriod('yearly')}
            style={{
              background: period === 'yearly' ? 'var(--color-accent)' : 'transparent',
              color: period === 'yearly' ? '#ffffff' : 'var(--color-text)',
              padding: '8px 20px',
              fontSize: 14,
            }}
          >
            На год (−33%)
          </button>
        </div>
      </div>

      {/* Demo mode notice */}
      {paymentMode === 'demo' && (
        <div
          style={{
            marginBottom: 20,
            padding: '12px 18px',
            borderRadius: 16,
            background: 'var(--color-tile)',
            border: '1px solid var(--color-border)',
            fontSize: 13,
            color: 'var(--color-text-muted)',
            textAlign: 'center',
          }}
        >
          Тестовый режим локальной разработки: переключение тарифов и начисление пакетов примерок происходит мгновенно без реального списания.
        </div>
      )}

      {/* Status notice */}
      {notice && (
        <div
          style={{
            marginBottom: 20,
            padding: '12px 18px',
            borderRadius: 16,
            background: notice.type === 'ok' ? 'rgba(200, 122, 134, 0.14)' : 'rgba(184, 58, 75, 0.14)',
            border: `1px solid ${notice.type === 'ok' ? 'var(--color-accent)' : 'var(--color-danger)'}`,
            color: 'var(--color-text)',
            fontSize: 14,
            fontWeight: 600,
            textAlign: 'center',
          }}
        >
          {notice.text}
        </div>
      )}

      {/* Current Subscription Summary Strip */}
      {mySub && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            padding: '18px 24px',
            marginBottom: 26,
            borderRadius: 22,
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                Текущий тариф
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--color-accent)' }}>
                {mySub.plan_name}
              </div>
            </div>
            <div style={{ height: 34, width: 1, background: 'var(--color-border)' }} />
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                Остаток примерок VTON
              </div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>
                {mySub.vton_total_credits} шт.{' '}
                <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--color-text-muted)' }}>
                  (месячных: {mySub.vton_monthly_credits} · несгораемых: {mySub.vton_topup_credits})
                </span>
              </div>
            </div>
          </div>

          {mySub.plan !== 'free' && mySub.auto_renew && (
            <button
              type="button"
              onClick={handleCancelAutoRenew}
              disabled={busyCode === 'cancel'}
              style={{
                background: 'transparent',
                color: 'var(--color-text-muted)',
                border: '1px solid var(--color-border)',
                fontSize: 13,
                padding: '8px 16px',
              }}
            >
              Отключить автопродление
            </button>
          )}
        </div>
      )}

      {/* 3 Plan Cards */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: 'var(--color-text-muted)' }}>Загрузка тарифов...</div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 20,
            marginBottom: 36,
          }}
        >
          {plans.map((plan) => {
            const isCurrent = mySub?.plan === plan.code
            const isHighlighted = plan.code === 'pro'
            const price = period === 'yearly' ? plan.price_yearly_rub : plan.price_monthly_rub
            const monthlyEq = period === 'yearly' && price > 0 ? Math.round(price / 12) : null

            return (
              <div
                key={plan.code}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: 26,
                  borderRadius: 26,
                  background: isHighlighted ? '#C87A86' : 'var(--color-surface)',
                  color: isHighlighted ? '#ffffff' : 'var(--color-text)',
                  border: isHighlighted ? '1px solid #C87A86' : '1px solid var(--color-border)',
                  boxShadow: isHighlighted ? '0 18px 40px rgba(183, 102, 115, 0.28)' : 'var(--shadow-sm)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: '0.04em' }}>{plan.name}</span>
                    {plan.badge && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '4px 12px',
                          borderRadius: 999,
                          background: isHighlighted ? 'rgba(255,255,255,0.22)' : 'var(--color-accent-soft)',
                          color: isHighlighted ? '#ffffff' : 'var(--color-accent)',
                        }}
                      >
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <p style={{ margin: '0 0 18px', fontSize: 13.5, opacity: isHighlighted ? 0.9 : 0.75, lineHeight: 1.45 }}>
                    {plan.tagline}
                  </p>

                  <div style={{ marginBottom: 20 }}>
                    <span style={{ fontSize: 36, fontWeight: 800 }}>
                      {price === 0 ? '0 ₽' : `${price.toLocaleString('ru-RU')} ₽`}
                    </span>
                    {price > 0 && (
                      <span style={{ fontSize: 14, opacity: 0.8 }}>
                        {' '}/ {period === 'yearly' ? 'год' : 'мес'}
                      </span>
                    )}
                    {monthlyEq && (
                      <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>
                        всего {monthlyEq} ₽ в месяц
                      </div>
                    )}
                  </div>

                  <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {plan.highlights.map((h) => (
                      <li key={h} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13.5, lineHeight: 1.4 }}>
                        <span style={{ fontWeight: 800 }}>✓</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || busyCode === plan.code}
                  onClick={() => handleSelectPlan(plan.code)}
                  style={{
                    width: '100%',
                    justifyContent: 'center',
                    padding: '12px 18px',
                    background: isCurrent
                      ? (isHighlighted ? 'rgba(255,255,255,0.22)' : 'var(--color-tile)')
                      : (isHighlighted ? '#ffffff' : 'var(--color-accent)'),
                    color: isCurrent
                      ? (isHighlighted ? '#ffffff' : 'var(--color-text-muted)')
                      : (isHighlighted ? '#1D1A1C' : '#ffffff'),
                    opacity: isCurrent ? 0.85 : 1,
                    cursor: isCurrent ? 'default' : 'pointer',
                  }}
                >
                  {busyCode === plan.code
                    ? 'Активируем...'
                    : isCurrent
                      ? 'Ваш текущий тариф'
                      : plan.code === 'free'
                        ? 'Перейти на Free'
                        : `Выбрать ${plan.name}`}
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* VTON Top-up Packs */}
      <div
        style={{
          padding: 28,
          borderRadius: 26,
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div style={{ marginBottom: 18 }}>
          <span className="rc-micro-label" style={{ color: 'var(--color-accent)' }}>
            ДОКУПКА ПРИМЕРОК (TOP-UP)
          </span>
          <h2 style={{ margin: '6px 0 4px', fontSize: 22 }}>Несгораемые пакеты VTON-примерок</h2>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--color-text-muted)' }}>
            Кредиты не сгорают в конце месяца. Для подписчиков PRO действует постоянная скидка −20%.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
          {packs.map((pack) => {
            const finalPrice = isPro ? pack.pro_price_rub : pack.price_rub
            return (
              <div
                key={pack.code}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                  padding: '18px 20px',
                  borderRadius: 20,
                  background: 'var(--color-tile)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800 }}>{pack.name}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--color-text-muted)', marginTop: 3 }}>{pack.description}</div>
                  <div style={{ marginTop: 8, fontSize: 18, fontWeight: 800, color: 'var(--color-accent)' }}>
                    {finalPrice} ₽{' '}
                    {isPro && (
                      <span style={{ fontSize: 12, textDecoration: 'line-through', color: 'var(--color-text-muted)', fontWeight: 500 }}>
                        {pack.price_rub} ₽
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyCode === pack.code}
                  onClick={() => handleBuyTopup(pack.code)}
                  style={{
                    background: 'var(--color-accent)',
                    color: '#ffffff',
                    padding: '10px 18px',
                    fontSize: 13.5,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {busyCode === pack.code ? '...' : 'Купить'}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
