import { useState } from 'react';

interface OAuthResult {
    type: 'oauth_success' | 'oauth_error';
    access_token?: string;
    refresh_token?: string;
    user_id?: string;
    error?: string;
}

interface UseOAuthPopupReturn {
    openOAuthPopup: (provider: 'google-oauth2' | 'vk-oauth2') => Promise<OAuthResult>;
    isLoading: boolean;
}

const API_URL = import.meta.env.VITE_API_URL || 'https://api.dress-ai.ru';

export const useOAuthPopup = (): UseOAuthPopupReturn => {
    const [isLoading, setIsLoading] = useState(false);

    const openOAuthPopup = (provider: 'google-oauth2' | 'vk-oauth2'): Promise<OAuthResult> => {
        return new Promise((resolve, reject) => {
            setIsLoading(true);

            // Popup dimensions and positioning
            const width = 500;
            const height = 600;
            const left = window.screenX + (window.outerWidth - width) / 2;
            const top = window.screenY + (window.outerHeight - height) / 2;

            // Open OAuth popup
            const popup = window.open(
                `${API_URL}/auth/login/${provider}/`,
                'oauth_popup',
                `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,location=no,status=no`
            );

            if (!popup) {
                setIsLoading(false);
                reject(new Error('Failed to open popup. Please allow popups for this site.'));
                return;
            }

            // Listen for postMessage from popup
            const messageHandler = (event: MessageEvent<OAuthResult>) => {
                // Verify origin for security
                if (event.origin !== API_URL && event.origin !== window.location.origin) {
                    console.warn('Received message from untrusted origin:', event.origin);
                    return;
                }

                const data = event.data;

                // Check if this is our OAuth message
                if (data.type === 'oauth_success' || data.type === 'oauth_error') {
                    // Clean up
                    window.removeEventListener('message', messageHandler);
                    clearInterval(checkClosed);
                    setIsLoading(false);

                    if (data.type === 'oauth_success') {
                        resolve(data);
                    } else {
                        reject(new Error(data.error || 'Authentication failed'));
                    }
                }
            };

            window.addEventListener('message', messageHandler);

            // Check if popup was closed manually
            const checkClosed = setInterval(() => {
                if (popup.closed) {
                    clearInterval(checkClosed);
                    window.removeEventListener('message', messageHandler);
                    setIsLoading(false);
                    reject(new Error('Authentication cancelled'));
                }
            }, 1000);
        });
    };

    return { openOAuthPopup, isLoading };
};
