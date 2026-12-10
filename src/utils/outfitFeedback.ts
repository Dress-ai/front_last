import html2canvas from 'html2canvas'
import { API_URL, apiRequest } from '../config/api'

/**
 * Захватывает скриншот элемента и возвращает base64 строку
 */
export async function captureScreenshot(element: HTMLElement): Promise<string> {
    try {
        const canvas = await html2canvas(element, {
            backgroundColor: null,
            scale: 2, // Для лучшего качества
            logging: false,
            useCORS: true
        })

        // Конвертируем canvas в base64 (без префикса data:image/png;base64,)
        const base64 = canvas.toDataURL('image/png').split(',')[1]
        return base64
    } catch (error) {
        console.error('Error capturing screenshot:', error)
        throw error
    }
}

/**
 * Отправляет фидбек на сервер
 */
export async function submitOutfitFeedback(data: {
    user_id: string
    outfit_id?: string
    feedback_type: 'like' | 'dislike'
    outfit_data: any
    occasion?: string
    style?: string
    season?: string
    weather?: string
    screenshot_data?: string
}) {
    try {
        const response = await apiRequest(`${API_URL}/api/outfits/outfit-feedback/`, {
            method: 'POST',
            body: JSON.stringify(data)
        })

        if (!response.ok) {
            throw new Error(`Failed to submit feedback: ${response.statusText}`)
        }

        return await response.json()
    } catch (error) {
        console.error('Error submitting feedback:', error)
        throw error
    }
}

/**
 * Получает статистику фидбека пользователя
 */
export async function getFeedbackStats(_userId?: string) {
    try {
        const response = await apiRequest(`${API_URL}/api/outfits/outfit-feedback/stats/`, {
            method: 'GET',
        })

        if (!response.ok) {
            throw new Error(`Failed to get feedback stats: ${response.statusText}`)
        }

        return await response.json()
    } catch (error) {
        console.error('Error getting feedback stats:', error)
        throw error
    }
}
