import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { handleVKCallback, handleGoogleCallback, validateAndConsumeOAuthState } from '../utils/oauth'

export default function OAuthCallback() {
    const navigate = useNavigate()
    const processed = useRef(false)

    useEffect(() => {
        if (processed.current) return
        processed.current = true

        const handleCallback = async () => {
            const params = new URLSearchParams(window.location.search)
            const path = window.location.pathname

            try {
                // VK OAuth callback
                if (path.includes('/oauth/vk/callback')) {
                    const code = params.get('code')
                    const state = params.get('state')
                    if (!code) {
                        throw new Error('No authorization code received')
                    }
                    if (!validateAndConsumeOAuthState('vk', state)) {
                        navigate('/profile?oauth=vk&status=error&message=' + encodeURIComponent('Invalid OAuth state (CSRF protection)'), { replace: true })
                        return
                    }

                    const result = await handleVKCallback(code, state)
                    if (result.success) {
                        navigate('/profile?oauth=vk&status=success', { replace: true })
                    } else {
                        navigate(`/profile?oauth=vk&status=error&message=${encodeURIComponent(result.error || 'Unknown error')}`, { replace: true })
                    }
                }

                // Google OAuth callback
                else if (path.includes('/oauth/google/callback')) {
                    const code = params.get('code')
                    const state = params.get('state')
                    if (!code) {
                        throw new Error('No authorization code received')
                    }
                    if (!validateAndConsumeOAuthState('google', state)) {
                        navigate('/profile?oauth=google&status=error&message=' + encodeURIComponent('Invalid OAuth state (CSRF protection)'), { replace: true })
                        return
                    }

                    const result = await handleGoogleCallback(code, state)
                    if (result.success) {
                        navigate('/profile?oauth=google&status=success', { replace: true })
                    } else {
                        navigate(`/profile?oauth=google&status=error&message=${encodeURIComponent(result.error || 'Unknown error')}`, { replace: true })
                    }
                }

                // Unknown callback
                else {
                    navigate('/profile', { replace: true })
                }
            } catch (error) {
                console.error('OAuth callback error:', error)
                navigate('/profile?oauth=error', { replace: true })
            }
        }

        handleCallback()
    }, [navigate])

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
        }}>
            <div style={{
                textAlign: 'center',
                color: 'white'
            }}>
                <div style={{
                    width: 48,
                    height: 48,
                    border: '4px solid rgba(255,255,255,0.3)',
                    borderTop: '4px solid white',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    margin: '0 auto 16px'
                }} />
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
                    Обработка авторизации...
                </h2>
                <p style={{ margin: '8px 0 0', opacity: 0.8, fontSize: 14 }}>
                    Пожалуйста, подождите
                </p>
            </div>
            <style>{`
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    )
}
