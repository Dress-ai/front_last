// Конфигурация API
// Используем localhost для разработки или текущий хост для продакшена
export const API_URL = import.meta.env.VITE_API_URL || (
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:8080'
    : `${window.location.protocol}//${window.location.host}`
)

// OAuth Backend (Node.js)
export const OAUTH_BACKEND_URL = import.meta.env.VITE_OAUTH_BACKEND_URL || (
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3010'
    : `${window.location.protocol}//${window.location.host}`
)

export const AUTH_ENDPOINTS = {
  google: `${API_URL}/auth/google`,
  vk: `${API_URL}/auth/vk`,
  telegram: `${API_URL}/auth/telegram`,
  check: `${API_URL}/api/users/me/`,
  user: `${API_URL}/api/users/me/`,
  logout: `${API_URL}/auth/logout`,
  // Django endpoints
  login: `${API_URL}/api/login/`,
  register: `${API_URL}/api/users/`,
  verifyEmail: `${API_URL}/api/verify-email/`,
  verifyEmailCode: `${API_URL}/api/auth/verify-email-code/`,
  resendCode: `${API_URL}/api/auth/resend-code/`,
  logoutAll: `${API_URL}/api/auth/logout-all/`,
  passwordResetRequest: `${API_URL}/api/auth/password-reset/request/`,
  passwordResetConfirm: `${API_URL}/api/auth/password-reset/confirm/`,
  userCheck: `${API_URL}/api/users/me/`,
}

// Wardrobe Service endpoints
export const WARDROBE_ENDPOINTS = {
  categories: `${API_URL}/api/wardrobe/categories/`,
  categoryDetail: (id: string) => `${API_URL}/api/wardrobe/categories/${id}/`,
  categoryItems: (id: string) => `${API_URL}/api/wardrobe/categories/${id}/items/`,
  tags: `${API_URL}/api/wardrobe/tags/`,
  tagDetail: (id: string) => `${API_URL}/api/wardrobe/tags/${id}/`,
  tagItems: (id: string) => `${API_URL}/api/wardrobe/tags/${id}/items/`,
  items: `${API_URL}/api/wardrobe/wardrobe-items/`,
  itemDetail: (id: string) => `${API_URL}/api/wardrobe/wardrobe-items/${id}/`,
  itemToggleFavorite: (id: string) => `${API_URL}/api/wardrobe/wardrobe-items/${id}/toggle_favorite/`,
  itemRetryAnalysis: (id: string) => `${API_URL}/api/wardrobe/wardrobe-items/${id}/retry_analysis/`,
  favorites: `${API_URL}/api/wardrobe/wardrobe-items/favorites/`,
  bulkCreate: `${API_URL}/api/wardrobe/wardrobe-items/bulk_create/`,
  markWorn: `${API_URL}/api/wardrobe/wardrobe-items/mark_worn/`,
  analytics: `${API_URL}/api/wardrobe/wardrobe-items/analytics/`,
  previewWb: `${API_URL}/api/wardrobe/wardrobe-items/preview_wb/`,
  importWb: `${API_URL}/api/wardrobe/wardrobe-items/import_wb/`,
  extractFromPhoto: `${API_URL}/api/wardrobe/wardrobe-items/extract_from_photo/`,
  confirmExtracted: `${API_URL}/api/wardrobe/wardrobe-items/confirm_extracted/`,
  wishlist: `${API_URL}/api/wardrobe/wishlist/`,
  wishlistToggle: `${API_URL}/api/wardrobe/wishlist/toggle/`,
  wishlistSync: `${API_URL}/api/wardrobe/wishlist/sync/`,
  wishlistDetail: (id: string) => `${API_URL}/api/wardrobe/wishlist/${id}/`,
}

// Outfits Service endpoints
export const OUTFIT_ENDPOINTS = {
  outfits: `${API_URL}/api/outfits/outfits/`,
  outfitDetail: (id: string) => `${API_URL}/api/outfits/outfits/${id}/`,
  outfitLike: (id: string) => `${API_URL}/api/outfits/outfits/${id}/like/`,
  outfitUnlike: (id: string) => `${API_URL}/api/outfits/outfits/${id}/like/`,
  outfitPublic: `${API_URL}/api/outfits/outfits/public/`,
  outfitPopular: `${API_URL}/api/outfits/outfits/popular/`,
  outfitFavorites: `${API_URL}/api/outfits/outfits/favorites/`,
  outfitToggleFavorite: (id: string) => `${API_URL}/api/outfits/outfits/${id}/toggle-favorite/`,
  outfitMarkWorn: (id: string) => `${API_URL}/api/outfits/outfits/${id}/mark_worn/`,
  outfitWearHistory: `${API_URL}/api/outfits/outfits/wear_history/`,
  outfitItems: `${API_URL}/api/outfits/outfit-items/`,
  outfitItemDetail: (id: string) => `${API_URL}/api/outfits/outfit-items/${id}/`,
}

// Users Service endpoints
export const USER_ENDPOINTS = {
  list: `${API_URL}/api/users/`,
  detail: (id: string) => `${API_URL}/api/users/${id}/`,
  users: `${API_URL}/api/users/users/`,
  userDetail: (id: string) => `${API_URL}/api/users/users/${id}/`,
  profileList: `${API_URL}/api/profiles/`,
  profileDetail: (id: string) => `${API_URL}/api/profiles/${id}/`,
  profiles: `${API_URL}/api/users/profiles/`,
  consents: `${API_URL}/api/users/consents/`,
  calendarEvents: `${API_URL}/api/calendar-events/`,
  calendarEventDetail: (id: string) => `${API_URL}/api/calendar-events/${id}/`,
  calendarEventsByDate: (date: string) => `${API_URL}/api/calendar-events/by_date/?date=${date}`,
  notifications: `${API_URL}/api/notifications/`,
  notificationsUnreadCount: `${API_URL}/api/notifications/unread_count/`,
  notificationsReadAll: `${API_URL}/api/notifications/read_all/`,
  notificationRead: (id: string) => `${API_URL}/api/notifications/${id}/read/`,
}

// AI Service endpoints (теперь через отдельный AI сервис)
export const AI_ENDPOINTS = {
  analyze: `${API_URL}/api/ai/analyze/`,
  describe: `${API_URL}/api/ai/describe/`,
  generateOutfit: `${API_URL}/api/ai/generate_outfit/`,
  generateOutfitAsync: `${API_URL}/api/ai/generate-outfit-async/`,
  taskStatus: (taskId: string) => `${API_URL}/api/ai/task-status/${taskId}/`,
  cancelTask: (taskId: string) => `${API_URL}/api/ai/cancel-task/${taskId}/`,
  compatibility: `${API_URL}/api/ai/compatibility/`,
  tryOn: `${API_URL}/api/ai/try-on/`,
  rateOutfit: `${API_URL}/api/ai/rate-outfit/`,
  weather: (city: string) => `${API_URL}/api/ai/weather/?city=${encodeURIComponent(city)}`,
  colorAnalysis: `${API_URL}/api/ai/color-analysis/`,
  packingList: `${API_URL}/api/ai/packing-list/`,
  checkPurchase: `${API_URL}/api/ai/check-purchase/`,
  battleOutfits: `${API_URL}/api/ai/battle-outfits/`,
  recreateLook: `${API_URL}/api/ai/recreate-look/`,
  extractOutfitItems: `${API_URL}/api/ai/extract-outfit-items/`,
  studioCleanupItem: `${API_URL}/api/ai/studio-cleanup-item/`,
}

// Marketplace Service endpoints (WB / Ozon / Poizon AI Shopping)
export const MARKETPLACE_ENDPOINTS = {
  recommendOutfit: `${API_URL}/api/marketplace/recommend-outfit/`,
  recommendWardrobe: `${API_URL}/api/marketplace/recommend-wardrobe/`,
  search: `${API_URL}/api/marketplace/search/`,
}

// Feed Service endpoints (Shoppable Fashion Threads)
export const FEED_ENDPOINTS = {
  posts: `${API_URL}/api/feed/posts/`,
  postDetail: (id: string) => `${API_URL}/api/feed/posts/${id}/`,
  postReact: (id: string) => `${API_URL}/api/feed/posts/${id}/react/`,
  postSave: (id: string) => `${API_URL}/api/feed/posts/${id}/save/`,
  postVote: (id: string) => `${API_URL}/api/feed/posts/${id}/vote/`,
  postComments: (id: string) => `${API_URL}/api/feed/posts/${id}/comments/`,
  deleteComment: (id: string) => `${API_URL}/api/feed/posts/${id}/delete-comment/`,
  postShop: (id: string) => `${API_URL}/api/feed/posts/${id}/shop/`,
  postReport: (id: string) => `${API_URL}/api/feed/posts/${id}/report/`,
  blockAuthor: `${API_URL}/api/feed/posts/block-author/`,
  toggleFollow: `${API_URL}/api/feed/posts/toggle-follow/`,
  authorProfile: (authorId: string) => `${API_URL}/api/feed/posts/author-profile/?author_id=${encodeURIComponent(authorId)}`,
  followList: (authorId: string, kind: 'followers' | 'following') =>
    `${API_URL}/api/feed/posts/follow-list/?author_id=${encodeURIComponent(authorId)}&kind=${kind}`,
}

// Subscriptions & Quotas endpoints (Free / STYLE / PRO + VTON Top-up)
export const SUBSCRIPTION_ENDPOINTS = {
  plans: `${API_URL}/api/subscriptions/plans/`,
  me: `${API_URL}/api/subscriptions/me/`,
  checkout: `${API_URL}/api/subscriptions/checkout/`,
  cancel: `${API_URL}/api/subscriptions/cancel/`,
}

// Вспомогательная функция для получения CSRF токена
export const getCsrfToken = (): string | null => {
  const cookies = document.cookie.split(';')
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=')
    if (name === 'csrftoken') {
      return decodeURIComponent(value)
    }
  }
  return null
}

// Получение CSRF токена с сервера
let csrfTokenPromise: Promise<string | null> | null = null

const fetchCsrfToken = async (): Promise<string | null> => {
  try {
    await fetch(`${API_URL}/api/users/me/`, {
      method: 'GET',
      credentials: 'include',
    })
    return getCsrfToken()
  } catch (error) {
    console.error('Error fetching CSRF token:', error)
    return null
  } finally {
    csrfTokenPromise = null
  }
}

// Вспомогательная функция для выполнения запросов с авторизацией
export const apiRequest = async (
  url: string,
  options: RequestInit = {}
): Promise<Response> => {
  const needsCsrf = ['POST', 'PUT', 'PATCH', 'DELETE'].includes((options.method || 'GET').toUpperCase())
  let csrfToken = getCsrfToken()

  // Если нужен CSRF токен, но его нет, пытаемся получить
  if (needsCsrf && !csrfToken) {
    if (!csrfTokenPromise) {
      csrfTokenPromise = fetchCsrfToken()
    }
    csrfToken = await csrfTokenPromise
  }

  // Если body это FormData, не устанавливаем Content-Type - браузер сам установит с boundary
  const isFormData = options.body instanceof FormData
  const headers: Record<string, string> = {
    ...(!isFormData && { 'Content-Type': 'application/json' }), // Только для JSON
    ...(options.headers as Record<string, string> || {}),
  }

  if (csrfToken && needsCsrf) {
    headers['X-CSRFToken'] = csrfToken
  }

  const resolvedUrl = url.startsWith('http://') || url.startsWith('https://')
    ? url
    : `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`

  try {
    console.log(`[apiRequest] Making ${options.method || 'GET'} request to ${resolvedUrl}`, {
      headers: Object.keys(headers),
      hasBody: !!options.body,
      credentials: 'include'
    })

    const response = await fetch(resolvedUrl, {
      ...options,
      headers: headers as HeadersInit,
      credentials: 'include', // Важно для отправки cookies с сессией
      signal: options.signal, // Поддерживаем AbortSignal для отмены запросов
    })

    console.log(`[apiRequest] Response status: ${response.status} ${response.statusText} for ${resolvedUrl}`)

    // Обновляем токен после ответа (он мог измениться)
    const newToken = getCsrfToken()
    if (newToken && newToken !== csrfToken) {
      // Токен обновлен
    }

    // Notify AuthContext only on 401 Unauthorized (never on 403 which may be CSRF/permission)
    if (
      response.status === 401 &&
      typeof window !== 'undefined' &&
      (resolvedUrl.includes('/api/wardrobe/') ||
        resolvedUrl.includes('/api/outfits/') ||
        resolvedUrl.includes('/api/profiles/') ||
        resolvedUrl.includes('/api/subscriptions/me/'))
    ) {
      window.dispatchEvent(new CustomEvent('dressai:session-expired'))
    }

    return response
  } catch (error: any) {
    // Улучшаем обработку ошибок сети
    console.error(`[apiRequest] Error fetching ${url}:`, {
      error: error.message,
      name: error.name,
      stack: error.stack,
      url: url,
      method: options.method || 'GET'
    })

    // Проверяем, может ли быть проблема с CORS или сетью
    if (error instanceof TypeError) {
      if (error.message.includes('fetch') || error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        // Пробуем определить причину ошибки
        let errorMessage = `Не удалось подключиться к серверу: ${url}. `

        // Проверяем, доступен ли сервер
        try {
          const testUrl = new URL(url)
          const healthUrl = `${testUrl.protocol}//${testUrl.host}/health`
          console.log(`[apiRequest] Testing server availability at ${healthUrl}`)

          // Не ждем ответа, просто проверяем что URL валидный
          errorMessage += `Проверьте, что сервер запущен и доступен на ${testUrl.host}. `
        } catch (urlError) {
          console.error('[apiRequest] Invalid URL:', urlError)
        }

        errorMessage += `Ошибка: ${error.message}`
        throw new Error(errorMessage)
      }
    }
    throw error
  }
}

