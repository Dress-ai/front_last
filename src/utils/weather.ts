// Утилита для работы с Weather API

interface WeatherData {
  temperature: number
  description: string
  icon: string
  humidity: number
  windSpeed: number
  feelsLike: number
  city: string
}

interface WeatherRecommendation {
  season: string
  occasion: string
  style: string
  recommendations: string[]
  colors: string[]
}

// Получение геолокации пользователя
export const getUserLocation = (): Promise<{ lat: number; lon: number }> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Геолокация не поддерживается вашим браузером'))
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude
        })
      },
      (error) => {
        reject(new Error('Не удалось получить местоположение: ' + error.message))
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  })
}

// Преобразование weathercode Open-Meteo в описание и иконку
const getWeatherDescription = (weathercode: number): { description: string; icon: string } => {
  // WMO Weather interpretation codes
  const codes: Record<number, { description: string; icon: string }> = {
    0: { description: 'Ясно', icon: '01d' },
    1: { description: 'Преимущественно ясно', icon: '02d' },
    2: { description: 'Переменная облачность', icon: '03d' },
    3: { description: 'Пасмурно', icon: '04d' },
    45: { description: 'Туман', icon: '50d' },
    48: { description: 'Изморозь', icon: '50d' },
    51: { description: 'Легкая морось', icon: '09d' },
    53: { description: 'Умеренная морось', icon: '09d' },
    55: { description: 'Сильная морось', icon: '09d' },
    56: { description: 'Легкая ледяная морось', icon: '09d' },
    57: { description: 'Сильная ледяная морось', icon: '09d' },
    61: { description: 'Небольшой дождь', icon: '10d' },
    63: { description: 'Умеренный дождь', icon: '10d' },
    65: { description: 'Сильный дождь', icon: '10d' },
    66: { description: 'Легкий ледяной дождь', icon: '10d' },
    67: { description: 'Сильный ледяной дождь', icon: '10d' },
    71: { description: 'Небольшой снег', icon: '13d' },
    73: { description: 'Умеренный снег', icon: '13d' },
    75: { description: 'Сильный снег', icon: '13d' },
    77: { description: 'Снежные зерна', icon: '13d' },
    80: { description: 'Небольшой ливень', icon: '09d' },
    81: { description: 'Умеренный ливень', icon: '09d' },
    82: { description: 'Сильный ливень', icon: '09d' },
    85: { description: 'Небольшой снегопад', icon: '13d' },
    86: { description: 'Сильный снегопад', icon: '13d' },
    95: { description: 'Гроза', icon: '11d' },
    96: { description: 'Гроза с градом', icon: '11d' },
    99: { description: 'Сильная гроза с градом', icon: '11d' }
  }
  
  return codes[weathercode] || { description: 'Облачно', icon: '04d' }
}

// Получение названия города по координатам через Nominatim (OpenStreetMap)
// Open-Meteo Geocoding не поддерживает обратное геокодирование, используем Nominatim
const getCityName = async (lat: number, lon: number): Promise<string> => {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&accept-language=ru&addressdetails=1`
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'WardrobeApp/1.0' // Nominatim требует User-Agent
      }
    })
    
    if (!response.ok) {
      throw new Error('Ошибка получения названия города')
    }
    
    const data = await response.json()
    
    if (data.address) {
      const address = data.address
      // Формируем название: город, регион, страна
      const parts = []
      
      // Приоритет: city > town > village > municipality
      if (address.city) {
        parts.push(address.city)
      } else if (address.town) {
        parts.push(address.town)
      } else if (address.village) {
        parts.push(address.village)
      } else if (address.municipality) {
        parts.push(address.municipality)
      }
      
      // Добавляем регион/область
      if (address.state || address.region) {
        const region = address.state || address.region
        if (region && !parts.includes(region)) {
          parts.push(region)
        }
      }
      
      // Добавляем страну
      if (address.country) {
        parts.push(address.country)
      }
      
      return parts.length > 0 ? parts.join(', ') : 'Неизвестно'
    }
    
    return 'Неизвестно'
  } catch (error) {
    console.error('Error fetching city name:', error)
    return 'Неизвестно'
  }
}

// Нормализация данных Open-Meteo в общий формат
const normalizeOpenMeteoData = (data: any, date?: Date, cityName?: string): WeatherData => {
  const daily = data.daily
  const current = data.current_weather || {}
  
  // Определяем индекс дня (0 = сегодня, 1 = завтра и т.д.)
  let dayIndex = 0
  if (date) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const targetDate = new Date(date)
    targetDate.setHours(0, 0, 0, 0)
    const diffTime = targetDate.getTime() - today.getTime()
    dayIndex = Math.round(diffTime / (1000 * 60 * 60 * 24))
    dayIndex = Math.max(0, Math.min(dayIndex, daily.time.length - 1))
  }
  
  const tempMax = daily.temperature_2m_max?.[dayIndex] || current.temperature || 15
  const tempMin = daily.temperature_2m_min?.[dayIndex] || current.temperature || 15
  const avgTemp = Math.round((tempMax + tempMin) / 2)
  const weathercode = daily.weathercode?.[dayIndex] || current.weathercode || 3
  
  const { description, icon } = getWeatherDescription(weathercode)
  
  return {
    temperature: avgTemp,
    description,
    icon,
    humidity: data.current_weather?.relativehumidity_2m || 65,
    windSpeed: current.windspeed || data.current_weather?.windspeed || 0,
    feelsLike: avgTemp, // Open-Meteo не предоставляет feels_like, используем среднюю температуру
    city: cityName || 'Ваше местоположение'
  }
}

// Получение погоды через Open-Meteo API (бесплатно, без ключа)
// Для перехода на OpenWeatherMap: заменить реализацию этой функции
export const getWeatherData = async (
  lat: number,
  lon: number,
  date?: Date
): Promise<WeatherData> => {
  try {
    // Получаем название города и погоду параллельно
    const [weatherResponse, cityName] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weathercode&current_weather=true&timezone=auto&forecast_days=16`),
      getCityName(lat, lon)
    ])
    
    if (!weatherResponse.ok) {
      throw new Error('Ошибка получения данных о погоде')
    }

    const data = await weatherResponse.json()
    
    return normalizeOpenMeteoData(data, date, cityName)
  } catch (error) {
    console.error('Error fetching weather from Open-Meteo:', error)
    // Возвращаем демо-данные при ошибке
    return {
      temperature: 15,
      description: 'Облачно',
      icon: '04d',
      humidity: 65,
      windSpeed: 3.5,
      feelsLike: 14,
      city: 'Неизвестно'
    }
  }
}

// Генерация рекомендаций по образу на основе погоды
export const getWeatherRecommendations = (weather: WeatherData): WeatherRecommendation => {
  const temp = weather.temperature
  const description = weather.description.toLowerCase()
  const feelsLike = weather.feelsLike
  const windSpeed = weather.windSpeed
  const humidity = weather.humidity

  let season = 'demi'
  let occasion = 'прогулка'
  let style = 'casual'
  const recommendations: string[] = []
  const colors: string[] = []

  // Определение сезона по температуре
  if (temp >= 25) {
    season = 'summer'
    recommendations.push('Легкая одежда')
    recommendations.push('Солнцезащитные очки')
    colors.push('Белый', 'Светлые тона')
  } else if (temp >= 15) {
    season = 'demi'
    recommendations.push('Легкая куртка или кардиган')
    colors.push('Бежевый', 'Пастельные тона')
  } else if (temp >= 5) {
    season = 'demi'
    recommendations.push('Теплая одежда')
    recommendations.push('Куртка или пальто')
    colors.push('Темные тона', 'Серый')
  } else {
    season = 'winter'
    recommendations.push('Теплая верхняя одежда')
    recommendations.push('Шапка и перчатки')
    colors.push('Темные тона', 'Черный')
  }

  // Рекомендации по осадкам
  if (description.includes('дождь') || description.includes('rain')) {
    recommendations.push('Непромокаемая обувь')
    recommendations.push('Зонт или дождевик')
    occasion = 'прогулка'
    colors.push('Темные тона')
  } else if (description.includes('снег') || description.includes('snow')) {
    recommendations.push('Теплая обувь')
    recommendations.push('Непромокаемая одежда')
    season = 'winter'
    occasion = 'прогулка'
  } else if (description.includes('солнце') || description.includes('sun')) {
    recommendations.push('Легкая одежда')
    recommendations.push('Солнцезащитные очки')
    colors.push('Светлые тона', 'Белый')
  }

  // Рекомендации по ветру
  if (windSpeed > 5) {
    recommendations.push('Закрытая одежда')
    if (temp < 10) {
      recommendations.push('Ветровка')
    }
  }

  // Рекомендации по влажности
  if (humidity > 80) {
    recommendations.push('Дышащая одежда')
  }

  // Определение стиля
  if (temp >= 20 && !description.includes('дождь')) {
    style = 'casual'
  } else if (temp < 10) {
    style = 'classic'
  }

  return {
    season,
    occasion,
    style,
    recommendations: [...new Set(recommendations)], // Убираем дубликаты
    colors: [...new Set(colors)]
  }
}

// Получение иконки погоды
// Для Open-Meteo используем OpenWeatherMap иконки (совместимость)
// Для перехода на OpenWeatherMap: оставить как есть
export const getWeatherIconUrl = (icon: string): string => {
  return `https://openweathermap.org/img/wn/${icon}@2x.png`
}

// Экспорт типов для использования в других модулях
export type { WeatherData, WeatherRecommendation }

