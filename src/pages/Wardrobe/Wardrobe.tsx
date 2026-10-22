import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../../components/ui/Button'
import Grid from '../../components/ui/Grid'
import Card from '../../components/ui/Card'
import SectionHeader from '../../components/ui/SectionHeader'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { WARDROBE_ENDPOINTS, AI_ENDPOINTS, OUTFIT_ENDPOINTS, WARDROBE_ENDPOINTS as WARDROBE_API, apiRequest, API_URL } from '../../config/api'
import Snackbar from '../../components/ui/Snackbar'

// Вспомогательный компонент для отображения поля информации
function InfoField({ label, value, isDark }: { label: string, value: string, isDark: boolean }) {
  return (
    <div style={{
      padding: 12,
      borderRadius: 8,
      background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
      border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.2)'}`
    }}>
      <div style={{
        fontSize: 11,
        fontWeight: 600,
        color: isDark ? '#444559' : '#4E3B7B',
        opacity: 0.7,
        marginBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 0.5
      }}>
        {label}
      </div>
      <div style={{
        fontSize: 14,
        fontWeight: 600,
        color: isDark ? '#444559' : '#4E3B7B'
      }}>
        {value}
      </div>
    </div>
  )
}

// Компонент для редактируемого поля
function EditableField({
  label,
  value,
  isDark,
  onChange,
  type = 'text',
  options,
  placeholder = 'Не указано',
  fieldName
}: {
  label: string
  value: string | undefined
  isDark: boolean
  onChange: (value: string, fieldLabel: string) => void
  type?: 'text' | 'select'
  options?: { value: string, label: string }[]
  placeholder?: string
  fieldName?: string
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(typeof value === 'string' ? value : (value || ''))

  useEffect(() => {
    setEditValue(typeof value === 'string' ? value : (value || ''))
  }, [value])

  const handleSave = () => {
    onChange(editValue, label)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setEditValue(typeof value === 'string' ? value : (value || ''))
    setIsEditing(false)
  }

  // Функция для валидации ввода размера (только цифры, максимум 3)
  const validateSizeInput = (inputValue: string): string => {
    // Оставляем только цифры
    let filtered = inputValue.replace(/[^0-9]/g, '')

    // Ограничиваем максимум 3 цифрами
    if (filtered.length > 3) {
      filtered = filtered.slice(0, 3)
    }

    return filtered
  }

  // Функция для валидации ввода (блокирует цифры и английские буквы)
  const validateTextInput = (inputValue: string): string => {
    // Удаляем цифры
    let filtered = inputValue.replace(/[0-9]/g, '')

    // Удаляем английские буквы (a-z, A-Z)
    filtered = filtered.replace(/[a-zA-Z]/g, '')

    return filtered
  }

  // Для select отображаем label вместо value
  const getDisplayValue = () => {
    if (type === 'select' && options) {
      if (value && typeof value === 'string' && value.trim() !== '') {
        const option = options.find(opt => opt.value === value)
        return option?.label || placeholder
      }
      return placeholder
    }
    return value || placeholder
  }

  const displayValue = getDisplayValue()

  if (type === 'select' && options) {
    return (
      <div style={{
        padding: 12,
        borderRadius: 8,
        background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
        border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.2)'}`,
        cursor: 'pointer',
        position: 'relative'
      }}
        onClick={() => !isEditing && setIsEditing(true)}
      >
        <div style={{
          fontSize: 11,
          fontWeight: 600,
          color: isDark ? '#444559' : '#4E3B7B',
          opacity: 0.7,
          marginBottom: 4,
          textTransform: 'uppercase',
          letterSpacing: 0.5
        }}>
          {label}
        </div>
        {isEditing ? (
          <div>
            <select
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={handleSave}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave()
                if (e.key === 'Escape') handleCancel()
              }}
              autoFocus
              style={{
                width: '100%',
                padding: '6px 8px',
                fontSize: 14,
                fontWeight: 600,
                color: isDark ? '#444559' : '#4E3B7B',
                background: isDark ? 'rgba(255,255,255,0.9)' : '#fff',
                border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.3)'}`,
                borderRadius: 6,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="">{placeholder}</option>
              {options.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        ) : (
          <div style={{
            fontSize: 14,
            fontWeight: 600,
            color: isDark ? '#444559' : '#4E3B7B',
            minHeight: 20
          }}>
            {displayValue}
          </div>
        )}
      </div>
    )
  }

  return (
    <div style={{
      padding: 12,
      borderRadius: 8,
      background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
      border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.2)'}`,
      cursor: 'pointer',
      position: 'relative'
    }}
      onClick={() => !isEditing && setIsEditing(true)}
    >
      <div style={{
        fontSize: 11,
        fontWeight: 600,
        color: isDark ? '#444559' : '#4E3B7B',
        opacity: 0.7,
        marginBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 0.5
      }}>
        {label}
      </div>
      {isEditing ? (
        <input
          type="text"
          value={editValue}
          onChange={(e) => {
            // Для поля "Размер" используем специальную валидацию
            const validatedValue = fieldName === 'size'
              ? validateSizeInput(e.target.value)
              : validateTextInput(e.target.value)
            setEditValue(validatedValue)
          }}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave()
            if (e.key === 'Escape') handleCancel()

            if (fieldName === 'size') {
              // Для размера: разрешаем только цифры, максимум 3
              if (e.key.length === 1) {
                const char = e.key
                if (!/[0-9]/.test(char)) {
                  e.preventDefault()
                } else if (editValue.length >= 3 && e.key !== 'Backspace' && e.key !== 'Delete') {
                  e.preventDefault()
                }
              }
            } else {
              // Для остальных полей: блокируем цифры и английские буквы
              if (e.key.length === 1) {
                const char = e.key
                if (/[0-9a-zA-Z]/.test(char)) {
                  e.preventDefault()
                }
              }
            }
          }}
          autoFocus
          style={{
            width: '100%',
            padding: '6px 8px',
            fontSize: 14,
            fontWeight: 600,
            color: isDark ? '#444559' : '#4E3B7B',
            background: isDark ? 'rgba(255,255,255,0.9)' : '#fff',
            border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.3)'}`,
            borderRadius: 6,
            outline: 'none'
          }}
        />
      ) : (
        <div style={{
          fontSize: 14,
          fontWeight: 600,
          color: isDark ? '#444559' : '#4E3B7B',
          minHeight: 20
        }}>
          {displayValue}
        </div>
      )}
    </div>
  )
}

// Функции для преобразования значений
function getSeasonName(season: string): string {
  const seasonMap: Record<string, string> = {
    'summer': 'Лето',
    'winter': 'Зима',
    'demi': 'Демисезон',
    'spring': 'Весна',
    'autumn': 'Осень'
  }
  return seasonMap[season] || season
}

function getStyleName(style: string): string {
  const styleMap: Record<string, string> = {
    'casual': 'Повседневный',
    'business': 'Деловой',
    'sport': 'Спортивный',
    'formal': 'Формальный',
    'evening': 'Вечерний'
  }
  return styleMap[style] || style
}

interface Category {
  id: string
  name: string
  slug: string
  parent: string | null
}

interface WardrobeItem {
  id: string
  user_id: string
  category: string
  category_name: string
  name: string
  description?: string
  image?: string
  color?: string
  season?: string
  style?: string
  material?: string
  brand?: string
  size?: string
  is_favorite: boolean
  visibility: string
  tags?: any[]
  detailed_analysis?: string
  item_type?: 'clothing' | 'accessory'  // КРИТИЧНО: Тип предмета (одежда или аксессуар)
  created_at: string
}

export default function Wardrobe() {
  const { theme } = useTheme()
  const { user, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const isDark = theme === 'dark'
  const [items, setItems] = useState<WardrobeItem[]>([]) // Отфильтрованные элементы для отображения
  const [allItems, setAllItems] = useState<WardrobeItem[]>([]) // Все элементы для счетчиков
  const [categories, setCategories] = useState<Category[]>([])
  const [title, setTitle] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [selectedSeason, setSelectedSeason] = useState<string>('demi')
  const [file, setFile] = useState<File | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [isBulkMode, setIsBulkMode] = useState(true) // Всегда массовое добавление
  const [loading, setLoading] = useState(false)
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false)
  const [favoriteOutfits, setFavoriteOutfits] = useState<any[]>([])
  const [favoriteOutfitsLoading, setFavoriteOutfitsLoading] = useState(false)
  const [snackbar, setSnackbar] = useState<{ open: boolean, message: string, type: 'success' | 'error' }>({ open: false, message: '', type: 'success' })
  const [selectedItem, setSelectedItem] = useState<WardrobeItem | null>(null)
  const [detailedAnalysis, setDetailedAnalysis] = useState<string | null>(null)
  const [loadingAnalysis, setLoadingAnalysis] = useState(false)
  // Состояния для пагинации
  const [nextPage, setNextPage] = useState<string | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  // Состояние для вкладок (одежда/аксессуары)
  const [activeTab, setActiveTab] = useState<'clothing' | 'accessories'>('clothing')
  // Состояние для подтверждения изменений
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    fieldName: string
    fieldLabel: string
    oldValue: string
    newValue: string
    onConfirm: () => void
  }>({
    open: false,
    fieldName: '',
    fieldLabel: '',
    oldValue: '',
    newValue: '',
    onConfirm: () => { }
  })

  // Загрузка всех элементов для счетчиков (без фильтрации по типу)
  const loadAllItemsForCounters = async () => {
    if (!user?.id || !isAuthenticated) return

    try {
      // Загружаем все элементы без фильтрации по item_type
      const url = `${WARDROBE_ENDPOINTS.items}?user_id=${user.id}`
      const response = await apiRequest(url, {
        method: 'GET',
      })
      if (response.ok) {
        const data = await response.json()
        const allItemsList = data.results || []
        setAllItems(allItemsList)
      }
    } catch (error) {
      console.error('Error loading all items for counters:', error)
    }
  }

  // Загрузка категорий
  useEffect(() => {
    const loadCategories = async () => {
      try {
        console.log('Loading categories from:', WARDROBE_ENDPOINTS.categories)
        const response = await apiRequest(WARDROBE_ENDPOINTS.categories, {
          method: 'GET',
        })

        console.log('Categories response status:', response.status)

        if (response.ok) {
          const data = await response.json()
          console.log('Categories response data:', data)

          // Обрабатываем разные форматы ответа
          let categoriesList = []
          if (Array.isArray(data)) {
            // Если ответ - массив
            categoriesList = data
          } else if (data.results && Array.isArray(data.results)) {
            // Если ответ - объект с results
            categoriesList = data.results
          } else if (data.count !== undefined && data.results) {
            // Если ответ - пагинированный результат
            categoriesList = data.results
          }

          console.log('Parsed categories:', categoriesList)
          setCategories(categoriesList)

          if (categoriesList.length > 0 && !selectedCategory) {
            setSelectedCategory(categoriesList[0].id)
            console.log('Selected first category:', categoriesList[0].id)
          } else if (categoriesList.length === 0) {
            console.warn('⚠️ No categories found in response')
            setSnackbar({ open: true, message: 'Категории не найдены. Возможно, они не созданы в базе данных.', type: 'error' })
          }
        } else {
          const errorText = await response.text()
          console.error('Error loading categories:', response.status, errorText)
          setSnackbar({ open: true, message: `Ошибка загрузки категорий: ${response.status}`, type: 'error' })
        }
      } catch (error) {
        console.error('Error loading categories:', error)
        setSnackbar({ open: true, message: 'Ошибка сети при загрузке категорий', type: 'error' })
      }
    }
    loadCategories()
  }, [])


  // Загрузка вещей пользователя
  const loadItems = async (reset: boolean = true) => {
    if (!user?.id || !isAuthenticated) return

    try {
      if (reset) {
        setLoading(true)
        setItems([])
        setHasMore(true)
        setNextPage(null)
      } else {
        setLoadingMore(true)
      }

      // Фильтруем по типу предмета (одежда или аксессуар)
      const itemType = activeTab === 'accessories' ? 'accessory' : 'clothing'
      const url = reset
        ? `${WARDROBE_ENDPOINTS.items}?user_id=${user.id}&item_type=${itemType}`
        : (nextPage || `${WARDROBE_ENDPOINTS.items}?user_id=${user.id}&item_type=${itemType}`)

      const response = await apiRequest(url, {
        method: 'GET',
      })
      if (response.ok) {
        const data = await response.json()
        const newItems = data.results || []

        if (reset) {
          setItems(newItems)
        } else {
          // Фильтруем дубликаты: добавляем только те элементы, которых еще нет в списке
          setItems(prev => {
            const existingIds = new Set(prev.map((item: WardrobeItem) => item.id))
            const uniqueNewItems = newItems.filter((item: WardrobeItem) => !existingIds.has(item.id))
            return [...prev, ...uniqueNewItems]
          })
        }

        // Обновляем информацию о следующей странице
        if (data.next) {
          setNextPage(data.next)
          setHasMore(true)
        } else {
          setNextPage(null)
          setHasMore(false)
        }

        // Если открыто модальное окно, обновляем данные выбранной вещи
        if (selectedItem) {
          const allItems = reset ? newItems : [...items, ...newItems]
          const updatedItem = allItems.find((item: WardrobeItem) => item.id === selectedItem.id)
          if (updatedItem && (
            updatedItem.detailed_analysis !== selectedItem.detailed_analysis ||
            updatedItem.category_name !== selectedItem.category_name ||
            updatedItem.category !== selectedItem.category
          )) {
            setSelectedItem(updatedItem)
          }
        }
      }
    } catch (error) {
      console.error('Error loading items:', error)
      setSnackbar({ open: true, message: 'Ошибка загрузки вещей', type: 'error' })
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  // Загрузка следующей страницы
  const loadMoreItems = async () => {
    if (loadingMore || !hasMore || !nextPage) return
    await loadItems(false)
  }

  useEffect(() => {
    loadItems(true)
  }, [user?.id, isAuthenticated, activeTab])

  // Загружаем все элементы для счетчиков при изменении пользователя или после добавления элементов
  useEffect(() => {
    if (user?.id && isAuthenticated) {
      loadAllItemsForCounters()
    }
  }, [user?.id, isAuthenticated])

  // Бесконечная прокрутка с Intersection Observer
  useEffect(() => {
    if (!hasMore || loadingMore || loading || !nextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0]
        if (firstEntry.isIntersecting && hasMore && !loadingMore && nextPage) {
          loadMoreItems()
        }
      },
      {
        root: null,
        rootMargin: '200px', // Начинаем загрузку за 200px до конца
        threshold: 0.1
      }
    )

    const triggerElement = document.getElementById('load-more-trigger')
    if (triggerElement) {
      observer.observe(triggerElement)
    }

    return () => {
      if (triggerElement) {
        observer.unobserve(triggerElement)
      }
    }
  }, [hasMore, loadingMore, loading, nextPage, items.length])

  const addBulkItems = async () => {
    if (!files.length || !user?.id) {
      setSnackbar({ open: true, message: 'Выберите изображения', type: 'error' })
      return
    }

    if (files.length > 10) {
      setSnackbar({ open: true, message: 'Максимум 10 изображений', type: 'error' })
      return
    }

    try {
      setLoading(true)

      // Создаем FormData для массовой отправки
      const formData = new FormData()
      formData.append('user_id', user.id)
      // Определяем тип предмета на основе активной вкладки
      const itemType = activeTab === 'accessories' ? 'accessory' : 'clothing'
      formData.append('item_type', itemType)

      // КРИТИЧНО: Логируем для отладки
      console.log(`[Wardrobe] addBulkItems: activeTab=${activeTab}, itemType=${itemType}, files.length=${files.length}`)

      // Добавляем все файлы
      files.forEach((file, index) => {
        formData.append(`image_${index}`, file)
      })

      // Проверяем, что item_type действительно в FormData
      const formDataItemType = formData.get('item_type')
      console.log(`[Wardrobe] FormData item_type: ${formDataItemType} (type: ${typeof formDataItemType})`)

      const response = await apiRequest(WARDROBE_ENDPOINTS.bulkCreate, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const result = await response.json()
        const newItems = result.items || []
        setFiles([])

        // Фильтруем новые элементы по активной вкладке перед добавлением
        const filteredNewItems = newItems.filter((item: any) => {
          console.log(`[Wardrobe] Filtering item ${item.id}:`, {
            item_type: item.item_type,
            item_type_type: typeof item.item_type,
            activeTab,
            name: item.name,
            category_name: item.category_name
          })

          // ПРИОРИТЕТ: Используем item_type из БД
          // Проверяем, что item_type не undefined, не null и не пустая строка
          if (item.item_type !== undefined && item.item_type !== null && item.item_type !== '') {
            const matches = activeTab === 'accessories'
              ? item.item_type === 'accessory'
              : item.item_type === 'clothing'
            console.log(`[Wardrobe] Item ${item.id} matches by item_type: ${matches}`)
            return matches
          }

          // Обратная совместимость: если item_type нет, фильтруем по категории
          console.log(`[Wardrobe] Item ${item.id} has no item_type, using category fallback`)
          const categoryName = (item.category_name || '').toLowerCase()
          if (activeTab === 'accessories') {
            const matches = categoryName.includes('аксессуар') ||
              categoryName.includes('сумка') ||
              categoryName.includes('рюкзак') ||
              categoryName.includes('шапка') ||
              categoryName.includes('шарф') ||
              categoryName.includes('очки') ||
              categoryName.includes('ремень') ||
              categoryName.includes('часы')
            console.log(`[Wardrobe] Item ${item.id} matches by category (accessories): ${matches}`)
            return matches
          } else {
            const matches = !categoryName.includes('аксессуар') &&
              !categoryName.includes('сумка') &&
              !categoryName.includes('рюкзак') &&
              !categoryName.includes('шапка') &&
              !categoryName.includes('шарф') &&
              !categoryName.includes('очки') &&
              !categoryName.includes('ремень') &&
              !categoryName.includes('часы')
            console.log(`[Wardrobe] Item ${item.id} matches by category (clothing): ${matches}`)
            return matches
          }
        })

        console.log(`[Wardrobe] Added ${newItems.length} items, filtered to ${filteredNewItems.length} items for activeTab=${activeTab}`)
        console.log(`[Wardrobe] All new items:`, newItems.map((item: any) => ({ id: item.id, item_type: item.item_type, name: item.name, category_name: item.category_name })))
        console.log(`[Wardrobe] Filtered items:`, filteredNewItems.map((item: any) => ({ id: item.id, item_type: item.item_type, name: item.name })))

        // Добавляем только отфильтрованные элементы
        // ВАЖНО: Добавляем в начало списка, чтобы новые элементы были видны сразу
        setItems(prev => {
          // Фильтруем существующие элементы, чтобы убрать дубликаты
          const existingIds = new Set(filteredNewItems.map((item: any) => item.id))
          const uniquePrev = prev.filter((item: any) => !existingIds.has(item.id))
          return [...filteredNewItems, ...uniquePrev]
        })

        const itemTypeText = activeTab === 'accessories' ? 'аксессуаров' : 'вещей'
        setSnackbar({ open: true, message: `Добавлено ${result.created} ${itemTypeText}. Анализ выполняется в фоне.`, type: 'success' })

        // Обновляем счетчики сразу после добавления
        loadAllItemsForCounters()

        // Обновляем список через 20 секунд для получения результатов анализа
        // При массовом добавлении анализ может занимать больше времени
        setTimeout(() => {
          loadItems(true)
          loadAllItemsForCounters()
        }, 20000)

        // Дополнительное обновление через 40 секунд на случай, если анализ еще не завершился
        setTimeout(() => {
          loadItems(true)
          loadAllItemsForCounters()
        }, 40000)
      } else {
        const data = await response.json()
        setSnackbar({ open: true, message: data.error || 'Ошибка массового добавления', type: 'error' })
      }
    } catch (error: any) {
      console.error('Error adding bulk items:', error)
      setSnackbar({ open: true, message: error.message || 'Ошибка сети', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const addItem: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault()
    await addBulkItems()
  }

  const removeItem = async (id: string) => {
    try {
      setLoading(true)
      const url = user?.id ? `${WARDROBE_ENDPOINTS.itemDetail(id)}?user_id=${user.id}` : WARDROBE_ENDPOINTS.itemDetail(id);
      const response = await apiRequest(url, {
        method: 'DELETE',
      })

      if (response.ok || response.status === 204) {
        setItems(prev => prev.filter(i => i.id !== id))
        setSnackbar({ open: true, message: 'Вещь удалена', type: 'success' })
      } else {
        setSnackbar({ open: true, message: 'Ошибка удаления', type: 'error' })
      }
    } catch (error) {
      console.error('Error removing item:', error)
      setSnackbar({ open: true, message: 'Ошибка сети', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // Функция для получения отображаемого значения поля
  const getFieldDisplayValue = (fieldName: string, value: any): string => {
    // Проверяем, что value не null/undefined
    if (value === null || value === undefined) return ''

    switch (fieldName) {
      case 'season':
        return value ? getSeasonName(String(value)) : ''
      case 'style':
        return value ? getStyleName(String(value)) : ''
      case 'category':
        if (value) {
          const category = categories.find(cat => cat.id === String(value))
          return category ? category.name : (selectedItem?.category_name || '')
        }
        return ''
      default:
        return typeof value === 'string' ? value : String(value || '')
    }
  }

  // Функция для обновления детального анализа при изменении полей
  const updateDetailedAnalysis = (analysis: string, fieldName: string, newValue: string | null): string => {
    if (!analysis) return analysis

    // Маппинг полей на ключи в детальном анализе (без звездочек)
    const fieldMapping: Record<string, { patterns: RegExp[], label: string }> = {
      'color': {
        patterns: [
          /\*\*ЦВЕТ:\*\*\s*[^\n]*/i,
          /\*\*ЦВЕТ\*\*:\s*[^\n]*/i,
          /\*\*ЦВЕТ :\*\*\s*[^\n]*/i,
          /ЦВЕТ:\s*[^\n]*/i
        ],
        label: 'ЦВЕТ:'
      },
      'season': {
        patterns: [
          /\*\*ДЛЯ КАКОЙ ПОГОДЫ:\*\*\s*[^\n]*/i,
          /\*\*ДЛЯ КАКОЙ ПОГОДЫ\*\*:\s*[^\n]*/i,
          /ДЛЯ КАКОЙ ПОГОДЫ:\s*[^\n]*/i
        ],
        label: 'ДЛЯ КАКОЙ ПОГОДЫ:'
      },
      'style': {
        patterns: [
          /\*\*СТИЛЬ\/ФАСОН:\*\*\s*[^\n]*/i,
          /\*\*СТИЛЬ\/ФАСОН\*\*:\s*[^\n]*/i,
          /СТИЛЬ\/ФАСОН:\s*[^\n]*/i
        ],
        label: 'СТИЛЬ/ФАСОН:'
      },
      'material': {
        patterns: [
          /\*\*МАТЕРИАЛ:\*\*\s*[^\n]*/i,
          /\*\*МАТЕРИАЛ\*\*:\s*[^\n]*/i,
          /МАТЕРИАЛ:\s*[^\n]*/i
        ],
        label: 'МАТЕРИАЛ:'
      },
      'brand': {
        patterns: [
          /\*\*БРЕНД:\*\*\s*[^\n]*/i,
          /\*\*БРЕНД\*\*:\s*[^\n]*/i,
          /БРЕНД:\s*[^\n]*/i
        ],
        label: 'БРЕНД:'
      }
    }

    const mapping = fieldMapping[fieldName]
    if (!mapping) return analysis

    // Преобразуем значение для отображения
    let displayValue = newValue || ''
    if (fieldName === 'season' && newValue) {
      // Преобразуем сезон: summer -> лето, winter -> зима, demi -> демисезон
      const seasonMap: Record<string, string> = {
        'summer': 'лето',
        'winter': 'зима',
        'demi': 'демисезон',
        'весна': 'весна',
        'осень': 'осень'
      }
      displayValue = seasonMap[newValue.toLowerCase()] || newValue
    } else if (fieldName === 'style' && newValue) {
      // Преобразуем стиль: casual -> casual (оставляем как есть, так как в анализе используется английский)
      displayValue = newValue
    }

    let updatedAnalysis = analysis
    let found = false

    // Пробуем найти и заменить строку каждым паттерном
    for (const pattern of mapping.patterns) {
      if (pattern.test(updatedAnalysis)) {
        found = true
        updatedAnalysis = updatedAnalysis.replace(pattern, (match) => {
          if (displayValue) {
            return `${mapping.label} ${displayValue}`
          } else {
            // Если значение пустое, удаляем строку (включая перенос строки если есть)
            return ''
          }
        })
        break
      }
    }

    // Если строка не найдена и значение не пустое, добавляем её в конец
    if (!found && displayValue) {
      // Находим последнюю строку с **ОСОБЕННОСТИ:** или добавляем в конец
      const featuresPattern = /\*\*ОСОБЕННОСТИ:\*\*/i
      if (featuresPattern.test(updatedAnalysis)) {
        // Вставляем перед ОСОБЕННОСТИ
        updatedAnalysis = updatedAnalysis.replace(featuresPattern, (match) => {
          return `${mapping.label} ${displayValue}\n${match}`
        })
      } else {
        // Добавляем в конец
        updatedAnalysis = updatedAnalysis.trim() + `\n${mapping.label} ${displayValue}`
      }
    }

    // Убираем лишние пустые строки
    updatedAnalysis = updatedAnalysis.replace(/\n\n+/g, '\n\n').trim()

    return updatedAnalysis
  }

  // Функция для обновления поля вещи с подтверждением
  const updateItemField = async (fieldName: string, value: string, fieldLabel: string) => {
    if (!selectedItem?.id) return

    // Получаем старое значение для отображения
    const oldValue = getFieldDisplayValue(fieldName, (selectedItem as any)[fieldName]) || 'Не указано'
    const newValue = getFieldDisplayValue(fieldName, value) || 'Не указано'

    // Если значение не изменилось, не показываем подтверждение
    if (oldValue === newValue) {
      return
    }

    // Показываем диалог подтверждения
    setConfirmDialog({
      open: true,
      fieldName,
      fieldLabel,
      oldValue,
      newValue,
      onConfirm: async () => {
        setConfirmDialog(prev => ({ ...prev, open: false }))

        try {
          // Преобразуем значение с проверкой типа
          let processedValue: string | null = null
          if (value && typeof value === 'string') {
            processedValue = value.trim() || null
            // Если поле пустое после trim, отправляем null
            if (processedValue === '') {
              processedValue = null
            }
          } else if (value !== null && value !== undefined) {
            // Если value не строка, но и не null/undefined, преобразуем в строку
            processedValue = String(value).trim() || null
          }

          const url = user?.id ? `${WARDROBE_ENDPOINTS.itemDetail(selectedItem.id)}?user_id=${user.id}` : WARDROBE_ENDPOINTS.itemDetail(selectedItem.id)
          const response = await apiRequest(url, {
            method: 'PATCH',
            body: JSON.stringify({ [fieldName]: processedValue })
          })

          if (response.ok) {
            const updatedItem = await response.json()

            // Обновляем детальный анализ, если он есть
            if (selectedItem.detailed_analysis && ['color', 'season', 'style', 'material', 'brand'].includes(fieldName)) {
              const updatedAnalysis = updateDetailedAnalysis(
                selectedItem.detailed_analysis,
                fieldName,
                processedValue
              )

              // Сохраняем обновленный детальный анализ
              if (updatedAnalysis !== selectedItem.detailed_analysis) {
                try {
                  const analysisUrl = user?.id ? `${WARDROBE_ENDPOINTS.itemDetail(selectedItem.id)}?user_id=${user.id}` : WARDROBE_ENDPOINTS.itemDetail(selectedItem.id)
                  const analysisResponse = await apiRequest(analysisUrl, {
                    method: 'PATCH',
                    body: JSON.stringify({ detailed_analysis: updatedAnalysis })
                  })

                  if (analysisResponse.ok) {
                    const analysisUpdatedItem = await analysisResponse.json()
                    updatedItem.detailed_analysis = analysisUpdatedItem.detailed_analysis
                    // Обновляем detailedAnalysis в состоянии для немедленного отображения
                    setDetailedAnalysis(analysisUpdatedItem.detailed_analysis)
                  }
                } catch (analysisError) {
                  console.error('Error updating detailed analysis:', analysisError)
                  // Не показываем ошибку пользователю, так как основное поле уже сохранено
                }
              } else {
                // Если анализ не изменился, все равно обновляем состояние из ответа
                if (updatedItem.detailed_analysis) {
                  setDetailedAnalysis(updatedItem.detailed_analysis)
                }
              }
            } else if (updatedItem.detailed_analysis) {
              // Обновляем состояние даже если не обновляли анализ
              setDetailedAnalysis(updatedItem.detailed_analysis)
            }

            // Если обновили категорию, нужно также обновить category_name
            if (fieldName === 'category') {
              console.log('📝 Category update:', {
                processedValue,
                updatedItemCategory: updatedItem.category,
                updatedItemCategoryName: updatedItem.category_name
              })

              // Используем category из ответа бэкенда (может быть ID или null)
              const categoryId = updatedItem.category || processedValue
              if (categoryId) {
                const category = categories.find(cat => cat.id === categoryId)
                if (category) {
                  updatedItem.category_name = category.name
                  console.log('✅ Category name set to:', category.name)
                } else {
                  console.warn('⚠️ Category not found in list:', categoryId)
                }
              } else {
                updatedItem.category_name = null
                console.log('🔄 Category cleared')
              }
            }

            // Обновляем selectedItem и items
            setSelectedItem(updatedItem)
            setItems(prevItems =>
              prevItems.map(item =>
                item.id === selectedItem.id ? updatedItem : item
              )
            )
            setAllItems(prevItems =>
              prevItems.map(item =>
                item.id === selectedItem.id ? updatedItem : item
              )
            )
            setSnackbar({ open: true, message: 'Изменения сохранены', type: 'success' })
          } else {
            const errorData = await response.json().catch(() => ({}))
            setSnackbar({ open: true, message: errorData.error || 'Ошибка сохранения', type: 'error' })
          }
        } catch (error) {
          console.error('Error updating item field:', error)
          setSnackbar({ open: true, message: 'Ошибка сети', type: 'error' })
        }
      }
    })
  }

  const onFiles = (fileList: FileList | null) => {
    if (fileList) {
      const imageFiles = Array.from(fileList).filter(f => f.type.startsWith('image/'))
      if (imageFiles.length > 10) {
        setSnackbar({ open: true, message: 'Максимум 10 изображений', type: 'error' })
        setFiles(imageFiles.slice(0, 10))
      } else {
        setFiles(imageFiles)
      }
    }
  }

  const onDrop: React.DragEventHandler<HTMLDivElement> = (ev) => {
    ev.preventDefault()
    const fileList = ev.dataTransfer.files
    if (fileList && fileList.length > 0) {
      onFiles(fileList)
    }
  }

  // Загрузка избранных образов из API
  const loadFavoriteOutfits = async () => {
    if (!user?.id || !isAuthenticated) {
      setFavoriteOutfits([])
      return
    }

    try {
      setFavoriteOutfitsLoading(true)
      // Передаем user_id в query params для OAuth пользователей
      const favoritesUrl = `${OUTFIT_ENDPOINTS.outfitFavorites}${user?.id ? `?user_id=${user.id}` : ''}`
      const response = await apiRequest(favoritesUrl, {
        method: 'GET',
      })

      if (response.ok) {
        const data = await response.json()
        // Преобразуем данные из API в формат для отображения
        const outfitsList = data.results || (Array.isArray(data) ? data : [])

        // Загружаем все вещи пользователя для получения полных данных
        const wardrobeItemsMap = new Map<string, any>()
        try {
          const wardrobeResponse = await apiRequest(`${WARDROBE_API.items}?user_id=${user.id}`, {
            method: 'GET',
          })
          if (wardrobeResponse.ok) {
            const wardrobeData = await wardrobeResponse.json()
            const allWardrobeItems: any[] = []
            let nextUrl: string | null = `${WARDROBE_API.items}?user_id=${user.id}`

            // Загружаем все страницы вещей
            while (nextUrl) {
              const pageResponse = await apiRequest(nextUrl, { method: 'GET' })
              if (pageResponse.ok) {
                const pageData = await pageResponse.json()
                allWardrobeItems.push(...(pageData.results || []))
                nextUrl = pageData.next || null
              } else {
                break
              }
            }

            // Создаем карту для быстрого поиска
            allWardrobeItems.forEach(item => {
              wardrobeItemsMap.set(item.id, item)
            })
          }
        } catch (wardrobeError) {
          console.error('Error loading wardrobe items for outfits:', wardrobeError)
        }

        const formattedOutfits = outfitsList.map((outfit: any) => {
          // Формируем URL изображения
          let imageUrl = undefined
          if (outfit.image) {
            imageUrl = outfit.image.startsWith('http')
              ? outfit.image
              : (outfit.image.startsWith('/')
                ? `${API_URL}${outfit.image}`
                : `${API_URL}/media/${outfit.image}`)
          }

          // Преобразуем items - загружаем полные данные о вещах из wardrobe service
          const items = (outfit.items || []).map((outfitItem: any) => {
            const wardrobeItem = wardrobeItemsMap.get(outfitItem.wardrobe_item_id)
            if (wardrobeItem) {
              return {
                id: wardrobeItem.id,
                item_id: outfitItem.wardrobe_item_id,
                name: wardrobeItem.name,
                image: wardrobeItem.image ? (wardrobeItem.image.startsWith('http')
                  ? wardrobeItem.image
                  : (wardrobeItem.image.startsWith('/')
                    ? `${API_URL}${wardrobeItem.image}`
                    : `${API_URL}/media/${wardrobeItem.image}`)) : undefined,
                color: wardrobeItem.color,
                style: wardrobeItem.style,
                category_name: wardrobeItem.category_name,
              }
            }
            // Если вещь не найдена, возвращаем базовую информацию
            return {
              id: outfitItem.id,
              item_id: outfitItem.wardrobe_item_id,
              name: 'Вещь',
              image: undefined,
            }
          })

          return {
            id: outfit.id,
            name: outfit.name,
            description: outfit.description || '',
            image: imageUrl,
            occasion: outfit.occasion,
            style: outfit.style,
            outfit: items, // Массив вещей образа с полными данными
            createdAt: new Date(outfit.created_at),
            compatibility_analysis: outfit.compatibility_analysis,
            confidence: outfit.confidence,
          }
        })
        setFavoriteOutfits(formattedOutfits)
      } else {
        console.error('Failed to load favorite outfits:', response.status)
        setFavoriteOutfits([])
      }
    } catch (error) {
      console.error('Error loading favorite outfits:', error)
      setFavoriteOutfits([])
    } finally {
      setFavoriteOutfitsLoading(false)
    }
  }

  // Загрузка избранных образов при открытии модального окна
  // ВАЖНО: Этот useEffect должен быть ПЕРЕД условным возвратом, чтобы соблюдать правила хуков
  useEffect(() => {
    if (isFavoritesModalOpen && isAuthenticated && user?.id) {
      loadFavoriteOutfits()
    } else if (isFavoritesModalOpen && !isAuthenticated) {
      setFavoriteOutfits([])
    }
  }, [isFavoritesModalOpen, isAuthenticated, user?.id])

  // Загрузка детального анализа из БД при открытии модального окна и периодическое обновление
  useEffect(() => {
    if (selectedItem) {
      // Всегда загружаем актуальные данные вещи при открытии модального окна
      setDetailedAnalysis(null)
      setLoadingAnalysis(true)

      let isMounted = true
      const currentItemId = selectedItem.id

      const loadItemDetails = async () => {
        // Проверяем, что модальное окно еще открыто
        if (!isMounted) {
          return
        }

        try {
          const url = user?.id ? `${WARDROBE_ENDPOINTS.itemDetail(currentItemId)}?user_id=${user.id}` : WARDROBE_ENDPOINTS.itemDetail(currentItemId)
          const response = await apiRequest(url, {
            method: 'GET',
          })

          // Проверяем, что модальное окно еще открыто после запроса
          if (!isMounted) {
            return
          }

          if (response.status === 404) {
            // Вещь не найдена
            setDetailedAnalysis(null)
            setLoadingAnalysis(false)
            return
          }

          if (response.ok) {
            const itemData = await response.json()

            // Проверяем, что модальное окно еще открыто перед обновлением состояния
            if (!isMounted) {
              return
            }

            // Обновляем selectedItem с актуальными данными только если ID совпадает
            // Это предотвращает бесконечный цикл
            if (selectedItem && selectedItem.id === currentItemId) {
              setSelectedItem(itemData)

              // Также обновляем элемент в общем списке, чтобы синхронизировать категорию
              setItems(prevItems =>
                prevItems.map(item =>
                  item.id === currentItemId ? itemData : item
                )
              )

              if (itemData.detailed_analysis) {
                // Проверяем, является ли это ошибкой
                const analysis = itemData.detailed_analysis
                // Более точная проверка - ищем ошибки только в начале строки или в конкретных паттернах
                const isError = analysis.trim().startsWith('❌') ||
                  analysis.includes('Превышен лимит') ||
                  analysis.includes('❌ Превышен лимит') ||
                  (analysis.includes('Ошибка') && analysis.length < 200) || // Короткие сообщения об ошибках
                  (analysis.includes('Error') && analysis.length < 200) ||
                  analysis.toLowerCase().includes('request limit exceeded') ||
                  analysis.toLowerCase().includes('rate limit')

                console.log('🔍 Initial analysis check:', {
                  hasAnalysis: !!analysis,
                  length: analysis.length,
                  isError,
                  preview: analysis.substring(0, 100)
                })

                // Если это ошибка, не сохраняем её, чтобы показать "Детальный анализ недоступен"
                if (isError) {
                  console.log('⚠️ Filtered out error analysis:', analysis.substring(0, 200))
                  setDetailedAnalysis(null)
                } else {
                  setDetailedAnalysis(analysis)
                }
              } else {
                setDetailedAnalysis(null)
              }
              setLoadingAnalysis(false)
            }
          } else {
            // Другие ошибки - останавливаем загрузку
            setDetailedAnalysis(null)
            setLoadingAnalysis(false)
          }
        } catch (error) {
          // Игнорируем ошибки, если модальное окно закрыто
          if (isMounted) {
            console.error('Error loading item details:', error)
            setDetailedAnalysis(null)
            setLoadingAnalysis(false)
          }
        }
      }

      // Запускаем загрузку сразу при открытии
      loadItemDetails()

      // Если анализа еще нет, периодически обновляем данные (каждые 3 секунды, максимум 10 раз)
      let updateCount = 0
      const maxUpdates = 10
      const updateInterval = setInterval(() => {
        if (!isMounted || updateCount >= maxUpdates) {
          clearInterval(updateInterval)
          return
        }

        // Обновляем только если анализа еще нет или категория не указана
        const needsUpdate = !detailedAnalysis || !selectedItem?.category_name || selectedItem?.category_name === 'Не указана'
        if (needsUpdate) {
          updateCount++
          loadItemDetails()
        } else {
          // Если анализ есть и категория указана, прекращаем обновления
          clearInterval(updateInterval)
        }
      }, 30000) // Обновляем каждые 30 секунд

      return () => {
        isMounted = false
        clearInterval(updateInterval)
      }
    } else {
      setDetailedAnalysis(null)
      setLoadingAnalysis(false)
    }
  }, [selectedItem?.id]) // Зависимость только от ID, а не от всего объекта

  // Если пользователь не авторизован, редиректим на страницу входа
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true })
    }
  }, [isAuthenticated, isLoading, navigate])

  // Показываем пустой контент во время проверки авторизации или редиректа
  if (isLoading || !isAuthenticated) {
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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <SectionHeader title="Мой гардероб" subtitle="Добавляйте вещи в свой гардероб и управляйте ими." />
        <Button
          variant="ghost"
          onClick={() => setIsFavoritesModalOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: isDark ? 'rgba(93,93,114,0.2)' : 'transparent',
            border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
            color: isDark ? '#FFFFFF' : 'var(--color-text)',
            fontWeight: 700,
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            if (isDark) {
              e.currentTarget.style.background = 'rgba(93,93,114,0.3)'
            }
          }}
          onMouseLeave={(e) => {
            if (isDark) {
              e.currentTarget.style.background = 'rgba(93,93,114,0.2)'
            }
          }}
        >
          <span>⭐</span>
          Избранные образы
        </Button>
      </div>

      <Card
        style={isDark
          ? {
            background: 'linear-gradient(180deg, rgba(121,69,255,0.24) 0%, rgba(58,65,82,0.98) 100%)',
          }
          : undefined}
      >
        <div style={{ padding: '12px 16px 0', marginBottom: 16 }}>
          <h2 style={{
            margin: 0,
            fontSize: '1.5rem',
            fontWeight: 700,
            color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
          }}>
            Добавить элемент гардероба
          </h2>
        </div>
        <form onSubmit={addItem} style={{ padding: '0 16px 12px' }}>

          {/* Вторая строка: Фото и кнопка */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'end' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontSize: 12, fontWeight: 600 }}>
                Фото ({files.length}/10)
              </label>
              <div
                onClick={() => {
                  const input = document.createElement('input')
                  input.type = 'file'
                  input.accept = 'image/*'
                  input.multiple = true
                  input.onchange = (e) => {
                    onFiles((e.target as HTMLInputElement).files)
                  }
                  input.click()
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.currentTarget.style.borderColor = isDark ? 'rgba(255,255,255,0.3)' : '#4E3B7B'
                  e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(78,59,123,0.05)'
                }}
                onDragLeave={(e) => {
                  e.currentTarget.style.borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(78,59,123,0.25)'
                  e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.05)' : 'transparent'
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  e.currentTarget.style.borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(78,59,123,0.25)'
                  e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.05)' : 'transparent'
                  onDrop(e)
                }}
                style={{
                  padding: '16px 12px',
                  borderRadius: 8,
                  border: `2px dashed ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(78,59,123,0.25)'}`,
                  background: isDark ? 'rgba(255,255,255,0.05)' : 'transparent',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  minHeight: '70px',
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
                    <div style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontSize: 12, fontWeight: 500 }}>
                      Выбрано {files.length} {files.length === 1 ? 'файл' : files.length < 5 ? 'файла' : 'файлов'}
                    </div>
                    <div style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontSize: 11, opacity: 0.7, marginTop: 4, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {files.slice(0, 3).map(f => f.name).join(', ')}{files.length > 3 ? '...' : ''}
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: 24, opacity: 0.5 }}>📷</div>
                    <div style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontSize: 12, opacity: 0.7 }}>
                      Выберите до 10 изображений
                    </div>
                  </>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                multiple={true}
                onChange={(e) => {
                  onFiles(e.target.files)
                }}
                style={{ display: 'none' }}
                id="file-input-wardrobe"
              />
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
      </Card>

      {loading && items.length === 0 ? (
        <div className="tile" style={{ opacity: .8, marginTop: 12, padding: 20, borderRadius: 16, color: 'var(--color-text)', background: isDark ? 'var(--color-tile)' : 'var(--color-tile)', textAlign: 'center' }}>Загрузка...</div>
      ) : (
        <>
          {/* Вкладки для переключения между одеждой и аксессуарами */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 12,
            marginTop: 16,
            marginBottom: 16,
            borderBottom: `2px solid ${isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.2)'}`,
            paddingBottom: 8
          }}>
            <button
              onClick={() => {
                console.log('[Wardrobe] Switching to clothing tab, current activeTab:', activeTab)
                setActiveTab('clothing')
                console.log('[Wardrobe] activeTab set to:', 'clothing')
              }}
              style={{
                padding: '10px 20px',
                fontSize: 16,
                fontWeight: 600,
                border: 'none',
                background: 'transparent',
                color: activeTab === 'clothing'
                  ? (isDark ? '#C8B3FD' : '#4E3B7B')
                  : (isDark ? 'rgba(200,179,253,0.5)' : 'rgba(78,59,123,0.5)'),
                borderBottom: activeTab === 'clothing'
                  ? `2px solid ${isDark ? '#C8B3FD' : '#4E3B7B'}`
                  : '2px solid transparent',
                cursor: 'pointer',
                transition: 'all 0.2s',
                marginBottom: '-10px'
              }}
            >
              👕 Одежда ({allItems.filter((item: any) => {
                // Используем item_type из БД, если доступен
                if (item.item_type) {
                  return item.item_type === 'clothing'
                }
                // Обратная совместимость: фильтруем по категории
                const categoryName = (item.category_name || '').toLowerCase()
                return !categoryName.includes('аксессуар') &&
                  !categoryName.includes('сумка') &&
                  !categoryName.includes('рюкзак') &&
                  !categoryName.includes('шапка') &&
                  !categoryName.includes('шарф') &&
                  !categoryName.includes('очки') &&
                  !categoryName.includes('ремень') &&
                  !categoryName.includes('часы')
              }).length})
            </button>
            <button
              onClick={() => {
                console.log('[Wardrobe] Switching to accessories tab, current activeTab:', activeTab)
                setActiveTab('accessories')
                console.log('[Wardrobe] activeTab set to:', 'accessories')
              }}
              style={{
                padding: '10px 20px',
                fontSize: 16,
                fontWeight: 600,
                border: 'none',
                background: 'transparent',
                color: activeTab === 'accessories'
                  ? (isDark ? '#C8B3FD' : '#4E3B7B')
                  : (isDark ? 'rgba(200,179,253,0.5)' : 'rgba(78,59,123,0.5)'),
                borderBottom: activeTab === 'accessories'
                  ? `2px solid ${isDark ? '#C8B3FD' : '#4E3B7B'}`
                  : '2px solid transparent',
                cursor: 'pointer',
                transition: 'all 0.2s',
                marginBottom: '-10px'
              }}
            >
              👜 Аксессуары ({allItems.filter((item: any) => {
                // Используем item_type из БД, если доступен
                if (item.item_type) {
                  return item.item_type === 'accessory'
                }
                // Обратная совместимость: фильтруем по категории
                const categoryName = (item.category_name || '').toLowerCase()
                return categoryName.includes('аксессуар') ||
                  categoryName.includes('сумка') ||
                  categoryName.includes('рюкзак') ||
                  categoryName.includes('шапка') ||
                  categoryName.includes('шарф') ||
                  categoryName.includes('очки') ||
                  categoryName.includes('ремень') ||
                  categoryName.includes('часы')
              }).length})
            </button>
          </div>

          {/* Фильтруем элементы по выбранной вкладке (используем item_type из БД) */}
          {(() => {
            const filteredItems = items.filter((item: any) => {
              // Используем item_type из БД, если доступен, иначе фильтруем по категории (для обратной совместимости)
              if (item.item_type) {
                return activeTab === 'accessories'
                  ? item.item_type === 'accessory'
                  : item.item_type === 'clothing'
              }
              // Обратная совместимость: если item_type нет, фильтруем по категории
              const categoryName = (item.category_name || '').toLowerCase()
              if (activeTab === 'accessories') {
                // Показываем только аксессуары
                return categoryName.includes('аксессуар') ||
                  categoryName.includes('сумка') ||
                  categoryName.includes('рюкзак') ||
                  categoryName.includes('шапка') ||
                  categoryName.includes('шарф') ||
                  categoryName.includes('очки') ||
                  categoryName.includes('ремень') ||
                  categoryName.includes('часы')
              } else {
                // Показываем все кроме аксессуаров
                return !categoryName.includes('аксессуар') &&
                  !categoryName.includes('сумка') &&
                  !categoryName.includes('рюкзак') &&
                  !categoryName.includes('шапка') &&
                  !categoryName.includes('шарф') &&
                  !categoryName.includes('очки') &&
                  !categoryName.includes('ремень') &&
                  !categoryName.includes('часы')
              }
            })

            if (filteredItems.length === 0) {
              return (
                <div className="tile" style={{
                  opacity: 0.8,
                  marginTop: 12,
                  padding: 20,
                  borderRadius: 16,
                  color: 'var(--color-text)',
                  background: isDark ? 'var(--color-tile)' : 'var(--color-tile)',
                  textAlign: 'center'
                }}>
                  {activeTab === 'accessories'
                    ? 'Пока нет аксессуаров. Добавьте их через форму выше.'
                    : 'Пока пусто. Добавьте первую вещь через форму выше.'}
                </div>
              )
            }

            return (
              <Grid cols={4} gap={20} style={{ marginTop: 16 }}>
                {filteredItems.map((item) => (
                  <Card
                    key={item.id}
                    style={{ cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)'
                      e.currentTarget.style.boxShadow = isDark
                        ? '0 15px 40px rgba(93,93,114,0.4)'
                        : '0 15px 40px rgba(78,59,123,0.2)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = isDark
                        ? '0 10px 30px rgba(93,93,114,0.3)'
                        : 'var(--shadow-sm)'
                    }}
                    onClick={() => setSelectedItem(item)}
                  >
                    <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.1)', borderRadius: 12, overflow: 'hidden' }}>
                      {item.image ? (
                        <img className="media" src={item.image} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ textAlign: 'center', color: 'var(--color-text)', opacity: 0.7 }}>
                          <div style={{ fontSize: 48 }}>👕</div>
                          <div style={{ fontSize: 12 }}>Нет фото</div>
                        </div>
                      )}
                    </div>
                    <div style={{ padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>{item.name}</div>
                        <div style={{ opacity: .7, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontSize: 12 }}>{item.category_name || 'Без категории'}</div>
                      </div>
                      <Button
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeItem(item.id)
                        }}
                        disabled={loading}
                        style={{ padding: '4px 8px', fontSize: 12 }}
                      >
                        Удалить
                      </Button>
                    </div>
                  </Card>
                ))}
              </Grid>
            )
          })()}

          {/* Триггер для бесконечной прокрутки и индикатор загрузки */}
          {hasMore && (
            <div
              id="load-more-trigger"
              style={{
                height: '1px',
                marginTop: 20,
                visibility: 'hidden'
              }}
            />
          )}

          {loadingMore && (
            <div
              className="tile"
              style={{
                opacity: 0.8,
                marginTop: 20,
                padding: 20,
                borderRadius: 16,
                color: 'var(--color-text)',
                background: isDark ? 'var(--color-tile)' : 'var(--color-tile)',
                textAlign: 'center'
              }}
            >
              Загрузка вещей...
            </div>
          )}

          {!hasMore && items.length > 0 && (() => {
            // Подсчитываем отдельно одежду и аксессуары из всех элементов
            const clothingCount = allItems.filter((item: any) => {
              // ПРИОРИТЕТ: Используем item_type из БД
              if (item.item_type !== undefined && item.item_type !== null) {
                return item.item_type === 'clothing'
              }
              // Обратная совместимость: фильтруем по категории только если item_type не установлен
              const categoryName = (item.category_name || '').toLowerCase()
              return !categoryName.includes('аксессуар') &&
                !categoryName.includes('сумка') &&
                !categoryName.includes('рюкзак') &&
                !categoryName.includes('шапка') &&
                !categoryName.includes('шарф') &&
                !categoryName.includes('очки') &&
                !categoryName.includes('ремень') &&
                !categoryName.includes('часы')
            }).length

            const accessoriesCount = allItems.filter((item: any) => {
              // ПРИОРИТЕТ: Используем item_type из БД
              if (item.item_type !== undefined && item.item_type !== null) {
                return item.item_type === 'accessory'
              }
              // Обратная совместимость: фильтруем по категории только если item_type не установлен
              const categoryName = (item.category_name || '').toLowerCase()
              return categoryName.includes('аксессуар') ||
                categoryName.includes('сумка') ||
                categoryName.includes('рюкзак') ||
                categoryName.includes('шапка') ||
                categoryName.includes('шарф') ||
                categoryName.includes('очки') ||
                categoryName.includes('ремень') ||
                categoryName.includes('часы')
            }).length

            return (
              <div
                className="tile"
                style={{
                  opacity: 0.6,
                  marginTop: 20,
                  padding: 16,
                  borderRadius: 16,
                  color: 'var(--color-text)',
                  background: isDark ? 'var(--color-tile)' : 'var(--color-tile)',
                  textAlign: 'center',
                  fontSize: 14
                }}
              >
                Все вещи загружены: {clothingCount} одежды, {accessoriesCount} аксессуаров (всего {items.length} шт.)
              </div>
            )
          })()}
        </>
      )}

      <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(s => ({ ...s, open: false }))} />

      {/* Модальное окно детальной информации о вещи */}
      {selectedItem && (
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
              setSelectedItem(null)
            }
          }}
        >
          <Card style={{
            maxWidth: 700,
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            position: 'relative',
            background: isDark ? '#E8E8E8' : '#fff',
            borderRadius: 16
          }}>
            <div style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                <h2 style={{
                  margin: 0,
                  fontSize: 24,
                  fontWeight: 700,
                  color: isDark ? '#444559' : '#4E3B7B'
                }}>
                  Информация о вещи
                </h2>
                <button
                  onClick={() => setSelectedItem(null)}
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
              <div style={{
                height: 300,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                borderRadius: 12,
                marginBottom: 24,
                overflow: 'hidden'
              }}>
                {selectedItem.image ? (
                  <img
                    src={selectedItem.image}
                    alt={selectedItem.name}
                    onError={(e) => {
                      // Логируем ошибку для отладки
                      console.error('Error loading image:', selectedItem.image, e)
                      const target = e.target as HTMLImageElement
                      target.style.display = 'none'
                    }}
                    onLoad={() => {
                      console.log('Image loaded successfully:', selectedItem.image)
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

              {/* Основная информация */}
              <div style={{ marginBottom: 24 }}>
                <div style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: isDark ? '#444559' : '#4E3B7B',
                  marginBottom: 8
                }}>
                  {selectedItem.name}
                </div>
              </div>

              {/* Детальный анализ */}
              {selectedItem.image && (
                <div style={{
                  marginBottom: 24,
                  padding: 16,
                  borderRadius: 12,
                  background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                  border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.2)'}`
                }}>
                  <div style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: isDark ? '#444559' : '#4E3B7B',
                    marginBottom: 12
                  }}>
                    🔍 Детальный анализ
                  </div>
                  {(() => {
                    // Проверяем, является ли detailedAnalysis ошибкой
                    // Более точная проверка - ищем ошибки только в начале строки или в конкретных паттернах
                    const isError = detailedAnalysis && (
                      detailedAnalysis.trim().startsWith('❌') ||
                      detailedAnalysis.includes('Превышен лимит') ||
                      detailedAnalysis.includes('❌ Превышен лимит') ||
                      (detailedAnalysis.includes('Ошибка') && detailedAnalysis.length < 200) || // Короткие сообщения об ошибках
                      (detailedAnalysis.includes('Error') && detailedAnalysis.length < 200) ||
                      detailedAnalysis.toLowerCase().includes('request limit exceeded') ||
                      detailedAnalysis.toLowerCase().includes('rate limit')
                    )

                    const hasAnalysis = detailedAnalysis && !isError

                    return hasAnalysis ? (
                      <div style={{
                        fontSize: 13,
                        color: isDark ? '#444559' : '#4E3B7B',
                        lineHeight: 1.8,
                        whiteSpace: 'pre-wrap',
                        fontFamily: 'monospace'
                      }}>
                        {detailedAnalysis}
                      </div>
                    ) : (
                      <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                        alignItems: 'flex-start'
                      }}>
                        <div style={{
                          color: isDark ? '#444559' : '#4E3B7B',
                          opacity: 0.7,
                          fontSize: 14
                        }}>
                          Детальный анализ недоступен
                        </div>
                        {selectedItem.image && (
                          <Button
                            size="md"
                            onClick={async () => {
                              if (!selectedItem?.id) return
                              setLoadingAnalysis(true)
                              try {
                                const response = await apiRequest(
                                  WARDROBE_ENDPOINTS.itemRetryAnalysis(selectedItem.id),
                                  {
                                    method: 'POST',
                                    body: JSON.stringify({ user_id: user?.id || selectedItem.user_id })
                                  }
                                )
                                if (response.ok) {
                                  setSnackbar({ open: true, message: 'Детальный анализ запущен. Ожидайте...', type: 'success' })
                                  // Обновляем данные несколько раз с интервалами (3, 5, 8, 12 секунд)
                                  const checkIntervals = [3000, 5000, 8000, 12000]
                                  let checkCount = 0

                                  const checkAnalysis = async () => {
                                    try {
                                      const url = user?.id ? `${WARDROBE_ENDPOINTS.itemDetail(selectedItem.id)}?user_id=${user.id}` : WARDROBE_ENDPOINTS.itemDetail(selectedItem.id)
                                      const itemResponse = await apiRequest(
                                        url,
                                        { method: 'GET' }
                                      )
                                      if (itemResponse.ok) {
                                        const itemData = await itemResponse.json()
                                        if (itemData.detailed_analysis) {
                                          // Проверяем, является ли это ошибкой
                                          const analysis = itemData.detailed_analysis
                                          // Более точная проверка - ищем ошибки только в начале строки или в конкретных паттернах
                                          const isError = analysis.trim().startsWith('❌') ||
                                            analysis.includes('Превышен лимит') ||
                                            analysis.includes('❌ Превышен лимит') ||
                                            (analysis.includes('Ошибка') && analysis.length < 200) || // Короткие сообщения об ошибках
                                            (analysis.includes('Error') && analysis.length < 200) ||
                                            analysis.toLowerCase().includes('request limit exceeded') ||
                                            analysis.toLowerCase().includes('rate limit')

                                          console.log('🔍 Analysis check:', {
                                            hasAnalysis: !!analysis,
                                            length: analysis.length,
                                            isError,
                                            preview: analysis.substring(0, 100)
                                          })

                                          // Если это ошибка, не сохраняем её
                                          if (!isError) {
                                            setDetailedAnalysis(analysis)
                                            // КРИТИЧНО: Полностью обновляем selectedItem, включая category и category_name
                                            setSelectedItem(itemData)
                                            setItems(prevItems =>
                                              prevItems.map(item =>
                                                item.id === selectedItem.id ? itemData : item
                                              )
                                            )
                                            setLoadingAnalysis(false)
                                            setSnackbar({ open: true, message: 'Детальный анализ готов! Тип одежды обновлен.', type: 'success' })
                                            return true // Анализ готов, прекращаем проверки
                                          } else {
                                            console.log('⚠️ Filtered out error analysis:', analysis.substring(0, 200))
                                            setDetailedAnalysis(null)
                                            // Даже если это ошибка, обновляем selectedItem, но без анализа
                                            setSelectedItem(itemData)
                                            setItems(prevItems =>
                                              prevItems.map(item =>
                                                item.id === selectedItem.id ? itemData : item
                                              )
                                            )
                                            setLoadingAnalysis(false)
                                            setSnackbar({
                                              open: true,
                                              message: analysis.includes('НА ФОТО НЕ')
                                                ? analysis.replace('❌', '').trim()
                                                : 'Анализ завершен, но содержит ошибку. Попробуйте запустить анализ снова.',
                                              type: analysis.includes('НА ФОТО НЕ') ? 'error' : 'error'
                                            })
                                            return true // Прекращаем проверки
                                          }
                                        } else if (checkCount < checkIntervals.length - 1) {
                                          // Анализ еще не готов, продолжаем проверки
                                          checkCount++
                                          setTimeout(checkAnalysis, checkIntervals[checkCount] - checkIntervals[checkCount - 1])
                                        } else {
                                          // Все проверки исчерпаны
                                          setLoadingAnalysis(false)
                                          setSnackbar({ open: true, message: 'Анализ еще выполняется. Обновите страницу позже.', type: 'success' })
                                        }
                                      }
                                    } catch (e) {
                                      console.error('Error refreshing item:', e)
                                      if (checkCount < checkIntervals.length - 1) {
                                        checkCount++
                                        setTimeout(checkAnalysis, checkIntervals[checkCount] - checkIntervals[checkCount - 1])
                                      } else {
                                        setLoadingAnalysis(false)
                                      }
                                    }
                                  }

                                  // Начинаем первую проверку через 3 секунды
                                  setTimeout(checkAnalysis, checkIntervals[0])
                                } else {
                                  const errorData = await response.json().catch(() => ({}))
                                  setSnackbar({ open: true, message: errorData.error || 'Ошибка при запуске анализа', type: 'error' })
                                  setLoadingAnalysis(false)
                                }
                              } catch (error) {
                                console.error('Error retrying analysis:', error)
                                setSnackbar({ open: true, message: 'Ошибка при запуске анализа', type: 'error' })
                                setLoadingAnalysis(false)
                              }
                            }}
                            disabled={loadingAnalysis}
                            style={{
                              fontSize: 12,
                              padding: '6px 12px'
                            }}
                          >
                            {loadingAnalysis ? 'Запуск анализа...' : '🔄 Запустить анализ'}
                          </Button>
                        )}
                      </div>
                    )
                  })()}
                </div>
              )}

              {/* Детальная информация */}
              <div className="wardrobe-modal-grid" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 16,
                marginBottom: 24
              }}>
                <EditableField
                  label="Тип одежды"
                  value={
                    typeof selectedItem.category === 'object' && selectedItem.category !== null
                      ? (selectedItem.category as any).id
                      : selectedItem.category || ''
                  }
                  isDark={isDark}
                  onChange={(value) => updateItemField('category', value, 'Тип одежды')}
                  type="select"
                  options={categories
                    .filter(cat => ['Верх', 'Низ', 'Обувь', 'Верхняя одежда'].includes(cat.name))
                    .map(cat => ({
                      value: cat.id,
                      label: cat.name
                    }))}
                  placeholder="Не указан"
                />
                <EditableField
                  label="Цвет"
                  value={selectedItem.color || ''}
                  isDark={isDark}
                  onChange={(value) => updateItemField('color', value, 'Цвет')}
                  placeholder="Не указан"
                />
                <EditableField
                  label="Сезон"
                  value={selectedItem.season || ''}
                  isDark={isDark}
                  onChange={(value) => updateItemField('season', value, 'Сезон')}
                  type="select"
                  options={[
                    { value: 'summer', label: 'Лето' },
                    { value: 'winter', label: 'Зима' },
                    { value: 'demi', label: 'Демисезон' }
                  ]}
                  placeholder="Не указан"
                />
                <EditableField
                  label="Стиль"
                  value={selectedItem.style || ''}
                  isDark={isDark}
                  onChange={(value) => updateItemField('style', value, 'Стиль')}
                  type="select"
                  options={[
                    { value: 'casual', label: 'Повседневный' },
                    { value: 'business', label: 'Деловой' },
                    { value: 'sport', label: 'Спортивный' },
                    { value: 'formal', label: 'Формальный' }
                  ]}
                  placeholder="Не указан"
                />
                <EditableField
                  label="Материал"
                  value={selectedItem.material || ''}
                  isDark={isDark}
                  onChange={(value) => updateItemField('material', value, 'Материал')}
                  placeholder="Не указан"
                  fieldName="material"
                />
                <EditableField
                  label="Бренд"
                  value={selectedItem.brand || ''}
                  isDark={isDark}
                  onChange={(value) => updateItemField('brand', value, 'Бренд')}
                  placeholder="Не указан"
                />
                <EditableField
                  label="Размер"
                  value={selectedItem.size || ''}
                  isDark={isDark}
                  onChange={(value) => updateItemField('size', value, 'Размер')}
                  placeholder="Не указан"
                  fieldName="size"
                />
                {selectedItem.created_at && (
                  <InfoField
                    label="Дата добавления"
                    value={new Date(selectedItem.created_at).toLocaleDateString('ru-RU', {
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
                  onClick={() => {
                    setSelectedItem(null)
                  }}
                  style={{
                    fontSize: 14,
                    padding: '10px 20px'
                  }}
                >
                  Закрыть
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    removeItem(selectedItem.id)
                    setSelectedItem(null)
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
      )}

      {/* Модальное окно избранных образов */}
      {isFavoritesModalOpen && (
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
              setIsFavoritesModalOpen(false)
            }
          }}
        >
          <Card className="wardrobe-modal-content" style={{
            maxWidth: 900,
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            position: 'relative',
            background: isDark ? '#E8E8E8' : '#fff',
            borderRadius: 16
          }}>
            <div style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                <h2 style={{
                  margin: 0,
                  fontSize: 24,
                  fontWeight: 700,
                  color: isDark ? '#444559' : '#4E3B7B'
                }}>
                  Избранные образы
                </h2>
                <button
                  onClick={() => setIsFavoritesModalOpen(false)}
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

              {favoriteOutfitsLoading ? (
                <div style={{
                  padding: 40,
                  textAlign: 'center',
                  color: isDark ? '#444559' : '#4E3B7B',
                  opacity: 0.7
                }}>
                  Загрузка избранных образов...
                </div>
              ) : favoriteOutfits.length > 0 ? (
                <Grid cols={3} gap={16}>
                  {favoriteOutfits.map((outfit) => (
                    <Card key={outfit.id}>
                      {/* Отображаем фотографии вещей вместо одного изображения */}
                      {outfit.outfit && outfit.outfit.length > 0 ? (
                        <div className="wardrobe-items-grid" style={{
                          display: 'grid',
                          gridTemplateColumns: `repeat(${outfit.outfit.length}, 1fr)`,
                          gap: 8,
                          padding: 12,
                          background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                          borderRadius: 12,
                          marginBottom: 12,
                          maxWidth: '100%'
                        }}>
                          {outfit.outfit.map((outfitItem: any, index: number) => {
                            const item = outfitItem
                            const rawCategory = item.category_name || outfitItem.category || outfitItem.features?.garment_type || 'Вещь'

                            // Определяем иконку по категории
                            const getCategoryIcon = (cat: string) => {
                              const catLower = cat.toLowerCase()
                              if (catLower.includes('верхняя') || catLower.includes('верхняя_одежда')) return '🧥'
                              if (catLower.includes('верх') || catLower.includes('футболка') || catLower.includes('рубашка') || catLower.includes('блузка')) return '👕'
                              if (catLower.includes('низ') || catLower.includes('джинсы') || catLower.includes('брюки') || catLower.includes('юбка')) return '👖'
                              if (catLower.includes('обувь') || catLower.includes('кроссовки') || catLower.includes('туфли') || catLower.includes('ботинки')) return '👟'
                              return '👕'
                            }

                            const categoryIcon = getCategoryIcon(rawCategory)

                            return (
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
                                {item.image ? (
                                  <img
                                    src={item.image}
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
                                  <div style={{ fontSize: 24, opacity: 0.5 }}>{categoryIcon}</div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      ) : outfit.image ? (
                        <div style={{
                          height: 200,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                          borderRadius: 12,
                          marginBottom: 12,
                          overflow: 'hidden'
                        }}>
                          <img
                            src={outfit.image}
                            alt={outfit.name}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover'
                            }}
                          />
                        </div>
                      ) : (
                        <div style={{
                          height: 200,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                          borderRadius: 12,
                          marginBottom: 12
                        }}>
                          <div style={{
                            textAlign: 'center',
                            color: isDark ? 'var(--color-text)' : 'var(--color-text)'
                          }}>
                            <div style={{ fontSize: 64, marginBottom: 8 }}>👔</div>
                            <div style={{ fontSize: 14, opacity: 0.7 }}>Образ</div>
                          </div>
                        </div>
                      )}
                      <div style={{ padding: 12 }}>
                        <div style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                          marginBottom: 4
                        }}>
                          {outfit.name}
                        </div>
                        {outfit.occasion && (
                          <div style={{
                            fontSize: 11,
                            opacity: 0.6,
                            color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                            marginBottom: 8
                          }}>
                            {outfit.occasion}
                          </div>
                        )}
                        <Button
                          variant="ghost"
                          onClick={async () => {
                            if (!user?.id) {
                              setSnackbar({ open: true, message: 'Необходимо войти в аккаунт', type: 'error' })
                              return
                            }

                            try {
                              // Удаляем из избранного через API
                              const response = await apiRequest(OUTFIT_ENDPOINTS.outfitToggleFavorite(outfit.id), {
                                method: 'DELETE',
                                body: JSON.stringify({ user_id: user.id }),
                                headers: {
                                  'Content-Type': 'application/json',
                                },
                              })

                              if (response.ok) {
                                setSnackbar({ open: true, message: 'Образ удален из избранного', type: 'success' })
                                // Обновляем список избранных образов
                                await loadFavoriteOutfits()
                              } else {
                                setSnackbar({ open: true, message: 'Ошибка удаления из избранного', type: 'error' })
                              }
                            } catch (error) {
                              console.error('Error removing outfit from favorites:', error)
                              setSnackbar({ open: true, message: 'Ошибка удаления из избранного', type: 'error' })
                            }
                          }}
                          style={{
                            fontSize: 12,
                            padding: '6px 12px',
                            width: '100%'
                          }}
                        >
                          Удалить из избранного
                        </Button>
                      </div>
                    </Card>
                  ))}
                </Grid>
              ) : (
                <div style={{
                  padding: 60,
                  textAlign: 'center',
                  borderRadius: 12,
                  background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                  border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.2)'}`
                }}>
                  <div style={{
                    fontSize: 64,
                    marginBottom: 16
                  }}>
                    ⭐
                  </div>
                  <div style={{
                    fontWeight: 700,
                    fontSize: 16,
                    color: isDark ? '#444559' : '#4E3B7B',
                    marginBottom: 8
                  }}>
                    Пока нет избранных образов
                  </div>
                  <div style={{
                    fontSize: 14,
                    color: isDark ? '#444559' : '#4E3B7B',
                    opacity: 0.7
                  }}>
                    Создайте образы на странице "Создать образ" и добавьте их в избранные
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Модальное окно подтверждения изменений */}
      {confirmDialog.open && (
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
            zIndex: 2000,
            padding: 20
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setConfirmDialog(prev => ({ ...prev, open: false }))
            }
          }}
        >
          <Card style={{
            maxWidth: 500,
            width: '100%',
            background: isDark ? '#E8E8E8' : '#fff',
            borderRadius: 16,
            padding: 24
          }}>
            <h3 style={{
              margin: '0 0 16px 0',
              fontSize: 20,
              fontWeight: 700,
              color: isDark ? '#444559' : '#4E3B7B'
            }}>
              Подтверждение изменения
            </h3>
            <p style={{
              margin: '0 0 24px 0',
              fontSize: 14,
              color: isDark ? '#444559' : '#4E3B7B',
              lineHeight: 1.6
            }}>
              Вы уверены, что хотите изменить поле <strong>"{confirmDialog.fieldLabel}"</strong>?
            </p>
            <div style={{
              padding: 12,
              borderRadius: 8,
              background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
              marginBottom: 24,
              fontSize: 13
            }}>
              <div style={{ marginBottom: 8 }}>
                <span style={{ opacity: 0.7 }}>Было: </span>
                <strong>{confirmDialog.oldValue}</strong>
              </div>
              <div>
                <span style={{ opacity: 0.7 }}>Будет: </span>
                <strong>{confirmDialog.newValue}</strong>
              </div>
            </div>
            <div style={{
              display: 'flex',
              gap: 12,
              justifyContent: 'flex-end'
            }}>
              <Button
                variant="ghost"
                onClick={() => setConfirmDialog(prev => ({ ...prev, open: false }))}
                style={{
                  fontSize: 14,
                  padding: '10px 20px'
                }}
              >
                Отмена
              </Button>
              <Button
                onClick={confirmDialog.onConfirm}
                style={{
                  fontSize: 14,
                  padding: '10px 20px',
                  background: isDark ? '#444559' : '#4E3B7B',
                  color: '#fff'
                }}
              >
                Сохранить
              </Button>
            </div>
          </Card>
        </div>
      )}
    </section>
  )
}

