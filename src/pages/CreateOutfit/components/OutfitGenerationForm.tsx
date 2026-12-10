import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import {
  OCCASIONS_LIST,
  WEATHER_LIST,
  COLORS_LIST,
  OUTFIT_STYLE_MAP
} from '../../../constants/outfits'

interface OutfitGenerationFormProps {
  occasion: string[]
  style: string
  weather: string
  colors: string[]
  notes: string
  useImages: boolean
  includeAccessories: boolean
  includeOuterwear: boolean
  loading: boolean
  generationElapsedTime: number
  isDark: boolean
  onToggleOccasion: (item: string) => void
  onSelectStyle: (style: string) => void
  onSelectWeather: (weather: string) => void
  onToggleColor: (color: string) => void
  onNotesChange: (notes: string) => void
  onToggleUseImages: (val: boolean) => void
  onToggleIncludeAccessories: (val: boolean) => void
  onToggleIncludeOuterwear: (val: boolean) => void
  onGenerate: () => void
  onCancel: () => void
}

export default function OutfitGenerationForm({
  occasion,
  style,
  weather,
  colors,
  notes,
  useImages,
  includeAccessories,
  includeOuterwear,
  loading,
  generationElapsedTime,
  isDark,
  onToggleOccasion,
  onSelectStyle,
  onSelectWeather,
  onToggleColor,
  onNotesChange,
  onToggleUseImages,
  onToggleIncludeAccessories,
  onToggleIncludeOuterwear,
  onGenerate,
  onCancel
}: OutfitGenerationFormProps) {
  const stylesList = Object.keys(OUTFIT_STYLE_MAP)

  return (
    <Card>
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Повод */}
        <div>
          <label
            style={{
              display: 'block',
              fontWeight: 700,
              fontSize: 14,
              marginBottom: 8,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            Повод
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {OCCASIONS_LIST.map((occ) => {
              const active = occasion.includes(occ)
              return (
                <button
                  key={occ}
                  type="button"
                  onClick={() => onToggleOccasion(occ)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 999,
                    border: active
                      ? '2px solid var(--color-accent)'
                      : `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: active
                      ? 'var(--color-accent)'
                      : isDark
                        ? 'rgba(93,93,114,0.2)'
                        : 'rgba(200,179,253,0.1)',
                    color: active ? '#fff' : 'inherit',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: 600,
                    transition: 'all 0.15s ease'
                  }}
                >
                  {occ}
                </button>
              )
            })}
          </div>
        </div>

        {/* Стиль */}
        <div>
          <label
            style={{
              display: 'block',
              fontWeight: 700,
              fontSize: 14,
              marginBottom: 8,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            Стиль
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {stylesList.map((st) => {
              const active = style === st
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onSelectStyle(active ? '' : st)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 999,
                    border: active
                      ? '2px solid var(--color-accent)'
                      : `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: active
                      ? 'var(--color-accent)'
                      : isDark
                        ? 'rgba(93,93,114,0.2)'
                        : 'rgba(200,179,253,0.1)',
                    color: active ? '#fff' : 'inherit',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: 600,
                    transition: 'all 0.15s ease'
                  }}
                >
                  {st}
                </button>
              )
            })}
          </div>
        </div>

        {/* Погода */}
        <div>
          <label
            style={{
              display: 'block',
              fontWeight: 700,
              fontSize: 14,
              marginBottom: 8,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            Погода
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {WEATHER_LIST.map((w) => {
              const active = weather === w
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => onSelectWeather(active ? '' : w)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 999,
                    border: active
                      ? '2px solid var(--color-accent)'
                      : `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: active
                      ? 'var(--color-accent)'
                      : isDark
                        ? 'rgba(93,93,114,0.2)'
                        : 'rgba(200,179,253,0.1)',
                    color: active ? '#fff' : 'inherit',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: 600,
                    transition: 'all 0.15s ease'
                  }}
                >
                  {w}
                </button>
              )
            })}
          </div>
        </div>

        {/* Предпочитаемые цвета */}
        <div>
          <label
            style={{
              display: 'block',
              fontWeight: 700,
              fontSize: 14,
              marginBottom: 8,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            Предпочитаемые цвета
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {COLORS_LIST.map((c) => {
              const active = colors.includes(c)
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => onToggleColor(c)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 999,
                    border: active
                      ? '2px solid var(--color-accent)'
                      : `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: active
                      ? 'var(--color-accent)'
                      : isDark
                        ? 'rgba(93,93,114,0.2)'
                        : 'rgba(200,179,253,0.1)',
                    color: active ? '#fff' : 'inherit',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: 600,
                    transition: 'all 0.15s ease'
                  }}
                >
                  {c}
                </button>
              )
            })}
          </div>
        </div>

        {/* Заметки пользователя */}
        <div>
          <label
            style={{
              display: 'block',
              fontWeight: 700,
              fontSize: 14,
              marginBottom: 8,
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            Дополнительные пожелания к образу
          </label>
          <textarea
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="Например: хочу удобную обувь без каблука, или что-то посвободнее..."
            rows={2}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: 8,
              border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
              background: isDark ? 'transparent' : 'var(--color-surface)',
              color: 'inherit',
              boxSizing: 'border-box',
              resize: 'vertical'
            }}
          />
        </div>

        {/* Опции и переключатели */}
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
            <input
              type="checkbox"
              checked={useImages}
              onChange={(e) => onToggleUseImages(e.target.checked)}
            />
            Использовать фотографии вещей
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
            <input
              type="checkbox"
              checked={includeAccessories}
              onChange={(e) => onToggleIncludeAccessories(e.target.checked)}
            />
            Включать аксессуары
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
            <input
              type="checkbox"
              checked={includeOuterwear}
              onChange={(e) => onToggleIncludeOuterwear(e.target.checked)}
            />
            Включать верхнюю одежду
          </label>
        </div>

        {/* Кнопка генерации */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8 }}>
          <Button
            size="lg"
            onClick={onGenerate}
            disabled={loading}
            style={{ minWidth: 200 }}
          >
            {loading ? `Генерация... (${generationElapsedTime}с)` : '✨ Сгенерировать образ'}
          </Button>

          {loading && (
            <Button variant="ghost" onClick={onCancel} style={{ color: '#e74c3c' }}>
              Отменить
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
