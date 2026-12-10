import type { SelectOption } from '../types/common'

export const SEASON_NAME_MAP: Record<string, string> = {
  summer: 'Лето',
  winter: 'Зима',
  demi: 'Демисезон',
  spring: 'Весна',
  autumn: 'Осень'
}

export function getSeasonName(season: string): string {
  return SEASON_NAME_MAP[season] || season
}

export const STYLE_NAME_MAP: Record<string, string> = {
  casual: 'Повседневный',
  business: 'Деловой',
  sport: 'Спортивный',
  formal: 'Формальный',
  evening: 'Вечерний'
}

export function getStyleName(style: string): string {
  return STYLE_NAME_MAP[style] || style
}

export const SEASON_OPTIONS: SelectOption[] = [
  { value: 'summer', label: 'Лето' },
  { value: 'winter', label: 'Зима' },
  { value: 'demi', label: 'Демисезон' }
]

export const STYLE_OPTIONS: SelectOption[] = [
  { value: 'casual', label: 'Повседневный' },
  { value: 'business', label: 'Деловой' },
  { value: 'sport', label: 'Спортивный' },
  { value: 'formal', label: 'Формальный' },
  { value: 'evening', label: 'Вечерний' }
]
