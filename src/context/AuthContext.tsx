import { createContext, useContext, useState, useEffect } from 'react'
import type { ReactNode } from 'react'
import { AUTH_ENDPOINTS, apiRequest, API_URL } from '../config/api'
import { resetWishlistCache } from '../hooks/useWishlist'
import { invalidateQueryCache } from '../utils/queryCache'

interface User {
  id: string
  email: string
  username?: string
  is_email_verified?: boolean
  created_at?: string
  profile?: UserProfile
}

interface UserProfile {
  id: string
  user: string
  bio?: string
  gender?: string
  birth_date?: string
  style_preferences?: Record<string, any>
  size_preferences?: Record<string, any>
  avatar?: string
  created_at?: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (emailOrUsername: string, password: string, rememberMe?: boolean) => Promise<void>
  register: (
    email: string,
    username: string,
    password: string,
    password_confirm: string,
    consents?: Array<{ purpose: string; document_version: string; granted: boolean }>
  ) => Promise<void>
  verifyEmail: (email: string, code: string) => Promise<void>
  resendVerificationCode: (email: string) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  loginWithTelegram: (authData: any) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [justLoggedIn, setJustLoggedIn] = useState(false) // Флаг для защиты пользователя после логина

  // Загрузка данных пользователя
  useEffect(() => {
    let verifying = false
    const onSessionExpired = async () => {
      if (justLoggedIn || !user || verifying) return
      verifying = true
      try {
        // Double-check actual session state before logging out so transient 401/network blips never kick the user
        const checkResp = await apiRequest(AUTH_ENDPOINTS.userCheck, { method: 'GET' })
        if (checkResp.ok) {
          const checkData = await checkResp.json().catch(() => null)
          if (checkData?.id) return
        }
        if (checkResp.status === 401 || checkResp.status === 403) {
          setUser(null)
        }
      } catch {
        // Keep current user on transient network error
      } finally {
        verifying = false
      }
    }
    window.addEventListener('dressai:session-expired', onSessionExpired)
    return () => window.removeEventListener('dressai:session-expired', onSessionExpired)
  }, [justLoggedIn, user])

  const loadUser = async () => {
    try {
      // Проверяем Django авторизацию через Gateway
      const controller = new AbortController()
      const timeoutId = setTimeout(() => {
        controller.abort()
      }, 3000) // Таймаут 3 секунды для запроса

      try {
        console.log('🔄 Starting Django auth check...')

        const response = await apiRequest(AUTH_ENDPOINTS.userCheck, {
          method: 'GET',
          signal: controller.signal,
        })

        clearTimeout(timeoutId)

        if (response.ok) {
          const data = await response.json()
          console.log('✅ Django user check response:', data)
          console.log('📸 Profile avatar in response:', data.profile?.avatar)
          if (data.id) {
            // Если профиля нет, создаем пустой объект для совместимости
            const userData = {
              ...data,
              profile: data.profile || null // Сохраняем null если профиля нет
            }
            console.log('📸 Setting user with profile avatar:', userData.profile?.avatar)
            setUser(userData)
            setJustLoggedIn(false) // Сбрасываем флаг после успешной загрузки
            setIsLoading(false)
            console.log('✅ User authenticated successfully')
          } else {
            console.log('⚠️ No user ID in response')
            // НЕ очищаем пользователя если он был только что установлен при логине
            if (!justLoggedIn && !user) {
              setUser(null)
            }
          }
        } else {
          console.log('Django auth check failed, status:', response.status)

          console.log('Auth check failed - checking if we should retry:', {
            status: response.status,
            justLoggedIn,
            isInitialLoad,
            note: 'HttpOnly cookies not accessible via document.cookie'
          })

          if ((response.status === 401 || response.status === 403) && (isInitialLoad || justLoggedIn)) {
            console.log('Retrying auth check after delay (may be temporary session restore issue)')
            const maxRetries = 1
            for (let attempt = 1; attempt <= maxRetries; attempt++) {
              setTimeout(async () => {
                try {
                  console.log(`🔄 Retry attempt ${attempt}/${maxRetries}`)
                  const retryResponse = await apiRequest(AUTH_ENDPOINTS.userCheck, {
                    method: 'GET',
                  })
                  if (retryResponse.ok) {
                    const retryData = await retryResponse.json()
                    if (retryData.id) {
                      const userData = {
                        ...retryData,
                        profile: retryData.profile || null
                      }
                      setUser(userData)
                      setIsLoading(false)
                      console.log(`✅ Auth check succeeded on retry ${attempt}`)
                      return
                    }
                  } else {
                    console.log(`⚠️ Retry ${attempt} failed with status: ${retryResponse.status}`)
                  }
                } catch (retryError) {
                  console.error(`❌ Retry ${attempt} error:`, retryError)
                }
              }, attempt * 50)
            }
          }

          if ((response.status === 401 || response.status === 403) && !justLoggedIn && !isInitialLoad) {
            console.log('⚠️ Clearing user due to auth failure (not just logged in, not initial load)')
            setUser(null)
          } else {
            if (justLoggedIn) {
              console.log('✅ Auth check failed but user just logged in, keeping user data')
            } else if (isInitialLoad) {
              console.log('✅ Auth check failed but this is initial load, keeping user data (may be temporary network issue)')
            }
          }
        }
      } catch (error: any) {
        clearTimeout(timeoutId)
        if (error.name === 'AbortError') {
          console.warn('Auth check request timed out')
        } else {
          console.error('Error loading user:', error)
        }
        if (!justLoggedIn && !isInitialLoad && !user) {
          setUser(null)
        } else if (isInitialLoad) {
          console.log('Error loading user on initial load, keeping null user (may be not logged in)')
        }
      } finally {
        setIsLoading(false)
      }
    } catch (error) {
      console.error('Unexpected error in loadUser:', error)
      setIsLoading(false)
      if (!justLoggedIn && !isInitialLoad && !user) {
        setUser(null)
      } else if (isInitialLoad) {
        console.log('Unexpected error on initial load, keeping null user (may be not logged in)')
      }
    }
  }

  // Флаг первой загрузки страницы
  const [isInitialLoad, setIsInitialLoad] = useState(true)

  // Проверка при монтировании (без 6-секундной задержки)
  useEffect(() => {
    loadUser()

    const initialLoadTimeout = setTimeout(() => {
      setIsInitialLoad(false)
    }, 3000)

    return () => {
      clearTimeout(initialLoadTimeout)
    }
  }, [])

  // Логин
  const login = async (emailOrUsername: string, password: string, rememberMe: boolean = true) => {
    setIsLoading(true)
    try {
      const response = await apiRequest(AUTH_ENDPOINTS.login, {
        method: 'POST',
        body: JSON.stringify({
          email: emailOrUsername,
          email_or_username: emailOrUsername,
          password,
          remember_me: rememberMe,
        }),
      })

      if (!response.ok) {
        let errorMessage = 'Ошибка входа'
        let errorData: any = null
        try {
          const data = await response.json()
          errorData = data
          errorMessage = data.error || data.message || errorMessage
        } catch (e) { }
        setIsLoading(false)
        const customError: any = new Error(errorMessage)
        customError.data = errorData
        throw customError
      }

      const data = await response.json()
      if (data.status === 'success' && data.user) {
        const loggedInUser = data.user
        const userWithProfile = {
          ...loggedInUser,
          profile: loggedInUser.profile || null
        }
        setUser(userWithProfile)
        setJustLoggedIn(true)
        setIsLoading(false)
        console.log('User set after login:', loggedInUser)
        setTimeout(() => {
          setJustLoggedIn(false)
        }, 5000)
      } else {
        setIsLoading(false)
        throw new Error('Неверный ответ от сервера')
      }
    } catch (error) {
      setIsLoading(false)
      throw error
    }
  }

  // Регистрация
  const register = async (
    email: string,
    username: string,
    password: string,
    password_confirm: string,
    consents?: Array<{ purpose: string; document_version: string; granted: boolean }>
  ) => {
    const response = await apiRequest(AUTH_ENDPOINTS.register, {
      method: 'POST',
      body: JSON.stringify({
        email,
        username,
        password,
        password_confirm,
        ...(consents ? { consents } : {}),
      }),
    })

    let responseData: any
    try {
      const responseText = await response.text()
      responseData = responseText ? JSON.parse(responseText) : null
    } catch (parseError) {
      console.error('Error parsing response:', parseError)
      responseData = null
    }

    if (!response.ok) {
      console.error('Registration error response:', responseData)
      let errorMessage = 'Ошибка регистрации'

      const translateError = (message: string): string => {
        const translations: Record<string, string> = {
          'Enter a valid email address.': 'Введите корректный email адрес.',
          'This field may not be blank.': 'Это поле обязательно для заполнения.',
          'Ensure this field has at least 8 characters.': 'Минимум 8 символов.',
          'User with this email already exists.': 'Пользователь с таким email уже существует.',
          'Пользователь с таким email уже существует': 'Пользователь с таким email уже существует.',
          'User with this username already exists.': 'Пользователь с таким именем уже существует.',
          'Пользователь с таким username уже существует': 'Пользователь с таким именем уже существует.',
          'Пароли не совпадают': 'Пароли не совпадают.',
          'Passwords do not match.': 'Пароли не совпадают.',
        }
        return translations[message] || message
      }

      if (responseData) {
        const errors = responseData.errors || responseData
        const allErrors: string[] = []

        if (errors.non_field_errors && Array.isArray(errors.non_field_errors)) {
          allErrors.push(...errors.non_field_errors.map(translateError))
        }

        if (errors.email && Array.isArray(errors.email) && errors.email.length > 0) {
          allErrors.push(`Email: ${translateError(errors.email[0])}`)
        }
        if (errors.username && Array.isArray(errors.username) && errors.username.length > 0) {
          allErrors.push(`Имя пользователя: ${translateError(errors.username[0])}`)
        }
        if (errors.password && Array.isArray(errors.password) && errors.password.length > 0) {
          allErrors.push(`Пароль: ${translateError(errors.password[0])}`)
        }
        if (errors.password_confirm && Array.isArray(errors.password_confirm) && errors.password_confirm.length > 0) {
          allErrors.push(`Подтверждение пароля: ${translateError(errors.password_confirm[0])}`)
        }

        if (allErrors.length > 0) {
          errorMessage = allErrors.join('. ')
        } else if (responseData.error) {
          errorMessage = translateError(responseData.error)
        } else if (responseData.detail) {
          errorMessage = typeof responseData.detail === 'string'
            ? translateError(responseData.detail)
            : JSON.stringify(responseData.detail)
        } else if (typeof errors === 'string') {
          errorMessage = translateError(errors)
        }
      }
      throw new Error(errorMessage)
    }

    console.log('Registration successful, verification needed')
  }

  // Подтверждение email по коду
  const verifyEmail = async (email: string, code: string) => {
    setIsLoading(true)
    try {
      const response = await apiRequest(AUTH_ENDPOINTS.verifyEmailCode, {
        method: 'POST',
        body: JSON.stringify({ email, code }),
      })

      if (!response.ok) {
        let errorMessage = 'Ошибка подтверждения'
        try {
          const data = await response.json()
          if (data.code) errorMessage = Array.isArray(data.code) ? data.code[0] : data.code
          else if (data.message) errorMessage = data.message
          else if (data.error) errorMessage = typeof data.error === 'string' ? data.error : JSON.stringify(data.error)
          else if (data.detail) errorMessage = data.detail
          else if (data.non_field_errors) errorMessage = Array.isArray(data.non_field_errors) ? data.non_field_errors[0] : data.non_field_errors
        } catch (e) { }
        throw new Error(errorMessage)
      }

      const data = await response.json()

      console.log('Email verified successfully', data)

      // Если сервер вернул данные пользователя, то сразу обновляем стейт
      if (data.user) {
        const verifiedUser = data.user
        setUser({
          ...verifiedUser,
          profile: verifiedUser.profile || null
        })
        setJustLoggedIn(true)
        setTimeout(() => setJustLoggedIn(false), 5000)
      }

    } catch (error) {
      console.error('Verification error:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  // Повторная отправка кода
  const resendVerificationCode = async (email: string) => {
    const response = await apiRequest(AUTH_ENDPOINTS.resendCode, {
      method: 'POST',
      body: JSON.stringify({ email }),
    })

    if (!response.ok) {
      let errorMessage = 'Не удалось отправить код повторно'
      try {
        const data = await response.json()
        if (data.message) errorMessage = data.message
        else if (data.error) errorMessage = typeof data.error === 'string' ? data.error : JSON.stringify(data.error)
      } catch (e) { }
      throw new Error(errorMessage)
    }
  }

  // Выход
  const loginWithTelegram = async (authData: any) => {
    setIsLoading(true)
    try {
      const response = await apiRequest(`${API_URL}/api/social/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          provider: 'telegram',
          ...authData
        }),
      })

      if (!response.ok) {
        let errorMessage = 'Ошибка входа через Telegram'
        try {
          const data = await response.json()
          errorMessage = data.error || data.message || errorMessage
        } catch (e) { }
        throw new Error(errorMessage)
      }

      const data = await response.json()
      if (data.status === 'success' && data.user) {
        setUser({
          ...data.user,
          profile: data.user.profile || null
        })
        setJustLoggedIn(true)
        setTimeout(() => setJustLoggedIn(false), 5000)
      }
    } catch (error) {
      console.error('Telegram login error:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      await apiRequest(AUTH_ENDPOINTS.logout, {
        method: 'POST',
      })
    } catch (error) {
      console.error('Error during logout:', error)
    } finally {
      try {
        localStorage.removeItem('dressai_vton_avatar')
        localStorage.removeItem('dressai_vton_mode')
        localStorage.removeItem('dressai_vton_avatar_v1')
        localStorage.removeItem('dressai_vton_avatar_mode')
        localStorage.removeItem('dressai_shopping_wishlist_v1')
        localStorage.removeItem('dressai_weather_city')
        Object.keys(localStorage).forEach((k) => {
          if (k.startsWith('wardrobe_cache_')) {
            localStorage.removeItem(k)
          }
        })
      } catch {
        // ignore storage errors
      }
      resetWishlistCache()
      invalidateQueryCache()
      setUser(null)
      setJustLoggedIn(false)
    }
  }

  const refreshUser = async () => {
    await loadUser()
  }

  const getIsAuthenticated = (): boolean => {
    return !!user
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: getIsAuthenticated(),
        isLoading,
        login,
        register,
        verifyEmail,
        resendVerificationCode,
        logout,
        refreshUser,
        loginWithTelegram,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
