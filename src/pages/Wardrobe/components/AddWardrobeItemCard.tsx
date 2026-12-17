import { useState, type FormEvent } from 'react'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import { WARDROBE_ENDPOINTS, apiRequest } from '../../../config/api'

interface AddWardrobeItemCardProps {
  files: File[]
  loading: boolean
  isDark: boolean
  itemType?: 'clothing' | 'accessory'
  onSubmit: (e: FormEvent) => void
  onFilesSelected: (files: FileList | null) => void
  onDrop: (e: React.DragEvent) => void
  onWbImported?: (item: any) => void
}

export default function AddWardrobeItemCard({
  files,
  loading,
  isDark,
  itemType = 'clothing',
  onSubmit,
  onFilesSelected,
  onDrop,
  onWbImported,
}: AddWardrobeItemCardProps) {
  const [uploadTab, setUploadTab] = useState<'photo' | 'wb'>('photo')
  const [wbInput, setWbInput] = useState('')
  const [wbLoading, setWbLoading] = useState(false)
  const [wbPreviewLoading, setWbPreviewLoading] = useState(false)
  const [wbError, setWbError] = useState<string | null>(null)
  const [wbPreview, setWbPreview] = useState<{
    nm_id: number
    name: string
    brand: string
    photos: Array<{ index: number; url: string }>
  } | null>(null)
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number>(1)
  const [skipBgRemoval, setSkipBgRemoval] = useState<boolean>(true)

  const handlePreviewWb = async (e: FormEvent) => {
    e.preventDefault()
    if (!wbInput.trim() || wbPreviewLoading || wbLoading) return
    setWbPreviewLoading(true)
    setWbError(null)
    setWbPreview(null)
    try {
      const res = await apiRequest(WARDROBE_ENDPOINTS.previewWb, {
        method: 'POST',
        body: JSON.stringify({ url_or_sku: wbInput.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Ошибка загрузки превью (${res.status})`)
      }
      setWbPreview(data)
      setSelectedPhotoIndex(data.photos?.[0]?.index || 1)
      setSkipBgRemoval(true)
    } catch (err: any) {
      setWbError(err?.message || 'Не удалось загрузить фото карточки Wildberries')
    } finally {
      setWbPreviewLoading(false)
    }
  }

  const handleImportWb = async () => {
    if (!wbInput.trim() || wbLoading) return
    setWbLoading(true)
    setWbError(null)
    try {
      const res = await apiRequest(WARDROBE_ENDPOINTS.importWb, {
        method: 'POST',
        body: JSON.stringify({
          url_or_sku: wbInput.trim(),
          item_type: itemType,
          photo_index: selectedPhotoIndex,
          skip_bg_removal: skipBgRemoval,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Ошибка импорта (${res.status})`)
      }
      setWbInput('')
      setWbPreview(null)
      onWbImported?.(data.item)
    } catch (err: any) {
      setWbError(err?.message || 'Не удалось импортировать товар с Wildberries')
    } finally {
      setWbLoading(false)
    }
  }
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
      <div style={{ padding: '12px 16px 0', marginBottom: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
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

        <div
          style={{
            display: 'inline-flex',
            padding: 4,
            borderRadius: 12,
            background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(121,69,255,0.08)',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(121,69,255,0.14)'}`,
            gap: 4,
          }}
        >
          <button
            type="button"
            onClick={() => setUploadTab('photo')}
            style={{
              padding: '7px 14px',
              borderRadius: 9,
              border: 'none',
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: 700,
              background:
                uploadTab === 'photo'
                  ? 'linear-gradient(135deg, #7945ff 0%, #9333ea 100%)'
                  : 'transparent',
              color: uploadTab === 'photo' ? '#fff' : isDark ? '#fff' : 'inherit',
              boxShadow: uploadTab === 'photo' ? '0 4px 12px rgba(121,69,255,0.28)' : 'none',
              transition: 'all 0.16s ease',
            }}
          >
            📷 Фото / Скриншот
          </button>
          <button
            type="button"
            onClick={() => setUploadTab('wb')}
            style={{
              padding: '7px 14px',
              borderRadius: 9,
              border: 'none',
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: 700,
              background:
                uploadTab === 'wb'
                  ? 'linear-gradient(135deg, #cb11ab 0%, #9333ea 100%)'
                  : 'transparent',
              color: uploadTab === 'wb' ? '#fff' : isDark ? '#fff' : 'inherit',
              boxShadow: uploadTab === 'wb' ? '0 4px 12px rgba(203,17,171,0.28)' : 'none',
              transition: 'all 0.16s ease',
            }}
          >
            🔗 Ссылка / артикул WB
          </button>
        </div>
      </div>

      {uploadTab === 'wb' ? (
        <div style={{ padding: '0 16px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <form onSubmit={handlePreviewWb} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              value={wbInput}
              onChange={(e) => {
                setWbInput(e.target.value)
                if (wbPreview) setWbPreview(null)
              }}
              placeholder="Вставьте ссылку wildberries.ru/catalog/... или артикул (например, 985659209)"
              disabled={wbPreviewLoading || wbLoading}
              style={{
                flex: '1 1 260px',
                padding: '10px 12px',
                borderRadius: 10,
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(121,69,255,0.28)'}`,
                background: isDark ? 'rgba(0,0,0,0.25)' : '#fff',
                color: isDark ? '#fff' : 'inherit',
                fontSize: 13,
              }}
            />
            <Button
              type="submit"
              disabled={wbPreviewLoading || wbLoading || !wbInput.trim()}
              style={{ background: '#cb11ab', color: '#fff', fontSize: 13, fontWeight: 700 }}
            >
              {wbPreviewLoading ? '⏳ Ищем фото...' : '🔍 Выбрать фото'}
            </Button>
          </form>

          {wbPreview && (
            <div
              style={{
                borderRadius: 12,
                padding: 12,
                background: isDark ? 'rgba(255,255,255,0.06)' : '#faf8ff',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(121,69,255,0.18)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, color: isDark ? '#fff' : 'var(--color-text)' }}>
                {wbPreview.brand ? `${wbPreview.brand} · ` : ''}
                {wbPreview.name}
              </div>
              <div style={{ fontSize: 11.5, opacity: 0.75, color: isDark ? '#fff' : 'var(--color-text)' }}>
                Выберите самый удачный кадр из карточки (лучше без человека или прямым ракурсом):
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(86px, 1fr))',
                  gap: 8,
                }}
              >
                {wbPreview.photos.map((p) => {
                  const active = selectedPhotoIndex === p.index
                  return (
                    <button
                      key={p.index}
                      type="button"
                      onClick={() => setSelectedPhotoIndex(p.index)}
                      style={{
                        padding: 4,
                        borderRadius: 10,
                        cursor: 'pointer',
                        border: active
                          ? '2.5px solid #cb11ab'
                          : `1px solid ${isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)'}`,
                        background: active ? 'rgba(203,17,171,0.14)' : 'transparent',
                        overflow: 'hidden',
                        aspectRatio: '3 / 4',
                      }}
                    >
                      <img
                        src={p.url}
                        alt={`Фото #${p.index}`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6 }}
                      />
                    </button>
                  )
                })}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12.5,
                    cursor: 'pointer',
                    color: isDark ? '#fff' : 'var(--color-text)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={skipBgRemoval}
                    onChange={(e) => setSkipBgRemoval(e.target.checked)}
                    disabled={wbLoading}
                  />
                  🧍 Не вырезать фон (рекомендуется, если на фото модель или инфографика WB)
                </label>

                <Button
                  type="button"
                  onClick={handleImportWb}
                  disabled={wbLoading}
                  style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {wbLoading ? '⏳ Добавляем...' : '✅ Добавить в гардероб'}
                </Button>
              </div>
            </div>
          )}

          {wbError && (
            <div style={{ fontSize: 12, color: isDark ? '#fca5a5' : '#b91c1c' }}>⚠️ {wbError}</div>
          )}
          <div style={{ fontSize: 11.5, opacity: 0.72, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
            💡 Совет: для товаров с Ozon / Lamoda / Poizon просто загрузите скриншот карточки на вкладке «Фото / Скриншот» — фон и кнопки магазина вырежутся автоматически!
          </div>
        </div>
      ) : (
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
                padding: '18px 16px',
                borderRadius: 14,
                border: `1.5px dashed ${isDark ? 'rgba(255,255,255,0.18)' : 'rgba(121,69,255,0.3)'}`,
                background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(121,69,255,0.03)',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s',
                minHeight: '80px',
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
                    Выберите до 10 фото или скриншотов из магазинов (фон и кнопки вырежутся сами)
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
      )}
    </Card>
  )
}
