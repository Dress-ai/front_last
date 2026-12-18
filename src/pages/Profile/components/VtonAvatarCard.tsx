import { useRef, useState } from 'react'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'

const AVATAR_STORAGE_KEY = 'dressai_vton_avatar'
const AVATAR_MODE_KEY = 'dressai_vton_mode'

type AvatarMode = 'male' | 'female' | 'custom'

function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Некорректный формат изображения'))
      img.onload = () => {
        const maxSide = 1024
        let { width, height } = img
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(reader.result as string)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.88))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

interface VtonAvatarCardProps {
  isDark: boolean
}

export default function VtonAvatarCard({ isDark }: VtonAvatarCardProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [avatarPhoto, setAvatarPhoto] = useState<string | null>(() => {
    try {
      return localStorage.getItem(AVATAR_STORAGE_KEY)
    } catch {
      return null
    }
  })
  const [mode, setMode] = useState<AvatarMode>(() => {
    try {
      const saved = localStorage.getItem(AVATAR_MODE_KEY) as AvatarMode | null
      if (saved === 'male' || saved === 'female' || saved === 'custom') return saved
      return localStorage.getItem(AVATAR_STORAGE_KEY) ? 'custom' : 'male'
    } catch {
      return 'male'
    }
  })

  const selectMode = (next: AvatarMode) => {
    setMode(next)
    try {
      localStorage.setItem(AVATAR_MODE_KEY, next)
    } catch {
      // ignore
    }
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    try {
      const dataUrl = await compressAvatarFile(file)
      setAvatarPhoto(dataUrl)
      selectMode('custom')
      try {
        localStorage.setItem(AVATAR_STORAGE_KEY, dataUrl)
      } catch {
        // ignore
      }
    } catch {
      // ignore
    }
  }

  const previewSrc =
    mode === 'custom' && avatarPhoto
      ? avatarPhoto
      : mode === 'female'
        ? '/avatars/female.jpg'
        : '/avatars/male.jpg'

  return (
    <Card>
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>🧍 Аватар для примерки</h3>
          <div style={{ fontSize: 12, opacity: 0.7, marginTop: 3 }}>
            Используется при виртуальной примерке образов и товаров
          </div>
        </div>

        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div
            style={{
              width: 72,
              height: 96,
              borderRadius: 12,
              overflow: 'hidden',
              flexShrink: 0,
              border: `2px solid ${isDark ? 'rgba(217, 141, 153,0.45)' : 'rgba(200, 122, 134,0.35)'}`,
              background: isDark ? 'rgba(255,255,255,0.06)' : '#FAF6F7',
            }}
          >
            <img
              src={previewSrc}
              alt="Аватар для примерки"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(
                [
                  { id: 'male' as const, label: '👨 Мужчина' },
                  { id: 'female' as const, label: '👩 Женщина' },
                ]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectMode(p.id)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border:
                      mode === p.id
                        ? '1.5px solid #C87A86'
                        : `1px solid ${isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)'}`,
                    background:
                      mode === p.id
                        ? isDark
                          ? 'rgba(200, 122, 134,0.28)'
                          : 'rgba(200, 122, 134,0.12)'
                        : 'transparent',
                    color: 'inherit',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              style={{ display: 'none' }}
            />
            <div>
              <Button
                variant="ghost"
                onClick={() => inputRef.current?.click()}
                style={{ fontSize: 12, padding: '6px 12px' }}
              >
                {avatarPhoto ? '📷 Сменить своё фото' : '📷 Загрузить своё фото'}
              </Button>
            </div>
            <div style={{ fontSize: 11, opacity: 0.68, lineHeight: 1.4 }}>
              🔒 Хранится локально в браузере; при запуске примерки передаётся во внешний AI-сервис на время расчёта
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}
