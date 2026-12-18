import type { CSSProperties, ReactNode } from 'react'

export function ShimmerBlock({
  width = '100%',
  height = 16,
  radius = 10,
  isDark = false,
  style,
}: {
  width?: number | string
  height?: number | string
  radius?: number | string
  isDark?: boolean
  style?: CSSProperties
}) {
  return (
    <div
      className="dressai-shimmer"
      style={{
        width,
        height,
        borderRadius: radius,
        background: isDark
          ? 'linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(200,122,134,0.14) 50%, rgba(255,255,255,0.05) 75%)'
          : 'linear-gradient(90deg, #F3EBEE 25%, #FAF6F7 50%, #F3EBEE 75%)',
        backgroundSize: '200% 100%',
        ...style,
      }}
    />
  )
}

export function FeedSkeleton({ isDark = false }: { isDark?: boolean }) {
  const surface = isDark ? 'rgba(30,33,48,0.9)' : '#FFFFFF'
  const border = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(200,122,134,0.14)'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {[0, 1].map((i) => (
        <div
          key={i}
          style={{
            borderRadius: 20,
            padding: 18,
            background: surface,
            border: `1px solid ${border}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <ShimmerBlock width={40} height={40} radius="50%" isDark={isDark} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <ShimmerBlock width={140} height={14} isDark={isDark} />
              <ShimmerBlock width={96} height={10} isDark={isDark} />
            </div>
          </div>
          <ShimmerBlock width="100%" height={360} radius={16} isDark={isDark} />
          <div style={{ display: 'flex', gap: 10 }}>
            <ShimmerBlock width={72} height={32} radius={999} isDark={isDark} />
            <ShimmerBlock width={120} height={32} radius={999} isDark={isDark} />
            <ShimmerBlock width={38} height={32} radius={999} isDark={isDark} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function WardrobeGridSkeleton({ isDark = false }: { isDark?: boolean }) {
  const surface = isDark ? 'rgba(30,33,48,0.9)' : '#FFFFFF'
  const border = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(200,122,134,0.14)'
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
        gap: 16,
      }}
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          style={{
            borderRadius: 18,
            padding: 12,
            background: surface,
            border: `1px solid ${border}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <ShimmerBlock width="100%" height={170} radius={12} isDark={isDark} />
          <ShimmerBlock width="75%" height={14} isDark={isDark} />
          <ShimmerBlock width="45%" height={11} isDark={isDark} />
        </div>
      ))}
    </div>
  )
}

export function ProfileSkeleton({ isDark = false }: { isDark?: boolean }) {
  const surface = isDark ? 'rgba(30,33,48,0.9)' : '#FFFFFF'
  const border = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(200,122,134,0.14)'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div
        style={{
          borderRadius: 22,
          padding: 24,
          background: surface,
          border: `1px solid ${border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
        }}
      >
        <ShimmerBlock width={78} height={78} radius="50%" isDark={isDark} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <ShimmerBlock width={180} height={22} isDark={isDark} />
          <ShimmerBlock width={240} height={14} isDark={isDark} />
        </div>
      </div>
      <WardrobeGridSkeleton isDark={isDark} />
    </div>
  )
}

export function EditorialEmptyState({
  icon,
  title,
  description,
  action,
  isDark = false,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
  isDark?: boolean
}) {
  return (
    <div
      style={{
        padding: '48px 24px',
        textAlign: 'center',
        borderRadius: 22,
        background: isDark ? 'rgba(30,33,48,0.85)' : '#FFFFFF',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.09)' : 'rgba(200,122,134,0.16)'}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div
        style={{
          width: 58,
          height: 58,
          borderRadius: 18,
          background: isDark ? 'rgba(200,122,134,0.16)' : '#FAF6F7',
          border: '1px solid rgba(200,122,134,0.22)',
          color: '#C87A86',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
      </div>
      <div
        style={{
          fontSize: 17,
          fontWeight: 800,
          color: isDark ? '#F6F1F3' : '#1D1A1C',
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: 13.5,
          color: isDark ? '#B5A8AD' : '#6E6367',
          maxWidth: 380,
          lineHeight: 1.5,
        }}
      >
        {description}
      </div>
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  )
}
