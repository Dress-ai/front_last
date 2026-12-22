import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles,
  Shirt,
  Camera,
  Link2,
  Calendar,
  Flame,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  X,
  Upload,
  Loader2,
  Wand2,
  MapPin,
  AlertCircle,
  BookOpen,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../theme/ThemeContext'
import {
  AI_ENDPOINTS,
  USER_ENDPOINTS,
  WARDROBE_ENDPOINTS,
  apiRequest,
} from '../config/api'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { compressImages } from '../utils/imageCompression'
import { normalizeMediaUrl } from '../utils/mediaUrl'

const STYLES = ['Casual', 'Street', 'Minimal', 'Smart', 'Classic', 'Sport', 'Old Money', 'Y2K']

const QUICK_OCCASIONS = [
  { id: 'casual', label: 'На каждый день' },
  { id: 'work', label: 'Офис / учёба' },
  { id: 'date', label: 'Свидание' },
  { id: 'walk', label: 'Прогулка' },
]

interface MiniWardrobeItem {
  id: string
  name?: string
  category_name?: string
  color?: string
  image?: string
  image_url?: string
}

interface MiniGeneratedOutfit {
  name: string
  description: string
  confidence?: number
  outfit: Array<{
    item_id?: string
    id?: string
    name?: string
    category?: string
    category_name?: string
    image?: string
    image_url?: string
  }>
}

export const OPEN_ONBOARDING_EVENT = 'dressai:open-onboarding'
export const JUST_REGISTERED_KEY = 'dressai_just_registered'

export function triggerOnboardingCourse() {
  window.dispatchEvent(new CustomEvent(OPEN_ONBOARDING_EVENT))
}

export default function OnboardingModal() {
  const { user, isAuthenticated } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const navigate = useNavigate()

  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1)

  // Step 2: Profile personalization
  const [gender, setGender] = useState<'male' | 'female' | ''>('')
  const [city, setCity] = useState('Москва')
  const [styles, setStyles] = useState<string[]>(['Casual'])
  const [savingProfile, setSavingProfile] = useState(false)

  // Step 3: Live wardrobe practice
  const [uploadMode, setUploadMode] = useState<'photo' | 'wb'>('photo')
  const [addedItems, setAddedItems] = useState<MiniWardrobeItem[]>([])
  const [uploading, setUploading] = useState(false)
  const [wbInput, setWbInput] = useState('')
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Step 4: Live AI Stylist test-drive
  const [selectedOccasion, setSelectedOccasion] = useState('casual')
  const [generating, setGenerating] = useState(false)
  const [genProgress, setGenProgress] = useState(0)
  const [genStatusText, setGenStatusText] = useState('')
  const [genError, setGenError] = useState<string | null>(null)
  const [testOutfit, setTestOutfit] = useState<MiniGeneratedOutfit | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEscapeKey(open, () => closeAndMarkDone())

  const storageKey = user?.id ? `dressai_onboarding_done_${user.id}` : ''

  const loadExistingWardrobe = async (uid: string) => {
    try {
      const res = await apiRequest(`${WARDROBE_ENDPOINTS.items}?user_id=${uid}`, { method: 'GET' })
      if (!res.ok) return
      const data = await res.json()
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : []
      setAddedItems(
        list.slice(0, 12).map((it: any) => ({
          id: String(it.id),
          name: it.name,
          category_name: it.category_name || it.category,
          color: it.color,
          image: normalizeMediaUrl(it.image) || it.image,
        }))
      )
    } catch {
      // non-blocking
    }
  }

  // Listen for manual replay from Profile
  useEffect(() => {
    const onManualOpen = () => {
      if (!isAuthenticated || !user?.id) return
      setStep(1)
      setUploadError(null)
      setUploadSuccess(null)
      setGenError(null)
      setTestOutfit(null)
      setOpen(true)
      loadExistingWardrobe(user.id)
    }
    window.addEventListener(OPEN_ONBOARDING_EVENT, onManualOpen)
    return () => window.removeEventListener(OPEN_ONBOARDING_EVENT, onManualOpen)
  }, [isAuthenticated, user?.id])

  // Auto-open immediately after registration or on first visit for brand-new users
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setOpen(false)
      return
    }
    const key = `dressai_onboarding_done_${user.id}`
    const justRegistered = sessionStorage.getItem(JUST_REGISTERED_KEY) === '1'

    if (justRegistered) {
      sessionStorage.removeItem(JUST_REGISTERED_KEY)
      localStorage.removeItem(key)
      setStep(1)
      setOpen(true)
      loadExistingWardrobe(user.id)
      return
    }

    if (localStorage.getItem(key)) return

    apiRequest(USER_ENDPOINTS.profileList, { method: 'GET' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.results || []
        const prof = list[0]
        if (prof?.gender) {
          localStorage.setItem(key, '1')
          return
        }
        setOpen(true)
        loadExistingWardrobe(user.id)
      })
      .catch(() => {})
  }, [isAuthenticated, user?.id])

  // Clean up any in-flight AI polling on unmount/close
  useEffect(() => {
    if (!open && abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
  }, [open])

  if (!open || !user?.id) return null

  const closeAndMarkDone = (targetPath?: string) => {
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    if (storageKey) localStorage.setItem(storageKey, '1')
    setOpen(false)
    if (targetPath) navigate(targetPath)
  }

  const toggleStyle = (s: string) => {
    setStyles((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))
  }

  const saveProfileAndAdvance = async () => {
    setSavingProfile(true)
    try {
      const res = await apiRequest(USER_ENDPOINTS.profileList, { method: 'GET' })
      const data = res.ok ? await res.json() : null
      const list = Array.isArray(data) ? data : data?.results || []
      const prof = list[0]
      const payload: Record<string, any> = {
        region: city.trim() || 'Москва',
        style_preferences: { styles },
      }
      if (gender) payload.gender = gender
      if (prof?.id) {
        await apiRequest(USER_ENDPOINTS.profileDetail(prof.id), {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      }
      if (city.trim()) {
        localStorage.setItem('dressai_weather_city', city.trim())
      }
    } catch {
      // non-blocking
    } finally {
      setSavingProfile(false)
      setStep(3)
    }
  }

  const handlePhotoUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !user?.id) return
    const selected = Array.from(fileList).slice(0, 5)
    setUploading(true)
    setUploadError(null)
    setUploadSuccess(null)

    try {
      const compressed = await compressImages(selected, { maxDimension: 1400, quality: 0.82 })
      const formData = new FormData()
      formData.append('user_id', user.id)
      formData.append('item_type', 'clothing')
      compressed.forEach((f, idx) => formData.append(`image_${idx}`, f))

      const res = await apiRequest(WARDROBE_ENDPOINTS.bulkCreate, {
        method: 'POST',
        body: formData,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.detail || 'Не удалось загрузить фото. Убедитесь, что на фото одежда или аксессуар.')
      }

      const created: MiniWardrobeItem[] = (data.items || []).map((it: any) => ({
        id: String(it.id),
        name: it.name,
        category_name: it.category_name || it.category,
        color: it.color,
        image: normalizeMediaUrl(it.image) || it.image,
      }))

      setAddedItems((prev) => {
        const seen = new Set(created.map((c) => c.id))
        return [...created, ...prev.filter((p) => !seen.has(p.id))]
      })
      setUploadSuccess(
        `Добавлено: ${created.length} ${created.length === 1 ? 'вещь' : 'вещи'}! AI распознал категорию и цвет.`
      )
    } catch (err: any) {
      setUploadError(err?.message || 'Ошибка загрузки')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleWbImport = async () => {
    const query = wbInput.trim()
    if (!query) {
      setUploadError('Вставьте артикул или ссылку на товар Wildberries')
      return
    }
    setUploading(true)
    setUploadError(null)
    setUploadSuccess(null)

    try {
      const res = await apiRequest(WARDROBE_ENDPOINTS.importWb, {
        method: 'POST',
        body: JSON.stringify({ url_or_sku: query, photo_index: 1 }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.detail || 'Не удалось импортировать товар с Wildberries')
      }
      const it = data.item || data
      if (it?.id) {
        const mapped: MiniWardrobeItem = {
          id: String(it.id),
          name: it.name,
          category_name: it.category_name || it.category,
          color: it.color,
          image: normalizeMediaUrl(it.image) || it.image,
        }
        setAddedItems((prev) => [mapped, ...prev.filter((p) => p.id !== mapped.id)])
        setWbInput('')
        setUploadSuccess('Вещь с Wildberries добавлена в ваш гардероб!')
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Ошибка импорта Wildberries')
    } finally {
      setUploading(false)
    }
  }

  const handleTestGenerate = async () => {
    if (!user?.id || generating) return
    setGenerating(true)
    setGenError(null)
    setTestOutfit(null)
    setGenProgress(12)
    setGenStatusText('Анализируем ваши вещи и цветовые сочетания...')

    const controller = new AbortController()
    abortRef.current = controller

    const progressTimer = window.setInterval(() => {
      setGenProgress((p) => {
        const next = Math.min(92, p + (95 - p) * 0.14)
        if (next > 55) setGenStatusText('AI-стилист подбирает лучший образ...')
        else if (next > 30) setGenStatusText('Проверяем совместимость фасонов и оттенков...')
        return next
      })
    }, 1000)

    try {
      const reqBody = {
        user_id: user.id,
        occasion: selectedOccasion,
        style: styles[0]?.toLowerCase() || 'casual',
        use_images: false,
        include_accessories: true,
        include_outerwear: false,
      }

      const initRes = await apiRequest(AI_ENDPOINTS.generateOutfitAsync, {
        method: 'POST',
        body: JSON.stringify(reqBody),
        signal: controller.signal,
      })

      if (!initRes.ok) {
        const err = await initRes.json().catch(() => ({}))
        throw new Error(err.error || err.message || 'Не удалось запустить AI-генерацию')
      }

      const initData = await initRes.json()
      const taskId = initData.task_id
      if (!taskId) throw new Error('Сервер не вернул ID задачи')

      let attempts = 0
      while (attempts < 60) {
        if (controller.signal.aborted) return
        await new Promise((r) => setTimeout(r, 2500))
        attempts++

        const statusRes = await apiRequest(AI_ENDPOINTS.taskStatus(taskId), {
          method: 'GET',
          signal: controller.signal,
        })
        if (!statusRes.ok) continue
        const taskData = await statusRes.json()

        if (taskData.status === 'completed' || taskData.state === 'SUCCESS') {
          const outfits = taskData.result?.outfits || []
          if (outfits.length === 0) {
            throw new Error(
              taskData.result?.error ||
                'Для полноценного образа нужно минимум 2 вещи разных категорий (например, верх и низ). Добавьте ещё вещь на предыдущем шаге!'
            )
          }
          const first = outfits[0]
          setGenProgress(100)
          setGenStatusText('Образ готов!')
          setTestOutfit({
            name: first.name || 'Ваш первый AI-образ',
            description: first.explanation || first.description || 'Собрано персональным AI-стилистом DressAI.',
            confidence: first.confidence,
            outfit: (first.outfit || []).map((it: any) => ({
              ...it,
              image: normalizeMediaUrl(it.image || it.image_url) || it.image || it.image_url,
            })),
          })
          return
        }
        if (taskData.status === 'failed' || taskData.state === 'FAILURE') {
          throw new Error(taskData.error || 'Не удалось собрать образ')
        }
      }
      throw new Error('Превышено время ожидания ответа от AI')
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setGenError(err?.message || 'Ошибка при генерации образа')
      }
    } finally {
      window.clearInterval(progressTimer)
      setGenerating(false)
    }
  }

  // Rose Chrome flat theme tokens
  const surfaceBg = isDark ? '#1F1B1D' : '#FFFFFF'
  const softBg = isDark ? '#2A2427' : '#FAF6F7'
  const textPrimary = isDark ? '#F5F0F2' : '#1D1A1C'
  const textMuted = isDark ? '#B2A6AA' : '#6E6367'
  const borderColor = isDark ? 'rgba(200, 122, 134, 0.25)' : 'rgba(200, 122, 134, 0.22)'
  const accent = '#C87A86'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ознакомительный курс DressAI"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2200,
        background: 'rgba(29, 26, 28, 0.62)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 560,
          maxHeight: '90vh',
          overflowY: 'auto',
          background: surfaceBg,
          borderRadius: 24,
          padding: '24px 26px',
          boxShadow: '0 24px 64px rgba(29, 26, 28, 0.28)',
          border: `1px solid ${borderColor}`,
          color: textPrimary,
        }}
      >
        {/* Top bar: progress pills + skip */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {[1, 2, 3, 4, 5].map((s) => (
              <div
                key={s}
                style={{
                  width: s === step ? 28 : 10,
                  height: 6,
                  borderRadius: 999,
                  background: s <= step ? accent : 'rgba(200, 122, 134, 0.22)',
                  transition: 'all 0.2s ease',
                }}
              />
            ))}
            <span style={{ fontSize: 12, fontWeight: 700, color: textMuted, marginLeft: 6 }}>
              {step} / 5
            </span>
          </div>

          <button
            type="button"
            onClick={() => closeAndMarkDone()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              border: 'none',
              background: 'transparent',
              color: textMuted,
              fontSize: 13,
              cursor: 'pointer',
              fontWeight: 600,
              padding: '4px 6px',
            }}
          >
            Пропустить <X size={15} />
          </button>
        </div>

        {/* STEP 1: Welcome & Interactive Tour */}
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: accent,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                <BookOpen size={14} /> Ознакомительный курс · 2 минуты
              </div>
              <h2 style={{ margin: '6px 0 6px', fontSize: 23, fontWeight: 800, lineHeight: 1.2 }}>
                Добро пожаловать в DressAI
              </h2>
              <p style={{ margin: 0, fontSize: 14, color: textMuted, lineHeight: 1.45 }}>
                Ваш цифровой гардероб и персональный AI-стилист. За пару минут настроим профиль, добавим первые вещи и сразу соберём ваш первый образ.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                {
                  icon: <Shirt size={18} color={accent} />,
                  title: 'Умный гардероб',
                  desc: 'Загружайте фото или ссылку Wildberries — AI сам вырежет фон и заполнит карточку вещи.',
                },
                {
                  icon: <Sparkles size={18} color={accent} />,
                  title: 'AI-Стилист и VTON',
                  desc: 'Собирает луки из ваших вещей под погоду и повод, оценивает образы и примеряет на аватар.',
                },
                {
                  icon: <Flame size={18} color={accent} />,
                  title: 'Лента и Shop the Look',
                  desc: 'Вдохновляйтесь образами других и находите похожие вещи на маркетплейсах в 1 клик.',
                },
                {
                  icon: <Calendar size={18} color={accent} />,
                  title: 'Календарь и Чемодан',
                  desc: 'Планируйте образы на неделю и собирайте капсулу в поездку за 10 секунд.',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  style={{
                    padding: 13,
                    borderRadius: 16,
                    background: softBg,
                    border: `1px solid ${borderColor}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {card.icon}
                    <span style={{ fontWeight: 700, fontSize: 13.5 }}>{card.title}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 12.2, color: textMuted, lineHeight: 1.4 }}>
                    {card.desc}
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              style={{
                marginTop: 4,
                padding: '13px 18px',
                borderRadius: 14,
                border: 'none',
                background: accent,
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 15,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              Начать знакомство <ArrowRight size={17} />
            </button>
          </div>
        )}

        {/* STEP 2: Profile Personalization */}
        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: accent, letterSpacing: '0.06em' }}>
                ШАГ 2 · ПЕРСОНАЛИЗАЦИЯ
              </div>
              <h2 style={{ margin: '6px 0 4px', fontSize: 22, fontWeight: 800 }}>
                Настроим AI-стилиста под вас
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: textMuted }}>
                Эти параметры помогут подбирать точные фасоны, образы по погоде и рекомендации.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { id: 'male' as const, label: 'Мужской гардероб' },
                { id: 'female' as const, label: 'Женский гардероб' },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGender(g.id)}
                  style={{
                    padding: '13px 12px',
                    borderRadius: 14,
                    border: `2px solid ${gender === g.id ? accent : borderColor}`,
                    background: gender === g.id ? softBg : surfaceBg,
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: 'pointer',
                    color: textPrimary,
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: textMuted,
                  marginBottom: 6,
                }}
              >
                <MapPin size={14} color={accent} /> Ваш город (для погоды и образа дня)
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Например, Москва"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '11px 14px',
                  borderRadius: 12,
                  border: `1px solid ${borderColor}`,
                  background: softBg,
                  fontSize: 14,
                  color: textPrimary,
                }}
              />
            </div>

            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: textMuted, marginBottom: 8 }}>
                Любимые стили (выберите 1–3)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {STYLES.map((st) => {
                  const active = styles.includes(st)
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => toggleStyle(st)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 999,
                        border: `1.5px solid ${active ? accent : borderColor}`,
                        background: active ? accent : softBg,
                        color: active ? '#FFFFFF' : textPrimary,
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      {st}
                    </button>
                  )
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setStep(1)}
                style={{
                  padding: '12px 16px',
                  borderRadius: 14,
                  border: `1px solid ${borderColor}`,
                  background: surfaceBg,
                  color: textPrimary,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <ArrowLeft size={16} /> Назад
              </button>
              <button
                type="button"
                disabled={savingProfile}
                onClick={saveProfileAndAdvance}
                style={{
                  flex: 1,
                  padding: '12px 18px',
                  borderRadius: 14,
                  border: 'none',
                  background: accent,
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: 15,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                {savingProfile ? 'Сохраняем...' : 'Далее: добавить вещи'} <ArrowRight size={17} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Hands-On Practice — Add First Items */}
        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: accent, letterSpacing: '0.06em' }}>
                ШАГ 3 · ПРАКТИКА
              </div>
              <h2 style={{ margin: '6px 0 4px', fontSize: 22, fontWeight: 800 }}>
                Добавьте первые вещи в шкаф
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: textMuted }}>
                Попробуйте прямо сейчас! Добавьте хотя бы 2 вещи (например, верх и низ), чтобы на следующем шаге протестировать AI-стилиста.
              </p>
            </div>

            {/* Mode tabs: Photo vs Wildberries */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setUploadMode('photo')
                  setUploadError(null)
                }}
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: `1.5px solid ${uploadMode === 'photo' ? accent : borderColor}`,
                  background: uploadMode === 'photo' ? accent : softBg,
                  color: uploadMode === 'photo' ? '#FFFFFF' : textPrimary,
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Camera size={15} /> Фото с устройства
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMode('wb')
                  setUploadError(null)
                }}
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: `1.5px solid ${uploadMode === 'wb' ? accent : borderColor}`,
                  background: uploadMode === 'wb' ? accent : softBg,
                  color: uploadMode === 'wb' ? '#FFFFFF' : textPrimary,
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Link2 size={15} /> Импорт Wildberries
              </button>
            </div>

            {uploadMode === 'photo' ? (
              <div
                onClick={() => !uploading && fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${accent}`,
                  borderRadius: 16,
                  background: softBg,
                  padding: '22px 16px',
                  textAlign: 'center',
                  cursor: uploading ? 'wait' : 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={(e) => handlePhotoUpload(e.target.files)}
                />
                {uploading ? (
                  <>
                    <Loader2 size={26} color={accent} className="spin" />
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      Загружаем, вырезаем фон и определяем категорию...
                    </div>
                  </>
                ) : (
                  <>
                    <Upload size={26} color={accent} />
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                      Нажмите, чтобы выбрать 1–5 фото одежды
                    </div>
                    <div style={{ fontSize: 12, color: textMuted }}>
                      AI автоматически удалит фон и заполнит категорию, цвет и сезон
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div
                style={{
                  padding: 14,
                  borderRadius: 16,
                  background: softBg,
                  border: `1px solid ${borderColor}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 12.5, color: textMuted }}>
                  Вставьте артикул или ссылку на товар Wildberries (например, <code>219843120</code>):
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    value={wbInput}
                    onChange={(e) => setWbInput(e.target.value)}
                    placeholder="Ссылка WB или артикул..."
                    disabled={uploading}
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: `1px solid ${borderColor}`,
                      background: surfaceBg,
                      color: textPrimary,
                      fontSize: 14,
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={handleWbImport}
                    style={{
                      padding: '10px 16px',
                      borderRadius: 10,
                      border: 'none',
                      background: accent,
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: 13.5,
                      cursor: uploading ? 'wait' : 'pointer',
                    }}
                  >
                    {uploading ? 'Импорт...' : 'Добавить'}
                  </button>
                </div>
              </div>
            )}

            {uploadError && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'rgba(220, 38, 38, 0.1)',
                  color: isDark ? '#FCA5A5' : '#B91C1C',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{uploadError}</span>
              </div>
            )}

            {uploadSuccess && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'rgba(22, 163, 74, 0.12)',
                  color: isDark ? '#86EFAC' : '#15803D',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>{uploadSuccess}</span>
              </div>
            )}

            {/* Mini shelf of added items */}
            <div
              style={{
                padding: 12,
                borderRadius: 14,
                background: softBg,
                border: `1px solid ${borderColor}`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: addedItems.length > 0 ? 10 : 0,
                }}
              >
                <span style={{ fontSize: 12.5, fontWeight: 700, color: textPrimary }}>
                  Вещи в вашем шкафу: {addedItems.length}
                </span>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: addedItems.length >= 2 ? '#15803D' : accent,
                  }}
                >
                  {addedItems.length >= 2 ? 'Готово к тесту AI!' : 'Рекомендуем от 2 вещей'}
                </span>
              </div>

              {addedItems.length > 0 && (
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                  {addedItems.map((it) => (
                    <div
                      key={it.id}
                      style={{
                        width: 78,
                        flexShrink: 0,
                        background: surfaceBg,
                        borderRadius: 10,
                        border: `1px solid ${borderColor}`,
                        padding: 5,
                        textAlign: 'center',
                      }}
                    >
                      <div
                        style={{
                          width: '100%',
                          height: 64,
                          borderRadius: 7,
                          overflow: 'hidden',
                          background: softBg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {it.image ? (
                          <img
                            src={it.image}
                            alt={it.name || 'Вещь'}
                            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                          />
                        ) : (
                          <Shirt size={22} color={accent} />
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          marginTop: 4,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {it.category_name || it.name || 'Вещь'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={() => setStep(2)}
                style={{
                  padding: '12px 16px',
                  borderRadius: 14,
                  border: `1px solid ${borderColor}`,
                  background: surfaceBg,
                  color: textPrimary,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <ArrowLeft size={16} /> Назад
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                style={{
                  flex: 1,
                  padding: '12px 18px',
                  borderRadius: 14,
                  border: 'none',
                  background: accent,
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: 14.5,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                {addedItems.length > 0 ? 'Протестировать AI-стилиста' : 'Пропустить к тесту'}{' '}
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Live Test-Drive — Generate First AI Outfit */}
        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: accent, letterSpacing: '0.06em' }}>
                ШАГ 4 · ТЕСТ-ДРАЙВ AI
              </div>
              <h2 style={{ margin: '6px 0 4px', fontSize: 22, fontWeight: 800 }}>
                Соберите первый образ с AI
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: textMuted }}>
                Выберите повод и посмотрите, как DressAI комбинирует ваши вещи и объясняет выбор.
              </p>
            </div>

            {addedItems.length < 2 ? (
              <div
                style={{
                  padding: 18,
                  borderRadius: 16,
                  background: softBg,
                  border: `1px solid ${borderColor}`,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <Shirt size={28} color={accent} />
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  В гардеробе пока {addedItems.length === 0 ? 'нет вещей' : 'только 1 вещь'}
                </div>
                <div style={{ fontSize: 13, color: textMuted, maxWidth: 380 }}>
                  Чтобы AI-стилист смог собрать образ, вернитесь на шаг назад и загрузите хотя бы 2 вещи (например, верх и низ) — или пропустите тест и добавьте вещи позже.
                </div>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 12,
                    border: 'none',
                    background: accent,
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: 'pointer',
                  }}
                >
                  ← Вернуться и добавить вещи
                </button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {QUICK_OCCASIONS.map((occ) => {
                    const active = selectedOccasion === occ.id
                    return (
                      <button
                        key={occ.id}
                        type="button"
                        disabled={generating}
                        onClick={() => setSelectedOccasion(occ.id)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: 999,
                          border: `1.5px solid ${active ? accent : borderColor}`,
                          background: active ? accent : softBg,
                          color: active ? '#FFFFFF' : textPrimary,
                          fontWeight: 700,
                          fontSize: 13,
                          cursor: 'pointer',
                        }}
                      >
                        {occ.label}
                      </button>
                    )
                  })}
                </div>

                {!testOutfit && !generating && (
                  <button
                    type="button"
                    onClick={handleTestGenerate}
                    style={{
                      padding: '14px 18px',
                      borderRadius: 14,
                      border: 'none',
                      background: accent,
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: 15,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    <Wand2 size={18} /> Собрать первый образ с AI
                  </button>
                )}

                {generating && (
                  <div
                    style={{
                      padding: 18,
                      borderRadius: 16,
                      background: softBg,
                      border: `1px solid ${borderColor}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
                      <span>{genStatusText || 'Генерируем образ...'}</span>
                      <span style={{ color: accent }}>{Math.round(genProgress)}%</span>
                    </div>
                    <div
                      style={{
                        width: '100%',
                        height: 8,
                        borderRadius: 999,
                        background: 'rgba(200, 122, 134, 0.2)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${genProgress}%`,
                          height: '100%',
                          background: accent,
                          borderRadius: 999,
                          transition: 'width 0.4s ease',
                        }}
                      />
                    </div>
                  </div>
                )}

                {genError && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: 'rgba(220, 38, 38, 0.1)',
                      color: isDark ? '#FCA5A5' : '#B91C1C',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>{genError}</span>
                  </div>
                )}

                {testOutfit && (
                  <div
                    style={{
                      padding: 16,
                      borderRadius: 18,
                      background: softBg,
                      border: `1.5px solid ${accent}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div style={{ fontWeight: 800, fontSize: 16 }}>{testOutfit.name}</div>
                      {typeof testOutfit.confidence === 'number' && (
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: 999,
                            background: accent,
                            color: '#FFFFFF',
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {Math.round(testOutfit.confidence <= 1 ? testOutfit.confidence * 100 : testOutfit.confidence)}% match
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
                      {testOutfit.outfit.map((it, idx) => (
                        <div
                          key={it.item_id || it.id || idx}
                          style={{
                            width: 86,
                            flexShrink: 0,
                            background: surfaceBg,
                            borderRadius: 12,
                            border: `1px solid ${borderColor}`,
                            padding: 6,
                            textAlign: 'center',
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              height: 76,
                              borderRadius: 8,
                              overflow: 'hidden',
                              background: softBg,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {it.image ? (
                              <img
                                src={it.image}
                                alt={it.name || 'Вещь'}
                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                              />
                            ) : (
                              <Shirt size={22} color={accent} />
                            )}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              marginTop: 4,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {it.category_name || it.name || 'Вещь'}
                          </div>
                        </div>
                      ))}
                    </div>

                    <p style={{ margin: 0, fontSize: 13, color: textMuted, lineHeight: 1.45 }}>
                      {testOutfit.description}
                    </p>
                  </div>
                )}
              </>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={() => setStep(3)}
                style={{
                  padding: '12px 16px',
                  borderRadius: 14,
                  border: `1px solid ${borderColor}`,
                  background: surfaceBg,
                  color: textPrimary,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <ArrowLeft size={16} /> Назад
              </button>
              <button
                type="button"
                onClick={() => setStep(5)}
                style={{
                  flex: 1,
                  padding: '12px 18px',
                  borderRadius: 14,
                  border: 'none',
                  background: accent,
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: 14.5,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                {testOutfit ? 'Супер! Завершить курс' : 'Перейти к финалу'} <ArrowRight size={17} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Completion & Quick Launch */}
        {step === 5 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: accent,
                  letterSpacing: '0.06em',
                }}
              >
                <CheckCircle2 size={14} /> КУРС ПРОЙДЕН
              </div>
              <h2 style={{ margin: '6px 0 4px', fontSize: 23, fontWeight: 800 }}>
                Всё готово к стильным образам!
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: textMuted }}>
                Вы в любой момент можете повторить этот курс в разделе «Профиль». Куда отправимся сейчас?
              </p>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 16,
                background: softBg,
                border: `1px solid ${borderColor}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                fontSize: 13.5,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <CheckCircle2 size={16} color="#15803D" />
                Профиль и стили настроены ({city || 'Москва'})
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <CheckCircle2 size={16} color={addedItems.length > 0 ? '#15803D' : textMuted} />
                Вещей в цифровом шкафу: {addedItems.length}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <CheckCircle2 size={16} color={testOutfit ? '#15803D' : textMuted} />
                {testOutfit ? 'Первый AI-образ успешно собран!' : 'AI-стилист ждёт вас в разделе «Создать образ»'}
              </div>
            </div>

            <button
              type="button"
              onClick={() => closeAndMarkDone('/wardrobe')}
              style={{
                padding: '13px 16px',
                borderRadius: 14,
                border: 'none',
                background: accent,
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 14.5,
                cursor: 'pointer',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div>Открыть мой гардероб</div>
                <div style={{ fontSize: 12, opacity: 0.88, fontWeight: 500, marginTop: 2 }}>
                  Добавляйте вещи пачкой до 10 фото, проверяйте покупки и аналитику
                </div>
              </div>
              <ArrowRight size={18} />
            </button>

            <button
              type="button"
              onClick={() => closeAndMarkDone('/create')}
              style={{
                padding: '13px 16px',
                borderRadius: 14,
                border: `1.5px solid ${borderColor}`,
                background: softBg,
                color: textPrimary,
                fontWeight: 700,
                fontSize: 14.5,
                cursor: 'pointer',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div>Перейти в AI-Студию</div>
                <div style={{ fontSize: 12, color: textMuted, fontWeight: 500, marginTop: 2 }}>
                  Генератор образов, оценка лука, Баттл, Чемодан и примерка VTON
                </div>
              </div>
              <Sparkles size={18} color={accent} />
            </button>

            <button
              type="button"
              onClick={() => closeAndMarkDone('/feed')}
              style={{
                padding: '12px 16px',
                borderRadius: 14,
                border: `1px solid ${borderColor}`,
                background: surfaceBg,
                color: textPrimary,
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>Смотреть ленту образов (Shop the Look)</span>
              <Flame size={17} color={accent} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
