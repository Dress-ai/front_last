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

const OCCASION_ICONS: Record<string, string> = {
  Свидание: '✨',
  Офис: '🏢',
  Работа: '💼',
  Прогулка: '🚶',
  Вечеринка: '🎉',
  Спорт: '🏃',
  Путешествие: '✈️',
}

const WEATHER_ICONS: Record<string, string> = {
  Тепло: '☀️',
  Жара: '🔥',
  Прохладно: '🌤',
  Дождь: '🌧',
  Снег: '❄️',
  Ветер: '💨',
}

const COLOR_SWATCHES: Record<string, { bg: string; border?: string }> = {
  Белый: { bg: '#ffffff', border: 'rgba(148,163,184,0.75)' },
  Чёрный: { bg: '#18181b', border: 'rgba(255,255,255,0.28)' },
  Сиреневый: { bg: '#a855f7' },
  Синий: { bg: '#3b82f6' },
  Бежевый: { bg: '#d6bfa3', border: 'rgba(120,90,60,0.35)' },
  Зелёный: { bg: '#22c55e' },
  Серый: { bg: '#94a3b8' },
  Красный: { bg: '#ef4444' },
  Коричневый: { bg: '#8b5e3c' },
  Розовый: { bg: '#ec4899' },
}

function ToggleSwitch({
  checked,
  label,
  hint,
  isDark,
  onChange,
}: {
  checked: boolean
  label: string
  hint: string
  isDark: boolean
  onChange: (val: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '10px 14px',
        borderRadius: 14,
        border: `1px solid ${
          checked
            ? 'rgba(121,69,255,0.45)'
            : isDark
              ? 'rgba(255,255,255,0.1)'
              : 'rgba(121,69,255,0.14)'
        }`,
        background: checked
          ? isDark
            ? 'rgba(121,69,255,0.14)'
            : 'rgba(121,69,255,0.06)'
          : isDark
            ? 'rgba(255,255,255,0.03)'
            : 'rgba(248,247,252,0.8)',
        cursor: 'pointer',
        textAlign: 'left',
        color: 'inherit',
        transition: 'all 0.18s ease',
        flex: '1 1 220px',
      }}
    >
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.25 }}>{label}</div>
        <div style={{ fontSize: 11.5, opacity: 0.68, marginTop: 2 }}>{hint}</div>
      </div>
      <div
        style={{
          width: 42,
          height: 24,
          borderRadius: 999,
          background: checked
            ? 'linear-gradient(135deg, #7945ff, #a855f7)'
            : isDark
              ? 'rgba(255,255,255,0.18)'
              : 'rgba(78,59,123,0.22)',
          padding: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-end' : 'flex-start',
          transition: 'all 0.2s ease',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: '#ffffff',
            boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
          }}
        />
      </div>
    </button>
  )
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

  const selectedCount =
    occasion.length +
    (style ? 1 : 0) +
    (weather ? 1 : 0) +
    colors.length +
    (notes.trim() ? 1 : 0)

  const sectionBoxStyle: React.CSSProperties = {
    padding: 16,
    borderRadius: 16,
    background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(248,247,252,0.85)',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(121,69,255,0.12)'}`,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  }

  const labelStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontWeight: 800,
    fontSize: 13.5,
    letterSpacing: 0.2,
    color: isDark ? '#f8fafc' : '#1e1b4b',
  }

  const chipStyle = (active: boolean): React.CSSProperties => ({
    padding: '7px 13px',
    borderRadius: 999,
    border: active
      ? '1.5px solid #7945ff'
      : `1px solid ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(78,59,123,0.18)'}`,
    background: active
      ? 'linear-gradient(135deg, #7945ff 0%, #9333ea 100%)'
      : isDark
        ? 'rgba(255,255,255,0.05)'
        : '#ffffff',
    color: active ? '#fff' : 'inherit',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    boxShadow: active ? '0 4px 12px rgba(121,69,255,0.28)' : 'none',
    transition: 'all 0.16s ease',
  })

  return (
    <Card>
      <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* 2-column compact parameter grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 14,
          }}
        >
          {/* Left column: Повод + Стиль */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={sectionBoxStyle}>
              <label style={labelStyle}>
                <span>🎯 Повод</span>
                {occasion.length > 0 && (
                  <span style={{ fontSize: 11.5, color: '#7945ff', fontWeight: 700 }}>
                    выбрано: {occasion.length}
                  </span>
                )}
              </label>
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {OCCASIONS_LIST.map((occ) => {
                  const active = occasion.includes(occ)
                  const icon = OCCASION_ICONS[occ]
                  return (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => onToggleOccasion(occ)}
                      style={chipStyle(active)}
                    >
                      {icon && <span style={{ fontSize: 14, lineHeight: 1 }}>{icon}</span>}
                      <span>{occ}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div style={sectionBoxStyle}>
              <label style={labelStyle}>
                <span>🧥 Стиль</span>
                {style && (
                  <span style={{ fontSize: 11.5, color: '#7945ff', fontWeight: 700 }}>
                    {style}
                  </span>
                )}
              </label>
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {stylesList.map((st) => {
                  const active = style === st
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onSelectStyle(active ? '' : st)}
                      style={chipStyle(active)}
                    >
                      {st}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right column: Погода + Предпочитаемые цвета */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={sectionBoxStyle}>
              <label style={labelStyle}>
                <span>🌡 Погода</span>
                {weather && (
                  <span style={{ fontSize: 11.5, color: '#7945ff', fontWeight: 700 }}>
                    {WEATHER_ICONS[weather] ? `${WEATHER_ICONS[weather]} ` : ''}
                    {weather}
                  </span>
                )}
              </label>
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {WEATHER_LIST.map((w) => {
                  const active = weather === w
                  const icon = WEATHER_ICONS[w]
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onSelectWeather(active ? '' : w)}
                      style={chipStyle(active)}
                    >
                      {icon && <span style={{ fontSize: 14, lineHeight: 1 }}>{icon}</span>}
                      <span>{w}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div style={sectionBoxStyle}>
              <label style={labelStyle}>
                <span>🎨 Предпочитаемые цвета</span>
                {colors.length > 0 && (
                  <span style={{ fontSize: 11.5, color: '#7945ff', fontWeight: 700 }}>
                    выбрано: {colors.length}
                  </span>
                )}
              </label>
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {COLORS_LIST.map((c) => {
                  const active = colors.includes(c)
                  const swatch = COLOR_SWATCHES[c] || { bg: '#94a3b8' }
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onToggleColor(c)}
                      style={chipStyle(active)}
                    >
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          background: swatch.bg,
                          border: active
                            ? '1.5px solid rgba(255,255,255,0.85)'
                            : `1px solid ${swatch.border || 'rgba(0,0,0,0.18)'}`,
                          flexShrink: 0,
                        }}
                      />
                      <span>{c}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Пожелания */}
        <div>
          <label style={{ ...labelStyle, marginBottom: 8 }}>
            <span>💬 Дополнительные пожелания к образу</span>
          </label>
          <textarea
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="Например: хочу удобную обувь без каблука, акцент на оверсайз или образ без чёрного..."
            rows={2}
            style={{
              width: '100%',
              padding: '11px 14px',
              borderRadius: 14,
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(121,69,255,0.2)'}`,
              background: isDark ? 'rgba(255,255,255,0.03)' : '#ffffff',
              color: 'inherit',
              boxSizing: 'border-box',
              resize: 'vertical',
              fontSize: 13.5,
              lineHeight: 1.45,
            }}
          />
        </div>

        {/* Тумблеры опций */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <ToggleSwitch
            checked={useImages}
            label="Фотографии вещей"
            hint="AI анализирует реальный вид и фактуру"
            isDark={isDark}
            onChange={onToggleUseImages}
          />
          <ToggleSwitch
            checked={includeAccessories}
            label="Аксессуары"
            hint="Сумки, очки, украшения и шарфы"
            isDark={isDark}
            onChange={onToggleIncludeAccessories}
          />
          <ToggleSwitch
            checked={includeOuterwear}
            label="Верхняя одежда"
            hint="Пальто, куртки, бомберы и плащи"
            isDark={isDark}
            onChange={onToggleIncludeOuterwear}
          />
        </div>

        {/* Кнопка генерации */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', paddingTop: 4 }}>
          <Button
            size="lg"
            onClick={onGenerate}
            disabled={loading}
            style={{
              minWidth: 250,
              fontWeight: 800,
              background: 'linear-gradient(135deg, #7945ff 0%, #9333ea 55%, #ec4899 100%)',
              boxShadow: '0 10px 24px rgba(121,69,255,0.3)',
            }}
          >
            {loading
              ? `⏳ Подбираем образы... (${generationElapsedTime}с)`
              : selectedCount > 0
                ? `✨ Сгенерировать образ · ${selectedCount} парам.`
                : '✨ Сгенерировать образ'}
          </Button>

          {loading && (
            <Button variant="ghost" onClick={onCancel} style={{ color: '#ef4444', fontWeight: 700 }}>
              Отменить
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
