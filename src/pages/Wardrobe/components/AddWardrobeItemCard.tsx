import type { FormEvent } from 'react'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'

interface AddWardrobeItemCardProps {
  files: File[]
  loading: boolean
  isDark: boolean
  onSubmit: (e: FormEvent) => void
  onFilesSelected: (files: FileList | null) => void
  onDrop: (e: React.DragEvent) => void
}

export default function AddWardrobeItemCard({
  files,
  loading,
  isDark,
  onSubmit,
  onFilesSelected,
  onDrop
}: AddWardrobeItemCardProps) {
  return (
    <Card
      style={
        isDark
          ? {
              background:
                'linear-gradient(180deg, rgba(121,69,255,0.24) 0%, rgba(58,65,82,0.98) 100%)'
            }
          : undefined
      }
    >
      <div style={{ padding: '12px 16px 0', marginBottom: 16 }}>
        <h2
          style={{
            margin: 0,
            fontSize: '1.5rem',
            fontWeight: 700,
            color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
          }}
        >
          Добавить элемент гардероба
        </h2>
      </div>
      <form onSubmit={onSubmit} style={{ padding: '0 16px 12px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            gap: 10,
            alignItems: 'end'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label
              style={{
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                fontSize: 12,
                fontWeight: 600
              }}
            >
              Фото ({files.length}/10)
            </label>
            <div
              onClick={() => {
                const input = document.createElement('input')
                input.type = 'file'
                input.accept = 'image/*'
                input.multiple = true
                input.onchange = (e) => {
                  onFilesSelected((e.target as HTMLInputElement).files)
                }
                input.click()
              }}
              onDragOver={(e) => {
                e.preventDefault()
                e.currentTarget.style.borderColor = isDark ? 'rgba(255,255,255,0.3)' : '#4E3B7B'
                e.currentTarget.style.background = isDark
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(78,59,123,0.05)'
              }}
              onDragLeave={(e) => {
                e.currentTarget.style.borderColor = isDark
                  ? 'rgba(255,255,255,0.1)'
                  : 'rgba(78,59,123,0.25)'
                e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.05)' : 'transparent'
              }}
              onDrop={(e) => {
                e.preventDefault()
                e.currentTarget.style.borderColor = isDark
                  ? 'rgba(255,255,255,0.1)'
                  : 'rgba(78,59,123,0.25)'
                e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.05)' : 'transparent'
                onDrop(e)
              }}
              style={{
                padding: '16px 12px',
                borderRadius: 8,
                border: `2px dashed ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(78,59,123,0.25)'}`,
                background: isDark ? 'rgba(255,255,255,0.05)' : 'transparent',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s',
                minHeight: '70px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6
              }}
            >
              {files.length > 0 ? (
                <>
                  <div style={{ fontSize: 24 }}>✅</div>
                  <div
                    style={{
                      color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                      fontSize: 12,
                      fontWeight: 500
                    }}
                  >
                    Выбрано {files.length}{' '}
                    {files.length === 1 ? 'файл' : files.length < 5 ? 'файла' : 'файлов'}
                  </div>
                  <div
                    style={{
                      color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                      fontSize: 11,
                      opacity: 0.7,
                      marginTop: 4,
                      maxWidth: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {files
                      .slice(0, 3)
                      .map((f) => f.name)
                      .join(', ')}
                    {files.length > 3 ? '...' : ''}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 24, opacity: 0.5 }}>📷</div>
                  <div
                    style={{
                      color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                      fontSize: 12,
                      opacity: 0.7
                    }}
                  >
                    Выберите до 10 изображений
                  </div>
                </>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', paddingBottom: 4 }}>
            <Button
              type="submit"
              size="lg"
              disabled={loading || files.length === 0}
              style={{
                minWidth: '120px',
                height: '40px',
                fontSize: 14,
                fontWeight: 600
              }}
            >
              {loading ? 'Добавление...' : 'Добавить'}
            </Button>
          </div>
        </div>
      </form>
    </Card>
  )
}
