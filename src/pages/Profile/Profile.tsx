import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Card from '../../components/ui/Card'
import SectionHeader from '../../components/ui/SectionHeader'
import Button from '../../components/ui/Button'
import Grid from '../../components/ui/Grid'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { USER_ENDPOINTS, OUTFIT_ENDPOINTS, WARDROBE_ENDPOINTS, apiRequest, API_URL, OAUTH_BACKEND_URL } from '../../config/api'
import Snackbar from '../../components/ui/Snackbar'
import LinkedAccounts from '../../components/profile/LinkedAccounts'

interface UserData {
  name: string
  email: string
  avatar: string
  clothingSize: string
  shoeSize: number
  height: number
  religion: string
  region: string
  styles: string[]
}

// Функция для нормализации URL аватара - преобразует относительный путь в полный URL
const normalizeAvatarUrl = (url: string | undefined | null): string => {
  if (!url) return ''
  // Если это data URL, возвращаем как есть
  if (url.startsWith('data:image')) return url
  // Если это уже полный URL (http/https), возвращаем как есть
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  // Если это относительный путь, добавляем API_URL
  if (url.startsWith('/')) {
    return `${API_URL}${url}`
  }
  // Иначе добавляем /media/ и API_URL
  return `${API_URL}/media/${url}`
}

// Словарь городов и стран для автодополнения
const REGION_DICTIONARY = [
  // Города России
  'Москва', 'Санкт-Петербург', 'Новосибирск', 'Екатеринбург', 'Казань',
  'Нижний Новгород', 'Челябинск', 'Самара', 'Омск', 'Ростов-на-Дону',
  'Уфа', 'Красноярск', 'Воронеж', 'Пермь', 'Волгоград',
  'Краснодар', 'Саратов', 'Тюмень', 'Тольятти', 'Ижевск',
  'Барнаул', 'Ульяновск', 'Иркутск', 'Хабаровск', 'Ярославль',
  'Владивосток', 'Махачкала', 'Томск', 'Оренбург', 'Кемерово',
  'Новокузнецк', 'Рязань', 'Астрахань', 'Набережные Челны', 'Пенза',
  'Липецк', 'Киров', 'Чебоксары', 'Калининград', 'Тула',
  // Страны
  'Россия', 'Украина', 'Беларусь', 'Казахстан', 'Узбекистан',
  'Германия', 'Франция', 'Италия', 'Испания', 'Великобритания',
  'Польша', 'Нидерланды', 'Бельгия', 'Греция', 'Португалия',
  'Чехия', 'Венгрия', 'Швеция', 'Норвегия', 'Дания',
  'Финляндия', 'Швейцария', 'Австрия', 'Ирландия', 'Исландия',
  'США', 'Канада', 'Мексика', 'Бразилия', 'Аргентина',
  'Китай', 'Япония', 'Южная Корея', 'Индия', 'Таиланд',
  'Турция', 'Египет', 'ОАЭ', 'Израиль', 'Австралия',
  'Новая Зеландия', 'Сингапур', 'Малайзия', 'Индонезия', 'Филиппины'
].sort() // Сортируем по алфавиту

// Словарь религиозных принадлежностей для автодополнения
const RELIGION_DICTIONARY = [
  'Православие',
  'Католицизм',
  'Протестантизм',
  'Ислам',
  'Иудаизм',
  'Буддизм',
  'Индуизм',
  'Сикхизм',
  'Бахаи',
  'Джайнизм',
  'Даосизм',
  'Конфуцианство',
  'Синтоизм',
  'Зороастризм',
  'Атеизм',
  'Агностицизм',
  'Не определена',
  'Другое'
].sort() // Сортируем по алфавиту

export default function Profile() {
  const { theme } = useTheme()
  const { user, isAuthenticated, isLoading, logout, refreshUser } = useAuth()
  const navigate = useNavigate()
  const isDark = theme === 'dark'


  // Для snackbar после OAuth
  const [snackbar, setSnackbar] = useState<{ open: boolean, message: string, type: 'success' | 'error' }>({ open: false, message: '', type: 'success' })

  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [favoriteOutfits, setFavoriteOutfits] = useState<any[]>([])
  const [favoriteOutfitsLoading, setFavoriteOutfitsLoading] = useState(false)
  const [justSaved, setJustSaved] = useState(false) // Флаг что профиль только что сохранен
  const [selectedOutfit, setSelectedOutfit] = useState<any | null>(null) // Выбранный образ для модального окна
  const [avatarPreview, setAvatarPreview] = useState<string>('') // Предпросмотр аватара (data URL) - только для модального окна
  const [shouldDeleteAvatar, setShouldDeleteAvatar] = useState(false) // Флаг для удаления аватара
  const [avatarJustUploaded, setAvatarJustUploaded] = useState(false) // Флаг что аватар только что загружен (для предотвращения перезаписи)
  const [avatarUpdateKey, setAvatarUpdateKey] = useState(0) // Ключ для принудительной перерисовки аватара
  const [isEditingPreferences, setIsEditingPreferences] = useState(false) // Редактирование предпочтений
  const [isPreferencesModalOpen, setIsPreferencesModalOpen] = useState(false) // Модальное окно для редактирования предпочтений
  const [regionSuggestions, setRegionSuggestions] = useState<string[]>([]) // Предложения для автодополнения региона
  const [showRegionSuggestions, setShowRegionSuggestions] = useState(false) // Показывать ли выпадающий список
  const [religionSuggestions, setReligionSuggestions] = useState<string[]>([]) // Предложения для автодополнения религиозной принадлежности
  const [showReligionSuggestions, setShowReligionSuggestions] = useState(false) // Показывать ли выпадающий список для религии
  // КРИТИЧНО: НЕ инициализируем profileData и profileLoaded из localStorage при монтировании
  // Это позволяет избежать показа старых данных если пользователь не авторизован
  // Данные будут загружены из API или localStorage только когда user будет загружен
  const [profileData, setProfileData] = useState<UserData>({
    name: '',
    email: '',
    avatar: '', // Только URL с сервера, НЕ data URL
    clothingSize: 'M',
    shoeSize: 40,
    height: 170,
    religion: '',
    region: '',
    styles: []
  })

  const [profileLoaded, setProfileLoaded] = useState(false) // Флаг что профиль был загружен хотя бы раз


  // КРИТИЧНО: Сохраняем profileData и profileLoaded в localStorage при каждом изменении
  useEffect(() => {
    // Сохраняем только если есть хотя бы имя или email (то есть данные реальные)
    if (profileData.name || profileData.email) {
      try {
        localStorage.setItem('profileData', JSON.stringify(profileData))
        console.log('Saved profile data to localStorage')
      } catch (e) {
        console.error('Error saving profile data to localStorage:', e)
      }
    }
  }, [profileData])

  // Сохраняем флаг profileLoaded в localStorage
  useEffect(() => {
    try {
      localStorage.setItem('profileLoaded', profileLoaded ? 'true' : 'false')
    } catch (e) {
      console.error('Error saving profileLoaded to localStorage:', e)
    }
  }, [profileLoaded])

  // Проверка OAuth авторизации при загрузке страницы профиля
  // Это нужно для случаев когда пользователь приходит с OAuth редиректа
  useEffect(() => {
    // Проверяем OAuth только если пользователя нет, чтобы не перезаписывать существующего пользователя
    if (!user && !isAuthenticated) {
      const checkOAuthAuth = async () => {
        const oauthBackendUrl = OAUTH_BACKEND_URL
        try {
          const oauthResponse = await fetch(`${oauthBackendUrl}/auth/check`, {
            method: 'GET',
            credentials: 'include',
          })

          if (oauthResponse.ok) {
            const oauthData = await oauthResponse.json()
            if (oauthData.authenticated && oauthData.user) {
              console.log('OAuth user found on profile page, refreshing user data')
              // Обновляем пользователя через refreshUser только если пользователя нет
              await refreshUser()
            }
          }
        } catch (error) {
          console.log('OAuth check on profile load:', error)
        }
      }

      // Проверяем OAuth сразу при загрузке страницы
      checkOAuthAuth()
    }
  }, []) // Только при монтировании - не при каждом изменении refreshUser

  // Обновление profileData при изменении user (особенно важно для OAuth пользователей)
  // КРИТИЧНО: Инициализируем данные ТОЛЬКО когда user загружен
  useEffect(() => {
    if (user && !profileLoaded) {
      // Проверяем является ли это OAuth пользователем
      const isOAuthUser = user.profile?.avatar &&
        (user.profile.avatar.startsWith('http://') || user.profile.avatar.startsWith('https://'))

      if (isOAuthUser) {
        // OAuth пользователь - устанавливаем данные сразу из user.profile
        console.log('✅ OAuth user detected, setting profile data from user object')
        setProfileData({
          name: user.username || user.email?.split('@')[0] || '',
          email: user.email || '',
          avatar: user.profile?.avatar || '',
          clothingSize: 'M',
          shoeSize: 40,
          height: 170,
          religion: '',
          region: '',
          styles: []
        })
        setProfileLoaded(true)
        // Сохраняем в localStorage
        try {
          const oauthData = {
            name: user.username || user.email?.split('@')[0] || '',
            email: user.email || '',
            avatar: user.profile?.avatar || '',
            clothingSize: 'M',
            shoeSize: 40,
            height: 170,
            religion: '',
            region: '',
            styles: []
          }
          localStorage.setItem('profileData', JSON.stringify(oauthData))
          localStorage.setItem('profileLoaded', 'true')
          console.log('✅ OAuth profile data saved to localStorage')
        } catch (e) {
          console.error('Error saving OAuth data to localStorage:', e)
        }
      } else {
        // Django пользователь - проверяем localStorage и инициализируем если есть (для мгновенного отображения)
        const storedData = localStorage.getItem('profileData')
        const storedLoaded = localStorage.getItem('profileLoaded')

        if (storedData && storedLoaded === 'true') {
          try {
            const parsed = JSON.parse(storedData)
            if (parsed.name || parsed.email) {
              console.log('✅ Restoring Django profile data from localStorage (instant display)')
              setProfileData(parsed)
              setProfileLoaded(true)
              // НЕ блокируем загрузку - данные из БД загрузятся в фоне и обновят данные
            }
          } catch (e) {
            console.error('Error parsing stored profile data:', e)
          }
        } else {
          // Если данных нет в localStorage, устанавливаем только базовые поля из user
          // Полные данные загрузятся из БД через loadProfile
          console.log('⚠️ Django user: No data in localStorage, setting basic fields from user')
          setProfileData({
            name: user.username || user.email?.split('@')[0] || '',
            email: user.email || '',
            avatar: '',
            clothingSize: 'M',
            shoeSize: 40,
            height: 170,
            religion: '',
            region: '',
            styles: []
          })
        }
      }
    }
  }, [user, profileLoaded]) // Убрали profileData из зависимостей чтобы избежать циклов

  // КРИТИЧНО: Синхронизируем аватар из AuthContext после обновления
  // Это нужно для того, чтобы после сохранения аватар обновлялся в компоненте
  useEffect(() => {
    // КРИТИЧНО: Не синхронизируем аватар если он только что загружен
    // Это предотвращает перезапись только что загруженного аватара
    if (avatarJustUploaded) {
      console.log('📸 Avatar just uploaded, skipping sync from AuthContext')
      return
    }

    if (user?.profile?.avatar && !avatarPreview) {
      // Обновляем аватар только если нет предпросмотра (чтобы не перезаписывать предпросмотр)
      const normalizedAvatarUrl = normalizeAvatarUrl(user.profile.avatar)
      // Обновляем только если URL изменился
      setProfileData(prev => {
        if (prev.avatar !== normalizedAvatarUrl) {
          console.log('📸 Syncing avatar from AuthContext:', {
            oldAvatar: prev.avatar,
            newAvatar: normalizedAvatarUrl,
            userProfileAvatar: user.profile?.avatar
          })
          return { ...prev, avatar: normalizedAvatarUrl }
        } else {
          console.log('📸 Avatar already synced:', normalizedAvatarUrl)
        }
        return prev
      })
    } else if (!user?.profile?.avatar && !avatarPreview) {
      // Если аватара нет в user.profile, но есть в profileData - не трогаем
      console.log('📸 No avatar in user.profile, keeping profileData.avatar:', profileData.avatar)
    }
  }, [user?.profile?.avatar, avatarPreview, avatarJustUploaded])

  // Загрузка профиля пользователя из Django
  useEffect(() => {
    const loadProfile = async () => {
      // КРИТИЧНО: Не сбрасываем данные пока идет загрузка пользователя
      // При перезагрузке страницы user может быть временно null
      if (!user?.id) {
        // Если пользователя нет и загрузка еще идет - просто выходим, не трогаем данные
        if (isLoading) {
          console.log('⏳ User loading, skipping profile load - keeping existing data')
          return
        }

        // Только если загрузка ПОЛНОСТЬЮ завершена И пользователя точно нет И профиль был загружен
        // Это означает что пользователь явно вышел из системы
        if (!isLoading && profileLoaded && !user) {
          console.log('🚪 User logged out, resetting profile data')
          setProfileData({
            name: '',
            email: '',
            avatar: '',
            clothingSize: 'M',
            shoeSize: 40,
            height: 170,
            religion: '',
            region: '',
            styles: []
          })
          setProfileLoaded(false)
        }
        setLoading(false)
        return
      }

      // КРИТИЧНО: Если user есть, но профиль еще не загружен - загружаем его
      console.log('🔄 Starting profile load for user:', user.id, user.email)

      // Пропускаем загрузку для OAuth пользователей (у них нет профиля в Django)
      // OAuth пользователи имеют avatar с http/https URL
      const isOAuthUser = user.profile?.avatar &&
        (user.profile.avatar.startsWith('http://') || user.profile.avatar.startsWith('https://'))

      if (isOAuthUser) {
        console.log('✅ OAuth user detected, skipping Django profile load')
        setLoading(false)
        return
      }

      // КРИТИЧНО: Для Django пользователей ВСЕГДА загружаем из БД
      // Даже если данные есть в localStorage - они могут быть устаревшими
      console.log('📥 Django user detected, loading profile from DB')

      // Если профиль только что сохранен, сбрасываем флаг и продолжаем загрузку
      // Это гарантирует что данные будут актуальными после сохранения
      if (justSaved) {
        setJustSaved(false) // Сбрасываем флаг
        // Продолжаем загрузку чтобы убедиться что данные актуальны
      }

      try {
        setLoading(true)

        // Убрана задержка - загружаем сразу для быстрой загрузки

        // Получаем профиль пользователя
        const response = await apiRequest(USER_ENDPOINTS.profileList, {
          method: 'GET',
        })

        if (response.ok) {
          const data = await response.json()
          console.log('✅ Loading profile - response:', JSON.stringify(data, null, 2))
          console.log('Loading profile - user:', user.id, user.email, 'profile:', user.profile)

          // Бэкенд фильтрует профили по текущему пользователю, поэтому проверяем:
          // 1. user_id (UUID) соответствует user.id
          // 2. user (StringRelatedField) соответствует user.email или user.username
          // 3. Или просто берем первый результат если бэкенд уже отфильтровал
          let userProfile = data.results?.find((p: any) => {
            const matchesId = p.user_id === user.id || p.user_id?.toString() === user.id?.toString()
            const matchesEmail = p.user === user.email || p.user === user.username
            return matchesId || matchesEmail
          })

          // Если не нашли по совпадению, но есть результаты и бэкенд фильтрует по текущему пользователю,
          // то первый результат должен быть правильным (бэкенд вернет только профиль текущего пользователя)
          if (!userProfile && data.results && data.results.length > 0) {
            console.log('Profile not found by ID/email, using first result (backend filters by current user)')
            userProfile = data.results[0]
          }

          if (userProfile) {
            console.log('✅ Profile loaded successfully from DB:', userProfile.id)
            console.log('✅ Profile data from DB:', {
              size_preferences: userProfile.size_preferences,
              style_preferences: userProfile.style_preferences,
              bio: userProfile.bio,
              avatar: userProfile.avatar ? 'has avatar' : 'no avatar'
            })

            // Сохраняем OAuth аватар если он есть, иначе используем из Django
            const avatarToUse = user.profile?.avatar &&
              (user.profile.avatar.startsWith('http://') || user.profile.avatar.startsWith('https://'))
              ? user.profile.avatar
              : (userProfile.avatar || '')

            // Формируем полный URL для аватара если он относительный
            // КРИТИЧНО: НЕ сохраняем data URL в profileData.avatar - только URL с сервера
            let avatarUrl = ''
            if (avatarToUse && !avatarToUse.startsWith('data:')) {
              if (avatarToUse.startsWith('http')) {
                // Уже полный URL
                avatarUrl = avatarToUse
              } else {
                // Это относительный путь от Django, делаем полный URL через Gateway
                avatarUrl = avatarToUse.startsWith('/')
                  ? `${API_URL}${avatarToUse}`
                  : `${API_URL}/media/${avatarToUse}`
              }
            }

            // КРИТИЧНО: При загрузке профиля используем данные из БД напрямую
            // НЕ опираемся на prev - это гарантирует что данные загружаются из БД при перезагрузке
            // НО сохраняем religion из текущего состояния если оно было установлено
            // Для остальных полей используем данные из БД (они должны быть актуальными)

            // КРИТИЧНО: Проверяем что данные из БД действительно есть
            const sizePrefs = userProfile.size_preferences || {}
            const stylePrefs = userProfile.style_preferences || {}

            console.log('Extracting data from DB response:', {
              size_preferences: sizePrefs,
              style_preferences: stylePrefs,
              bio: userProfile.bio
            })

            const newData: UserData = {
              name: user.username || user.email?.split('@')[0] || '',
              email: user.email || '',
              avatar: avatarUrl || '',
              // КРИТИЧНО: Используем данные из БД - они должны быть актуальными
              clothingSize: sizePrefs.clothing || 'M',
              shoeSize: sizePrefs.shoe ?? 40,
              height: sizePrefs.height ?? 170,
              styles: stylePrefs.styles || [],
              region: userProfile.bio || '',
              // Сохраняем religion только если оно было установлено ранее (это поле не приходит из Django)
              religion: profileData.religion || '',
            }

            console.log('✅ Setting profile data from DB:', {
              name: newData.name,
              email: newData.email,
              avatar: newData.avatar ? 'has avatar' : 'no avatar',
              clothingSize: newData.clothingSize,
              shoeSize: newData.shoeSize,
              height: newData.height,
              stylesCount: newData.styles.length,
              region: newData.region,
            })

            // Устанавливаем данные напрямую, не через prev
            setProfileData(newData)
            setProfileLoaded(true) // Помечаем что профиль был загружен из БД

            // Сохраняем в localStorage сразу
            try {
              localStorage.setItem('profileData', JSON.stringify(newData))
              localStorage.setItem('profileLoaded', 'true')
              console.log('✅ Profile data saved to localStorage after DB load:', newData)
            } catch (e) {
              console.error('❌ Error saving to localStorage:', e)
            }

            console.log('✅✅✅ Profile data loaded from DB and set successfully:', newData)
          } else {
            // Если профиля нет в Django, все равно показываем базовые данные пользователя
            // НО не сбрасываем существующие данные профиля (avatar, размеры и т.д.)
            setProfileData(prev => ({
              ...prev,
              name: user.username || user.email?.split('@')[0] || prev.name || '',
              email: user.email || prev.email || '',
              // Сохраняем avatar если он был загружен ранее
              avatar: user.profile?.avatar || prev.avatar || '',
              // НЕ сбрасываем остальные данные - они могут быть еще не загружены
            }))
            // Помечаем что базовые данные установлены (но полный профиль может загрузиться позже)
            if (!profileLoaded) {
              setProfileLoaded(true)
            }
          }
        } else {
          // Если запрос не удался (403, 500 и т.д.), НЕ сбрасываем данные
          // Это может быть временная ошибка или проблема с авторизацией
          console.error('Failed to load profile, status:', response.status, response.statusText)

          // При 403 ошибке пробуем еще раз несколько раз с увеличивающимися задержками
          // Это может помочь если сессия еще не полностью восстановилась
          if (response.status === 403 && !profileLoaded) {
            console.log('Got 403, retrying with increasing delays...')

            // До 1 попытки с минимальной задержкой для быстрой загрузки
            for (let attempt = 1; attempt <= 1; attempt++) {
              const delay = 50 * attempt // 50ms - очень быстро
              await new Promise(resolve => setTimeout(resolve, delay))

              try {
                console.log(`Retry attempt ${attempt} after ${delay}ms`)
                const retryResponse = await apiRequest(USER_ENDPOINTS.profileList, {
                  method: 'GET',
                })

                if (retryResponse.ok) {
                  const retryData = await retryResponse.json()
                  const retryProfile = retryData.results?.[0]
                  if (retryProfile) {
                    const avatarUrl = retryProfile.avatar
                      ? (retryProfile.avatar.startsWith('http')
                        ? retryProfile.avatar
                        : `${API_URL}${retryProfile.avatar.startsWith('/') ? retryProfile.avatar : `/media/${retryProfile.avatar}`}`)
                      : ''

                    const newData: UserData = {
                      name: user.username || user.email?.split('@')[0] || '',
                      email: user.email || '',
                      avatar: avatarUrl,
                      clothingSize: retryProfile.size_preferences?.clothing || 'M',
                      shoeSize: retryProfile.size_preferences?.shoe ?? 40,
                      height: retryProfile.size_preferences?.height ?? 170,
                      styles: retryProfile.style_preferences?.styles || [],
                      region: retryProfile.bio || '',
                      religion: profileData.religion || '',
                    }
                    setProfileData(newData)
                    setProfileLoaded(true)
                    console.log(`Profile loaded on retry attempt ${attempt}:`, newData)
                    return // Успешно загрузили на повторной попытке
                  }
                } else if (retryResponse.status !== 403) {
                  // Если это не 403, значит проблема другая - прекращаем попытки
                  console.log(`Retry ${attempt} failed with status ${retryResponse.status}, stopping retries`)
                  break
                }
              } catch (retryError) {
                console.error(`Retry attempt ${attempt} failed:`, retryError)
                if (attempt === 3) {
                  // Последняя попытка - прекращаем
                  break
                }
              }
            }
          }

          // Если данные уже были загружены ранее, сохраняем их
          if (profileLoaded) {
            console.log('Keeping existing profile data despite error')
            // Данные уже есть, ничего не делаем
          } else {
            // Если данных нет, устанавливаем хотя бы базовую информацию из user
            setProfileData(prev => ({
              ...prev,
              name: user.username || user.email?.split('@')[0] || prev.name || '',
              email: user.email || prev.email || '',
              avatar: user.profile?.avatar || prev.avatar || '',
            }))
          }
        }
      } catch (error) {
        console.error('Error loading profile:', error)
        // При ошибке НЕ сбрасываем существующие данные профиля
        // Это может быть временная сетевая ошибка

        // Если данные уже были загружены ранее, сохраняем их
        if (profileLoaded) {
          console.log('Keeping existing profile data despite error')
          // Данные уже есть, ничего не делаем
        } else {
          // Если данных нет, устанавливаем хотя бы базовую информацию из user
          setProfileData(prev => ({
            ...prev,
            name: user.username || user.email?.split('@')[0] || prev.name || '',
            email: user.email || prev.email || '',
            avatar: user.profile?.avatar || prev.avatar || '',
          }))
        }
      } finally {
        setLoading(false)
      }
    }

    // КРИТИЧНО: Загружаем профиль КАК ТОЛЬКО user появился И isLoading завершилось
    // Это гарантирует что сессия Django восстановлена и авторизация работает
    if (user?.id && !isLoading) {
      // КРИТИЧНО: Проверяем является ли это OAuth пользователем
      // OAuth пользователи имеют avatar с http/https URL и не имеют профиля в Django
      const isOAuthUser = user.profile?.avatar &&
        (user.profile.avatar.startsWith('http://') || user.profile.avatar.startsWith('https://'))

      if (isOAuthUser) {
        // OAuth пользователь - данные уже установлены в предыдущем useEffect
        // Ничего не делаем здесь
        console.log('✅ OAuth user: Profile already set from user object')
      } else {
        // Django пользователь - ВСЕГДА загружаем профиль из БД
        // Это гарантирует что данные актуальные и не потеряются
        const hasDataFromStorage = profileData.name || profileData.email

        console.log('📥 Django user: Loading profile from DB', {
          hasDataFromStorage,
          profileDataName: profileData.name,
          profileDataEmail: profileData.email,
          profileLoaded
        })

        // КРИТИЧНО: Загружаем профиль БЕЗ задержки для быстрой загрузки
        // Если данные есть в localStorage - они уже показаны, обновляем из БД в фоне
        // Загружаем ВСЕГДА для обновления данных из БД (даже если есть в localStorage)
        loadProfile()
      }
    } else if (!user && !isLoading) {
      // Пользователь вышел или не авторизован - сбрасываем данные профиля
      console.log('🚪 User logged out or not authenticated, resetting profile data')
      const emptyData: UserData = {
        name: '',
        email: '',
        avatar: '',
        clothingSize: 'M',
        shoeSize: 40,
        height: 170,
        religion: '',
        region: '',
        styles: []
      }
      setProfileData(emptyData)
      setProfileLoaded(false)
      // Очищаем localStorage при выходе
      try {
        localStorage.removeItem('profileData')
        localStorage.removeItem('profileLoaded')
        console.log('Cleared profile data from localStorage on logout')
      } catch (e) {
        console.error('Error clearing localStorage:', e)
      }
      setLoading(false)
    }

    // Сбрасываем флаг justSaved через время (но не блокируем отображение)
    if (justSaved) {
      const timer = setTimeout(() => {
        setJustSaved(false)
      }, 2000) // 2 секунды защиты от перезагрузки
      return () => clearTimeout(timer)
    }
  }, [user, isLoading, profileLoaded]) // Добавляем profileLoaded для правильной работы

  // Загрузка избранных образов из API
  const loadFavoriteOutfits = async () => {
    console.log('[Profile] loadFavoriteOutfits called, user:', user?.id, 'isAuthenticated:', isAuthenticated)
    if (!user?.id || !isAuthenticated) {
      console.log('[Profile] No user or not authenticated, clearing favorite outfits')
      setFavoriteOutfits([])
      return
    }

    try {
      setFavoriteOutfitsLoading(true)
      // Передаем user_id в query params для OAuth пользователей
      const favoritesUrl = `${OUTFIT_ENDPOINTS.outfitFavorites}${user?.id ? `?user_id=${user.id}` : ''}`
      console.log('[Profile] Loading favorite outfits from:', favoritesUrl)
      console.log('[Profile] User ID being used:', user.id, 'Type:', typeof user.id)
      console.log('[Profile] Expected user_id in DB: d899e74c-c62f-472b-940e-81e8281d0e55')
      console.log('[Profile] IDs match:', user.id === 'd899e74c-c62f-472b-940e-81e8281d0e55')
      const response = await apiRequest(favoritesUrl, {
        method: 'GET',
      })
      console.log('[Profile] Response status:', response.status, 'ok:', response.ok)
      console.log('[Profile] Response URL:', response.url)

      if (response.ok) {
        const data = await response.json()
        console.log('[Profile] Favorite outfits response:', data)
        console.log('[Profile] Response data type:', typeof data, 'has results:', 'results' in data, 'is array:', Array.isArray(data))
        // Преобразуем данные из API в формат для отображения
        const outfitsList = data.results || (Array.isArray(data) ? data : [])
        console.log('[Profile] Parsed outfits list:', outfitsList.length, 'outfits')
        console.log('[Profile] Outfits list:', JSON.stringify(outfitsList, null, 2))

        if (outfitsList.length === 0) {
          console.warn('[Profile] WARNING: outfitsList is empty!')
          console.warn('[Profile] Full response data:', JSON.stringify(data, null, 2))
          console.warn('[Profile] data.results:', data.results)
          console.warn('[Profile] Array.isArray(data):', Array.isArray(data))
          console.warn('[Profile] user.id used in request:', user.id)
        } else {
          console.log('[Profile] SUCCESS: Found', outfitsList.length, 'outfits in response')
        }

        // Загружаем все вещи пользователя для получения полных данных
        const wardrobeItemsMap = new Map<string, any>()
        try {
          const wardrobeResponse = await apiRequest(`${WARDROBE_ENDPOINTS.items}?user_id=${user.id}`, {
            method: 'GET',
          })
          if (wardrobeResponse.ok) {
            const wardrobeData = await wardrobeResponse.json()
            const allWardrobeItems: any[] = []
            let nextUrl: string | null = `${WARDROBE_ENDPOINTS.items}?user_id=${user.id}`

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
        console.log('[Profile] Formatted outfits:', formattedOutfits.length, 'outfits')
        console.log('[Profile] First formatted outfit:', formattedOutfits[0] ? JSON.stringify(formattedOutfits[0], null, 2) : 'none')
        console.log('[Profile] Setting favoriteOutfits state with', formattedOutfits.length, 'outfits')
        setFavoriteOutfits(formattedOutfits)
        console.log('[Profile] State updated, favoriteOutfits should now have', formattedOutfits.length, 'items')
      } else {
        const errorText = await response.text().catch(() => 'Unknown error')
        console.error('[Profile] Failed to load favorite outfits:', response.status, errorText)
        setFavoriteOutfits([])
      }
    } catch (error) {
      console.error('Error loading favorite outfits:', error)
      setFavoriteOutfits([])
    } finally {
      setFavoriteOutfitsLoading(false)
    }
  }

  // Загрузка избранных образов при изменении авторизации
  useEffect(() => {
    console.log('[Profile] useEffect for favorite outfits - isAuthenticated:', isAuthenticated, 'user?.id:', user?.id)
    if (isAuthenticated && user?.id) {
      console.log('[Profile] Calling loadFavoriteOutfits')
      loadFavoriteOutfits()
    } else {
      console.log('[Profile] Not authenticated or no user, clearing favorite outfits')
      setFavoriteOutfits([])
    }
  }, [isAuthenticated, user?.id])

  // Обновление избранных образов при фокусе на странице (когда пользователь возвращается на страницу)
  useEffect(() => {
    const handleFocus = () => {
      console.log('[Profile] Page focused, reloading favorite outfits')
      if (isAuthenticated && user?.id) {
        loadFavoriteOutfits()
      }
    }

    window.addEventListener('focus', handleFocus)
    return () => {
      window.removeEventListener('focus', handleFocus)
    }
  }, [isAuthenticated, user?.id])

  // Обновление избранных образов при видимости страницы (когда пользователь переключается на вкладку)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log('[Profile] Page became visible, reloading favorite outfits')
        if (isAuthenticated && user?.id) {
          loadFavoriteOutfits()
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isAuthenticated, user?.id])

  // Функция выхода из аккаунта
  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  // Функция сохранения только предпочтений
  const handleSavePreferences = async () => {
    if (!user?.id) return

    try {
      setLoading(true)

      // Получаем профиль пользователя
      let userProfile: any = null
      try {
        const profileResponse = await apiRequest(USER_ENDPOINTS.profileList, {
          method: 'GET',
        })

        if (profileResponse.ok) {
          const profileData_response = await profileResponse.json()
          userProfile = profileData_response.results?.find((p: any) => {
            const matchesId = p.user_id === user.id || p.user_id?.toString() === user.id?.toString()
            const matchesEmail = p.user === user.email || p.user === user.username
            return matchesId || matchesEmail
          })

          if (!userProfile && profileData_response.results && profileData_response.results.length > 0) {
            userProfile = profileData_response.results[0]
          }
        }
      } catch (err) {
        console.error('Error fetching profile for save:', err)
      }

      // Если профиль не найден, создаем его
      if (!userProfile) {
        try {
          const createResponse = await apiRequest(USER_ENDPOINTS.profileList, {
            method: 'POST',
            body: JSON.stringify({
              style_preferences: {
                styles: profileData.styles || [],
              },
            }),
          })

          if (createResponse.ok) {
            userProfile = await createResponse.json()
          }
        } catch (createErr) {
          console.error('Error creating profile:', createErr)
          throw createErr instanceof Error ? createErr : new Error('Не удалось создать профиль')
        }
      }

      if (!userProfile || !userProfile.id) {
        throw new Error('Профиль не найден')
      }

      // Обновляем только предпочтения (стили)
      const updateData: any = {
        style_preferences: {
          styles: profileData.styles || [],
        },
      }

      const updateResponse = await apiRequest(
        USER_ENDPOINTS.profileDetail(userProfile.id),
        {
          method: 'PATCH',
          body: JSON.stringify(updateData),
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )

      if (updateResponse.ok) {
        const updatedProfile = await updateResponse.json()

        // Обновляем profileData (только стили)
        setProfileData(prev => ({
          ...prev,
          styles: updatedProfile.style_preferences?.styles || prev.styles,
        }))

        // Сохраняем в localStorage
        const savedData = {
          ...profileData,
          styles: updatedProfile.style_preferences?.styles || profileData.styles,
        }

        try {
          localStorage.setItem('profileData', JSON.stringify(savedData))
        } catch (e) {
          console.error('Error saving to localStorage:', e)
        }

        if (refreshUser) {
          try {
            await refreshUser()
          } catch (refreshError) {
            console.warn('Failed to refresh user data:', refreshError)
          }
        }

        setSnackbar({ open: true, message: 'Предпочтения успешно сохранены', type: 'success' })
        setIsPreferencesModalOpen(false)
      } else {
        const errorText = await updateResponse.text()
        let errorMessage = 'Ошибка сохранения предпочтений'
        try {
          const errorData = JSON.parse(errorText)
          errorMessage = errorData.error || errorData.detail || errorMessage
        } catch {
          errorMessage = errorText || errorMessage
        }
        throw new Error(errorMessage)
      }
    } catch (error) {
      console.error('Error saving preferences:', error)
      const errorMessage = error instanceof Error ? error.message : 'Ошибка сохранения предпочтений'
      setSnackbar({
        open: true,
        message: errorMessage,
        type: 'error'
      })
    } finally {
      setLoading(false)
    }
  }

  // Функция сохранения профиля
  const handleSaveProfile = async () => {
    if (!user?.id) return

    try {
      setLoading(true)

      // Получаем профиль пользователя (используем кэшированные данные если есть)
      // Или получаем из уже загруженных данных
      let userProfile: any = null

      // Пытаемся найти профиль в уже загруженных данных
      try {
        const profileResponse = await apiRequest(USER_ENDPOINTS.profileList, {
          method: 'GET',
        })

        if (profileResponse.ok) {
          const profileData_response = await profileResponse.json()
          console.log('Profile list response:', profileData_response)
          console.log('Looking for user:', user.id, user.email)

          // Бэкенд фильтрует профили по текущему пользователю, поэтому проверяем:
          // 1. user_id (UUID) соответствует user.id
          // 2. user (StringRelatedField) соответствует user.email или user.username
          // 3. Или просто берем первый результат если бэкенд уже отфильтровал
          userProfile = profileData_response.results?.find((p: any) => {
            const matchesId = p.user_id === user.id || p.user_id?.toString() === user.id?.toString()
            const matchesEmail = p.user === user.email || p.user === user.username
            return matchesId || matchesEmail
          })

          // Если не нашли по совпадению, но есть результаты и бэкенд фильтрует по текущему пользователю,
          // то первый результат должен быть правильным (бэкенд вернет только профиль текущего пользователя)
          if (!userProfile && profileData_response.results && profileData_response.results.length > 0) {
            console.log('Profile not found by ID/email, using first result (backend filters by current user)')
            userProfile = profileData_response.results[0]
          }

          console.log('Found profile:', userProfile?.id)
        } else {
          console.error('Profile list request failed:', profileResponse.status, await profileResponse.text())
        }
      } catch (err) {
        console.error('Error fetching profile for save:', err)
      }

      // Если профиль все еще не найден, пробуем создать его
      if (!userProfile) {
        console.log('Profile not found after search, attempting to create...')
        try {
          // Создаем новый профиль с базовыми данными
          // Стили не включаем - они редактируются отдельно через предпочтения
          const createResponse = await apiRequest(USER_ENDPOINTS.profileList, {
            method: 'POST',
            body: JSON.stringify({
              size_preferences: {
                clothing: profileData.clothingSize || 'M',
                shoe: profileData.shoeSize || null,
                height: profileData.height || null,
              },
              bio: profileData.region || '',
            }),
          })

          if (createResponse.ok) {
            userProfile = await createResponse.json()
            console.log('Profile created successfully:', userProfile)
          } else {
            const errorText = await createResponse.text()
            let errorMessage = 'Не удалось создать профиль'
            try {
              const errorData = JSON.parse(errorText)
              errorMessage = errorData.detail || errorData.error || errorMessage
              // Если профиль уже существует, попробуем найти его еще раз
              if (errorMessage.includes('already exists') || errorMessage.includes('unique constraint')) {
                console.log('Profile already exists, trying to fetch again...')
                const retryResponse = await apiRequest(USER_ENDPOINTS.profileList, {
                  method: 'GET',
                })
                if (retryResponse.ok) {
                  const retryData = await retryResponse.json()
                  if (retryData.results && retryData.results.length > 0) {
                    userProfile = retryData.results[0]
                    console.log('Found existing profile after retry:', userProfile?.id)
                  }
                }
              }
            } catch (parseErr) {
              console.error('Error parsing error response:', parseErr)
            }

            // Если все еще нет профиля, выбрасываем ошибку
            if (!userProfile) {
              console.error('Error creating profile:', errorText)
              throw new Error(`${errorMessage}. Пожалуйста, обновите страницу и попробуйте снова.`)
            }
          }
        } catch (createErr) {
          console.error('Error creating profile:', createErr)
          // Если это ошибка о том что профиль уже существует, не выбрасываем ошибку
          // Просто продолжаем без профиля - возможно он уже создан
          if (!(createErr instanceof Error && createErr.message.includes('already exists'))) {
            throw createErr instanceof Error ? createErr : new Error('Не удалось создать профиль. Пожалуйста, обновите страницу.')
          }
        }
      }

      // Финальная проверка - если профиль все еще не найден, выбрасываем ошибку
      if (!userProfile || !userProfile.id) {
        throw new Error('Профиль не найден. Пожалуйста, обновите страницу и попробуйте снова.')
      }

      // Подготавливаем данные для обновления
      // КРИТИЧНО: Создаем правильную структуру данных для БД
      // Стили не включаем - они редактируются отдельно через предпочтения
      const updateData: any = {
        size_preferences: {
          clothing: profileData.clothingSize || 'M',
          shoe: profileData.shoeSize || null,
          height: profileData.height || null,
        },
        bio: profileData.region || '',
      }

      console.log('Preparing update data:', updateData)

      // Если нужно удалить аватар
      if (shouldDeleteAvatar) {
        console.log('🗑️ Deleting avatar from server')
        // Отправляем JSON запрос с avatar: null для удаления
        // Используем JSON вместо FormData, так как пустая строка в FormData не валидна для ImageField
        const deleteData = {
          ...updateData,
          avatar: null  // Явно устанавливаем null для удаления
        }

        const deleteResponse = await apiRequest(
          USER_ENDPOINTS.profileDetail(userProfile.id),
          {
            method: 'PATCH',
            body: JSON.stringify(deleteData),
            headers: {
              'Content-Type': 'application/json',
            },
          }
        )

        if (deleteResponse.ok) {
          const updatedProfile = await deleteResponse.json()
          console.log('✅ Avatar deleted successfully')

          // Обновляем состояние
          setProfileData(prev => ({
            ...prev,
            avatar: '', // Очищаем аватар
            clothingSize: updatedProfile.size_preferences?.clothing || prev.clothingSize,
            shoeSize: updatedProfile.size_preferences?.shoe || prev.shoeSize,
            height: updatedProfile.size_preferences?.height || prev.height,
            region: updatedProfile.bio || prev.region,
          }))

          setShouldDeleteAvatar(false) // Сбрасываем флаг
          setAvatarPreview('') // Очищаем предпросмотр
          setJustSaved(true)

          // Обновляем localStorage
          const savedData = {
            ...profileData,
            avatar: '',
            clothingSize: updatedProfile.size_preferences?.clothing || profileData.clothingSize,
            shoeSize: updatedProfile.size_preferences?.shoe ?? profileData.shoeSize,
            height: updatedProfile.size_preferences?.height ?? profileData.height,
            region: updatedProfile.bio || profileData.region,
            styles: profileData.styles,
          }

          try {
            localStorage.setItem('profileData', JSON.stringify(savedData))
            console.log('✅ Profile data saved to localStorage after avatar deletion')
          } catch (e) {
            console.error('Error saving to localStorage:', e)
          }

          // Обновляем глобальное состояние пользователя
          if (refreshUser) {
            setTimeout(() => {
              refreshUser()
            }, 300)
          }

          setSnackbar({ open: true, message: 'Профиль успешно сохранен. Аватар удален.', type: 'success' })
          setIsEditModalOpen(false)
          setLoading(false)
          return // Выходим из функции, так как уже сохранили
        } else {
          const errorText = await deleteResponse.text()
          let errorMessage = 'Ошибка удаления аватара'
          try {
            const errorData = JSON.parse(errorText)
            errorMessage = errorData.error || errorData.detail || errorMessage
          } catch {
            errorMessage = errorText || errorMessage
          }
          throw new Error(errorMessage)
        }
      }

      // Если есть новый аватар в предпросмотре, отправляем его
      if (avatarPreview && avatarPreview.startsWith('data:image')) {
        console.log('📸 Sending avatar preview to server')
        // Отправляем FormData с файлом
        const avatarFormData = new FormData()
        const response = await fetch(avatarPreview)
        const blob = await response.blob()
        // Генерируем уникальное имя файла для избежания кеширования
        const timestamp = Date.now()
        const randomId = Math.random().toString(36).substring(2, 9)
        const fileExtension = blob.type.split('/')[1] || 'jpg'
        const fileName = `avatar_${timestamp}_${randomId}.${fileExtension}`
        const file = new File([blob], fileName, { type: blob.type })
        avatarFormData.append('avatar', file)

        // Добавляем остальные данные профиля
        // КРИТИЧНО: JSON поля должны быть строками для FormData
        // Стили не включаем - они редактируются отдельно через предпочтения
        Object.keys(updateData).forEach(key => {
          if (key === 'size_preferences') {
            // JSON поля - сериализуем в строку
            const jsonValue = JSON.stringify(updateData[key])
            avatarFormData.append(key, jsonValue)
            console.log(`Added ${key} to FormData:`, jsonValue)
          } else {
            avatarFormData.append(key, String(updateData[key] || ''))
          }
        })

        const updateResponse = await apiRequest(
          USER_ENDPOINTS.profileDetail(userProfile.id),
          {
            method: 'PATCH',
            body: avatarFormData,
          }
        )

        if (updateResponse.ok) {
          const updatedProfile = await updateResponse.json()
          console.log('📸 Full updatedProfile response:', updatedProfile)

          // Обновляем URL аватара из ответа сервера
          let avatarUrl = ''
          if (updatedProfile.avatar) {
            // Если сервер вернул полный URL или относительный путь
            avatarUrl = updatedProfile.avatar.startsWith('http')
              ? updatedProfile.avatar
              : (updatedProfile.avatar.startsWith('/')
                ? `${API_URL}${updatedProfile.avatar}`
                : `${API_URL}/media/${updatedProfile.avatar}`)
            console.log('📸 Avatar URL from server:', updatedProfile.avatar)
            console.log('📸 Processed avatar URL:', avatarUrl)
          } else {
            // КРИТИЧНО: Если сервер не вернул аватар, но мы только что загрузили файл,
            // значит аватар был сохранен, но не вернулся в ответе
            // В этом случае нужно загрузить профиль заново или использовать предыдущий URL
            console.warn('⚠️ Server did not return avatar in response, but file was uploaded')
            // Пробуем использовать URL из предыдущего состояния, если он есть
            if (profileData.avatar && !profileData.avatar.startsWith('data:image')) {
              avatarUrl = profileData.avatar
              console.log('📸 Using previous avatar URL:', avatarUrl)
            } else {
              // Если предыдущего URL нет, нужно загрузить профиль заново
              console.log('📸 No previous avatar URL, will reload profile after save')
            }
          }

          // Обновляем profileData с новыми данными
          // КРИТИЧНО: profileData.avatar содержит только URL с сервера, НЕ data URL
          // Стили не обновляем - они редактируются отдельно через предпочтения
          const updatedData = {
            ...profileData,
            avatar: avatarUrl, // Только URL с сервера
            clothingSize: updatedProfile.size_preferences?.clothing || profileData.clothingSize,
            shoeSize: updatedProfile.size_preferences?.shoe ?? profileData.shoeSize,
            height: updatedProfile.size_preferences?.height ?? profileData.height,
            region: updatedProfile.bio || profileData.region,
            // Стили сохраняем из текущего состояния profileData
            styles: profileData.styles,
          }

          console.log('📸 Updated profileData.avatar:', updatedData.avatar)
          console.log('📸 Full updatedData:', updatedData)
          setProfileData(updatedData)
          setAvatarPreview('') // Очищаем предпросмотр после сохранения
          setShouldDeleteAvatar(false) // Сбрасываем флаг удаления
          setJustSaved(true) // Устанавливаем флаг что профиль только что сохранен

          // КРИТИЧНО: Принудительно обновляем изображение, добавляя timestamp к URL для обхода кеша
          if (updatedData.avatar) {
            // Убираем старый cache buster если есть
            const cleanUrl = updatedData.avatar.split('?')[0]
            const avatarWithCacheBuster = `${cleanUrl}?t=${Date.now()}&v=${Math.random().toString(36).substring(2, 9)}`
            console.log('📸 Avatar URL with cache buster:', avatarWithCacheBuster)
            // Обновляем сразу с cache buster
            setProfileData(prev => ({
              ...prev,
              avatar: avatarWithCacheBuster
            }))
          }

          // КРИТИЧНО: Сохраняем обновленные данные в localStorage
          try {
            localStorage.setItem('profileData', JSON.stringify(updatedData))
            console.log('✅ Profile data saved to localStorage after update (with avatar)')
          } catch (e) {
            console.error('Error saving to localStorage:', e)
          }

          // Обновляем глобальное состояние пользователя (для нового и удаленного аватара)
          if (refreshUser) {
            try {
              console.log('🔄 Refreshing user data in AuthContext...')
              setTimeout(async () => {
                await refreshUser()
                console.log('✅ User data refreshed in AuthContext')
              }, 300)
            } catch (refreshError) {
              console.warn('⚠️ Failed to refresh user data:', refreshError)
            }
          }

          setSnackbar({ open: true, message: 'Профиль успешно сохранен', type: 'success' })
          setIsEditModalOpen(false)

          // КРИТИЧНО: Если аватар не был возвращен в ответе, загружаем профиль заново
          if (!avatarUrl && avatarPreview) {
            console.log('📸 Avatar was uploaded but not in response, reloading profile...')
            setTimeout(async () => {
              try {
                const profileResponse = await apiRequest(USER_ENDPOINTS.profileList, {
                  method: 'GET',
                })
                if (profileResponse.ok) {
                  const profileData_response = await profileResponse.json()
                  const userProfile = profileData_response.results?.[0]
                  if (userProfile?.avatar) {
                    const reloadedAvatarUrl = userProfile.avatar.startsWith('http')
                      ? userProfile.avatar
                      : (userProfile.avatar.startsWith('/')
                        ? `${API_URL}${userProfile.avatar}`
                        : `${API_URL}/media/${userProfile.avatar}`)
                    console.log('📸 Reloaded avatar URL:', reloadedAvatarUrl)
                    setProfileData(prev => ({
                      ...prev,
                      avatar: reloadedAvatarUrl
                    }))
                  }
                }
              } catch (err) {
                console.error('Error reloading profile:', err)
              }
            }, 500)
          }

          // КРИТИЧНО: Принудительно обновляем состояние после небольшой задержки
          // чтобы убедиться, что все обновления применены
          setTimeout(() => {
            console.log('📸 Final state check after save:', {
              profileDataAvatar: updatedData.avatar?.substring(0, 50) || 'empty',
              userProfileAvatar: user?.profile?.avatar || 'empty'
            })
          }, 1000)
          setLoading(false) // КРИТИЧНО: выключаем загрузку чтобы профиль отобразился
        } else {
          const errorText = await updateResponse.text()
          let errorMessage = 'Ошибка сохранения профиля'
          try {
            const errorData = JSON.parse(errorText)
            errorMessage = errorData.error || errorData.detail || errorMessage
          } catch {
            errorMessage = errorText || errorMessage
          }
          throw new Error(errorMessage)
        }
      } else {
        // Обновляем без аватара (только другие данные)
        // КРИТИЧНО: Отправляем JSON напрямую, не FormData
        console.log('Sending JSON update (no avatar):', updateData)
        const updateResponse = await apiRequest(
          USER_ENDPOINTS.profileDetail(userProfile.id),
          {
            method: 'PATCH',
            body: JSON.stringify(updateData),
            headers: {
              'Content-Type': 'application/json',
            },
          }
        )

        if (updateResponse.ok) {
          const updatedProfile = await updateResponse.json()

          // Обновляем profileData с новыми данными (без аватара)
          // Стили не обновляем - они редактируются отдельно через предпочтения
          setProfileData(prev => ({
            ...prev,
            clothingSize: updatedProfile.size_preferences?.clothing || prev.clothingSize,
            shoeSize: updatedProfile.size_preferences?.shoe || prev.shoeSize,
            height: updatedProfile.size_preferences?.height || prev.height,
            region: updatedProfile.bio || prev.region,
          }))

          setJustSaved(true) // Устанавливаем флаг что профиль только что сохранен

          // КРИТИЧНО: Сохраняем обновленные данные в localStorage
          // Стили сохраняем из текущего состояния, так как они не обновляются через это сохранение
          const savedData = {
            ...profileData,
            clothingSize: updatedProfile.size_preferences?.clothing || profileData.clothingSize,
            shoeSize: updatedProfile.size_preferences?.shoe ?? profileData.shoeSize,
            height: updatedProfile.size_preferences?.height ?? profileData.height,
            region: updatedProfile.bio || profileData.region,
            // Стили сохраняем из текущего состояния profileData
            styles: profileData.styles,
          }

          try {
            localStorage.setItem('profileData', JSON.stringify(savedData))
            console.log('✅ Profile data saved to localStorage after update (no avatar)')
          } catch (e) {
            console.error('Error saving to localStorage:', e)
          }

          // Обновляем данные пользователя в AuthContext (если есть метод refreshUser)
          if (refreshUser) {
            try {
              await refreshUser()
              console.log('✅ User data refreshed in AuthContext')
            } catch (refreshError) {
              console.warn('⚠️ Failed to refresh user data:', refreshError)
            }
          }

          setSnackbar({ open: true, message: 'Профиль успешно сохранен', type: 'success' })
          setIsEditModalOpen(false)
          setLoading(false) // КРИТИЧНО: выключаем загрузку чтобы профиль отобразился
        } else {
          const errorText = await updateResponse.text()
          let errorMessage = 'Ошибка сохранения профиля'
          try {
            const errorData = JSON.parse(errorText)
            errorMessage = errorData.error || errorData.detail || errorMessage
          } catch {
            errorMessage = errorText || errorMessage
          }
          throw new Error(errorMessage)
        }
      }
    } catch (error) {
      console.error('Error saving profile:', error)
      const errorMessage = error instanceof Error ? error.message : 'Ошибка сохранения профиля'
      setSnackbar({
        open: true,
        message: errorMessage,
        type: 'error'
      })
      // Не закрываем модальное окно при ошибке, чтобы пользователь мог исправить и попробовать снова
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (localStorage.getItem('wasOAuthLogin')) {
      setSnackbar({ open: true, message: 'Вы успешно вошли', type: 'success' })
      localStorage.removeItem('wasOAuthLogin')
    }
  }, [])

  // Убраны таймауты - полагаемся на AuthContext для управления isLoading

  // Убрана задержка - показываем форму входа сразу если user нет

  // КРИТИЧНО: Показываем профиль ТОЛЬКО если user реально загружен
  // НЕ используем localStorage или profileData для определения авторизации
  // Если пользователь не авторизован - перенаправляем на /login
  useEffect(() => {
    // Если загрузка завершена и пользователь не авторизован - перенаправляем на /login
    if (!isLoading && !user && !isAuthenticated) {
      navigate('/login', { replace: true })
    }
  }, [isLoading, user, isAuthenticated, navigate])

  if (isLoading) {
    return (
      <section style={{ maxWidth: 1000, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <SectionHeader title="Профиль пользователя" subtitle="Загрузка данных..." />
        <Card>
          <div style={{ padding: 40, textAlign: 'center', color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
            Загрузка...
          </div>
        </Card>
      </section>
    )
  }

  if (!user) {
    // Показываем пустой экран во время редиректа (useEffect выполнит редирект)
    return null
  }

  // Показываем профиль ТОЛЬКО если user есть
  return (
    <section style={{ maxWidth: 1000, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <SectionHeader title="Профиль пользователя" subtitle={user?.username || user?.email ? `Профиль ${user.username || user.email}` : 'Настройки профиля'} />

      {/* Основная информация */}
      <Card>
        <div className="profile-header-grid" style={{ display: 'grid', gridTemplateColumns: '140px 1fr auto', gap: 20, alignItems: 'center', padding: 20 }}>
          <div style={{ width: 120, height: 120, borderRadius: '50%', overflow: 'hidden', border: `4px solid ${isDark ? '#5D5D72' : '#C8B3FD'}` }}>
            {(() => {
              // КРИТИЧНО: Используем profileData.avatar в приоритете, так как он обновляется сразу
              const avatarUrl = profileData.avatar || user?.profile?.avatar || ''
              const normalizedUrl = normalizeAvatarUrl(avatarUrl)
              // Упрощенная проверка - если есть любой из URL, показываем аватар
              const hasAvatar = Boolean(avatarUrl && avatarUrl.trim() !== '')

              console.log('🖼️ Rendering avatar check:', {
                originalUrl: avatarUrl,
                normalizedUrl: normalizedUrl,
                hasAvatar: hasAvatar,
                avatarUrlLength: avatarUrl?.length,
                normalizedUrlLength: normalizedUrl?.length,
                userAvatar: user?.profile?.avatar,
                profileDataAvatar: profileData.avatar,
                avatarJustUploaded: avatarJustUploaded
              })
              return hasAvatar
            })() ? (
              <img
                src={(() => {
                  // КРИТИЧНО: Используем profileData.avatar в приоритете, так как он обновляется сразу
                  const avatarUrl = profileData.avatar || user?.profile?.avatar
                  if (!avatarUrl) return ''

                  const normalizedUrl = normalizeAvatarUrl(avatarUrl)
                  if (!normalizedUrl) return ''

                  // Добавляем cache buster для обхода кеша браузера
                  // Если это data URL, возвращаем как есть
                  if (normalizedUrl.startsWith('data:')) {
                    return normalizedUrl
                  }

                  // Удаляем существующие параметры запроса и добавляем новый cache buster
                  const cleanUrl = normalizedUrl.split('?')[0]
                  const cacheBuster = avatarJustUploaded || justSaved ? Date.now() : Math.random()
                  const finalUrl = `${cleanUrl}?t=${cacheBuster}&v=${Math.random().toString(36).substring(2, 9)}`

                  console.log('🖼️ Avatar image src:', {
                    original: avatarUrl,
                    normalized: normalizedUrl,
                    final: finalUrl,
                    avatarJustUploaded,
                    justSaved
                  })

                  return finalUrl
                })()}
                alt="avatar"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                key={`avatar-main-${profileData.avatar || user?.profile?.avatar || 'none'}-${avatarUpdateKey}-${avatarJustUploaded ? 'uploaded' : 'normal'}-${justSaved ? 'saved' : 'normal'}`}
                onError={(e) => {
                  const attemptedSrc = e.currentTarget.src
                  const userAvatar = user?.profile?.avatar
                  const profileAvatar = profileData.avatar
                  const normalizedSrc = normalizeAvatarUrl(userAvatar || profileAvatar)
                  console.error('❌ Avatar image failed to load:', {
                    attemptedSrc,
                    userAvatar,
                    profileAvatar,
                    normalizedSrc,
                    note: 'Check if URL is correct and file exists on server'
                  })
                  // Пытаемся загрузить изображение напрямую для проверки
                  fetch(normalizedSrc)
                    .then(res => {
                      console.log('🔍 Direct fetch result:', {
                        status: res.status,
                        statusText: res.statusText,
                        contentType: res.headers.get('content-type'),
                        url: normalizedSrc
                      })
                    })
                    .catch(err => {
                      console.error('🔍 Direct fetch error:', err)
                    })
                  // Если изображение не загружается, скрываем его
                  e.currentTarget.style.display = 'none'
                }}
                onLoad={(e) => {
                  console.log('✅ Avatar image loaded successfully:', {
                    src: e.currentTarget.src,
                    naturalWidth: e.currentTarget.naturalWidth,
                    naturalHeight: e.currentTarget.naturalHeight
                  })
                  // Убеждаемся, что изображение видно после загрузки
                  e.currentTarget.style.display = 'block'
                  e.currentTarget.style.visibility = 'visible'
                  e.currentTarget.style.opacity = '1'
                }}
              />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: isDark ? '#5D5D72' : '#C8B3FD', color: isDark ? '#fff' : '#4E3B7B', fontSize: 48, fontWeight: 700 }}>
                {(user?.username || user?.email || 'U').charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 24, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
              {user?.username || user?.email || 'Пользователь'}
            </div>
            {user?.email && (
              <div style={{ opacity: .8, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', marginTop: 4 }}>
                {user.email}
              </div>
            )}
            {(profileData.clothingSize || profileData.height || profileData.shoeSize) && (
              <div style={{ opacity: .7, marginTop: 8, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                {profileData.clothingSize && `Размер: ${profileData.clothingSize}`}
                {profileData.height && ` · Рост: ${profileData.height} см`}
                {profileData.shoeSize && ` · Обувь: ${profileData.shoeSize}`}
              </div>
            )}
            <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {profileData.styles.map(tag => (
                <span key={tag} style={{ padding: '6px 12px', border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`, borderRadius: 999, fontSize: 13, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>{tag}</span>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexDirection: 'column' }}>
            <Button onClick={() => {
              setAvatarPreview('') // Очищаем предпросмотр при открытии модального окна
              setIsEditModalOpen(true)
            }}>
              {loading ? 'Сохранение...' : 'Редактировать'}
            </Button>
            {justSaved && (
              <div style={{
                padding: '8px 12px',
                borderRadius: 8,
                background: isDark ? 'rgba(76, 175, 80, 0.2)' : 'rgba(76, 175, 80, 0.1)',
                color: isDark ? '#81C784' : '#4CAF50',
                fontSize: 12,
                fontWeight: 600,
                textAlign: 'center',
                border: `1px solid ${isDark ? 'rgba(76, 175, 80, 0.3)' : 'rgba(76, 175, 80, 0.2)'}`
              }}>
                ✓ Сохранено
              </div>
            )}
            <Button variant="ghost" onClick={handleLogout} style={{ color: isDark ? '#ff6b6b' : '#d63031' }}>
              Выйти
            </Button>
          </div>
        </div>
      </Card>

      {/* Предпочтения */}
      <Card>
        <div style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Предпочтения</h2>
            <Button variant="ghost" size="md" onClick={() => setIsPreferencesModalOpen(true)}>
              Редактировать
            </Button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Стили */}
            {profileData.styles && profileData.styles.length > 0 && (
              <div>
                <div style={{ fontWeight: 700, marginBottom: 8, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Любимые стили</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {profileData.styles.map(style => (
                    <span key={style} style={{
                      padding: '8px 14px',
                      border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                      borderRadius: 999,
                      background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)',
                      color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                      fontSize: 14
                    }}>{style}</span>
                  ))}
                </div>
              </div>
            )}
            {(!profileData.styles || profileData.styles.length === 0) && (
              <div style={{ padding: 20, textAlign: 'center', opacity: 0.7, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                Предпочтения не указаны. Нажмите "Редактировать" чтобы добавить.
              </div>
            )}
          </div>
        </div>
      </Card>


      {/* Избранные образы - показываем только если пользователь авторизован */}
      {isAuthenticated && user && (
        <Card>
          <div style={{ padding: 20 }}>
            <h2 style={{ margin: 0, marginBottom: 16, fontSize: 20, fontWeight: 700, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Избранные образы</h2>
            {favoriteOutfitsLoading ? (
              <div style={{
                padding: 40,
                textAlign: 'center',
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                opacity: 0.7
              }}>
                Загрузка избранных образов...
              </div>
            ) : favoriteOutfits.length > 0 ? (
              <Grid cols={4} gap={16}>
                {favoriteOutfits.map((outfit) => {
                  console.log('[Profile] Rendering outfit:', outfit.id, outfit.name)
                  return (
                    <Card
                      key={outfit.id}
                      style={{
                        cursor: 'pointer',
                        transition: 'transform 0.2s, box-shadow 0.2s'
                      }}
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
                      onClick={() => setSelectedOutfit(outfit)}
                    >
                      {/* Отображаем только фотографии вещей */}
                      {outfit.outfit && outfit.outfit.length > 0 ? (
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, 1fr)',
                          gap: 4,
                          padding: 8,
                          background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
                          borderRadius: 12
                        }}>
                          {outfit.outfit.map((outfitItem: any, index: number) => {
                            const item = outfitItem
                            return (
                              <div
                                key={item.id || item.item_id || index}
                                style={{
                                  aspectRatio: '1',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)',
                                  borderRadius: 6,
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
                                  <div style={{ fontSize: 16, opacity: 0.5 }}>👕</div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      ) : outfit.image ? (
                        <div style={{
                          height: 180,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                          borderRadius: 12,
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
                          height: 180,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: isDark ? 'var(--color-tile)' : 'rgba(200,179,253,0.1)',
                          borderRadius: 12
                        }}>
                          <div style={{ textAlign: 'center', color: isDark ? 'var(--color-text)' : 'var(--color-text)' }}>
                            <div style={{ fontSize: 48, marginBottom: 8 }}>👔</div>
                            <div style={{ fontSize: 14, opacity: .7 }}>Образ</div>
                          </div>
                        </div>
                      )}
                    </Card>
                  )
                })}
              </Grid>
            ) : (
              <div style={{
                padding: 40,
                textAlign: 'center',
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                opacity: 0.7
              }}>
                Пока нет избранных образов. Создайте образы на странице "Создать образ" и добавьте их в избранные.
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Привязанные соц.сети */}
      <LinkedAccounts />

      {/* Модальное окно с деталями образа */}
      {selectedOutfit && (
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
            zIndex: 1001,
            padding: 20
          }}
          onClick={() => setSelectedOutfit(null)}
        >
          <div
            className="outfit-details-modal"
            style={{
              background: isDark ? 'var(--color-surface)' : 'var(--color-surface)',
              borderRadius: 16,
              padding: 24,
              maxWidth: 600,
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedOutfit(null)}
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                background: 'transparent',
                border: 'none',
                fontSize: 24,
                cursor: 'pointer',
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                opacity: 0.7,
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                transition: 'opacity 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
            >
              ×
            </button>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 24, marginBottom: 8, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                {selectedOutfit.name}
              </div>
              <div style={{ opacity: 0.8, fontSize: 14, whiteSpace: 'pre-line', color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                {selectedOutfit.description}
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${selectedOutfit.outfit?.length || 3}, 1fr)`,
              gap: 12,
              marginBottom: 20,
              maxWidth: '100%'
            }}>
              {selectedOutfit.outfit && selectedOutfit.outfit.length > 0 ? (
                selectedOutfit.outfit.map((outfitItem: any, index: number) => {
                  const item = outfitItem
                  const rawCategory = item.category_name || outfitItem.category || outfitItem.features?.garment_type || 'Вещь'
                  // Форматируем категорию для отображения
                  const category = rawCategory === 'верхняя_одежда' ? 'Верхняя одежда' :
                    rawCategory === 'верх' ? 'Верх' :
                      rawCategory === 'низ' ? 'Низ' :
                        rawCategory === 'обувь' ? 'Обувь' : rawCategory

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
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.2)',
                        borderRadius: 8,
                        padding: 12,
                        gap: 8
                      }}
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name || category}
                          style={{
                            width: '100%',
                            aspectRatio: '1',
                            objectFit: 'cover',
                            borderRadius: 4
                          }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                      ) : (
                        <div style={{ width: '100%', aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, opacity: 0.5 }}>{categoryIcon}</div>
                      )}
                      <div style={{ fontSize: 12, fontWeight: 600, textAlign: 'center', color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                        {item.name || category}
                      </div>
                      {item.color && (
                        <div style={{ fontSize: 11, opacity: 0.7, textAlign: 'center', color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                          {item.color} • {item.style || 'casual'}
                        </div>
                      )}
                    </div>
                  )
                })
              ) : null}
            </div>

            {selectedOutfit.confidence && (
              <div style={{ marginBottom: 12, fontSize: 14, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                <strong>Уверенность AI:</strong> {(selectedOutfit.confidence * 100).toFixed(0)}%
              </div>
            )}

            {selectedOutfit.compatibility_analysis && (() => {
              const score = selectedOutfit.compatibility_analysis.compatibility_score * 100
              const scoreColor = score >= 70 ? (isDark ? '#81C784' : '#4CAF50') : score >= 50 ? (isDark ? '#FFB74D' : '#FF9800') : (isDark ? '#E57373' : '#F44336')
              return (
                <div style={{
                  marginBottom: 20,
                  padding: 20,
                  background: isDark
                    ? 'linear-gradient(135deg, rgba(93,93,114,0.15) 0%, rgba(68,69,89,0.1) 100%)'
                    : 'linear-gradient(135deg, rgba(200,179,253,0.15) 0%, rgba(255,255,255,0.5) 100%)',
                  borderRadius: 12,
                  border: `1px solid ${isDark ? 'rgba(93,93,114,0.4)' : 'rgba(200,179,253,0.3)'}`,
                  boxShadow: isDark
                    ? '0 4px 12px rgba(0,0,0,0.2)'
                    : '0 4px 12px rgba(78,59,123,0.1)'
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 16,
                    paddingBottom: 12,
                    borderBottom: `2px solid ${isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.3)'}`
                  }}>
                    <div style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 18
                    }}>
                      🔍
                    </div>
                    <div style={{
                      fontSize: 18,
                      fontWeight: 700,
                      letterSpacing: '0.5px',
                      color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
                    }}>
                      Анализ совместимости
                    </div>
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8
                    }}>
                      <span style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: isDark ? 'rgba(255,255,255,0.8)' : 'rgba(78,59,123,0.8)'
                      }}>
                        Общая совместимость
                      </span>
                      <span style={{
                        fontSize: 20,
                        fontWeight: 700,
                        color: scoreColor
                      }}>
                        {score.toFixed(1)}%
                      </span>
                    </div>
                    <div style={{
                      width: '100%',
                      height: 8,
                      borderRadius: 4,
                      background: isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.2)',
                      overflow: 'hidden',
                      position: 'relative'
                    }}>
                      <div style={{
                        width: `${score}%`,
                        height: '100%',
                        background: `linear-gradient(90deg, ${scoreColor} 0%, ${scoreColor}dd 100%)`,
                        borderRadius: 4,
                        transition: 'width 0.3s ease',
                        boxShadow: `0 0 8px ${scoreColor}40`
                      }} />
                    </div>
                  </div>

                  {selectedOutfit.compatibility_analysis.recommendations && selectedOutfit.compatibility_analysis.recommendations.length > 0 && (
                    <div>
                      <div style={{
                        fontSize: 14,
                        fontWeight: 700,
                        marginBottom: 12,
                        color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8
                      }}>
                        <span>💡</span>
                        <span>Рекомендации</span>
                      </div>
                      <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10
                      }}>
                        {selectedOutfit.compatibility_analysis.recommendations.map((rec: string, idx: number) => {
                          // Убираем эмодзи из начала текста, если они есть
                          const cleanText = rec.replace(/^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\s]+/u, '').trim()
                          // Определяем иконку на основе текста или индекса
                          const getIcon = () => {
                            if (cleanText.toLowerCase().includes('совместимость') || cleanText.toLowerCase().includes('средн')) {
                              return '⚠️'
                            }
                            return '💡'
                          }
                          return (
                            <div
                              key={idx}
                              style={{
                                padding: '12px 16px',
                                background: isDark ? 'rgba(93,93,114,0.2)' : 'rgba(200,179,253,0.15)',
                                borderRadius: 8,
                                border: `1px solid ${isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.25)'}`,
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 10,
                                transition: 'all 0.2s'
                              }}
                            >
                              <span style={{
                                fontSize: 16,
                                marginTop: 2,
                                flexShrink: 0
                              }}>
                                {getIcon()}
                              </span>
                              <span style={{
                                fontSize: 14,
                                lineHeight: 1.6,
                                color: isDark ? 'rgba(255,255,255,0.9)' : 'rgba(78,59,123,0.9)'
                              }}>
                                {cleanText}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}

            {selectedOutfit.occasion && (
              <div style={{ marginBottom: 20, fontSize: 14, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>
                <strong>Повод:</strong> {selectedOutfit.occasion}
              </div>
            )}

            <Button
              variant="ghost"
              onClick={async (e) => {
                e.stopPropagation()
                try {
                  const response = await apiRequest(OUTFIT_ENDPOINTS.outfitToggleFavorite(selectedOutfit.id), {
                    method: 'DELETE',
                    headers: {
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                      user_id: user?.id
                    })
                  })
                  if (response.ok) {
                    // Перезагружаем список избранных образов
                    await loadFavoriteOutfits()
                    setSelectedOutfit(null)
                    setSnackbar({ open: true, message: 'Образ удален из избранного', type: 'success' })
                  } else {
                    setSnackbar({ open: true, message: 'Ошибка при удалении из избранного', type: 'error' })
                  }
                } catch (error) {
                  console.error('Error removing from favorites:', error)
                  setSnackbar({ open: true, message: 'Ошибка при удалении из избранного', type: 'error' })
                }
              }}
              style={{
                width: '100%',
                marginTop: 16
              }}
            >
              Удалить из избранного
            </Button>
          </div>
        </div>
      )}

      {/* Модальное окно редактирования */}
      {isEditModalOpen && (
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
            zIndex: 1001,
            padding: 20
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsEditModalOpen(false)
            }
          }}
        >
          <Card className="profile-modal-content" style={{
            maxWidth: 600,
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            position: 'relative'
          }}>
            <div style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Редактировать профиль</h2>
                <button
                  onClick={() => {
                    setAvatarPreview('') // Очищаем предпросмотр при закрытии без сохранения
                    setIsEditModalOpen(false)
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    fontSize: 24,
                    cursor: 'pointer',
                    color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                    padding: '4px 8px',
                    lineHeight: 1
                  }}
                >
                  ×
                </button>
              </div>

              <form onSubmit={async (e) => {
                e.preventDefault()
                await handleSaveProfile()
              }} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Аватар */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                  <div style={{
                    width: 120,
                    height: 120,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: `4px solid ${isDark ? '#5D5D72' : '#C8B3FD'}`
                  }}>
                    {(() => {
                      // В модальном окне: показываем предпросмотр если есть, иначе URL с сервера
                      // КРИТИЧНО: Используем profileData.avatar в приоритете, так как он обновляется сразу
                      const avatarUrl = profileData.avatar || user?.profile?.avatar || ''
                      const hasAvatar = Boolean(avatarPreview || (avatarUrl && avatarUrl.trim() !== ''))

                      console.log('🖼️ Modal avatar check:', {
                        avatarPreview: avatarPreview ? 'has preview' : 'no preview',
                        avatarUrl: avatarUrl,
                        hasAvatar: hasAvatar,
                        profileDataAvatar: profileData.avatar,
                        userAvatar: user?.profile?.avatar
                      })

                      return hasAvatar
                    })() ? (
                      <img
                        src={(() => {
                          // Если есть preview (data URL), используем его
                          if (avatarPreview) {
                            return avatarPreview
                          }

                          // КРИТИЧНО: Используем profileData.avatar в приоритете
                          const avatarUrl = profileData.avatar || user?.profile?.avatar
                          if (!avatarUrl) return ''

                          const normalizedUrl = normalizeAvatarUrl(avatarUrl)
                          if (!normalizedUrl) return ''

                          // Добавляем cache buster для обхода кеша браузера
                          if (normalizedUrl.startsWith('data:')) {
                            return normalizedUrl
                          }

                          // Удаляем существующие параметры запроса и добавляем новый cache buster
                          const cleanUrl = normalizedUrl.split('?')[0]
                          const cacheBuster = avatarJustUploaded || justSaved ? Date.now() : Math.random()
                          const finalUrl = `${cleanUrl}?t=${cacheBuster}&v=${Math.random().toString(36).substring(2, 9)}`

                          console.log('🖼️ Modal avatar image src:', {
                            original: avatarUrl,
                            normalized: normalizedUrl,
                            final: finalUrl,
                            avatarJustUploaded,
                            justSaved
                          })

                          return finalUrl
                        })()}
                        alt="avatar"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        key={`avatar-modal-${avatarPreview ? 'preview-' + avatarPreview.substring(0, 20) : (profileData.avatar || user?.profile?.avatar || 'none')}-${avatarUpdateKey}-${avatarJustUploaded ? 'uploaded' : 'normal'}-${justSaved ? 'saved' : 'normal'}`}
                        onError={(e) => {
                          const attemptedSrc = e.currentTarget.src
                          console.error('❌ Avatar preview failed to load:', {
                            avatarPreview: avatarPreview ? 'has preview (data URL)' : 'no preview',
                            userAvatar: user?.profile?.avatar || 'none',
                            profileDataAvatar: profileData.avatar || 'none',
                            attemptedSrc: attemptedSrc,
                            error: 'Image failed to load - check network tab for details'
                          })
                          // При ошибке загрузки пробуем обновить URL
                          const img = e.target as HTMLImageElement
                          const currentSrc = img.src
                          if (!currentSrc.includes('?t=')) {
                            img.src = `${currentSrc}${currentSrc.includes('?') ? '&' : '?'}t=${Date.now()}`
                          } else {
                            // Если уже есть cache buster, скрываем изображение
                            e.currentTarget.style.display = 'none'
                          }
                        }}
                        onLoad={(e) => {
                          console.log('✅ Avatar preview loaded successfully:', {
                            src: e.currentTarget.src,
                            naturalWidth: e.currentTarget.naturalWidth,
                            naturalHeight: e.currentTarget.naturalHeight
                          })
                          // Убеждаемся, что изображение видно после загрузки
                          e.currentTarget.style.display = 'block'
                          e.currentTarget.style.visibility = 'visible'
                          e.currentTarget.style.opacity = '1'
                        }}
                      />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: isDark ? '#5D5D72' : '#C8B3FD', color: isDark ? '#fff' : '#4E3B7B', fontSize: 48, fontWeight: 700 }}>
                        {(user?.username || user?.email || 'U').charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', maxWidth: '400px' }}>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          // Проверяем тип файла
                          if (!file.type.startsWith('image/')) {
                            setSnackbar({
                              open: true,
                              message: 'Выберите изображение',
                              type: 'error'
                            })
                            // Сбрасываем input
                            if (e.target) {
                              e.target.value = ''
                            }
                            return
                          }

                          try {
                            // Функция сжатия изображения
                            const compressImage = (file: File, maxWidth: number = 400, maxHeight: number = 400, quality: number = 0.8): Promise<string> => {
                              return new Promise((resolve, reject) => {
                                const reader = new FileReader()
                                reader.onload = (e) => {
                                  const img = new Image()
                                  img.onload = () => {
                                    // Вычисляем новые размеры с сохранением пропорций
                                    let width = img.width
                                    let height = img.height

                                    if (width > maxWidth || height > maxHeight) {
                                      const ratio = Math.min(maxWidth / width, maxHeight / height)
                                      width = width * ratio
                                      height = height * ratio
                                    }

                                    // Создаем canvas для сжатия
                                    const canvas = document.createElement('canvas')
                                    canvas.width = width
                                    canvas.height = height
                                    const ctx = canvas.getContext('2d')

                                    if (!ctx) {
                                      reject(new Error('Не удалось создать canvas'))
                                      return
                                    }

                                    // Рисуем изображение на canvas
                                    ctx.drawImage(img, 0, 0, width, height)

                                    // Конвертируем в data URL с качеством
                                    const dataUrl = canvas.toDataURL('image/jpeg', quality)
                                    resolve(dataUrl)
                                  }
                                  img.onerror = () => reject(new Error('Ошибка загрузки изображения'))
                                  img.src = e.target?.result as string
                                }
                                reader.onerror = () => reject(new Error('Ошибка чтения файла'))
                                reader.readAsDataURL(file)
                              })
                            }

                            // Сжимаем изображение до 400x400px с качеством 80%
                            const compressedDataUrl = await compressImage(file, 400, 400, 0.8)

                            // Проверяем размер после сжатия (макс 1MB после сжатия)
                            const sizeInBytes = (compressedDataUrl.length * 3) / 4 // Примерный размер base64
                            let finalPreview = compressedDataUrl
                            if (sizeInBytes > 1024 * 1024) {
                              // Если все еще большой, сжимаем сильнее
                              finalPreview = await compressImage(file, 300, 300, 0.7)
                            }

                            // Сразу обновляем UI - показываем preview
                            setAvatarPreview(finalPreview)
                            console.log('📸 Avatar preview set (data URL):', finalPreview.substring(0, 50) + '...')

                            // Показываем индикатор загрузки
                            setLoading(true)

                            // Сбрасываем input после успешной обработки
                            if (e.target) {
                              e.target.value = ''
                            }

                            // Сразу отправляем аватар на сервер
                            try {
                              // Получаем профиль пользователя
                              const profileResponse = await apiRequest(USER_ENDPOINTS.profileList, {
                                method: 'GET',
                              })

                              if (profileResponse.ok) {
                                const profileData_response = await profileResponse.json()
                                const userProfile = profileData_response.results?.find((p: any) => {
                                  const matchesId = p.user_id === user?.id || p.user_id?.toString() === user?.id?.toString()
                                  const matchesEmail = p.user === user?.email || p.user === user?.username
                                  return matchesId || matchesEmail
                                }) || profileData_response.results?.[0]

                                if (userProfile?.id) {
                                  // Создаем FormData с файлом
                                  const avatarFormData = new FormData()
                                  const response = await fetch(finalPreview)
                                  const blob = await response.blob()

                                  // Генерируем уникальное имя файла
                                  const timestamp = Date.now()
                                  const randomId = Math.random().toString(36).substring(2, 9)
                                  const fileExtension = blob.type.split('/')[1] || 'jpg'
                                  const fileName = `avatar_${timestamp}_${randomId}.${fileExtension}`
                                  const fileForUpload = new File([blob], fileName, { type: blob.type })

                                  avatarFormData.append('avatar', fileForUpload)

                                  // Отправляем запрос на загрузку аватара сразу
                                  const updateResponse = await apiRequest(
                                    USER_ENDPOINTS.profileDetail(userProfile.id),
                                    {
                                      method: 'PATCH',
                                      body: avatarFormData,
                                    }
                                  )

                                  if (updateResponse.ok) {
                                    const updatedProfile = await updateResponse.json()
                                    console.log('✅ Avatar uploaded successfully:', updatedProfile)

                                    // Обновляем URL аватара из ответа сервера
                                    let avatarUrl = ''
                                    if (updatedProfile.avatar) {
                                      avatarUrl = updatedProfile.avatar.startsWith('http')
                                        ? updatedProfile.avatar
                                        : (updatedProfile.avatar.startsWith('/')
                                          ? `${API_URL}${updatedProfile.avatar}`
                                          : `${API_URL}/media/${updatedProfile.avatar}`)
                                    }

                                    console.log('📸 Processed avatar URL:', avatarUrl)

                                    // КРИТИЧНО: Сохраняем чистый URL БЕЗ cache buster в profileData
                                    // Cache buster будет добавляться динамически в компоненте
                                    // Это гарантирует, что URL всегда актуальный

                                    // Обновляем состояние с чистым URL
                                    const newProfileData = {
                                      ...profileData,
                                      avatar: avatarUrl, // Сохраняем чистый URL без cache buster
                                      clothingSize: updatedProfile.size_preferences?.clothing || profileData.clothingSize,
                                      shoeSize: updatedProfile.size_preferences?.shoe || profileData.shoeSize,
                                      height: updatedProfile.size_preferences?.height || profileData.height,
                                      region: updatedProfile.bio || profileData.region,
                                    }

                                    console.log('📸 Updating profileData with avatar URL:', avatarUrl)
                                    console.log('📸 New profileData:', newProfileData)

                                    // Очищаем preview, так как теперь используем URL с сервера
                                    setAvatarPreview('')

                                    // Устанавливаем флаги для принудительной перерисовки ПЕРЕД обновлением profileData
                                    setAvatarJustUploaded(true) // Предотвращаем перезапись из AuthContext
                                    setJustSaved(true)

                                    // Обновляем состояние с новым аватаром
                                    setProfileData(newProfileData)

                                    // Принудительная перерисовка через обновление ключа
                                    setAvatarUpdateKey(prev => prev + 1)

                                    console.log('📸 State updated, avatar should render now')

                                    // Дополнительная принудительная перерисовка через небольшую задержку
                                    setTimeout(() => {
                                      setAvatarUpdateKey(prev => prev + 1)
                                      console.log('📸 Force refresh triggered')
                                    }, 100)

                                    // Обновляем localStorage
                                    try {
                                      localStorage.setItem('profileData', JSON.stringify(newProfileData))
                                      console.log('✅ Profile data saved to localStorage with new avatar:', avatarUrl)
                                    } catch (e) {
                                      console.error('Error saving to localStorage:', e)
                                    }

                                    // Обновляем глобальное состояние пользователя СРАЗУ
                                    if (refreshUser) {
                                      // Вызываем refreshUser сразу, не ждем
                                      try {
                                        await refreshUser()
                                        console.log('✅ User data refreshed in AuthContext')

                                        // После обновления user.profile.avatar, сбрасываем флаг через небольшую задержку
                                        // чтобы позволить синхронизацию в будущем
                                        setTimeout(() => {
                                          setAvatarJustUploaded(false)
                                          console.log('📸 Avatar upload flag reset, sync enabled')
                                        }, 2000)
                                      } catch (refreshError) {
                                        console.warn('⚠️ Failed to refresh user data:', refreshError)
                                        // Пробуем еще раз через небольшую задержку
                                        setTimeout(async () => {
                                          try {
                                            await refreshUser()
                                            console.log('✅ User data refreshed in AuthContext (retry)')
                                            setTimeout(() => {
                                              setAvatarJustUploaded(false)
                                            }, 2000)
                                          } catch (retryError) {
                                            console.error('❌ Failed to refresh user data on retry:', retryError)
                                            // Сбрасываем флаг даже при ошибке
                                            setAvatarJustUploaded(false)
                                          }
                                        }, 500)
                                      }
                                    } else {
                                      // Если refreshUser недоступен, просто сбрасываем флаг через задержку
                                      setTimeout(() => {
                                        setAvatarJustUploaded(false)
                                      }, 2000)
                                    }

                                    // Сбрасываем флаг justSaved через небольшую задержку
                                    setTimeout(() => {
                                      setJustSaved(false)
                                    }, 1000)

                                    setSnackbar({
                                      open: true,
                                      message: 'Аватар успешно загружен',
                                      type: 'success'
                                    })
                                    setLoading(false)
                                  } else {
                                    // Если загрузка не удалась, показываем ошибку, но оставляем preview
                                    const errorText = await updateResponse.text()
                                    let errorMessage = 'Ошибка загрузки аватара'
                                    try {
                                      const errorData = JSON.parse(errorText)
                                      errorMessage = errorData.error || errorData.detail || errorMessage
                                    } catch {
                                      errorMessage = errorText || errorMessage
                                    }

                                    setSnackbar({
                                      open: true,
                                      message: errorMessage + '. Нажмите "Сохранить" чтобы попробовать снова.',
                                      type: 'error'
                                    })
                                    setLoading(false)
                                  }
                                } else {
                                  // Если профиль не найден, просто сохраняем preview для сохранения позже
                                  setSnackbar({
                                    open: true,
                                    message: 'Фото готово. Нажмите "Сохранить" чтобы применить изменения.',
                                    type: 'success'
                                  })
                                  setLoading(false)
                                }
                              } else {
                                // Если не удалось получить профиль, просто сохраняем preview
                                setSnackbar({
                                  open: true,
                                  message: 'Фото готово. Нажмите "Сохранить" чтобы применить изменения.',
                                  type: 'success'
                                })
                                setLoading(false)
                              }
                            } catch (uploadError) {
                              // В случае ошибки загрузки сохраняем preview для сохранения позже
                              console.error('Error uploading avatar immediately:', uploadError)
                              setSnackbar({
                                open: true,
                                message: 'Фото готово. Нажмите "Сохранить" чтобы применить изменения.',
                                type: 'success'
                              })
                              setLoading(false)
                            }
                          } catch (error) {
                            console.error('Error compressing image:', error)
                            setSnackbar({
                              open: true,
                              message: error instanceof Error ? error.message : 'Ошибка при обработке изображения',
                              type: 'error'
                            })
                            // Сбрасываем input при ошибке
                            if (e.target) {
                              e.target.value = ''
                            }
                          }
                        }
                      }}
                      style={{ display: 'none' }}
                      id="avatar-upload"
                    />
                    <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                      <label htmlFor="avatar-upload" style={{ cursor: 'pointer', flex: 1 }}>
                        <Button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault()
                            document.getElementById('avatar-upload')?.click()
                          }}
                          style={{ width: '100%' }}
                        >
                          📷 {(avatarPreview || profileData.avatar || user?.profile?.avatar) ? 'Изменить фото' : 'Загрузить фото'}
                        </Button>
                      </label>
                      {(avatarPreview || profileData.avatar || user?.profile?.avatar) && (
                        <Button
                          variant="ghost"
                          type="button"
                          onClick={async () => {
                            // Сразу обновляем UI - убираем аватар из видимости
                            setAvatarPreview('') // Очищаем предпросмотр
                            setProfileData(prev => ({ ...prev, avatar: '' })) // Очищаем аватар в профиле
                            setShouldDeleteAvatar(true) // Устанавливаем флаг удаления для сохранения

                            // Если есть профиль, сразу отправляем запрос на удаление
                            try {
                              // Получаем профиль пользователя
                              const profileResponse = await apiRequest(USER_ENDPOINTS.profileList, {
                                method: 'GET',
                              })

                              if (profileResponse.ok) {
                                const profileData_response = await profileResponse.json()
                                const userProfile = profileData_response.results?.find((p: any) => {
                                  const matchesId = p.user_id === user?.id || p.user_id?.toString() === user?.id?.toString()
                                  const matchesEmail = p.user === user?.email || p.user === user?.username
                                  return matchesId || matchesEmail
                                }) || profileData_response.results?.[0]

                                if (userProfile?.id) {
                                  // Отправляем запрос на удаление аватара сразу
                                  const deleteData = {
                                    avatar: null
                                  }

                                  const deleteResponse = await apiRequest(
                                    USER_ENDPOINTS.profileDetail(userProfile.id),
                                    {
                                      method: 'PATCH',
                                      body: JSON.stringify(deleteData),
                                      headers: {
                                        'Content-Type': 'application/json',
                                      },
                                    }
                                  )

                                  if (deleteResponse.ok) {
                                    const updatedProfile = await deleteResponse.json()

                                    // Обновляем состояние
                                    setProfileData(prev => ({
                                      ...prev,
                                      avatar: '', // Очищаем аватар
                                      clothingSize: updatedProfile.size_preferences?.clothing || prev.clothingSize,
                                      shoeSize: updatedProfile.size_preferences?.shoe || prev.shoeSize,
                                      height: updatedProfile.size_preferences?.height || prev.height,
                                      region: updatedProfile.bio || prev.region,
                                    }))

                                    // Обновляем localStorage
                                    const savedData = {
                                      ...profileData,
                                      avatar: '',
                                    }

                                    try {
                                      localStorage.setItem('profileData', JSON.stringify(savedData))
                                    } catch (e) {
                                      console.error('Error saving to localStorage:', e)
                                    }

                                    // Обновляем глобальное состояние пользователя
                                    if (refreshUser) {
                                      setTimeout(() => {
                                        refreshUser()
                                      }, 300)
                                    }

                                    setShouldDeleteAvatar(false) // Сбрасываем флаг
                                    setSnackbar({
                                      open: true,
                                      message: 'Аватар успешно удален',
                                      type: 'success'
                                    })
                                  } else {
                                    // Если запрос не удался, показываем ошибку
                                    const errorText = await deleteResponse.text()
                                    let errorMessage = 'Ошибка удаления аватара'
                                    try {
                                      const errorData = JSON.parse(errorText)
                                      errorMessage = errorData.error || errorData.detail || errorMessage
                                    } catch {
                                      errorMessage = errorText || errorMessage
                                    }

                                    // Восстанавливаем аватар в UI если удаление не удалось
                                    setProfileData(prev => ({
                                      ...prev,
                                      avatar: user?.profile?.avatar || prev.avatar
                                    }))

                                    setShouldDeleteAvatar(false)
                                    setSnackbar({
                                      open: true,
                                      message: errorMessage,
                                      type: 'error'
                                    })
                                  }
                                } else {
                                  // Если профиль не найден, просто устанавливаем флаг для сохранения
                                  setSnackbar({
                                    open: true,
                                    message: 'Нажмите "Сохранить" чтобы удалить фото',
                                    type: 'success'
                                  })
                                }
                              } else {
                                // Если не удалось получить профиль, просто устанавливаем флаг
                                setSnackbar({
                                  open: true,
                                  message: 'Нажмите "Сохранить" чтобы удалить фото',
                                  type: 'success'
                                })
                              }
                            } catch (error) {
                              // В случае ошибки просто устанавливаем флаг для сохранения
                              console.error('Error deleting avatar immediately:', error)
                              setSnackbar({
                                open: true,
                                message: 'Нажмите "Сохранить" чтобы удалить фото',
                                type: 'success'
                              })
                            }
                          }}
                          style={{ color: isDark ? '#ff6b6b' : '#d63031' }}
                        >
                          Удалить
                        </Button>
                      )}
                    </div>
                    {avatarPreview && (
                      <div style={{
                        fontSize: 12,
                        color: isDark ? 'rgba(200,179,253,0.7)' : 'rgba(78,59,123,0.7)',
                        textAlign: 'center'
                      }}>
                        Новое фото выбрано
                      </div>
                    )}
                  </div>
                </div>

                {/* Имя и Email */}
                <div className="profile-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontWeight: 700 }}>Имя</label>
                    <input
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      required
                      style={{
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
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontWeight: 700 }}>Email</label>
                    <input
                      type="email"
                      value={profileData.email}
                      onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                      required
                      style={{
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
                </div>

                {/* Размеры */}
                <div className="profile-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontWeight: 700 }}>Размер одежды</label>
                    <select
                      value={profileData.clothingSize}
                      onChange={(e) => setProfileData({ ...profileData, clothingSize: e.target.value })}
                      style={{
                        padding: '12px 14px',
                        borderRadius: isDark ? 0 : 12,
                        border: isDark ? 'none' : '1px solid rgba(78,59,123,0.25)',
                        borderBottom: isDark ? '1px solid #5D5D72' : 'none',
                        background: isDark ? 'transparent' : 'var(--color-surface)'
                      }}
                      onFocus={(e) => { if (isDark) { e.currentTarget.style.borderBottomColor = '#5D5D72'; e.currentTarget.style.borderBottomWidth = '2px' } else { e.currentTarget.style.borderColor = '#4E3B7B'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(78,59,123,0.1)' } }}
                      onBlur={(e) => { if (isDark) { e.currentTarget.style.borderBottomColor = '#5D5D72'; e.currentTarget.style.borderBottomWidth = '1px' } else { e.currentTarget.style.borderColor = 'rgba(78,59,123,0.2)'; e.currentTarget.style.boxShadow = 'none' } }}
                    >
                      {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontWeight: 700 }}>Размер обуви</label>
                    <input
                      type="number"
                      min={30}
                      max={50}
                      value={profileData.shoeSize}
                      onChange={(e) => setProfileData({ ...profileData, shoeSize: parseInt(e.target.value) || 0 })}
                      style={{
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
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontWeight: 700 }}>Рост (см)</label>
                    <input
                      type="number"
                      min={140}
                      max={220}
                      value={profileData.height}
                      onChange={(e) => setProfileData({ ...profileData, height: parseInt(e.target.value) || 0 })}
                      style={{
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
                </div>

                {/* Регион и религия */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, position: 'relative' }}>
                    <label style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontWeight: 700 }}>Регион</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        value={profileData.region}
                        onChange={(e) => {
                          const value = e.target.value
                          setProfileData({ ...profileData, region: value })

                          // Фильтруем предложения по введенному тексту
                          if (value.length > 0) {
                            const filtered = REGION_DICTIONARY.filter(item =>
                              item.toLowerCase().startsWith(value.toLowerCase())
                            ).slice(0, 10) // Показываем максимум 10 предложений
                            setRegionSuggestions(filtered)
                            setShowRegionSuggestions(filtered.length > 0)
                          } else {
                            setRegionSuggestions([])
                            setShowRegionSuggestions(false)
                          }
                        }}
                        onFocus={(e) => {
                          if (isDark) {
                            e.currentTarget.style.borderBottomColor = '#5D5D72'
                            e.currentTarget.style.borderBottomWidth = '2px'
                          } else {
                            e.currentTarget.style.borderColor = '#4E3B7B'
                            e.currentTarget.style.boxShadow = '0 0 0 3px rgba(78,59,123,0.1)'
                          }
                          // Показываем предложения при фокусе, если есть текст
                          if (profileData.region.length > 0) {
                            const filtered = REGION_DICTIONARY.filter(item =>
                              item.toLowerCase().startsWith(profileData.region.toLowerCase())
                            ).slice(0, 10)
                            setRegionSuggestions(filtered)
                            setShowRegionSuggestions(filtered.length > 0)
                          }
                        }}
                        onBlur={(e) => {
                          if (isDark) {
                            e.currentTarget.style.borderBottomColor = '#5D5D72'
                            e.currentTarget.style.borderBottomWidth = '1px'
                          } else {
                            e.currentTarget.style.borderColor = 'rgba(78,59,123,0.2)'
                            e.currentTarget.style.boxShadow = 'none'
                          }
                          // Скрываем предложения с небольшой задержкой, чтобы клик по предложению успел обработаться
                          setTimeout(() => setShowRegionSuggestions(false), 200)
                        }}
                        placeholder="Город / Страна"
                        style={{
                          padding: '12px 14px',
                          borderRadius: isDark ? 0 : 12,
                          border: isDark ? 'none' : '1px solid rgba(78,59,123,0.25)',
                          borderBottom: isDark ? '1px solid #5D5D72' : 'none',
                          background: isDark ? 'transparent' : 'var(--color-surface)',
                          width: '100%',
                          boxSizing: 'border-box'
                        }}
                      />
                      {/* Выпадающий список предложений */}
                      {showRegionSuggestions && regionSuggestions.length > 0 && (
                        <div style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 1000,
                          background: isDark ? 'var(--color-surface)' : 'var(--color-surface)',
                          border: isDark ? '1px solid #5D5D72' : '1px solid rgba(78,59,123,0.25)',
                          borderRadius: isDark ? 0 : 12,
                          marginTop: 4,
                          maxHeight: '200px',
                          overflowY: 'auto',
                          boxShadow: isDark
                            ? '0 4px 12px rgba(0,0,0,0.3)'
                            : '0 4px 12px rgba(78,59,123,0.15)'
                        }}>
                          {regionSuggestions.map((suggestion, index) => (
                            <div
                              key={index}
                              onClick={() => {
                                setProfileData({ ...profileData, region: suggestion })
                                setShowRegionSuggestions(false)
                                setRegionSuggestions([])
                              }}
                              onMouseDown={(e) => e.preventDefault()} // Предотвращаем onBlur перед onClick
                              style={{
                                padding: '10px 14px',
                                cursor: 'pointer',
                                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                                borderBottom: index < regionSuggestions.length - 1
                                  ? (isDark ? '1px solid rgba(93,93,114,0.3)' : '1px solid rgba(78,59,123,0.1)')
                                  : 'none',
                                transition: 'background 0.15s'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = isDark
                                  ? 'rgba(93,93,114,0.2)'
                                  : 'rgba(200,179,253,0.2)'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'transparent'
                              }}
                            >
                              {suggestion}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, position: 'relative' }}>
                    <label style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontWeight: 700 }}>Религиозная принадлежность</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        value={profileData.religion}
                        onChange={(e) => {
                          const value = e.target.value
                          setProfileData({ ...profileData, religion: value })

                          // Фильтруем предложения по введенному тексту
                          if (value.length > 0) {
                            const filtered = RELIGION_DICTIONARY.filter(item =>
                              item.toLowerCase().startsWith(value.toLowerCase())
                            ).slice(0, 10) // Показываем максимум 10 предложений
                            setReligionSuggestions(filtered)
                            setShowReligionSuggestions(filtered.length > 0)
                          } else {
                            setReligionSuggestions([])
                            setShowReligionSuggestions(false)
                          }
                        }}
                        onFocus={(e) => {
                          if (isDark) {
                            e.currentTarget.style.borderBottomColor = '#5D5D72'
                            e.currentTarget.style.borderBottomWidth = '2px'
                          } else {
                            e.currentTarget.style.borderColor = '#4E3B7B'
                            e.currentTarget.style.boxShadow = '0 0 0 3px rgba(78,59,123,0.1)'
                          }
                          // Показываем предложения при фокусе, если есть текст
                          if (profileData.religion.length > 0) {
                            const filtered = RELIGION_DICTIONARY.filter(item =>
                              item.toLowerCase().startsWith(profileData.religion.toLowerCase())
                            ).slice(0, 10)
                            setReligionSuggestions(filtered)
                            setShowReligionSuggestions(filtered.length > 0)
                          }
                        }}
                        onBlur={(e) => {
                          if (isDark) {
                            e.currentTarget.style.borderBottomColor = '#5D5D72'
                            e.currentTarget.style.borderBottomWidth = '1px'
                          } else {
                            e.currentTarget.style.borderColor = 'rgba(78,59,123,0.2)'
                            e.currentTarget.style.boxShadow = 'none'
                          }
                          // Скрываем предложения с небольшой задержкой, чтобы onClick успел сработать
                          setTimeout(() => setShowReligionSuggestions(false), 200)
                        }}
                        placeholder="Укажите при желании"
                        style={{
                          padding: '12px 14px',
                          borderRadius: isDark ? 0 : 12,
                          border: isDark ? 'none' : '1px solid rgba(78,59,123,0.25)',
                          borderBottom: isDark ? '1px solid #5D5D72' : 'none',
                          background: isDark ? 'transparent' : 'var(--color-surface)',
                          width: '100%'
                        }}
                      />
                      {showReligionSuggestions && religionSuggestions.length > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            right: 0,
                            zIndex: 1000,
                            background: isDark ? '#2A2A3E' : 'var(--color-surface)',
                            border: isDark ? '1px solid #5D5D72' : '1px solid rgba(78,59,123,0.2)',
                            borderRadius: isDark ? 0 : '0 0 12px 12px',
                            maxHeight: '200px',
                            overflowY: 'auto',
                            boxShadow: isDark
                              ? '0 4px 12px rgba(0,0,0,0.3)'
                              : '0 4px 12px rgba(78,59,123,0.15)',
                            marginTop: '4px'
                          }}
                        >
                          {religionSuggestions.map((suggestion, index) => (
                            <div
                              key={index}
                              onClick={() => {
                                setProfileData({ ...profileData, religion: suggestion })
                                setReligionSuggestions([])
                                setShowReligionSuggestions(false)
                              }}
                              onMouseDown={(e) => e.preventDefault()} // Предотвращаем onBlur перед onClick
                              style={{
                                padding: '10px 14px',
                                cursor: 'pointer',
                                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                                borderBottom: index < religionSuggestions.length - 1
                                  ? (isDark ? '1px solid rgba(93,93,114,0.3)' : '1px solid rgba(78,59,123,0.1)')
                                  : 'none',
                                transition: 'background 0.15s'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = isDark
                                  ? 'rgba(93,93,114,0.2)'
                                  : 'rgba(200,179,253,0.2)'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'transparent'
                              }}
                            >
                              {suggestion}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Кнопки */}
                <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8, paddingTop: 20, borderTop: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.1)'}` }}>
                  <Button variant="ghost" type="button" onClick={() => setIsEditModalOpen(false)}>
                    Отмена
                  </Button>
                  <Button type="submit" size="lg">
                    Сохранить
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        </div>
      )}

      {/* Модальное окно редактирования предпочтений */}
      {isPreferencesModalOpen && (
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
            zIndex: 1001,
            padding: 20
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsPreferencesModalOpen(false)
            }
          }}
        >
          <Card className="preferences-modal-content" style={{
            maxWidth: 600,
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            position: 'relative'
          }}>
            <div style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)' }}>Редактировать предпочтения</h2>
                <button
                  onClick={() => setIsPreferencesModalOpen(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    fontSize: 24,
                    cursor: 'pointer',
                    color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                    padding: '4px 8px',
                    lineHeight: 1
                  }}
                >
                  ×
                </button>
              </div>

              <form onSubmit={async (e) => {
                e.preventDefault()
                await handleSavePreferences()
              }} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Стили */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)', fontWeight: 700 }}>Любимые стили</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {['Casual', 'Minimal', 'Smart', 'Classic', 'Street'].map(style => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => {
                          const newStyles = profileData.styles.includes(style)
                            ? profileData.styles.filter(s => s !== style)
                            : [...profileData.styles, style]
                          setProfileData({ ...profileData, styles: newStyles })
                        }}
                        style={{
                          padding: '8px 14px',
                          border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                          borderRadius: 999,
                          background: profileData.styles.includes(style)
                            ? (isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.3)')
                            : 'transparent',
                          color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                          fontSize: 14,
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Кнопки */}
                <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8, paddingTop: 20, borderTop: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.1)'}` }}>
                  <Button variant="ghost" type="button" onClick={() => setIsPreferencesModalOpen(false)}>
                    Отмена
                  </Button>
                  <Button type="submit" size="lg" disabled={loading}>
                    {loading ? 'Сохранение...' : 'Сохранить'}
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        </div>
      )}

      <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar(s => ({ ...s, open: false }))} />
    </section>
  )
}
