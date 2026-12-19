import React from 'react'
import { API_URL } from '../../../config/api'

export type GarmentSlot =
  | 'headwear'
  | 'outerwear'
  | 'top'
  | 'dress'
  | 'bottom'
  | 'shoes'
  | 'bag'
  | 'accessory'

const COLOR_MAP: Array<[RegExp, string]> = [
  [/ч[её]рн|black/i, '#1F2024'],
  [/бел|молоч|айвор|white|ivory/i, '#F7F6F2'],
  [/т[её]мно[- ]?син|navy/i, '#1D2D50'],
  [/деним|джинс|denim/i, '#4F77AA'],
  [/голуб|sky|light blue/i, '#7CB5EC'],
  [/син|blue/i, '#2F5DA8'],
  [/беж|песоч|крем|beige|cream|camel/i, '#D9C5A7'],
  [/коричн|шоколад|кофе|brown/i, '#6B4423'],
  [/хак|олив|khaki|olive/i, '#6B705C'],
  [/зел[её]н|изумруд|green/i, '#2D6A4F'],
  [/борд|винн|burgundy|maroon/i, '#6D1D33'],
  [/красн|ал|red/i, '#C1292E'],
  [/розов|пудр|pink/i, '#E5989B'],
  [/сирен|фиолет|лаванд|purple|violet|lilac/i, '#8B6FD9'],
  [/ж[её]лт|горчич|yellow|mustard/i, '#E9C46A'],
  [/оранж|терракот|orange/i, '#E76F51'],
  [/сер|графит|сталь|gray|grey/i, '#8D99AE'],
  [/золот|gold/i, '#D4AF37'],
  [/серебр|silver/i, '#C0C5CE'],
]

export function extractColorPalette(items: any[] = []): Array<{ label: string; hex: string }> {
  const seen = new Set<string>()
  const result: Array<{ label: string; hex: string }> = []

  for (const item of items) {
    const rawColor = String(item?.color || '').trim()
    if (!rawColor) continue
    const parts = rawColor.split(/[,/и]+/).map((s) => s.trim()).filter(Boolean)
    for (const part of parts) {
      for (const [regex, hex] of COLOR_MAP) {
        if (regex.test(part) && !seen.has(hex)) {
          seen.add(hex)
          result.push({ label: part, hex })
          break
        }
      }
      if (result.length >= 5) return result
    }
  }
  return result
}

export function classifyGarmentSlot(item: any): GarmentSlot {
  const slug = String(item?.category_slug || '').toLowerCase().trim()
  const itemType = String(item?.item_type || '').toLowerCase().trim()
  const text = [
    item?.subcategory,
    item?.category_name,
    item?.category,
    item?.garment_type,
    item?.name,
    item?.description,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  if (slug === 'headwear') return 'headwear'
  if (slug === 'bags') return 'bag'
  if (slug === 'accessories' || slug === 'jewelry') return 'accessory'
  if (slug === 'shoes') return 'shoes'
  if (slug === 'outerwear') return 'outerwear'
  if (slug === 'dresses' || slug === 'traditional') {
    if (/хиджаб|никаб|платок|тюрбан|hijab/.test(text)) return 'headwear'
    return 'dress'
  }
  if (slug === 'bottom') return 'bottom'
  if (slug === 'sport') {
    if (/трико|борцов|гимнастич|костюм|единоборств|singlet|tracksuit/.test(text)) return 'dress'
    if (/шорт|брюк|тайтс|леггинс|легинс|велосипедк/.test(text)) return 'bottom'
    return 'top'
  }
  if (slug === 'formal') {
    if (/костюм|смокинг|фрак|комплект|suit|tuxedo/.test(text)) return 'dress'
    return 'outerwear'
  }
  if (slug === 'top' || slug === 'underwear' || slug === 'homewear' || slug === 'beachwear') {
    if (/купальник|пижам|халат|кигуруми|swimsuit|pajama|robe/.test(text)) return 'dress'
    if (/трусы|плавки|шорт|брюк|носки|колготк/.test(text)) return 'bottom'
    return 'top'
  }

  // Fallback keyword classification for legacy items without category_slug
  if (/головн|шапк|кепк|бейсболк|панам|бини|берет|шляп|ушанк|балаклав|капор|бандан|beanie|bucket hat|cap|hat/.test(text)) {
    return 'headwear'
  }
  if (/сумк|рюкзак|клатч|шопер|тоут|кросс-боди|кошел|портфел|чемодан|bag|backpack|clutch/.test(text)) {
    return 'bag'
  }
  if (
    itemType === 'accessory' ||
    /аксессуар|украшен|шарф|палантин|снуд|ремен|пояс|очк|час|серьг|кольц|браслет|цепочк|ожерел|колье|заколк|крабик|ободок|перчатк|варежк|галстук|зонт|брелок|scarf|glass|belt|watch|jewelry/.test(text)
  ) {
    return 'accessory'
  }
  if (/обув|кроссов|кед|ботин|туфл|сапог|лофер|сандал|слипон|сабо|тапочк|шлепанц|шлёпанц|угги|челси|бутсы|shoe|sneaker|boot|heel|clog/.test(text)) {
    return 'shoes'
  }
  if (/плать|сарафан|комбинезон|ромпер|трико|борцов|кимоно|абая|dress|jumpsuit|singlet/.test(text)) {
    return 'dress'
  }
  if (/верхн|куртк|пальт|плащ|пуховик|тренч|шуб|ветровк|пиджак|жакет|блейзер|жилет|бомбер|косух|парк|дубленк|дублёнк|анорак|jacket|coat|blazer/.test(text)) {
    return 'outerwear'
  }
  if (/низ|джинс|брюк|штан|юбк|шорт|леггинс|легинс|чинос|джоггер|карго|тайтс|pants|jeans|skirt|shorts|trouser/.test(text)) {
    return 'bottom'
  }
  return 'top'
}

interface OutfitFlatLayCanvasProps {
  items: any[]
  isDark: boolean
  compact?: boolean
}

export default function OutfitFlatLayCanvas({ items, isDark, compact = false }: OutfitFlatLayCanvasProps) {
  const buckets: Record<GarmentSlot, any[]> = {
    headwear: [],
    outerwear: [],
    top: [],
    dress: [],
    bottom: [],
    shoes: [],
    bag: [],
    accessory: [],
  }

  for (const item of items || []) {
    if (item && typeof item === 'object') {
      buckets[classifyGarmentSlot(item)].push(item)
    }
  }

  const headwearItems = buckets.headwear
  const outerwearItems = buckets.outerwear
  const topItems = buckets.top
  const dressItems = buckets.dress
  const upperItems = [...buckets.outerwear, ...buckets.top]
  const bottomItems = buckets.bottom
  const shoeItems = buckets.shoes
  const sideItems = [...buckets.bag, ...buckets.accessory]

  const hasSidebar = sideItems.length > 0
  const shadow = isDark
    ? 'drop-shadow(0 10px 16px rgba(0, 0, 0, 0.55))'
    : 'drop-shadow(0 10px 16px rgba(60, 40, 110, 0.16))'

  const renderImg = (item: any, maxH: number, tiltDeg = 0, extraStyle?: React.CSSProperties) => {
    const rawSrc = item?.image || item?.image_url
    const src = rawSrc
      ? rawSrc.startsWith('/')
        ? `${API_URL}${rawSrc}`
        : rawSrc
      : null
    return (
      <div
        key={item?.id || item?.item_id || Math.random()}
        title={item?.name || item?.category_name || 'Вещь'}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: maxH,
          transform: tiltDeg ? `rotate(${tiltDeg}deg)` : undefined,
          transition: 'transform 0.25s ease',
          ...extraStyle,
        }}
      >
        {src ? (
          <img
            src={src}
            alt={item?.name || 'Вещь'}
            style={{
              maxHeight: '100%',
              maxWidth: '100%',
              objectFit: 'contain',
              borderRadius: 10,
              filter: shadow,
            }}
          />
        ) : (
          <span style={{ fontSize: compact ? 22 : 34, opacity: 0.7 }}>👕</span>
        )}
      </div>
    )
  }

  const headwearH = compact ? 42 : 66
  const dressH = compact ? 132 : 206
  const upperH = compact ? 86 : 138
  const bottomH = compact ? 84 : 134
  const shoesH = compact ? 52 : 84
  const accH = compact ? 52 : 76

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: compact ? 14 : 20,
        padding: compact ? '12px 10px' : '22px 20px',
        background: isDark
          ? 'radial-gradient(circle at 50% 25%, rgba(200, 122, 134, 0.22) 0%, rgba(28, 28, 40, 0.96) 78%)'
          : 'radial-gradient(circle at 50% 20%, #FFFFFF 0%, #F3EEFF 65%, #EAE1FF 100%)',
        border: `1px solid ${isDark ? 'rgba(167, 139, 250, 0.2)' : 'rgba(200, 122, 134, 0.14)'}`,
        display: 'grid',
        gridTemplateColumns: hasSidebar ? '1fr auto' : '1fr',
        gap: compact ? 8 : 16,
        alignItems: 'center',
        minHeight: compact ? 235 : 375,
        overflow: 'hidden',
      }}
    >
      {/* Main body column: Headwear -> Dress / (Outerwear + Top -> Bottom) -> Shoes */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: compact ? 4 : 8,
        }}
      >
        {headwearItems.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            {(compact ? headwearItems.slice(0, 1) : headwearItems).map((item) =>
              renderImg(item, headwearH, -2, { maxWidth: compact ? 74 : 118 })
            )}
          </div>
        )}

        {dressItems.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            {(compact ? dressItems.slice(0, 1) : dressItems).map((item, i) =>
              renderImg(item, dressH, i % 2 === 0 ? -1 : 1)
            )}
          </div>
        )}
        {compact ? (
          upperItems.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
              }}
            >
              {upperItems.slice(0, 2).map((item, i) =>
                renderImg(item, upperH, upperItems.length > 1 ? (i % 2 === 0 ? -3 : 3) : -1, {
                  marginLeft: upperItems.length === 2 && i > 0 ? -14 : 0,
                  zIndex: i + 1,
                })
              )}
            </div>
          )
        ) : (
          <>
            {outerwearItems.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: outerwearItems.length > 2 ? 8 : 10,
                }}
              >
                {outerwearItems.map((item, i) => {
                  const rowH =
                    outerwearItems.length > 3
                      ? Math.round(upperH * 0.72)
                      : outerwearItems.length > 2
                        ? Math.round(upperH * 0.85)
                        : upperH
                  return renderImg(item, rowH, outerwearItems.length > 1 ? (i % 2 === 0 ? -2 : 2) : -1)
                })}
              </div>
            )}

            {topItems.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: topItems.length > 2 ? 8 : 10,
                }}
              >
                {topItems.map((item, i) => {
                  const rowH =
                    topItems.length > 3
                      ? Math.round(upperH * 0.72)
                      : topItems.length > 2
                        ? Math.round(upperH * 0.85)
                        : upperH
                  return renderImg(item, rowH, topItems.length > 1 ? (i % 2 === 0 ? -2 : 2) : 1)
                })}
              </div>
            )}
          </>
        )}

        {bottomItems.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            {(compact ? bottomItems.slice(0, 2) : bottomItems).map((item) =>
              renderImg(item, !compact && bottomItems.length > 2 ? Math.round(bottomH * 0.8) : bottomH, 1)
            )}
          </div>
        )}

        {shoeItems.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            {(compact ? shoeItems.slice(0, 1) : shoeItems).map((item) => renderImg(item, shoesH, -2))}
          </div>
        )}

        {/* Fallback if everything fell into empty buckets */}
        {headwearItems.length === 0 && dressItems.length === 0 && upperItems.length === 0 && bottomItems.length === 0 && shoeItems.length === 0 && items.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {(compact ? items.slice(0, 4) : items).map((item, i) => renderImg(item, upperH, i % 2 === 0 ? -2 : 2))}
          </div>
        )}
      </div>

      {/* Right sidebar: Bags, Accessories, Jewelry */}
      {hasSidebar && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: compact ? 6 : 10,
            paddingLeft: compact ? 6 : 12,
            borderLeft: `1px dashed ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(200, 122, 134,0.18)'}`,
          }}
        >
          {(compact ? sideItems.slice(0, 3) : sideItems).map((item, i) =>
            renderImg(item, accH, i % 2 === 0 ? 4 : -4, {
              width: compact ? 52 : 76,
            })
          )}
        </div>
      )}
    </div>
  )
}
