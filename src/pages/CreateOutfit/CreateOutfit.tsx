import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import SectionHeader from '../../components/ui/SectionHeader'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { OUTFIT_ENDPOINTS, WARDROBE_ENDPOINTS, AI_ENDPOINTS, apiRequest, API_URL } from '../../config/api'
import Snackbar from '../../components/ui/Snackbar'
import { captureScreenshot, submitOutfitFeedback } from '../../utils/outfitFeedback'

interface WardrobeItem {
  id: string
  name: string
  category_name: string
  image?: string
}

// Маппинг поводов для API (AI использует русские названия)
const occasionMap: Record<string, string> = {
  'Свидание': 'свидание',
  'Офис': 'работа',
  'Работа': 'работа',
  'Прогулка': 'прогулка',
  'Вечеринка': 'вечеринка',
  'Спорт': 'спорт',
  'Путешествие': 'путешествия',
}

// Маппинг поводов для БД (английские значения)
const occasionMapForDB: Record<string, string> = {
  'Свидание': 'date',
  'Офис': 'work',
  'Работа': 'work',
  'Прогулка': 'casual',
  'Вечеринка': 'party',
  'Спорт': 'sport',
  'Путешествие': 'casual',
}

const styleMap: Record<string, string> = {
  'Casual': 'casual',
  'Smart': 'formal',
  'Street': 'casual',
  'Minimal': 'casual',
  'Classic': 'formal',
}

const weatherToSeason: Record<string, string> = {
  'Тепло': 'summer',
  'Жара': 'summer',
  'Прохладно': 'demi',
  'Дождь': 'demi',
  'Снег': 'winter',
  'Ветер': 'demi',
}

export default function CreateOutfit() {
  const { theme } = useTheme()
  const { user, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const isDark = theme === 'dark'
  const [occasion, setOccasion] = useState<string[]>([])
  const [style, setStyle] = useState('')
  const [weather, setWeather] = useState('')
  const [colors, setColors] = useState<string[]>([])
  const [notes, setNotes] = useState('')
  const [generatedOutfits, setGeneratedOutfits] = useState<Array<{ id?: string, name: string, description: string, image?: string, outfit?: any[], confidence?: number, compatibility_analysis?: any }>>([])
  const [isFavorite, setIsFavorite] = useState(false)
  const [loading, setLoading] = useState(false)
  const [wardrobeItems, setWardrobeItems] = useState<WardrobeItem[]>([])
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [snackbar, setSnackbar] = useState<{ open: boolean, message: string, type: 'success' | 'error' }>({ open: false, message: '', type: 'success' })
  const [selectedOutfit, setSelectedOutfit] = useState<number | null>(null)
  const [useImages, setUseImages] = useState<boolean>(false) // Режим генерации: false = текст (быстро), true = изображения (долго, но точнее)
  const [includeAccessories, setIncludeAccessories] = useState<boolean>(true) // Включать аксессуары в образ
  const [includeOuterwear, setIncludeOuterwear] = useState<boolean>(true) // Включать верхнюю одежду в образ
  const [feedbackLoading, setFeedbackLoading] = useState<boolean>(false)
  const [generationStartTime, setGenerationStartTime] = useState<number | null>(null)
  const [generationElapsedTime, setGenerationElapsedTime] = useState<number>(0)
  const [abortControllerRef, setAbortControllerRef] = useState<AbortController | null>(null)
  const [taskId, setTaskId] = useState<string | null>(null)

  // Загрузка вещей пользователя (все страницы)
  useEffect(() => {
    if (!user?.id || !isAuthenticated) return

    const loadItems = async () => {
      try {
        const allItems: WardrobeItem[] = []
        let nextUrl: string | null = `${WARDROBE_ENDPOINTS.items}?user_id=${user.id}`

        // Загружаем все страницы последовательно
        while (nextUrl) {
          const response = await apiRequest(nextUrl, {
            method: 'GET',
          })

          if (response.ok) {
            const data = await response.json()
            const items = data.results || []
            allItems.push(...items)

            // Проверяем, есть ли следующая страница
            nextUrl = data.next || null
          } else {
            console.error('Error loading wardrobe items:', response.status)
            break
          }
        }

        // Дедупликация по ID (на случай если API вернул дубликаты)
        const uniqueItems = Array.from(
          new Map(allItems.map(item => [item.id, item])).values()
        )

        console.log(`Loaded ${allItems.length} items, ${uniqueItems.length} unique`)
        setWardrobeItems(uniqueItems)
      } catch (error) {
        console.error('Error loading wardrobe items:', error)
      }
    }
    loadItems()
  }, [user?.id, isAuthenticated])

  // Таймер генерации
  useEffect(() => {
    if (!generationStartTime) {
      setGenerationElapsedTime(0)
      return
    }

    const interval = setInterval(() => {
      setGenerationElapsedTime(Math.floor((Date.now() - generationStartTime) / 1000))
    }, 1000)

    return () => clearInterval(interval)
  }, [generationStartTime])

  // Редирект на страницу входа, если пользователь не авторизован
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true })
    }
  }, [isAuthenticated, isLoading, navigate])

  const toggle = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val])
  }

  const toggleItem = (itemId: string) => {
    setSelectedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    )
  }

  // Лимит на количество образов
  const MAX_OUTFITS = 18

  // Функция для проверки похожести образов
  const areOutfitsSimilar = (outfit1: any[], outfit2: any[]): boolean => {
    if (outfit1.length !== outfit2.length) return false

    // Извлекаем item_id из обоих образов
    const ids1 = outfit1.map(item => item.item_id || item.id).sort()
    const ids2 = outfit2.map(item => item.item_id || item.id).sort()

    // Если все item_id совпадают - это дубликат
    if (ids1.length === ids2.length && ids1.every((id, idx) => id === ids2[idx])) {
      return true
    }

    // Если 2 из 3 вещей совпадают - считаем похожим
    const commonIds = ids1.filter(id => ids2.includes(id))
    if (commonIds.length >= 2) {
      return true
    }

    return false
  }

  const performGeneration = async (requestBody: any, append: boolean = false, replaceIndex: number = -1) => {
    // Создаем AbortController для возможности отмены запроса
    const controller = new AbortController()
    setAbortControllerRef(controller)

    console.log('Generating outfit with:', {
      url: AI_ENDPOINTS.generateOutfitAsync,
      body: requestBody,
      user_id: user?.id,
      append: append,
      replaceIndex: replaceIndex
    })

    // Проверяем доступность сервера перед запросом
    try {
      const healthCheck = await fetch(`${API_URL}/health`, {
        method: 'GET',
        credentials: 'include',
      })
      console.log('Health check result:', healthCheck.status, healthCheck.ok)
    } catch (healthError) {
      console.warn('Health check failed:', healthError)
    }


    // Отправляем запрос на асинхронную генерацию
    const aiResponse = await apiRequest(AI_ENDPOINTS.generateOutfitAsync, {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })

    if (!aiResponse.ok) {
      let errorMessage = 'Ошибка AI генерации'
      try {
        const errorData = await aiResponse.json()
        errorMessage = errorData.error || errorData.message || errorMessage
      } catch (e) {
        errorMessage = `Ошибка ${aiResponse.status}: ${aiResponse.statusText}`
      }
      setSnackbar({ open: true, message: errorMessage, type: 'error' })
      setLoading(false)
      setGenerationStartTime(null)
      setAbortControllerRef(null)
      return
    }

    const initialData = await aiResponse.json()
    console.log('Initial AI Response:', initialData)

    // Проверяем, получили ли мы task_id для polling
    if (initialData.task_id) {
      const taskIdValue = initialData.task_id
      setTaskId(taskIdValue)
      console.log('Task ID received:', taskIdValue)

      // Функция для polling статуса задачи
      const pollTaskStatus = async (): Promise<any> => {
        const maxAttempts = 300 // 15 минут (каждые 3 секунды)
        let attempts = 0

        while (attempts < maxAttempts) {
          // Проверяем, не была ли задача отменена
          if (controller.signal.aborted) {
            console.log('Polling aborted by user')
            throw new Error('Generation cancelled')
          }

          try {
            const statusResponse = await apiRequest(AI_ENDPOINTS.taskStatus(taskIdValue), {
              method: 'GET',
              signal: controller.signal,
            })

            if (statusResponse.ok) {
              const statusData = await statusResponse.json()
              console.log(`Polling attempt ${attempts + 1}:`, statusData)

              const progressValue = statusData.progress !== undefined
                ? (typeof statusData.progress === 'object' ? statusData.progress.current : statusData.progress)
                : 0;
              console.log(`Task progress: ${progressValue}%`)

              // Проверяем статус задачи
              if (statusData.state === 'SUCCESS') {
                console.log('Task completed successfully!')
                return statusData.result
              } else if (statusData.state === 'FAILURE') {
                const errorMsg = statusData.error || statusData.info?.error || 'Task failed'
                console.error('Task failed:', errorMsg)
                throw new Error(errorMsg)
              } else if (statusData.state === 'REVOKED') {
                console.log('Task was cancelled')
                throw new Error('Generation cancelled')
              }

              // Задача еще выполняется (PENDING, STARTED, PROGRESS)
              // Ждем перед следующей проверкой
              await new Promise(resolve => setTimeout(resolve, 3000)) // 3 секунды
              attempts++
            } else {
              console.warn('Status check failed:', statusResponse.status)
              // Продолжаем попытки даже при ошибке статуса
              await new Promise(resolve => setTimeout(resolve, 3000))
              attempts++
            }
          } catch (error: any) {
            if (error.name === 'AbortError') {
              throw new Error('Generation cancelled')
            }
            console.warn('Error checking task status:', error)
            // Продолжаем попытки при сетевых ошибках
            await new Promise(resolve => setTimeout(resolve, 3000))
            attempts++
          }
        }

        throw new Error('Timeout: генерация заняла слишком много времени (более 15 минут)')
      }

      // Запускаем polling
      let errorMessage = 'Ошибка выполнения задачи'
      try {
        const aiData = await pollTaskStatus()
        console.log('Final AI data from polling:', aiData)

        // Обрабатываем результат (тот же код что и раньше)
        if (aiData.status === 'success' && aiData.outfits && aiData.outfits.length > 0) {
          // AI возвращает массив из 3 вариантов образов
          const occasionText = occasion.length > 0 ? occasion.join(', ') : 'Повседневный'
          const baseOutfitName = notes || `${style || 'Casual'} образ (AI)`

          // Загружаем детали вещей для каждого образа
          const processedOutfits = await Promise.all(
            aiData.outfits.map(async (outfitData: any, index: number) => {
              console.log(`Processing outfit ${index}:`, outfitData)

              // Проверяем, что outfit существует и является массивом
              if (!outfitData.outfit || !Array.isArray(outfitData.outfit) || outfitData.outfit.length === 0) {
                console.warn(`Outfit ${index} has no items:`, outfitData)
                return null
              }

              // Загружаем детали каждой вещи из wardrobe_service
              const outfitItemsWithDetails = await Promise.all(
                outfitData.outfit.map(async (item: any) => {
                  // Сохраняем исходную категорию из ответа API (приоритет - из API ответа)
                  const originalCategory = item.category || item.features?.category

                  try {
                    const itemResponse = await apiRequest(
                      WARDROBE_ENDPOINTS.itemDetail(item.item_id),
                      { method: 'GET' }
                    )
                    if (itemResponse.ok) {
                      const itemDetails = await itemResponse.json()
                      // Объединяем данные: сначала детали из wardrobe_service, затем данные из API ответа
                      // Категория из API ответа имеет приоритет
                      return {
                        ...itemDetails,  // Сначала базовые данные вещи
                        ...item,         // Затем перезаписываем данными из API (включая category)
                        id: item.item_id || itemDetails.id,
                        item_id: item.item_id,
                        // Категория из API ответа имеет приоритет
                        category: originalCategory || item.category || itemDetails.category
                      }
                    }
                  } catch (e) {
                    console.warn(`Failed to load item ${item.item_id}:`, e)
                  }
                  // Если не удалось загрузить детали, возвращаем данные из API
                  return {
                    ...item,
                    id: item.item_id,
                    item_id: item.item_id,
                    // Сохраняем категорию из исходных данных API
                    category: originalCategory || item.category
                  }
                })
              )

              // Если добавляем к существующим, нумеруем с учетом уже существующих образов
              const existingCount = append ? generatedOutfits.length : 0
              // Если заменяем, то номер варианта оставляем прежним (или добавляем новый суффикс, но лучше оставить)
              let variantNumber = existingCount + index + 1
              if (replaceIndex !== -1 && index === 0) {
                // Если это замена, и это первый вариант из новых - он заменит старый
                // Можно попытаться сохранить имя старого образа или просто переименовать
                variantNumber = replaceIndex + 1
              }

              return {
                outfitItems: outfitData.outfit.map((item: any) => ({
                  id: item.item_id || item.id,
                  item_id: item.item_id
                })),
                outfitData: {
                  ...outfitData,
                  outfit: outfitItemsWithDetails
                },
                outfitName: replaceIndex !== -1 ? `${baseOutfitName} - Вариант ${variantNumber} (Обновлен)` : `${baseOutfitName} - Вариант ${variantNumber}`,
                outfitDescription: outfitData.explanation || `Для ${occasionText}${weather ? `, погода: ${weather}` : ''}${notes ? `. ${notes}` : ''}. Уверенность: ${(outfitData.confidence * 100).toFixed(0)}%`,
                confidence: outfitData.confidence,
                compatibility_analysis: outfitData.compatibility_analysis
              }
            })
          )

          // Фильтруем null значения (если какие-то образы не удалось обработать)
          const validProcessedOutfits = processedOutfits.filter((po: any) => po !== null)
          console.log('Valid processed outfits:', validProcessedOutfits)

          // Сохраняем варианты для отображения (добавляем к существующим или заменяем)
          const newOutfits = validProcessedOutfits.map((po: any) => ({
            name: po.outfitName,
            description: po.outfitDescription,
            outfit: po.outfitData.outfit || [],
            confidence: po.confidence,
            compatibility_analysis: po.compatibility_analysis
          }))

          console.log('New outfits to display:', newOutfits)

          // Проверяем, что есть хотя бы один образ для отображения
          if (newOutfits.length === 0) {
            setSnackbar({ open: true, message: 'Не удалось обработать образы. Попробуйте снова.', type: 'error' })
            setLoading(false)
            return
          }

          // Логика обновления состояния
          if (append) {
            if (replaceIndex !== -1 && replaceIndex < generatedOutfits.length) {
              // ЗАМЕНА СУЩЕСТВУЮЩЕГО ОБРАЗА
              const replacement = newOutfits[0]
              const others = newOutfits.slice(1)

              setGeneratedOutfits(prev => {
                const updated = [...prev]
                updated[replaceIndex] = replacement
                return [...updated, ...others]
              })

              setSnackbar({ open: true, message: 'Образ обновлен!', type: 'success' })
            } else {
              // ОБЫЧНОЕ ДОБАВЛЕНИЕ (APPEND)
              let uniqueNewOutfits = newOutfits.filter(newOutfit => {
                const newOutfitItems = newOutfit.outfit || []
                return !generatedOutfits.some(existingOutfit => areOutfitsSimilar(newOutfitItems, existingOutfit.outfit || []))
              })

              if (uniqueNewOutfits.length === 0 && newOutfits.length > 0) {
                setSnackbar({ open: true, message: 'Все сгенерированные образы похожи на уже существующие. Попробуйте изменить параметры генерации.', type: 'error' })
                setLoading(false)
                return
              }

              if (generatedOutfits.length + uniqueNewOutfits.length > MAX_OUTFITS) {
                const allowed = MAX_OUTFITS - generatedOutfits.length
                if (allowed > 0) uniqueNewOutfits = uniqueNewOutfits.slice(0, allowed)
                else {
                  setSnackbar({ open: true, message: `Достигнут лимит в ${MAX_OUTFITS} образов. Идеи AI закончились, образы начинают повторяться. Примечание: детальный анализ вещей выполняется автоматически при добавлении в гардероб.`, type: 'error' })
                  setLoading(false)
                  return
                }
              }

              setGeneratedOutfits(prev => [...prev, ...uniqueNewOutfits])

              const total = generatedOutfits.length + uniqueNewOutfits.length
              const generationMethod = aiData.generation_method === 'ai' ? 'с помощью AI' : 'алгоритмически'
              setSnackbar({ open: true, message: `Добавлено ${uniqueNewOutfits.length} ${uniqueNewOutfits.length < aiData.outfits.length ? `из ${aiData.outfits.length} ` : ''}новых уникальных вариантов образов ${generationMethod}! Всего вариантов: ${total}.`, type: 'success' })
            }
          } else {
            // ПОЛНАЯ ПЕРЕЗАПИСЬ (не append)
            setGeneratedOutfits(newOutfits)
            setIsFavorite(false)
            const generationMethod = aiData.generation_method === 'ai' ? 'с помощью AI' : 'алгоритмически'
            setSnackbar({ open: true, message: `Создано ${newOutfits.length} вариантов образов ${generationMethod}!`, type: 'success' })
          }

        } else {
          setSnackbar({ open: true, message: aiData.error || 'Не удалось сгенерировать образы', type: 'error' })
        }
      } catch (e: any) {
        // Ошибка во время polling или обработки результата
        errorMessage = e.message || 'Ошибка генерации'
      }
      if (errorMessage !== 'Ошибка выполнения задачи') {
        setSnackbar({ open: true, message: errorMessage, type: 'error' })
      }
    } else {
      // Если task_id не получен, показываем ошибку
      setSnackbar({ open: true, message: 'Не получен ID задачи от сервера', type: 'error' })
    }
  }

  const handleGenerate = async (append: boolean = false) => {
    if (!user?.id) {
      setSnackbar({ open: true, message: 'Необходимо войти в систему', type: 'error' })
      return
    }

    // Проверяем лимит на количество образов
    if (append && generatedOutfits.length >= MAX_OUTFITS) {
      setSnackbar({ open: true, message: `Достигнут лимит в ${MAX_OUTFITS} образов. Идеи AI закончились, образы начинают повторяться. Примечание: детальный анализ вещей выполняется автоматически при добавлении в гардероб.`, type: 'error' })
      return
    }



    try {
      setLoading(true)
      setGenerationStartTime(Date.now())

      const occasionValue = occasion.length > 0 ? occasionMap[occasion[0]] || 'прогулка' : 'прогулка'

      // Подготавливаем список существующих образов для избежания повторений
      const existingOutfits = append ? generatedOutfits.map(outfit =>
        outfit.outfit?.map((item: any) => item.item_id || item.id).filter(Boolean) || []
      ).filter(outfit => outfit.length > 0) : []

      // Преобразуем стиль для API
      const styleValue = style ? styleMap[style] || style.toLowerCase() : undefined

      // Преобразуем погоду в сезон для API
      const seasonValue = weather ? weatherToSeason[weather] : undefined

      // Если выбраны конкретные вещи, формируем из них anchors
      let anchors: Record<string, string> | undefined = undefined;

      if (selectedItems.length > 0) {
        anchors = {};
        selectedItems.forEach(id => {
          const item = wardrobeItems.find(i => i.id === id);
          if (item) {
            // Пытаемся определить категорию для anchor
            // Используем ту же логику что и в handleRegenerateItem
            const categoryCode = getSpecificCategoryCode(item);
            if (categoryCode) {
              anchors![id] = categoryCode;
            }
          }
        });
        console.log('⚓ Anchors formed from selected items:', anchors);
      }

      // Используем AI для генерации образа
      const requestBody = {
        occasion: occasionValue,
        user_id: user.id,
        ...(styleValue && { style: styleValue }), // Передаем выбранный стиль
        ...(seasonValue && { season: seasonValue }), // Передаем сезон на основе погоды
        ...(weather && { weather: weather }), // Передаем погоду для контекста
        ...(colors && { preferred_colors: [colors] }), // Передаем предпочитаемый цвет
        ...(selectedItems.length > 0 && { wardrobe_item_ids: selectedItems }), // Если не указаны - используются все вещи
        ...(anchors && { anchors: anchors }), // <--- ПЕРЕДАЕМ ANCHORS
        ...(append && existingOutfits.length > 0 && { existing_outfits: existingOutfits }), // Передаем существующие образы для избежания повторений
        ...(notes && notes.trim() && { notes: notes.trim() }), // Передаем дополнительные комментарии пользователя
        use_images: useImages, // Режим генерации: false = текст (быстро), true = изображения (долго, но точнее)
        include_accessories: includeAccessories, // Включать аксессуары в образ
        include_outerwear: includeOuterwear, // Включать верхнюю одежду в образ
      }

      await performGeneration(requestBody, append)

    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Generation aborted by user')
        return
      }

      console.error('Error generating outfit:', error)
      let errorMessage = 'Ошибка сети'
      if (error instanceof TypeError && error.message.includes('fetch')) {
        errorMessage = 'Не удалось подключиться к серверу. Проверьте, что сервер запущен.'
      } else if (error.message) {
        errorMessage = `Ошибка: ${error.message}`
      }
      setSnackbar({ open: true, message: errorMessage, type: 'error' })
    } finally {
      setLoading(false)
      setGenerationStartTime(null)
      setAbortControllerRef(null)
      setTaskId(null)
    }
  }

  // --- НОВОЕ: Функция перегенерации отдельной вещи ---
  const handleRegenerateItem = async (e: React.MouseEvent, itemToRegen: any, fullOutfit: any[]) => {
    e.stopPropagation() // Чтобы не открывалось модальное окно образа

    if (!user?.id) {
      setSnackbar({ open: true, message: 'Необходимо войти в систему', type: 'error' })
      return
    }

    // Определяем item_id вещи, которую нужно заменить
    const regenItemId = itemToRegen.item_id || itemToRegen.id
    if (!regenItemId) {
      console.error('No item_id found for regeneration', itemToRegen)
      return
    }

    console.log(`♻️ Regenerating item: ${itemToRegen.name} (${regenItemId})`)

    // Формируем anchors (якоря) - список всех остальных вещей в образе
    // Формат: { item_id: category_code }
    const anchors: Record<string, string> = {}

    fullOutfit.forEach((item) => {
      const itemId = item.item_id || item.id

      // Пропускаем вещь, которую перегенерируем
      if (itemId === regenItemId) return

      // Определяем код категории (top, bottom, shoes, outerwear, accessories)
      const categoryCode = getSpecificCategoryCode(item)
      if (itemId && categoryCode) {
        anchors[itemId] = categoryCode
      }
    })

    console.log('⚓ Anchors formed:', anchors)

    // Запускаем генерацию с anchors
    try {
      setLoading(true)
      setGenerationStartTime(Date.now())

      const occasionValue = occasion.length > 0 ? occasionMap[occasion[0]] || 'прогулка' : 'прогулка'

      const requestBody = {
        occasion: occasionValue,
        user_id: user.id,
        anchors: anchors, // <--- НОВЫЙ ПАРАМЕТР
        use_images: useImages,
        include_accessories: includeAccessories,
        include_outerwear: includeOuterwear,
        // Можно добавить notes, style и т.д., чтобы сохранить контекст
        ...(style && { style: styleMap[style] || style.toLowerCase() }),
        ...(weather && { weather: weather, season: weatherToSeason[weather] }),
        // Важно: existing_outfits не передаем, так как мы хотим заменить в текущем
        // (хотя backend все равно вернет 3 варианта, мы просто добавим их к списку)
      }

      // Передаем индекс текущего образа для замены
      // Передаем индекс текущего образа для замены
      const currentOutfitIndex = generatedOutfits.findIndex(o => o.outfit === fullOutfit)
      // Если не нашли по ссылке, используем selectedOutfit если он совпадает
      const targetIndex = currentOutfitIndex !== -1 ? currentOutfitIndex : (selectedOutfit !== null ? selectedOutfit : -1)

      await performGeneration(requestBody, true, targetIndex) // append = true, replaceIndex = targetIndex

      setSnackbar({ open: true, message: 'Генерация замены запущена...', type: 'success' })

    } catch (error) {
      console.error('Error starting partial regeneration:', error)
      setSnackbar({ open: true, message: 'Ошибка запуска перегенерации', type: 'error' })
      setLoading(false)
    }
  }

  const getSpecificCategoryCode = (item: any): string => {
    // 1. Извлекаем название категории и детали более надежно
    let catName = '';
    
    // Сначала ищем человекочитаемое название
    if (typeof item.category === 'object' && item.category?.name) {
      catName = item.category.name;
    } else if (item.category_name) {
      catName = item.category_name;
    } else if (item.features?.category) {
      catName = item.features.category;
    } else if (typeof item.category === 'string' && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.category)) {
      // Если это строка, но не UUID, используем её
      catName = item.category;
    }
    
    const rawCategory = catName.toLowerCase();
    const garmentType = (item.garment_type || item.features?.garment_type || '').toLowerCase();
    const analysis = (item.detailed_analysis || '').toLowerCase();

    // Функция для проверки вхождения ключевых слов в любые из доступных полей
    const matches = (keywords: string[]) => {
      return keywords.some(w => 
        rawCategory.includes(w) || 
        garmentType.includes(w) || 
        analysis.includes(w)
      );
    };

    // Top
    if (matches(['футболка', 'рубашка', 'блузка', 'свитер', 'топ', 'майка', 'худи', 'свитшот', 'джемпер', 'пиджак', 'верх', 'лонгслив', 'водолазка'])) {
      // Проверяем, что это не верхняя одежда
      if (!rawCategory.includes('верхняя') && !analysis.includes('верхняя одежда')) return 'top';
    }

    // Bottom
    if (matches(['брюки', 'джинсы', 'юбка', 'шорты', 'низ', 'штаны', 'леггинсы', 'легинсы'])) {
      return 'bottom';
    }

    // Shoes
    if (matches(['обувь', 'кроссовки', 'туфли', 'ботинки', 'сапоги', 'кеды', 'слипоны', 'лоферы', 'балетки', 'сандалии', 'сандали'])) {
      return 'shoes';
    }

    // Outerwear
    if (matches(['верхняя', 'куртка', 'пальто', 'плащ', 'бомбер', 'пуховик', 'ветровка', 'тренч', 'косуха', 'дубленка', 'шуба'])) {
      return 'outerwear';
    }

    // Accessory
    if (matches(['аксессуар', 'сумка', 'шарф', 'шапка', 'ремень', 'очки', 'часы', 'украшения', 'бижутерия'])) {
      return 'accessories';
    }

    // Fallback based on broader checks
    if (getItemCategory(item) === 'outerwear') return 'outerwear';
    if (getItemCategory(item) === 'accessory') return 'accessories';

    return 'unknown';
  }



  const handleAddToFavorites = async (outfitIndex: number) => {
    if (!generatedOutfits[outfitIndex] || !user?.id) {
      setSnackbar({ open: true, message: 'Необходимо войти в аккаунт', type: 'error' })
      return
    }

    const outfit = generatedOutfits[outfitIndex]

    try {
      setLoading(true)

      // Сначала сохраняем образ в БД
      const occasionValue = occasion.length > 0 ? occasionMapForDB[occasion[0]] || 'casual' : 'casual'

      const seasonValue = weather ? weatherToSeason[weather] : 'demi'

      // Подготавливаем данные для сохранения образа
      const outfitItems = outfit.outfit?.map((item: any) => ({
        wardrobe_item_id: item.item_id || item.id,
        order: 0
      })) || []

      const createOutfitData = {
        user_id: user.id,
        name: outfit.name,
        description: outfit.description || '',
        visibility: 'private',
        season: seasonValue,
        occasion: occasionValue,
        items_data: outfitItems
      }

      // Создаем образ в БД
      const createResponse = await apiRequest(OUTFIT_ENDPOINTS.outfits, {
        method: 'POST',
        body: JSON.stringify(createOutfitData),
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!createResponse.ok) {
        const errorData = await createResponse.json().catch(() => ({}))
        throw new Error(errorData.error || errorData.detail || 'Ошибка сохранения образа')
      }

      const savedOutfit = await createResponse.json()

      // Теперь добавляем в избранное через API
      const favoriteResponse = await apiRequest(OUTFIT_ENDPOINTS.outfitToggleFavorite(savedOutfit.id), {
        method: 'POST',
        body: JSON.stringify({ user_id: user.id }),
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (favoriteResponse.ok) {
        setSnackbar({ open: true, message: 'Образ добавлен в избранное', type: 'success' })
      } else {
        // Образ сохранен, но не добавлен в избранное - это не критично
        setSnackbar({ open: true, message: 'Образ сохранен, но не удалось добавить в избранное', type: 'error' })
      }
    } catch (error) {
      console.error('Error adding outfit to favorites:', error)
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Ошибка добавления в избранное',
        type: 'error'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsWorn = async (outfitIndex: number) => {
    if (!generatedOutfits[outfitIndex] || !user?.id) {
      setSnackbar({ open: true, message: 'Необходимо войти в аккаунт', type: 'error' })
      return
    }

    const outfit = generatedOutfits[outfitIndex]

    try {
      setLoading(true)

      // Сначала сохраняем образ в БД (если еще не сохранен)
      let savedOutfitId = outfit.id

      if (!savedOutfitId) {
        const occasionValue = occasion.length > 0 ? occasionMapForDB[occasion[0]] || 'casual' : 'casual'

        const seasonValue = weather ? weatherToSeason[weather] : 'demi'

        const outfitItems = outfit.outfit?.map((item: any) => ({
          wardrobe_item_id: item.item_id || item.id,
          order: 0
        })) || []

        const createOutfitData = {
          user_id: user.id,
          name: outfit.name,
          description: outfit.description || '',
          visibility: 'private',
          season: seasonValue,
          occasion: occasionValue,
          items_data: outfitItems
        }

        const createResponse = await apiRequest(OUTFIT_ENDPOINTS.outfits, {
          method: 'POST',
          body: JSON.stringify(createOutfitData),
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (!createResponse.ok) {
          const errorData = await createResponse.json().catch(() => ({}))
          throw new Error(errorData.error || errorData.detail || 'Ошибка сохранения образа')
        }

        const savedOutfit = await createResponse.json()
        savedOutfitId = savedOutfit.id
      }

      // Отмечаем образ как надетый (только если ID существует)
      if (savedOutfitId) {
        const markWornResponse = await apiRequest(OUTFIT_ENDPOINTS.outfitMarkWorn(savedOutfitId), {
          method: 'POST',
          body: JSON.stringify({ user_id: user.id }),
          headers: {
            'Content-Type': 'application/json',
          }
        })

        if (markWornResponse.ok) {
          const data = await markWornResponse.json()
          if (data.status === 'already_worn_today') {
            setSnackbar({ open: true, message: 'Образ уже был отмечен как надетый сегодня', type: 'success' })
          } else {
            setSnackbar({ open: true, message: '✅ Образ отмечен как надетый!', type: 'success' })
          }
        } else {
          const errorData = await markWornResponse.json().catch(() => ({}))
          throw new Error(errorData.error || errorData.detail || 'Ошибка отметки образа')
        }
      }
    } catch (error) {
      console.error('Error marking outfit as worn:', error)
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Ошибка отметки образа',
        type: 'error'
      })
    } finally {
      setLoading(false)
    }
  }


  // Функция для отправки фидбека (лайк/дизлайк)
  const handleFeedback = async (outfitIndex: number, feedbackType: 'like' | 'dislike') => {
    if (!user?.id) {
      setSnackbar({
        open: true,
        message: 'Требуется авторизация',
        type: 'error'
      })
      return
    }

    setFeedbackLoading(true)

    try {
      const outfit = generatedOutfits[outfitIndex]

      // Захватываем скриншот модального окна
      const modalElement = document.querySelector('.outfit-details-modal') as HTMLElement
      let screenshotData: string | undefined

      if (modalElement) {
        try {
          screenshotData = await captureScreenshot(modalElement)
        } catch (error) {
          console.error('Error capturing screenshot:', error)
          // Продолжаем без скриншота
        }
      }

      // Подготавливаем данные образа
      const outfitData = {
        items: outfit.outfit || [],
        name: outfit.name,
        description: outfit.description,
        confidence: outfit.confidence
      }

      // Отправляем фидбек
      await submitOutfitFeedback({
        user_id: user.id,
        outfit_id: outfit.id,
        feedback_type: feedbackType,
        outfit_data: outfitData,
        occasion: occasion.length > 0 ? occasionMapForDB[occasion[0]] : undefined,
        style: style ? styleMap[style] : undefined,
        season: weather ? weatherToSeason[weather] : undefined,
        weather: weather,
        screenshot_data: screenshotData
      })

      setSnackbar({
        open: true,
        message: feedbackType === 'like' ? '👍 Спасибо за отзыв! Образ сохранен.' : '👎 Спасибо за отзыв! Учтем ваши предпочтения.',
        type: 'success'
      })

      // Закрываем модальное окно
      setSelectedOutfit(null)

    } catch (error) {
      console.error('Error submitting feedback:', error)
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Ошибка отправки фидбека',
        type: 'error'
      })
    } finally {
      setFeedbackLoading(false)
    }
  }


  // Функция для определения категории вещи
  const getItemCategory = (item: any): 'main' | 'outerwear' | 'accessory' => {
    const category = item.category || item.features?.category || ''
    const categoryName = item.category_name || item.features?.category_name || ''
    const garmentType = item.garment_type || item.features?.garment_type || ''
    const itemType = item.item_type || item.features?.item_type || ''
    const analysis = item.detailed_analysis || ''

    // Проверяем, что значения являются строками и не UUID
    const isUUID = (str: any) => typeof str === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)
    
    const getSafeStr = (val: any) => {
      if (typeof val === 'object' && val?.name) return val.name
      if (typeof val === 'string' && !isUUID(val)) return val
      return ''
    }

    const categoryStr = getSafeStr(category)
    const categoryNameStr = getSafeStr(categoryName)
    const garmentTypeStr = getSafeStr(garmentType)
    const itemTypeStr = getSafeStr(itemType)
    const analysisStr = getSafeStr(analysis)

    const categoryLower = categoryStr.toLowerCase()
    const categoryNameLower = categoryNameStr.toLowerCase()
    const garmentTypeLower = garmentTypeStr.toLowerCase()
    const itemTypeLower = itemTypeStr.toLowerCase()
    const analysisLower = analysisStr.toLowerCase()


    // Ключевые слова для верхней одежды
    const outerwearKeywords = [
      'верхняя_одежда', 'верхняя одежда', 'пиджак', 'блейзер', 'кардиган',
      'жакет', 'куртка', 'пальто', 'бомбер', 'ветровка', 'парка',
      'пуховик', 'дубленка', 'шуба', 'плащ', 'тренч', 'косуха'
    ]

    // Ключевые слова для аксессуаров
    const accessoryKeywords = [
      'аксессуары', 'аксессуар', 'сумка', 'кошелек', 'ремень', 'шарф',
      'шапка', 'перчатки', 'очки', 'украшения', 'часы', 'браслет',
      'кольцо', 'серьги', 'цепочка', 'галстук', 'бабочка', 'платок',
      'рюкзак', 'портфель', 'клатч'
    ]

    // Проверяем верхнюю одежду
    if (categoryLower === 'верхняя_одежда' || categoryLower === 'верхняя одежда' ||
      outerwearKeywords.some(kw => categoryLower.includes(kw) || categoryNameLower.includes(kw) || garmentTypeLower.includes(kw))) {
      return 'outerwear'
    }

    // Проверяем аксессуары
    if (itemTypeLower === 'accessory' ||
      categoryLower === 'аксессуары' || categoryLower === 'аксессуар' ||
      accessoryKeywords.some(kw => categoryLower.includes(kw) || categoryNameLower.includes(kw) || garmentTypeLower.includes(kw))) {
      return 'accessory'
    }

    return 'main'
  }

  // Функция для разделения вещей на категории
  const categorizeOutfitItems = (items: any[]) => {
    const main: any[] = []
    const outerwear: any[] = []
    const accessories: any[] = []

    items.forEach((item) => {
      const category = getItemCategory(item)
      if (category === 'outerwear') {
        outerwear.push(item)
      } else if (category === 'accessory') {
        accessories.push(item)
      } else {
        main.push(item)
      }
    })

    return { main, outerwear, accessories }
  }

  // Показываем пустой контент только во время загрузки данных
  if (isLoading) {
    return null
  }

  return (
    <section style={{
      width: '100%',
      maxWidth: '100%',
      margin: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: 24
    }}>
      <SectionHeader title="Создать образ" subtitle="Опишите задачу (событие, стиль, погода) — AI подберёт лук из ваших вещей." />
      <div className="create-outfit-grid" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16 }}>
        <Card
          style={isDark
            ? {
              background: 'linear-gradient(180deg, rgba(121,69,255,0.24) 0%, rgba(58,65,82,0.98) 100%)',
            }
            : undefined}
        >
          <div className="create-outfit-form-grid" style={{ padding: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <b style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Событие</b>
              <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['Свидание', 'Офис', 'Работа', 'Прогулка', 'Вечеринка', 'Спорт', 'Путешествие'].map(o => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => toggle(occasion, o, setOccasion)}
                    className="button"
                    style={{
                      background: occasion.includes(o) ? '#9554de' : 'transparent',
                      color: occasion.includes(o) ? '#fff' : (isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'),
                      border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                      borderRadius: 8
                    }}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <b style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Стиль</b>
              <div style={{ marginTop: 8 }}>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: 12,
                    border: `1px solid ${isDark ? '#5D5D72' : 'var(--color-border)'}`,
                    background: isDark ? 'var(--color-surface)' : 'var(--color-bg)',
                    color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                    fontSize: 16,
                    outline: 'none',
                    appearance: 'none', // скрываем стандартную стрелку
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading ? 0.5 : 1
                  }}
                >
                  <option value="">Любой стиль</option>
                  <option value="Casual">Casual</option>
                  <option value="Smart">Smart</option>
                  <option value="Street">Street</option>
                  <option value="Minimal">Minimal</option>
                  <option value="Classic">Classic</option>
                </select>
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <b style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Погода</b>
              <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['Тепло', 'Жара', 'Прохладно', 'Дождь', 'Снег', 'Ветер'].map(w => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeather(weather === w ? '' : w)}
                    className="button"
                    style={{
                      background: weather === w ? '#9554de' : 'transparent',
                      color: weather === w ? '#fff' : (isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'),
                      border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                      borderRadius: 8
                    }}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <b style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Цвета</b>
              <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['Белый', 'Чёрный', 'Сиреневый', 'Синий', 'Бежевый', 'Зелёный'].map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggle(colors, c, setColors)}
                    className="button"
                    style={{
                      background: colors.includes(c) ? '#9554de' : 'transparent',
                      color: colors.includes(c) ? '#fff' : (isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'),
                      border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                      borderRadius: 8
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <b style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Дополнительно</b>
              <textarea
                value={notes}
                onChange={(e) => {
                  const value = e.target.value.replace(/[0-9]/g, '')
                  setNotes(value)
                }}
                placeholder="Например: без каблуков, тёплый верх, дресс-код..."
                style={{
                  minHeight: 90,
                  padding: '12px 14px',
                  borderRadius: isDark ? 0 : 12,
                  border: isDark ? 'none' : '1px solid rgba(78,59,123,0.25)',
                  borderBottom: isDark ? '1px solid #5D5D72' : 'none',
                  background: isDark ? 'transparent' : 'var(--color-surface)'
                }}
                onFocus={(e) => { if (isDark) { e.currentTarget.style.borderBottomColor = '#5D5D72'; e.currentTarget.style.borderBottomWidth = '2px' } else { e.currentTarget.style.borderColor = '#4E3B7B'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(78,59,123,0.1)' } }}
                onBlur={(e) => { if (isDark) { e.currentTarget.style.borderBottomColor = '#5D5D72'; e.currentTarget.style.borderBottomWidth = '1px' } else { e.currentTarget.style.borderColor = 'rgba(78,59,123,0.2)'; e.currentTarget.style.boxShadow = 'none' } }}
              />
            </div>
            {wardrobeItems.length > 0 && (
              <div style={{ gridColumn: '1 / -1' }}>
                <b style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Выберите вещи (необязательно)</b>
                <div style={{ fontSize: 12, marginTop: 4, color: isDark ? 'rgba(230,228,245,0.95)' : '#5C4A7A' }}>
                  Если не выбраны вещи, образ будет сгенерирован из всех вещей гардероба
                </div>
                <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
                  {wardrobeItems.map((item, index) => (
                    <div
                      key={`${item.id}-${index}`}
                      onClick={() => toggleItem(item.id)}
                      style={{
                        padding: 8,
                        borderRadius: 8,
                        borderWidth: 2,
                        borderStyle: 'solid',
                        borderColor: selectedItems.includes(item.id) ? 'var(--color-accent)' : (isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'),
                        background: selectedItems.includes(item.id)
                          ? (isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.2)')
                          : 'transparent',
                        cursor: 'pointer',
                        textAlign: 'center'
                      }}
                    >
                      {item.image ? (
                        <img src={item.image} alt={item.name} style={{ width: '100%', height: 80, objectFit: 'cover', borderRadius: 4 }} />
                      ) : (
                        <div style={{ height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.1)', borderRadius: 4 }}>👕</div>
                      )}
                      <div style={{ fontSize: 11, marginTop: 4, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>{item.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {wardrobeItems.length === 0 && (
              <div style={{ gridColumn: '1 / -1', padding: 20, textAlign: 'center', color: isDark ? 'rgba(230,228,245,0.95)' : 'var(--color-text)' }}>
                Добавьте вещи в гардероб, чтобы создавать образы
              </div>
            )}
            {wardrobeItems.length > 0 && wardrobeItems.length < 2 && (
              <div style={{ gridColumn: '1 / -1', padding: 12, textAlign: 'center', color: isDark ? 'rgba(230,228,245,0.95)' : 'var(--color-text)', fontSize: 12, background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.1)', borderRadius: 8 }}>
                ⚠️ Для AI генерации нужно минимум 2 вещи в гардеробе
              </div>
            )}
            {/* Настройки включения элементов образа */}
            <div style={{ gridColumn: '1 / -1', marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', padding: 8, background: isDark ? 'rgba(93,93,114,0.1)' : 'rgba(200,179,253,0.1)', borderRadius: 8, flexWrap: 'wrap', border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}` }}>
                <span style={{ fontSize: 12, color: isDark ? 'rgba(240,238,252,0.98)' : 'var(--color-text)' }}>Включить в образ:</span>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                    fontSize: 12,
                    userSelect: 'none'
                  }}
                  onClick={(e) => {
                    e.preventDefault()
                    setIncludeOuterwear(!includeOuterwear)
                  }}
                >
                  <input
                    type="checkbox"
                    checked={includeOuterwear}
                    onChange={(e) => {
                      e.stopPropagation()
                      setIncludeOuterwear(e.target.checked)
                    }}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      cursor: 'pointer',
                      width: 16,
                      height: 16,
                      margin: 0,
                      flexShrink: 0
                    }}
                  />
                  <span style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>🧥 Верхняя одежда</span>
                </label>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                    fontSize: 12,
                    userSelect: 'none'
                  }}
                  onClick={(e) => {
                    e.preventDefault()
                    setIncludeAccessories(!includeAccessories)
                  }}
                >
                  <input
                    type="checkbox"
                    checked={includeAccessories}
                    onChange={(e) => {
                      e.stopPropagation()
                      setIncludeAccessories(e.target.checked)
                    }}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      cursor: 'pointer',
                      width: 16,
                      height: 16,
                      margin: 0,
                      flexShrink: 0
                    }}
                  />
                  <span style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>👜 Аксессуары</span>
                </label>
              </div>
            </div>
            {/* Переключатель режима генерации */}
            <div style={{ gridColumn: '1 / -1', marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 8, background: isDark ? 'rgba(93,93,114,0.1)' : 'rgba(200,179,253,0.1)', borderRadius: 8, border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}` }}>
                <span style={{ fontSize: 12, color: isDark ? 'rgba(240,238,252,0.98)' : 'var(--color-text)' }}>Режим генерации:</span>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                  <input
                    type="radio"
                    name="generationMode"
                    checked={!useImages}
                    onChange={() => setUseImages(false)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>📝 Текст (быстро)</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                  <input
                    type="radio"
                    name="generationMode"
                    checked={useImages}
                    onChange={() => setUseImages(true)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>🖼️ Изображения (долго, но точнее)</span>
                </label>
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10 }}>
              {loading ? (
                <Button
                  size="lg"
                  variant="ghost"
                  onClick={() => {
                    if (abortControllerRef) {
                      abortControllerRef.abort()
                    }
                    setLoading(false)
                    setGenerationStartTime(null)
                    setAbortControllerRef(null)
                    setSnackbar({ open: true, message: 'Генерация остановлена', type: 'success' })
                  }}
                  style={{ flex: 1 }}
                >
                  ⏹️ Остановить генерацию ({Math.floor(generationElapsedTime / 60)}:{(generationElapsedTime % 60).toString().padStart(2, '0')})
                </Button>
              ) : (
                <Button size="lg" onClick={() => handleGenerate()} disabled={wardrobeItems.length < 2} style={{ background: '#9554de', color: '#fff' }}>
                  ✨ Сгенерировать образ (AI)
                </Button>
              )}
              <Button variant="ghost" onClick={() => {
                setOccasion([]);
                setStyle('');
                setWeather('');
                setColors([]);
                setNotes('');
                setGeneratedOutfits([]);
                setIsFavorite(false);
                setSelectedItems([]);
                setIncludeAccessories(true);
                setIncludeOuterwear(true);
                setUseImages(false);
              }}
                style={{ color: isDark ? 'rgba(240,238,252,0.98)' : 'var(--color-text)' }}
              >Сбросить</Button>
            </div>
          </div>
        </Card>
        <Card
          style={isDark
            ? {
              background: 'linear-gradient(180deg, rgba(121,69,255,0.24) 0%, rgba(58,65,82,0.98) 100%)',
            }
            : undefined}
        >
          <div style={{ padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <b style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Рекомендации AI</b>
              {generatedOutfits.length > 0 && generatedOutfits.length < MAX_OUTFITS && (
                <Button
                  size="md"
                  variant="ghost"
                  onClick={() => handleGenerate(true)}
                  disabled={loading || wardrobeItems.length < 2}
                  style={{
                    fontSize: 12,
                    padding: '6px 12px'
                  }}
                >
                  {loading ? 'Генерация...' : '➕ Сгенерировать еще'}
                </Button>
              )}
              {generatedOutfits.length >= MAX_OUTFITS && (
                <div style={{ fontSize: 11, color: isDark ? 'rgba(230,228,245,0.95)' : 'var(--color-text)' }}>
                  Лимит: {MAX_OUTFITS} образов
                </div>
              )}
            </div>
            {generatedOutfits.length > 0 ? (
              <div style={{ color: isDark ? 'rgba(230,228,245,0.95)' : '#5C4A7A', marginTop: 8 }}>
                Создано {generatedOutfits.length} вариантов образов!
              </div>
            ) : (
              <div style={{ color: isDark ? 'rgba(230,228,245,0.95)' : '#5C4A7A', marginTop: 8 }}>
                После интеграции нейросервиса здесь появится лук из ваших вещей.
              </div>
            )}
          </div>
          {generatedOutfits.length > 0 ? (
            <div className="outfits-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, padding: 12 }}>
              {generatedOutfits.map((outfit, outfitIndex) => {
                // Логирование для диагностики
                if (outfitIndex === 0) {
                  console.log('Rendering outfit:', outfitIndex, outfit)
                  console.log('Outfit items:', outfit.outfit)
                }
                return (
                  <div
                    key={outfitIndex}
                    onClick={() => setSelectedOutfit(outfitIndex)}
                    style={{
                      padding: 16,
                      borderRadius: 12,
                      background: 'var(--color-tile)',
                      color: 'var(--color-text)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                      cursor: 'pointer',
                      transition: 'transform 0.2s, box-shadow 0.2s',
                      border: `1px solid ${isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.2)'}`
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)'
                      e.currentTarget.style.boxShadow = isDark ? '0 4px 12px rgba(0,0,0,0.3)' : '0 4px 12px rgba(200,179,253,0.2)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = 'none'
                    }}
                  >
                    {(() => {
                      const { main, outerwear, accessories } = categorizeOutfitItems(outfit.outfit || [])
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {/* Основные категории: верх, низ, обувь */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                            {main.length > 0 ? (
                              main.slice(0, 3).map((item: any, index: number) => (
                                <div
                                  key={item.id || item.item_id || index}
                                  style={{
                                    aspectRatio: '1',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)',
                                    borderRadius: 8,
                                    overflow: 'hidden'
                                  }}
                                >
                                  {item.image || item.image_url ? (
                                    <img
                                      src={item.image || item.image_url}
                                      alt={item.name || 'Вещь'}
                                      style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover'
                                      }}
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none'
                                      }}
                                    />
                                  ) : (
                                    <div style={{ fontSize: 24, opacity: 0.5 }}>👕</div>
                                  )}
                                </div>
                              ))
                            ) : (
                              <>
                                <div style={{ aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)', borderRadius: 8, opacity: 0.5 }}>👕</div>
                                <div style={{ aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)', borderRadius: 8, opacity: 0.5 }}>👖</div>
                                <div style={{ aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)', borderRadius: 8, opacity: 0.5 }}>👟</div>
                              </>
                            )}
                          </div>

                          {/* Верхняя одежда (если есть) */}
                          {outerwear.length > 0 && (
                            <div style={{ marginTop: 4 }}>
                              <div style={{ fontSize: 10, opacity: 0.6, marginBottom: 4, textAlign: 'center' }}>🧥 Верхняя одежда</div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(1, 1fr)', gap: 8 }}>
                                {outerwear.map((item: any, index: number) => (
                                  <div
                                    key={item.id || item.item_id || index}
                                    style={{
                                      aspectRatio: '1',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      background: isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.3)',
                                      borderRadius: 8,
                                      overflow: 'hidden',
                                      border: `1px solid ${isDark ? 'rgba(93,93,114,0.5)' : 'rgba(200,179,253,0.4)'}`
                                    }}
                                  >
                                    {item.image || item.image_url ? (
                                      <img
                                        src={item.image || item.image_url}
                                        alt={item.name || 'Вещь'}
                                        style={{
                                          width: '100%',
                                          height: '100%',
                                          objectFit: 'cover'
                                        }}
                                        onError={(e) => {
                                          e.currentTarget.style.display = 'none'
                                        }}
                                      />
                                    ) : (
                                      <div style={{ fontSize: 20, opacity: 0.5 }}>🧥</div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Аксессуары (если есть) */}
                          {accessories.length > 0 && (
                            <div style={{ marginTop: 4 }}>
                              <div style={{ fontSize: 10, opacity: 0.6, marginBottom: 4, textAlign: 'center' }}>👜 Аксессуары ({accessories.length})</div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(60px, 1fr))', gap: 8 }}>
                                {accessories.map((item: any, index: number) => (
                                  <div
                                    key={item.id || item.item_id || index}
                                    style={{
                                      aspectRatio: '1',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      background: isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.3)',
                                      borderRadius: 8,
                                      overflow: 'hidden',
                                      border: `1px solid ${isDark ? 'rgba(93,93,114,0.5)' : 'rgba(200,179,253,0.4)'}`
                                    }}
                                  >
                                    {item.image || item.image_url ? (
                                      <img
                                        src={item.image || item.image_url}
                                        alt={item.name || 'Вещь'}
                                        style={{
                                          width: '100%',
                                          height: '100%',
                                          objectFit: 'cover'
                                        }}
                                        onError={(e) => {
                                          e.currentTarget.style.display = 'none'
                                        }}
                                      />
                                    ) : (
                                      <div style={{ fontSize: 18, opacity: 0.5 }}>👜</div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })()}
                    <div style={{ fontSize: 12, opacity: 0.7, textAlign: 'center' }}>
                      Вариант {outfitIndex + 1}
                    </div>
                    {outfit.confidence && (
                      <div style={{ fontSize: 11, opacity: 0.6, textAlign: 'center', color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                        Уверенность: {(outfit.confidence * 100).toFixed(0)}%
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, padding: 12 }}>
              <div className="tile" style={{ minHeight: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-tile)', color: isDark ? 'rgba(240,238,252,0.98)' : 'var(--color-text)' }}>Верх</div>
              <div className="tile" style={{ minHeight: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-tile)', color: isDark ? 'rgba(240,238,252,0.98)' : 'var(--color-text)' }}>Низ</div>
              <div className="tile" style={{ minHeight: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-tile)', color: isDark ? 'rgba(240,238,252,0.98)' : 'var(--color-text)' }}>Обувь</div>
            </div>
          )}
        </Card>
      </div>

      {/* Модальное окно с деталями образа (Redesigned) */}
      {selectedOutfit !== null && generatedOutfits[selectedOutfit] && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 16,
            animation: 'fadeIn 0.2s ease-out'
          }}
          onClick={() => setSelectedOutfit(null)}
        >
          <div
            className="outfit-details-modal"
            style={{
              background: isDark ? 'rgba(30, 30, 40, 0.95)' : 'rgba(255, 255, 255, 0.95)',
              borderRadius: 24,
              padding: 0,
              maxWidth: 900,
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{
              padding: '24px 24px 16px',
              borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              background: isDark ? 'linear-gradient(to bottom, rgba(40,40,60,0.5), transparent)' : 'linear-gradient(to bottom, rgba(240,240,250,0.5), transparent)'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <h2 style={{
                    margin: 0,
                    fontSize: 28,
                    fontWeight: 700,
                    color: isDark ? '#fff' : '#1a1a1a',
                    lineHeight: 1.2
                  }}>
                    {generatedOutfits[selectedOutfit].name}
                  </h2>
                  {generatedOutfits[selectedOutfit].confidence && (
                    <span style={{
                      padding: '4px 10px',
                      borderRadius: 20,
                      background: isDark ? 'rgba(16, 185, 129, 0.2)' : 'rgba(5, 150, 105, 0.1)',
                      color: isDark ? '#34d399' : '#059669',
                      fontSize: 12,
                      fontWeight: 600
                    }}>
                      {(generatedOutfits[selectedOutfit].confidence! * 100).toFixed(0)}% AI Match
                    </span>
                  )}
                </div>
                <p style={{
                  margin: 0,
                  fontSize: 14,
                  opacity: 0.7,
                  color: isDark ? '#e0e0e0' : '#4a4a4a',
                  maxWidth: 600,
                  lineHeight: 1.5
                }}>
                  {generatedOutfits[selectedOutfit].description}
                </p>
              </div>

              <button
                onClick={() => setSelectedOutfit(null)}
                style={{
                  background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
                  border: 'none',
                  borderRadius: '50%',
                  width: 40,
                  height: 40,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: 24,
                  color: isDark ? '#fff' : '#000',
                  transition: 'transform 0.2s, background 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'rotate(90deg)';
                  e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'rotate(0deg)';
                  e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)';
                }}
              >
                ×
              </button>
            </div>

            {/* Main Content - Bento Grid */}
            <div style={{ padding: 24, flex: 1, overflowY: 'auto' }}>
              {(() => {
                const outfit = generatedOutfits[selectedOutfit]
                const { main: mainItems, outerwear: outerwearItems, accessories: accessoryItems } = categorizeOutfitItems(outfit.outfit || [])

                const renderItemCard = (item: any, size: 'large' | 'medium' | 'small' = 'medium') => {
                  const imageUrl = item.image || item.image_url
                  // Helper logic (copied from categorizeOutfitItems for display name)
                  const rawCategory = item.category || item.features?.category || item.category_name || item.features?.garment_type || 'Вещь'
                  const catLower = rawCategory.toLowerCase()
                  let categoryName = rawCategory
                  let icon = '👕'

                  if (catLower.includes('верхняя')) { categoryName = 'Верхняя одежда'; icon = '🧥'; }
                  else if (catLower.includes('аксессуар') || catLower.includes('сумка')) { categoryName = 'Аксессуар'; icon = '👜'; }
                  else if (catLower.includes('обувь')) { categoryName = 'Обувь'; icon = '👟'; }
                  else if (catLower.includes('верх') || catLower.includes('футболка')) { categoryName = 'Верх'; icon = '👕'; }
                  else if (catLower.includes('низ') || catLower.includes('брюки')) { categoryName = 'Низ'; icon = '👖'; }

                  return (
                    <div
                      key={item.id || item.item_id}
                      className="item-card"
                      style={{
                        position: 'relative',
                        borderRadius: 16,
                        overflow: 'hidden',
                        background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                        aspectRatio: size === 'large' ? '4/5' : (size === 'small' ? '1/1' : '3/4'),
                        gridColumn: size === 'large' ? 'span 2' : 'span 1',
                        gridRow: size === 'large' ? 'span 2' : 'span 1',
                        transition: 'transform 0.3s ease, box-shadow 0.3s ease',
                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`,
                        boxShadow: '0 4px 15px rgba(0,0,0,0.05)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-4px)'
                        e.currentTarget.style.boxShadow = '0 10px 25px rgba(0,0,0,0.1)'
                        const overlay = e.currentTarget.querySelector('.item-overlay') as HTMLElement
                        if (overlay) overlay.style.opacity = '1'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)'
                        e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.05)'
                        const overlay = e.currentTarget.querySelector('.item-overlay') as HTMLElement
                        if (overlay) overlay.style.opacity = '0'
                      }}
                    >
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={item.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size === 'large' ? 64 : 32, opacity: 0.3 }}>
                          {icon}
                        </div>
                      )}

                      {/* Hover Overlay with Actions */}
                      <div
                        className="item-overlay"
                        style={{
                          position: 'absolute',
                          bottom: 0,
                          left: 0,
                          right: 0,
                          top: 0,
                          background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.1) 100%)',
                          opacity: 0,
                          transition: 'opacity 0.2s ease',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'flex-end',
                          padding: 16
                        }}
                      >
                        <button
                          onClick={(e) => handleRegenerateItem(e, item, outfit.outfit || [])}
                          style={{
                            position: 'absolute',
                            top: 12,
                            right: 12,
                            background: 'rgba(255,255,255,0.2)',
                            backdropFilter: 'blur(4px)',
                            border: '1px solid rgba(255,255,255,0.3)',
                            borderRadius: '50%',
                            width: 36,
                            height: 36,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#fff',
                            cursor: 'pointer',
                            fontSize: 18
                          }}
                          title="Заменить вещь (Regenerate)"
                        >
                          🔄
                        </button>

                        <div style={{ transform: 'translateY(0)', transition: 'transform 0.3s' }}>
                          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                            {categoryName}
                          </div>
                          <div style={{ fontSize: size === 'small' ? 14 : 16, fontWeight: 600, color: '#fff' }}>
                            {item.name || categoryName}
                          </div>
                          {(item.color || item.features?.color) && (
                            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>
                              {item.color} • {item.style}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                }

                return (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
                    {/* Outerwear prominent if exists, otherwise expand mains */}
                    {outerwearItems.map((item, idx) => renderItemCard(item, 'large'))}

                    {/* Main Items */}
                    {mainItems.map((item, idx) => renderItemCard(item, outerwearItems.length === 0 ? 'large' : 'medium'))}

                    {/* Accessories Grid */}
                    {accessoryItems.length > 0 && (
                      <div style={{
                        gridColumn: 'span 2',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                        gap: 12,
                        padding: 16,
                        background: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.03)',
                        borderRadius: 16
                      }}>
                        <div style={{ gridColumn: '1/-1', fontSize: 14, fontWeight: 600, opacity: 0.7, marginBottom: 4, color: isDark ? '#fff' : '#000' }}>
                          Аксессуары
                        </div>
                        {accessoryItems.map((item, idx) => renderItemCard(item, 'small'))}
                      </div>
                    )}
                  </div>
                )
              })()}
            </div>

            {/* Sticky/Floating Footer Actions */}
            <div style={{
              padding: 24,
              borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`,
              background: isDark ? 'rgba(30,30,40,0.95)' : 'rgba(255,255,255,0.95)',
              display: 'flex',
              gap: 16,
              alignItems: 'center',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', gap: 12, flex: 1 }}>
                <Button
                  size="lg"
                  onClick={() => {
                    handleMarkAsWorn(selectedOutfit)
                    setSelectedOutfit(null)
                  }}
                  style={{
                    background: 'var(--color-accent)',
                    color: '#fff',
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    borderRadius: 12
                  }}
                >
                  <span style={{ fontSize: 18 }}>✅</span> Носил сегодня
                </Button>
                <Button
                  size="lg"
                  onClick={() => {
                    handleAddToFavorites(selectedOutfit)
                    setSelectedOutfit(null)
                  }}
                  style={{
                    background: 'transparent',
                    border: `2px solid ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)'}`,
                    color: isDark ? '#fff' : '#000',
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    borderRadius: 12
                  }}
                >
                  <span style={{ fontSize: 18 }}>⭐</span> В избранное
                </Button>
              </div>

              {/* Feedback Section (Compact) */}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => handleFeedback(selectedOutfit, 'like')}
                  disabled={feedbackLoading}
                  style={{
                    padding: '12px 16px',
                    borderRadius: 12,
                    border: 'none',
                    background: isDark ? 'rgba(16, 185, 129, 0.2)' : '#ecfdf5',
                    color: '#059669',
                    cursor: feedbackLoading ? 'wait' : 'pointer',
                    fontSize: 18,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                  title="Мне нравится этот образ"
                >
                  👍
                </button>
                <button
                  onClick={() => handleFeedback(selectedOutfit, 'dislike')}
                  disabled={feedbackLoading}
                  style={{
                    padding: '12px 16px',
                    borderRadius: 12,
                    border: 'none',
                    background: isDark ? 'rgba(239, 68, 68, 0.2)' : '#fef2f2',
                    color: '#dc2626',
                    cursor: feedbackLoading ? 'wait' : 'pointer',
                    fontSize: 18,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                  title="Мне не нравится этот образ"
                >
                  👎
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(s => ({ ...s, open: false }))} />
    </section>
  )
}

