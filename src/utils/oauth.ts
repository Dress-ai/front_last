import { API_URL, apiRequest } from '../config/api'

/**
 * OAuth utility functions for social account linking
 */

export interface TelegramAuthData {
    id: number
    first_name: string
    last_name?: string
    username?: string
    photo_url?: string
    auth_date: number
    hash: string
}

/**
 * Handle Telegram Login Widget callback
 */
export async function handleTelegramAuth(authData: TelegramAuthData): Promise<{ success: boolean; error?: string }> {
    try {
        const response = await apiRequest(`${API_URL}/api/social/oauth/telegram/callback/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(authData)
        })

        const data = await response.json()

        if (!response.ok) {
            return {
                success: false,
                error: data.error || 'Failed to link Telegram account'
            }
        }

        return { success: true }
    } catch (error) {
        console.error('Telegram auth error:', error)
        return {
            success: false,
            error: 'Network error occurred'
        }
    }
}

function storeOAuthState(provider: 'vk' | 'google', authUrl: string): string {
    const state = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`
    const url = new URL(authUrl)
    const existingState = url.searchParams.get('state')
    const finalState = existingState || state
    if (!existingState) {
        url.searchParams.set('state', finalState)
    }
    sessionStorage.setItem(`oauth_state_${provider}`, finalState)
    return url.toString()
}

export function validateAndConsumeOAuthState(provider: 'vk' | 'google', returnedState: string | null): boolean {
    const expected = sessionStorage.getItem(`oauth_state_${provider}`)
    sessionStorage.removeItem(`oauth_state_${provider}`)
    if (!expected || !returnedState) return false
    return expected === returnedState
}

/**
 * Initiate VK OAuth flow
 */
export async function initiateVKAuth(): Promise<{ success: boolean; authUrl?: string; error?: string }> {
    try {
        const response = await apiRequest(`${API_URL}/api/social/oauth/vk/initiate/`, {
            method: 'GET',
        })

        const data = await response.json()

        if (!response.ok) {
            return {
                success: false,
                error: data.error || 'Failed to initiate VK OAuth'
            }
        }

        return {
            success: true,
            authUrl: storeOAuthState('vk', data.auth_url)
        }
    } catch (error) {
        console.error('VK OAuth initiation error:', error)
        return {
            success: false,
            error: 'Network error occurred'
        }
    }
}

/**
 * Handle VK OAuth callback
 */
export async function handleVKCallback(code: string, state?: string | null): Promise<{ success: boolean; error?: string }> {
    try {
        const response = await apiRequest(`${API_URL}/api/social/oauth/vk/callback/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ code, state })
        })

        const data = await response.json()

        if (!response.ok) {
            return {
                success: false,
                error: data.error || 'Failed to link VK account'
            }
        }

        return { success: true }
    } catch (error) {
        console.error('VK callback error:', error)
        return {
            success: false,
            error: 'Network error occurred'
        }
    }
}

/**
 * Initiate Google OAuth flow
 */
export async function initiateGoogleAuth(): Promise<{ success: boolean; authUrl?: string; error?: string }> {
    try {
        const response = await apiRequest(`${API_URL}/api/social/oauth/google/initiate/`, {
            method: 'GET',
        })

        const data = await response.json()

        if (!response.ok) {
            return {
                success: false,
                error: data.error || 'Failed to initiate Google OAuth'
            }
        }

        return {
            success: true,
            authUrl: storeOAuthState('google', data.auth_url)
        }
    } catch (error) {
        console.error('Google OAuth initiation error:', error)
        return {
            success: false,
            error: 'Network error occurred'
        }
    }
}

/**
 * Handle Google OAuth callback
 */
export async function handleGoogleCallback(code: string, state?: string | null): Promise<{ success: boolean; error?: string }> {
    try {
        const response = await apiRequest(`${API_URL}/api/social/oauth/google/callback/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ code, state })
        })

        const data = await response.json()

        if (!response.ok) {
            return {
                success: false,
                error: data.error || 'Failed to link Google account'
            }
        }

        return { success: true }
    } catch (error) {
        console.error('Google callback error:', error)
        return {
            success: false,
            error: 'Network error occurred'
        }
    }
}
