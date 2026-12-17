import { useEffect, useState } from 'react'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import { AI_ENDPOINTS, API_URL, OUTFIT_ENDPOINTS, apiRequest } from '../../../config/api'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'
import type { WardrobeItem } from '../../../types/wardrobe'

interface OutfitBattlePanelProps {
  isDark: boolean
  wardrobeItems: WardrobeItem[]
}

interface SavedFavoriteOutfit {
  id: string
  name: string
  style?: string
  items: Array<{ id?: string; wardrobe_item_id?: string; name?: string; image_url?: string }>
}

interface BattleMetrics {
  silhouette: { a: number; b: number }
  color_harmony: { a: number; b: number }
  shoes_and_details: { a: number; b: number }
  occasion_fit: { a: number; b: number }
}

interface BattleResult {
  winner: 'A' | 'B'
  winner_name: string
  score_a: number
  score_b: number
  name_a: string
  name_b: string
  headline: string
  verdict: string
  why_winner_wins: string[]
  metrics: BattleMetrics
  improve_loser: string[]
}

const OCCASIONS = [
  { id: 'casual', label: '🚶 Прогулка / Casual' },
  { id: 'office', label: '💼 Офис / Работа' },
  { id: 'date', label: '✨ Свидание' },
  { id: 'party', label: '🎉 Вечеринка / Ужин' },
  { id: 'meeting', label: '🤝 Деловая встреча' },
  { id: 'trip', label: '✈️ Поездка' },
]

const METRIC_LABELS: Array<{ key: keyof BattleMetrics; label: string }> = [
  { key: 'silhouette', label: 'Силуэт и посадка' },
  { key: 'color_harmony', label: 'Цветовая гармония' },
  { key: 'shoes_and_details', label: 'Обувь и детали' },
  { key: 'occasion_fit', label: 'Уместность к поводу' },
]

function normalizeImg(url?: string): string {
  return normalizeMediaUrl(url)
}

export default function OutfitBattlePanel({ isDark, wardrobeItems }: OutfitBattlePanelProps) {
  const [mode, setMode] = useState<'wardrobe' | 'photos'>('wardrobe')
  const [occasion, setOccasion] = useState('date')

  // Photo mode
  const [photoA, setPhotoA] = useState<File | null>(null)
  const [photoB, setPhotoB] = useState<File | null>(null)
  const [previewA, setPreviewA] = useState<string | null>(null)
  const [previewB, setPreviewB] = useState<string | null>(null)

  // Wardrobe / favorites mode
  const [favorites, setFavorites] = useState<SavedFavoriteOutfit[]>([])
  const [itemsA, setItemsA] = useState<string[]>([])
  const [itemsB, setItemsB] = useState<string[]>([])
  const [nameA, setNameA] = useState('Образ A')
  const [nameB, setNameB] = useState('Образ B')
  const [activeSide, setActiveSide] = useState<'A' | 'B'>('A')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<BattleResult | null>(null)

  useEffect(() => {
    let cancelled = false
    const loadFavorites = async () => {
      try {
        const res = await apiRequest(OUTFIT_ENDPOINTS.outfitFavorites)
        if (!res.ok) return
        const data = await res.json().catch(() => ({}))
        const list = Array.isArray(data) ? data : data.results || []
        if (!cancelled) setFavorites(list)
      } catch {
        // optional
      }
    }
    loadFavorites()
    return () => {
      cancelled = true
    }
  }, [])

  const cardBg = isDark ? 'rgba(255,255,255,0.04)' : '#f8f7fc'
  const borderCol = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(121,69,255,0.18)'
  const textMain = isDark ? '#f8fafc' : '#1e1b4b'
  const textMuted = isDark ? '#cbd5e1' : '#5b5675'

  const handlePhotoPick = (side: 'A' | 'B', file: File | null) => {
    setError(null)
    setResult(null)
    if (file && file.size > 12 * 1024 * 1024) {
      setError('Фото превышает лимит 12 МБ')
      return
    }
    if (side === 'A') {
      if (previewA) URL.revokeObjectURL(previewA)
      setPhotoA(file)
      setPreviewA(file ? URL.createObjectURL(file) : null)
    } else {
      if (previewB) URL.revokeObjectURL(previewB)
      setPhotoB(file)
      setPreviewB(file ? URL.createObjectURL(file) : null)
    }
  }

  const applyFavoriteToSide = (side: 'A' | 'B', fav: SavedFavoriteOutfit) => {
    const ids = (fav.items || [])
      .map((it) => String(it.wardrobe_item_id || it.id || ''))
      .filter((id) => id && wardrobeItems.some((w) => String(w.id) === id))
      .slice(0, 8)
    if (side === 'A') {
      setItemsA(ids)
      setNameA(fav.name || 'Образ A')
    } else {
      setItemsB(ids)
      setNameB(fav.name || 'Образ B')
    }
    setResult(null)
    setError(null)
  }

  const toggleWardrobeItem = (id: string) => {
    setResult(null)
    if (activeSide === 'A') {
      setItemsA((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 8 ? [...prev, id] : prev
      )
    } else {
      setItemsB((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 8 ? [...prev, id] : prev
      )
    }
  }

  const resolveItemsPayload = (ids: string[]) =>
    ids
      .map((id) => wardrobeItems.find((w) => String(w.id) === id))
      .filter((w): w is WardrobeItem => Boolean(w))
      .map((w) => ({
        id: w.id,
        name: w.name,
        category_name: w.category_name,
        color: w.color,
        style: w.style,
        season: w.season,
        image_url: w.image || (w as any).image_url || '',
      }))

  const handleBattle = async () => {
    setError(null)
    setResult(null)
    setLoading(true)
    try {
      let res: Response
      if (mode === 'photos') {
        if (!photoA || !photoB) {
          throw new Error('Загрузите оба фото — для Образа A и Образа B')
        }
        const fd = new FormData()
        fd.append('image_a', photoA)
        fd.append('image_b', photoB)
        fd.append('occasion', occasion)
        fd.append('name_a', nameA.trim() || 'Образ A')
        fd.append('name_b', nameB.trim() || 'Образ B')
        res = await apiRequest(AI_ENDPOINTS.battleOutfits, {
          method: 'POST',
          body: fd,
        })
      } else {
        if (itemsA.length < 2 || itemsB.length < 2) {
          throw new Error('Выберите минимум по 2 вещи для Образа A и Образа B')
        }
        res = await apiRequest(AI_ENDPOINTS.battleOutfits, {
          method: 'POST',
          body: JSON.stringify({
            occasion,
            name_a: nameA.trim() || 'Образ A',
            name_b: nameB.trim() || 'Образ B',
            items_a: resolveItemsPayload(itemsA),
            items_b: resolveItemsPayload(itemsB),
          }),
        })
      }

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Ошибка сравнения (${res.status})`)
      }
      setResult(data as BattleResult)
    } catch (err: any) {
      setError(err?.message || 'Не удалось провести баттл образов')
    } finally {
      setLoading(false)
    }
  }

  const canSubmit =
    mode === 'photos' ? Boolean(photoA && photoB) : itemsA.length >= 2 && itemsB.length >= 2

  const renderSelectedMiniStrip = (ids: string[]) => {
    const resolved = ids
      .map((id) => wardrobeItems.find((w) => String(w.id) === id))
      .filter((w): w is WardrobeItem => Boolean(w))
    if (resolved.length === 0) {
      return <div style={{ fontSize: 12.5, color: textMuted }}>Вещи не выбраны (нужно 2–8 вещей)</div>
    }
    return (
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {resolved.map((w) => (
          <img
            key={w.id}
            src={normalizeImg(w.image || (w as any).image_url)}
            alt={w.name}
            title={w.name}
            style={{
              width: 48,
              height: 48,
              objectFit: 'contain',
              borderRadius: 10,
              background: isDark ? '#1e2130' : '#fff',
              border: `1px solid ${borderCol}`,
              padding: 3,
            }}
          />
        ))}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Mode toggle + Occasion */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div
              style={{
                display: 'inline-flex',
                padding: 4,
                borderRadius: 12,
                background: cardBg,
                border: `1px solid ${borderCol}`,
                gap: 4,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode('wardrobe')
                  setError(null)
                  setResult(null)
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 9,
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 13.5,
                  background: mode === 'wardrobe' ? '#7945ff' : 'transparent',
                  color: mode === 'wardrobe' ? '#fff' : textMain,
                }}
              >
                👕 Из избранного / шкафа
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('photos')
                  setError(null)
                  setResult(null)
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 9,
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 13.5,
                  background: mode === 'photos' ? '#7945ff' : 'transparent',
                  color: mode === 'photos' ? '#fff' : textMain,
                }}
              >
                📸 По 2 фото в зеркале
              </button>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {OCCASIONS.map((occ) => (
                <button
                  key={occ.id}
                  type="button"
                  onClick={() => setOccasion(occ.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: `1px solid ${occasion === occ.id ? '#7945ff' : borderCol}`,
                    background: occasion === occ.id ? 'rgba(121,69,255,0.16)' : cardBg,
                    color: textMain,
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {occ.label}
                </button>
              ))}
            </div>
          </div>

          {/* Two Sides: A vs B */}
          {mode === 'photos' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
              {(['A', 'B'] as const).map((side) => {
                const prev = side === 'A' ? previewA : previewB
                const nm = side === 'A' ? nameA : nameB
                const setNm = side === 'A' ? setNameA : setNameB
                return (
                  <div
                    key={side}
                    style={{
                      padding: 16,
                      borderRadius: 16,
                      background: cardBg,
                      border: `1.5px solid ${side === 'A' ? 'rgba(121,69,255,0.45)' : 'rgba(236,72,153,0.45)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <input
                      type="text"
                      value={nm}
                      onChange={(e) => setNm(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 10,
                        border: `1px solid ${borderCol}`,
                        background: isDark ? '#1e2130' : '#fff',
                        color: textMain,
                        fontWeight: 700,
                        fontSize: 14,
                      }}
                    />
                    <label
                      style={{
                        minHeight: 220,
                        borderRadius: 14,
                        border: `2px dashed ${borderCol}`,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        padding: 12,
                        textAlign: 'center',
                        gap: 8,
                      }}
                    >
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        style={{ display: 'none' }}
                        onChange={(e) => handlePhotoPick(side, e.target.files?.[0] || null)}
                      />
                      {prev ? (
                        <img
                          src={prev}
                          alt={nm}
                          style={{ maxHeight: 240, maxWidth: '100%', borderRadius: 12, objectFit: 'contain' }}
                        />
                      ) : (
                        <>
                          <span style={{ fontSize: 34 }}>{side === 'A' ? '🅰️' : '🅱️'}</span>
                          <span style={{ fontWeight: 700, fontSize: 14 }}>Загрузить фото · {nm}</span>
                          <span style={{ fontSize: 12, color: textMuted }}>JPG / PNG / WebP до 12 МБ</span>
                        </>
                      )}
                    </label>
                  </div>
                )
              })}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Look A & Look B Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                {(['A', 'B'] as const).map((side) => {
                  const isActive = activeSide === side
                  const ids = side === 'A' ? itemsA : itemsB
                  const nm = side === 'A' ? nameA : nameB
                  const setNm = side === 'A' ? setNameA : setNameB
                  const accent = side === 'A' ? '#7945ff' : '#ec4899'
                  return (
                    <div
                      key={side}
                      onClick={() => setActiveSide(side)}
                      style={{
                        padding: 14,
                        borderRadius: 16,
                        background: cardBg,
                        border: isActive ? `2px solid ${accent}` : `1px solid ${borderCol}`,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <input
                          type="text"
                          value={nm}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setNm(e.target.value)}
                          style={{
                            flex: 1,
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: `1px solid ${borderCol}`,
                            background: isDark ? '#1e2130' : '#fff',
                            color: textMain,
                            fontWeight: 700,
                            fontSize: 13.5,
                          }}
                        />
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: 999,
                            background: isActive ? accent : borderCol,
                            color: isActive ? '#fff' : textMain,
                            fontSize: 11.5,
                            fontWeight: 700,
                          }}
                        >
                          {isActive ? `Выбираем для ${side}` : `${ids.length} вещ.`}
                        </span>
                      </div>

                      {favorites.length > 0 && (
                        <select
                          value=""
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            const found = favorites.find((f) => String(f.id) === e.target.value)
                            if (found) applyFavoriteToSide(side, found)
                          }}
                          style={{
                            padding: '7px 10px',
                            borderRadius: 10,
                            border: `1px solid ${borderCol}`,
                            background: isDark ? '#1e2130' : '#fff',
                            color: textMain,
                            fontSize: 12.5,
                          }}
                        >
                          <option value="">⭐ Подставить из избранных образов...</option>
                          {favorites.map((fav) => (
                            <option key={fav.id} value={fav.id}>
                              {fav.name} ({fav.items?.length || 0} вещ.)
                            </option>
                          ))}
                        </select>
                      )}

                      {renderSelectedMiniStrip(ids)}
                    </div>
                  )
                })}
              </div>

              {/* Wardrobe picker for active side */}
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                  Нажмите на вещи, чтобы добавить их в{' '}
                  <span style={{ color: activeSide === 'A' ? '#7945ff' : '#ec4899' }}>
                    {activeSide === 'A' ? nameA : nameB}
                  </span>{' '}
                  (от 2 до 8 вещей):
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))',
                    gap: 8,
                    maxHeight: 240,
                    overflowY: 'auto',
                    padding: 6,
                    borderRadius: 14,
                    background: cardBg,
                    border: `1px solid ${borderCol}`,
                  }}
                >
                  {wardrobeItems.map((item) => {
                    const id = String(item.id)
                    const inA = itemsA.includes(id)
                    const inB = itemsB.includes(id)
                    const selectedForActive = activeSide === 'A' ? inA : inB
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleWardrobeItem(id)}
                        style={{
                          position: 'relative',
                          padding: 6,
                          borderRadius: 12,
                          border: selectedForActive
                            ? `2px solid ${activeSide === 'A' ? '#7945ff' : '#ec4899'}`
                            : `1px solid ${borderCol}`,
                          background: isDark ? '#1e2130' : '#fff',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        {(inA || inB) && (
                          <div style={{ position: 'absolute', top: 4, right: 4, display: 'flex', gap: 2 }}>
                            {inA && (
                              <span style={{ background: '#7945ff', color: '#fff', fontSize: 10, fontWeight: 800, padding: '1px 5px', borderRadius: 6 }}>
                                A
                              </span>
                            )}
                            {inB && (
                              <span style={{ background: '#ec4899', color: '#fff', fontSize: 10, fontWeight: 800, padding: '1px 5px', borderRadius: 6 }}>
                                B
                              </span>
                            )}
                          </div>
                        )}
                        <img
                          src={normalizeImg(item.image || (item as any).image_url)}
                          alt={item.name}
                          style={{ width: 64, height: 64, objectFit: 'contain', borderRadius: 8 }}
                        />
                        <span
                          style={{
                            fontSize: 11,
                            color: textMain,
                            width: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.name}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Action Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ fontSize: 12, color: textMuted, maxWidth: 480 }}>
              ℹ️ Фото не сохраняются на сервере и передаются внешнему AI-провайдеру только для сравнения двух образов.
            </div>
            <Button onClick={handleBattle} disabled={loading || !canSubmit} style={{ minWidth: 220, fontWeight: 800 }}>
              {loading ? '⚔️ Сравниваю образы...' : '⚔️ Запустить баттл луков'}
            </Button>
          </div>

          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'rgba(239,68,68,0.12)',
                border: '1px solid rgba(239,68,68,0.35)',
                color: isDark ? '#fca5a5' : '#b91c1c',
                fontSize: 13.5,
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}
        </div>
      </Card>

      {/* Battle Result */}
      {result && (
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Trophy Header */}
            <div
              style={{
                padding: 18,
                borderRadius: 18,
                background: isDark
                  ? 'linear-gradient(135deg, rgba(121,69,255,0.22), rgba(236,72,153,0.16))'
                  : 'linear-gradient(135deg, rgba(121,69,255,0.10), rgba(236,72,153,0.08))',
                border: `1.5px solid ${result.winner === 'A' ? '#7945ff' : '#ec4899'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.6, color: result.winner === 'A' ? '#7945ff' : '#ec4899' }}>
                    🏆 Победитель баттла
                  </div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 2 }}>
                    {result.winner_name}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      padding: '8px 14px',
                      borderRadius: 14,
                      background: result.winner === 'A' ? '#7945ff' : cardBg,
                      color: result.winner === 'A' ? '#fff' : textMain,
                      fontWeight: 800,
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 11, opacity: 0.85 }}>{result.name_a}</div>
                    <div style={{ fontSize: 18 }}>{result.score_a.toFixed(1)}</div>
                  </div>
                  <span style={{ fontWeight: 800, opacity: 0.6 }}>VS</span>
                  <div
                    style={{
                      padding: '8px 14px',
                      borderRadius: 14,
                      background: result.winner === 'B' ? '#ec4899' : cardBg,
                      color: result.winner === 'B' ? '#fff' : textMain,
                      fontWeight: 800,
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 11, opacity: 0.85 }}>{result.name_b}</div>
                    <div style={{ fontSize: 18 }}>{result.score_b.toFixed(1)}</div>
                  </div>
                </div>
              </div>
              {result.headline && <div style={{ fontWeight: 700, fontSize: 15 }}>{result.headline}</div>}
              {result.verdict && <div style={{ fontSize: 14, lineHeight: 1.5, color: textMuted }}>{result.verdict}</div>}
            </div>

            {/* 4 Metrics side-by-side */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              {METRIC_LABELS.map(({ key, label }) => {
                const m = result.metrics[key]
                const aLeads = m.a >= m.b
                return (
                  <div key={key} style={{ padding: 14, borderRadius: 14, background: cardBg, border: `1px solid ${borderCol}` }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>{label}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                      <span style={{ fontWeight: aLeads ? 800 : 500, color: aLeads ? '#7945ff' : textMuted }}>
                        A: {m.a.toFixed(1)}
                      </span>
                      <span style={{ fontWeight: !aLeads ? 800 : 500, color: !aLeads ? '#ec4899' : textMuted }}>
                        B: {m.b.toFixed(1)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <div style={{ flex: 1, height: 6, borderRadius: 99, background: borderCol, overflow: 'hidden' }}>
                        <div style={{ width: `${m.a * 10}%`, height: '100%', background: '#7945ff' }} />
                      </div>
                      <div style={{ flex: 1, height: 6, borderRadius: 99, background: borderCol, overflow: 'hidden' }}>
                        <div style={{ width: `${m.b * 10}%`, height: '100%', background: '#ec4899' }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Why winner wins & How to improve loser */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
              {result.why_winner_wins.length > 0 && (
                <div style={{ padding: 16, borderRadius: 16, background: cardBg, border: `1px solid ${borderCol}` }}>
                  <div style={{ fontWeight: 800, fontSize: 14.5, marginBottom: 8 }}>✅ Почему побеждает {result.winner_name}</div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13.5, lineHeight: 1.45 }}>
                    {result.why_winner_wins.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.improve_loser.length > 0 && (
                <div style={{ padding: 16, borderRadius: 16, background: cardBg, border: `1px solid ${borderCol}` }}>
                  <div style={{ fontWeight: 800, fontSize: 14.5, marginBottom: 8 }}>🔧 Как усилить проигравший образ</div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13.5, lineHeight: 1.45 }}>
                    {result.improve_loser.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
