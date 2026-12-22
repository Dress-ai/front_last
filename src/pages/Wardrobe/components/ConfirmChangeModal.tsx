import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import { useEscapeKey } from '../../../hooks/useEscapeKey'

interface ConfirmChangeModalProps {
  open: boolean
  fieldLabel: string
  oldValue: string
  newValue: string
  isDark: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmChangeModal({
  open,
  fieldLabel,
  oldValue,
  newValue,
  isDark,
  onConfirm,
  onCancel
}: ConfirmChangeModalProps) {
  useEscapeKey(open, onCancel)
  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Подтверждение изменения: ${fieldLabel}`}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
        padding: 20
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCancel()
        }
      }}
    >
      <Card
        style={{
          maxWidth: 500,
          width: '100%',
          background: isDark ? '#E8E8E8' : '#fff',
          borderRadius: 16,
          padding: 24
        }}
      >
        <h3
          style={{
            margin: '0 0 16px 0',
            fontSize: 20,
            fontWeight: 700,
            color: isDark ? '#444559' : '#4E3B7B'
          }}
        >
          Подтверждение изменения
        </h3>
        <p
          style={{
            margin: '0 0 24px 0',
            fontSize: 14,
            color: isDark ? '#444559' : '#4E3B7B',
            lineHeight: 1.6
          }}
        >
          Вы уверены, что хотите изменить поле <strong>"{fieldLabel}"</strong>?
        </p>
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
            marginBottom: 24,
            fontSize: 13
          }}
        >
          <div style={{ marginBottom: 8 }}>
            <span style={{ opacity: 0.7 }}>Было: </span>
            <strong>{oldValue}</strong>
          </div>
          <div>
            <span style={{ opacity: 0.7 }}>Будет: </span>
            <strong>{newValue}</strong>
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            gap: 12,
            justifyContent: 'flex-end'
          }}
        >
          <Button
            variant="ghost"
            onClick={onCancel}
            style={{ fontSize: 14, padding: '10px 20px' }}
          >
            Отмена
          </Button>
          <Button
            onClick={onConfirm}
            style={{
              fontSize: 14,
              padding: '10px 20px',
              background: isDark ? '#444559' : '#4E3B7B',
              color: '#fff'
            }}
          >
            Сохранить
          </Button>
        </div>
      </Card>
    </div>
  )
}
