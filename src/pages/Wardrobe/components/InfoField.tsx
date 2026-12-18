interface InfoFieldProps {
  label: string
  value: string
  isDark: boolean
}

export default function InfoField({ label, value, isDark }: InfoFieldProps) {
  return (
    <div
      style={{
        padding: '11px 14px',
        borderRadius: 14,
        background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(248,247,252,0.7)',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(200, 122, 134,0.12)'}`
      }}
    >
      <div
        style={{
          fontSize: 10.5,
          fontWeight: 700,
          color: isDark ? '#94a3b8' : '#645c82',
          marginBottom: 4,
          textTransform: 'uppercase',
          letterSpacing: 0.5
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: isDark ? '#f8fafc' : '#1e1b4b'
        }}
      >
        {value}
      </div>
    </div>
  )
}
