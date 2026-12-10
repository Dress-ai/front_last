export const OCCASION_API_MAP: Record<string, string> = {
  'Свидание': 'свидание',
  'Офис': 'работа',
  'Работа': 'работа',
  'Прогулка': 'прогулка',
  'Вечеринка': 'вечеринка',
  'Спорт': 'спорт',
  'Путешествие': 'путешествия',
}

export const OCCASION_DB_MAP: Record<string, string> = {
  'Свидание': 'date',
  'Офис': 'work',
  'Работа': 'work',
  'Прогулка': 'casual',
  'Вечеринка': 'party',
  'Спорт': 'sport',
  'Путешествие': 'casual',
}

export const OUTFIT_STYLE_MAP: Record<string, string> = {
  'Casual': 'casual',
  'Smart': 'formal',
  'Street': 'casual',
  'Minimal': 'casual',
  'Classic': 'formal',
}

export const WEATHER_TO_SEASON_MAP: Record<string, string> = {
  'Тепло': 'summer',
  'Жара': 'summer',
  'Прохладно': 'demi',
  'Дождь': 'demi',
  'Снег': 'winter',
  'Ветер': 'demi',
}

export const OCCASIONS_LIST: string[] = [
  'Свидание', 'Офис', 'Работа', 'Прогулка', 'Вечеринка', 'Спорт', 'Путешествие'
]

export const WEATHER_LIST: string[] = [
  'Тепло', 'Жара', 'Прохладно', 'Дождь', 'Снег', 'Ветер'
]

export const COLORS_LIST: string[] = [
  'Белый', 'Чёрный', 'Сиреневый', 'Синий', 'Бежевый', 'Зелёный'
]
