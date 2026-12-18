import html2canvas from 'html2canvas'
import { API_URL } from '../config/api'
import type { GeneratedOutfit } from '../types/outfit'
import { extractColorPalette } from '../pages/CreateOutfit/components/OutfitFlatLayCanvas'

function isTrustedOrigin(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin)
    const apiOrigin = new URL(API_URL, window.location.origin).origin
    return parsed.origin === window.location.origin || parsed.origin === apiOrigin
  } catch {
    return false
  }
}

async function urlToDataUrl(url: string): Promise<string> {
  if (!url || url.startsWith('data:')) return url
  try {
    const res = await fetch(url, {
      credentials: isTrustedOrigin(url) ? 'include' : 'omit',
    })
    if (!res.ok) return url
    const blob = await res.blob()
    return await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve((reader.result as string) || url)
      reader.onerror = () => resolve(url)
      reader.readAsDataURL(blob)
    })
  } catch {
    return url
  }
}

export async function exportOutfitStory916(options: {
  outfit: GeneratedOutfit
  displayTitle: string
  score: number
  isDark: boolean
  tryOnImage: string | null
  filename: string
}): Promise<void> {
  const { outfit, displayTitle, score, isDark, tryOnImage, filename } = options
  const palette = extractColorPalette(outfit.outfit || [])

  // Preload images as data URLs so Safari never throws Tainted Canvas
  const itemImages: Array<{ name: string; src: string }> = []
  if (!tryOnImage) {
    for (const item of (outfit.outfit || []).slice(0, 6)) {
      const raw = item.image || (item as any).image_url
      if (raw) {
        const safeSrc = await urlToDataUrl(raw)
        itemImages.push({ name: item.name || 'Вещь', src: safeSrc })
      }
    }
  }

  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.left = '-9999px'
  container.style.top = '0'
  container.style.width = '540px'
  container.style.height = '960px'
  container.style.padding = '36px 32px'
  container.style.boxSizing = 'border-box'
  container.style.display = 'flex'
  container.style.flexDirection = 'column'
  container.style.justifyContent = 'space-between'
  container.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  container.style.color = isDark ? '#F8FAFC' : '#1E1B4B'
  container.style.background = isDark
    ? 'linear-gradient(160deg, #171526 0%, #261E42 52%, #191628 100%)'
    : 'linear-gradient(160deg, #F5F0FF 0%, #FFFFFF 48%, #EFE8FF 100%)'

  // Header
  const header = document.createElement('div')
  header.style.display = 'flex'
  header.style.alignItems = 'center'
  header.style.justifyContent = 'space-between'
  header.innerHTML = `
    <div style="font-size:14px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;opacity:0.75;">
      ✨ DRESSAI LOOKBOOK
    </div>
    <div style="padding:6px 14px;border-radius:999px;font-size:13px;font-weight:700;background:${
      isDark ? 'rgba(16,185,129,0.22)' : 'rgba(5,150,105,0.12)'
    };color:${isDark ? '#34d399' : '#059669'};">
      ${score.toFixed(0)}% гармония
    </div>
  `
  container.appendChild(header)

  // Title
  const titleEl = document.createElement('div')
  titleEl.textContent = displayTitle
  titleEl.style.fontSize = '30px'
  titleEl.style.fontWeight = '800'
  titleEl.style.lineHeight = '1.15'
  titleEl.style.marginTop = '16px'
  titleEl.style.marginBottom = '18px'
  container.appendChild(titleEl)

  // Center Showcase (Try-On OR Flat-Lay)
  const showcase = document.createElement('div')
  showcase.style.flex = '1'
  showcase.style.borderRadius = '28px'
  showcase.style.padding = '20px'
  showcase.style.background = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.88)'
  showcase.style.border = `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(200, 122, 134,0.14)'}`
  showcase.style.display = 'flex'
  showcase.style.alignItems = 'center'
  showcase.style.justifyContent = 'center'
  showcase.style.overflow = 'hidden'

  if (tryOnImage) {
    const img = document.createElement('img')
    img.src = tryOnImage
    img.style.maxWidth = '100%'
    img.style.maxHeight = '560px'
    img.style.borderRadius = '20px'
    img.style.objectFit = 'contain'
    showcase.appendChild(img)
  } else {
    const grid = document.createElement('div')
    grid.style.display = 'grid'
    grid.style.gridTemplateColumns = itemImages.length <= 3 ? '1fr' : '1fr 1fr'
    grid.style.gap = '16px'
    grid.style.width = '100%'
    grid.style.height = '100%'
    grid.style.alignItems = 'center'
    grid.style.justifyItems = 'center'

    for (const it of itemImages) {
      const img = document.createElement('img')
      img.src = it.src
      img.style.maxWidth = itemImages.length <= 3 ? '240px' : '190px'
      img.style.maxHeight = itemImages.length <= 3 ? '170px' : '175px'
      img.style.objectFit = 'contain'
      img.style.filter = 'drop-shadow(0 10px 18px rgba(0,0,0,0.14))'
      grid.appendChild(img)
    }
    showcase.appendChild(grid)
  }
  container.appendChild(showcase)

  // Bottom: Palette + Stylist Quote + Footer
  const bottom = document.createElement('div')
  bottom.style.marginTop = '20px'
  bottom.style.display = 'flex'
  bottom.style.flexDirection = 'column'
  bottom.style.gap = '12px'

  if (palette.length > 0) {
    const palRow = document.createElement('div')
    palRow.style.display = 'flex'
    palRow.style.alignItems = 'center'
    palRow.style.gap = '8px'
    const label = document.createElement('span')
    label.textContent = 'Палитра образа:'
    label.style.fontSize = '13px'
    label.style.opacity = '0.7'
    palRow.appendChild(label)
    for (const c of palette) {
      const dot = document.createElement('span')
      dot.style.width = '20px'
      dot.style.height = '20px'
      dot.style.borderRadius = '50%'
      dot.style.background = c.hex
      dot.style.border = `2px solid ${isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.15)'}`
      palRow.appendChild(dot)
    }
    bottom.appendChild(palRow)
  }

  if (outfit.description) {
    const quote = document.createElement('div')
    const trimmed =
      outfit.description.length > 145
        ? outfit.description.slice(0, 142).trim() + '...'
        : outfit.description
    quote.textContent = `«${trimmed}»`
    quote.style.fontSize = '14px'
    quote.style.lineHeight = '1.45'
    quote.style.opacity = '0.86'
    bottom.appendChild(quote)
  }

  const footer = document.createElement('div')
  footer.style.display = 'flex'
  footer.style.justifyContent = 'space-between'
  footer.style.alignItems = 'center'
  footer.style.paddingTop = '10px'
  footer.style.borderTop = `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(200, 122, 134,0.15)'}`
  footer.style.fontSize = '12px'
  footer.style.opacity = '0.65'
  footer.innerHTML = `<span>Собрано AI-стилистом</span><span style="font-weight:700;">dress-ai.ru</span>`
  bottom.appendChild(footer)

  container.appendChild(bottom)
  document.body.appendChild(container)

  try {
    // Wait briefly for embedded images to decode
    await new Promise((r) => setTimeout(r, 120))
    const canvas = await html2canvas(container, {
      scale: 2, // 540x960 -> 1080x1920 HD
      useCORS: true,
      allowTaint: true,
      backgroundColor: isDark ? '#171526' : '#F5F0FF',
    })
    const link = document.createElement('a')
    link.download = filename
    link.href = canvas.toDataURL('image/png')
    link.click()
  } finally {
    document.body.removeChild(container)
  }
}

export async function renderOutfitCollageFile(options: {
  items: Array<{ name?: string; image?: string; image_url?: string }>
  tryOnImage: string | null
  title: string
  isDark: boolean
}): Promise<File> {
  const { items, tryOnImage, title, isDark } = options

  // If user already ran VTON try-on, publish that image directly
  if (tryOnImage) {
    const res = await fetch(tryOnImage, {
      credentials: isTrustedOrigin(tryOnImage) ? 'include' : 'omit',
    })
    const blob = await res.blob()
    return new File([blob], 'dressai_tryon.webp', { type: blob.type || 'image/png' })
  }

  const itemImages: Array<{ name: string; src: string }> = []
  for (const item of items.slice(0, 6)) {
    const raw = item.image || item.image_url
    if (raw) {
      const safeSrc = await urlToDataUrl(raw)
      itemImages.push({ name: item.name || 'Вещь', src: safeSrc })
    }
  }

  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.left = '-9999px'
  container.style.top = '0'
  container.style.width = '640px'
  container.style.height = '800px'
  container.style.padding = '32px'
  container.style.boxSizing = 'border-box'
  container.style.display = 'flex'
  container.style.flexDirection = 'column'
  container.style.justifyContent = 'space-between'
  container.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  container.style.background = isDark
    ? 'linear-gradient(155deg, #1b182c 0%, #272042 55%, #171525 100%)'
    : 'linear-gradient(155deg, #f6f2ff 0%, #ffffff 55%, #efe9ff 100%)'
  container.style.color = isDark ? '#f8fafc' : '#1e1b4b'

  const grid = document.createElement('div')
  grid.style.flex = '1'
  grid.style.display = 'grid'
  grid.style.gridTemplateColumns = itemImages.length <= 2 ? '1fr' : '1fr 1fr'
  grid.style.gap = '16px'
  grid.style.alignItems = 'center'
  grid.style.justifyItems = 'center'

  for (const it of itemImages) {
    const cell = document.createElement('div')
    cell.style.width = '100%'
    cell.style.height = '220px'
    cell.style.borderRadius = '18px'
    cell.style.background = isDark ? 'rgba(255,255,255,0.06)' : '#ffffff'
    cell.style.display = 'flex'
    cell.style.alignItems = 'center'
    cell.style.justifyContent = 'center'
    cell.style.padding = '12px'
    cell.style.boxSizing = 'border-box'
    cell.style.boxShadow = isDark ? 'none' : '0 6px 18px rgba(200, 122, 134,0.08)'
    const img = document.createElement('img')
    img.src = it.src
    img.style.maxWidth = '100%'
    img.style.maxHeight = '100%'
    img.style.objectFit = 'contain'
    cell.appendChild(img)
    grid.appendChild(cell)
  }

  const foot = document.createElement('div')
  foot.style.display = 'flex'
  foot.style.justifyContent = 'space-between'
  foot.style.alignItems = 'center'
  foot.style.paddingTop = '16px'
  foot.style.fontSize = '15px'
  foot.style.fontWeight = '700'
  const titleSpan = document.createElement('span')
  titleSpan.textContent = title || 'Образ из конструктора'
  const brandSpan = document.createElement('span')
  brandSpan.style.opacity = '0.65'
  brandSpan.textContent = 'DressAI'
  foot.appendChild(titleSpan)
  foot.appendChild(brandSpan)

  container.appendChild(grid)
  container.appendChild(foot)
  document.body.appendChild(container)

  try {
    await new Promise((r) => setTimeout(r, 120))
    const canvas = await html2canvas(container, {
      scale: 1.5,
      useCORS: true,
      allowTaint: true,
      backgroundColor: isDark ? '#1b182c' : '#f6f2ff',
    })
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', 0.9)
    )
    if (!blob) throw new Error('Не удалось сформировать изображение образа')
    return new File([blob], 'dressai_flatlay.webp', { type: 'image/webp' })
  } finally {
    document.body.removeChild(container)
  }
}
