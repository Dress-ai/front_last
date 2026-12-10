interface InfoFieldProps {
  label: string
  value: string
  isDark: boolean
}

export default function InfoField({ label, value, isDark }: InfoFieldProps) {
  return (
    <div
      style={{
        padding: 12,
        borderRadius: 8,
        background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
        border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.2)'}`
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: isDark ? '#444559' : '#4E3B7B',
          opacity: 0.7,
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
          color: isDark ? '#444559' : '#4E3B7B'
        }}
      >
        {value}
      </div>
    </div>
  )
}
