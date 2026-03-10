// Данные о избранных образах пользователя
// Позже будет интегрировано с backend

export interface FavoriteOutfit {
  id: string
  name: string
  description: string
  image?: string // URL изображения образа
  occasion?: string // Тип мероприятия (работа, свидание и т.д.)
  style?: string // Стиль образа
  outfit?: any[] // Массив вещей образа (с фотографиями и данными)
  confidence?: number // Уверенность AI
  compatibility_analysis?: any // Анализ совместимости
  createdAt: Date
}

// Хранилище избранных образов (временное, в памяти)
// В будущем будет заменено на localStorage или backend
let favoriteOutfits: FavoriteOutfit[] = []

// Функции для работы с избранными образами
export const getFavoriteOutfits = (): FavoriteOutfit[] => {
  // Попытка загрузить из localStorage
  try {
    const stored = localStorage.getItem('favoriteOutfits')
    if (stored) {
      favoriteOutfits = JSON.parse(stored).map((outfit: any) => ({
        ...outfit,
        createdAt: new Date(outfit.createdAt)
      }))
    }
  } catch (e) {
    console.error('Error loading favorite outfits:', e)
  }
  return favoriteOutfits
}

export const addFavoriteOutfit = (outfit: Omit<FavoriteOutfit, 'id' | 'createdAt'>): FavoriteOutfit => {
  const newOutfit: FavoriteOutfit = {
    ...outfit,
    id: Math.random().toString(36).slice(2),
    createdAt: new Date()
  }
  favoriteOutfits = [newOutfit, ...favoriteOutfits]
  // Сохраняем в localStorage
  try {
    localStorage.setItem('favoriteOutfits', JSON.stringify(favoriteOutfits))
  } catch (e) {
    console.error('Error saving favorite outfits:', e)
  }
  return newOutfit
}

export const removeFavoriteOutfit = (id: string): void => {
  favoriteOutfits = favoriteOutfits.filter(outfit => outfit.id !== id)
  // Обновляем localStorage
  try {
    localStorage.setItem('favoriteOutfits', JSON.stringify(favoriteOutfits))
  } catch (e) {
    console.error('Error saving favorite outfits:', e)
  }
}

