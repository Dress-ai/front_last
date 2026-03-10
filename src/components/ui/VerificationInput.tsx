import React, { useRef, useEffect } from 'react'
import { useTheme } from '../../theme/ThemeContext'

interface VerificationInputProps {
    value: string
    length?: number
    onChange: (value: string) => void
    disabled?: boolean
}

export default function VerificationInput({
    value,
    length = 6,
    onChange,
    disabled = false
}: VerificationInputProps) {
    const { theme } = useTheme()
    const isDark = theme === 'dark'
    const inputsRef = useRef<(HTMLInputElement | null)[]>([])

    // Инициализация массива рефов
    inputsRef.current = inputsRef.current.slice(0, length)

    // Обработка ввода
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
        const inputValue = e.target.value

        // Если вставили несколько символов (например, paste)
        if (inputValue.length > 1) {
            const pasteValue = inputValue.replace(/[^0-9]/g, '').slice(0, length)
            onChange(pasteValue)

            // Фокус на последний заполненный элемент
            const nextIndex = Math.min(pasteValue.length, length - 1)
            inputsRef.current[nextIndex]?.focus()
            return
        }

        // Обычный ввод одной цифры
        const digit = inputValue.replace(/[^0-9]/g, '')

        if (digit) {
            const newValue = value.split('')
            newValue[index] = digit
            const nextValue = newValue.join('').slice(0, length)
            onChange(nextValue)

            // Фокус на следующий инпут
            if (index < length - 1) {
                inputsRef.current[index + 1]?.focus()
            }
        }
    }

    // Обработка нажатий клавиш (Backspace, стрелки)
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === 'Backspace') {
            if (!value[index] && index > 0) {
                // Если текущее поле пустое, удаляем предыдущее и фокусимся на нем
                const newValue = value.split('')
                newValue[index - 1] = ''
                onChange(newValue.join(''))
                inputsRef.current[index - 1]?.focus()
            } else {
                // Очищаем текущее поле
                const newValue = value.split('')
                newValue[index] = ''
                onChange(newValue.join(''))
            }
        } else if (e.key === 'ArrowLeft' && index > 0) {
            inputsRef.current[index - 1]?.focus()
        } else if (e.key === 'ArrowRight' && index < length - 1) {
            inputsRef.current[index + 1]?.focus()
        }
    }

    // Обработка вставки (Paste)
    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault()
        const pastedData = e.clipboardData.getData('text/plain').replace(/[^0-9]/g, '').slice(0, length)
        onChange(pastedData)

        // Фокус на последний заполненный элемент
        if (pastedData.length > 0) {
            const nextIndex = Math.min(pastedData.length, length - 1) // Либо последний символ, либо конец
            // Если заполнили все, то фокус на последнем. Если нет, то на следующем пустом?
            // Обычно удобно, если фокус на последнем введенном.
            inputsRef.current[Math.min(pastedData.length - 1 + (pastedData.length < length ? 1 : 0), length - 1)]?.focus()
        }
    }

    return (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            {Array.from({ length }).map((_, index) => (
                <input
                    key={`v-input-${index}`}
                    ref={(el) => { inputsRef.current[index] = el }}
                    type="text"
                    inputMode="numeric"
                    pattern=".*"
                    maxLength={1} // На всякий случай, но мы контролируем value
                    value={value[index] || ''}
                    onChange={(e) => handleChange(e, index)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    onPaste={handlePaste}
                    disabled={disabled}
                    style={{
                        width: 48,
                        height: 56,
                        fontSize: 24,
                        fontWeight: 700,
                        textAlign: 'center',
                        borderRadius: 12,
                        border: isDark ? 'none' : '2px solid rgba(78,59,123,0.15)',
                        background: isDark ? 'rgba(255,255,255,0.05)' : '#fff',
                        color: isDark ? '#fff' : 'var(--color-text)',
                        outline: 'none',
                        transition: 'all 0.2s',
                        boxShadow: isDark ? 'none' : '0 2px 4px rgba(0,0,0,0.02)'
                    }}
                    onFocus={(e) => {
                        e.currentTarget.style.borderColor = 'var(--color-accent)'
                        e.currentTarget.style.boxShadow = `0 0 0 4px ${isDark ? 'rgba(100,100,255,0.2)' : 'rgba(78,59,123,0.1)'}`
                    }}
                    onBlur={(e) => {
                        e.currentTarget.style.borderColor = isDark ? 'transparent' : 'rgba(78,59,123,0.15)'
                        e.currentTarget.style.boxShadow = isDark ? 'none' : '0 2px 4px rgba(0,0,0,0.02)'
                    }}
                />
            ))}
        </div>
    )
}
