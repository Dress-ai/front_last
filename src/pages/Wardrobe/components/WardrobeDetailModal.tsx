import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import EditableField from './EditableField'
import InfoField from './InfoField'
import type { WardrobeItem, Category } from '../../../types/wardrobe'
import { SEASON_OPTIONS, STYLE_OPTIONS } from '../../../constants/wardrobe'

interface WardrobeDetailModalProps {
  item: WardrobeItem
  isDark: boolean
  categories: Category[]
  detailedAnalysis: string | null
  loadingAnalysis: boolean
  loading: boolean
  onClose: () => void
  onRemove: (id: string) => void
  onRetryAnalysis: () => void
  onUpdateField: (fieldName: string, value: string, fieldLabel: string) => void
}

export default function WardrobeDetailModal({
  item,
  isDark,
  categories,
  detailedAnalysis,
  loadingAnalysis,
  loading,
  onClose,
  onRemove,
  onRetryAnalysis,
  onUpdateField
}: WardrobeDetailModalProps) {
  const isError =
    detailedAnalysis &&
    (detailedAnalysis.trim().startsWith('❌') ||
      detailedAnalysis.includes('Превышен лимит') ||
      detailedAnalysis.includes('❌ Превышен лимит') ||
      (detailedAnalysis.includes('Ошибка') && detailedAnalysis.length < 200) ||
      (detailedAnalysis.includes('Error') && detailedAnalysis.length < 200) ||
      detailedAnalysis.toLowerCase().includes('request limit exceeded') ||
      detailedAnalysis.toLowerCase().includes('rate limit'))

  const hasAnalysis = detailedAnalysis && !isError

  const categoryOptions = categories
    .filter((cat) => ['Верх', 'Низ', 'Обувь', 'Верхняя одежда'].includes(cat.name))
    .map((cat) => ({
      value: cat.id,
      label: cat.name
    }))

  const categoryValue =
    typeof item.category === 'object' && item.category !== null
      ? (item.category as any).id
      : item.category || ''

  return (
    <div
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
        zIndex: 1000,
        padding: 20
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <Card
        style={{
          maxWidth: 700,
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          position: 'relative',
          background: isDark ? '#E8E8E8' : '#fff',
          borderRadius: 16
        }}
      >
        <div style={{ padding: 24 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 24
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: 24,
                fontWeight: 700,
                color: isDark ? '#444559' : '#4E3B7B'
              }}
            >
              Информация о вещи
            </h2>
            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                fontSize: 24,
                cursor: 'pointer',
                color: isDark ? '#444559' : '#4E3B7B',
                padding: '4px 8px',
                lineHeight: 1
              }}
            >
              ×
            </button>
          </div>

          {/* Изображение */}
          <div
            style={{
              height: 300,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
              borderRadius: 12,
              marginBottom: 24,
              overflow: 'hidden'
            }}
          >
            {item.image ? (
              <img
                src={item.image}
                alt={item.name}
                onError={(e) => {
                  const target = e.target as HTMLImageElement
                  target.style.display = 'none'
                }}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain'
                }}
              />
            ) : (
              <div style={{ textAlign: 'center', color: isDark ? '#444559' : '#4E3B7B', opacity: 0.7 }}>
                <div style={{ fontSize: 64 }}>👕</div>
                <div style={{ fontSize: 14 }}>Нет фото</div>
              </div>
            )}
          </div>

          {/* Название */}
          <div style={{ marginBottom: 24 }}>
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: isDark ? '#444559' : '#4E3B7B',
                marginBottom: 8
              }}
            >
              {item.name}
            </div>
          </div>

          {/* Детальный анализ */}
          {item.image && (
            <div
              style={{
                marginBottom: 24,
                padding: 16,
                borderRadius: 12,
                background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.2)'}`
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  marginBottom: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: isDark ? '#444559' : '#4E3B7B',
                  }}
                >
                  🔍 Детальный анализ
                </div>
                {hasAnalysis && (
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={onRetryAnalysis}
                    disabled={loadingAnalysis}
                    style={{ fontSize: 12, padding: '4px 10px' }}
                  >
                    {loadingAnalysis ? '⏳ Анализ...' : '🔄 Переанализировать AI'}
                  </Button>
                )}
              </div>

              {hasAnalysis ? (
                <div
                  style={{
                    fontSize: 13,
                    color: isDark ? '#444559' : '#4E3B7B',
                    lineHeight: 1.8,
                    whiteSpace: 'pre-wrap',
                    fontFamily: 'monospace'
                  }}
                >
                  {detailedAnalysis}
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    alignItems: 'flex-start'
                  }}
                >
                  <div style={{ color: isDark ? '#444559' : '#4E3B7B', opacity: 0.7, fontSize: 14 }}>
                    Детальный анализ недоступен
                  </div>
                  <Button
                    size="md"
                    onClick={onRetryAnalysis}
                    disabled={loadingAnalysis}
                    style={{ fontSize: 12, padding: '6px 12px' }}
                  >
                    {loadingAnalysis ? 'Запуск анализа...' : '🔄 Запустить анализ'}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Сетка редактируемых полей */}
          <div
            className="wardrobe-modal-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 16,
              marginBottom: 24
            }}
          >
            <EditableField
              label="Тип одежды"
              value={categoryValue}
              isDark={isDark}
              onChange={(value) => onUpdateField('category', value, 'Тип одежды')}
              type="select"
              options={categoryOptions}
              placeholder="Не указан"
            />
            <EditableField
              label="Цвет"
              value={item.color || ''}
              isDark={isDark}
              onChange={(value) => onUpdateField('color', value, 'Цвет')}
              placeholder="Не указан"
            />
            <EditableField
              label="Сезон"
              value={item.season || ''}
              isDark={isDark}
              onChange={(value) => onUpdateField('season', value, 'Сезон')}
              type="select"
              options={SEASON_OPTIONS}
              placeholder="Не указан"
            />
            <EditableField
              label="Стиль"
              value={item.style || ''}
              isDark={isDark}
              onChange={(value) => onUpdateField('style', value, 'Стиль')}
              type="select"
              options={STYLE_OPTIONS}
              placeholder="Не указан"
            />
            <EditableField
              label="Материал"
              value={item.material || ''}
              isDark={isDark}
              onChange={(value) => onUpdateField('material', value, 'Материал')}
              placeholder="Не указан"
              fieldName="material"
            />
            <EditableField
              label="Бренд"
              value={item.brand || ''}
              isDark={isDark}
              onChange={(value) => onUpdateField('brand', value, 'Бренд')}
              placeholder="Не указан"
            />
            <EditableField
              label="Размер"
              value={item.size || ''}
              isDark={isDark}
              onChange={(value) => onUpdateField('size', value, 'Размер')}
              placeholder="Не указан"
              fieldName="size"
            />
            <EditableField
              label="Цена покупки (₽)"
              value={(item as any).price ? String(Math.round(Number((item as any).price))) : ''}
              isDark={isDark}
              onChange={(value) => onUpdateField('price', value.replace(/[^\d.]/g, ''), 'Цена')}
              placeholder="Не указана"
              fieldName="price"
            />
            <InfoField
              label="Выходов (из календаря)"
              value={
                (item as any).wear_count
                  ? `${(item as any).wear_count} раз${
                      (item as any).price && Number((item as any).price) > 0
                        ? ` (~${Math.round(Number((item as any).price) / Number((item as any).wear_count)).toLocaleString('ru-RU')} ₽/выход)`
                        : ''
                    }`
                  : 'Пока 0 раз'
              }
              isDark={isDark}
            />
            {item.created_at && (
              <InfoField
                label="Дата добавления"
                value={new Date(item.created_at).toLocaleDateString('ru-RU', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
                isDark={isDark}
              />
            )}
          </div>

          {/* Кнопки действий */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button
              variant="ghost"
              onClick={onClose}
              style={{ fontSize: 14, padding: '10px 20px' }}
            >
              Закрыть
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                onRemove(item.id)
                onClose()
              }}
              disabled={loading}
              style={{
                fontSize: 14,
                padding: '10px 20px',
                color: '#e74c3c',
                borderColor: '#e74c3c'
              }}
            >
              Удалить вещь
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
