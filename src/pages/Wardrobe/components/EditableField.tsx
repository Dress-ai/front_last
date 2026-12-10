import { useState, useEffect } from 'react'

export interface EditableFieldProps {
  label: string
  value: string | undefined
  isDark: boolean
  onChange: (value: string, fieldLabel: string) => void
  type?: 'text' | 'select'
  options?: { value: string; label: string }[]
  placeholder?: string
  fieldName?: string
}

export default function EditableField({
  label,
  value,
  isDark,
  onChange,
  type = 'text',
  options,
  placeholder = 'Не указано',
  fieldName
}: EditableFieldProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(typeof value === 'string' ? value : value || '')

  useEffect(() => {
    setEditValue(typeof value === 'string' ? value : value || '')
  }, [value])

  const handleSave = () => {
    onChange(editValue, label)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setEditValue(typeof value === 'string' ? value : value || '')
    setIsEditing(false)
  }

  const validateSizeInput = (inputValue: string): string => {
    let filtered = inputValue.replace(/[^0-9]/g, '')
    if (filtered.length > 3) {
      filtered = filtered.slice(0, 3)
    }
    return filtered
  }

  const validateTextInput = (inputValue: string): string => {
    let filtered = inputValue.replace(/[0-9]/g, '')
    filtered = filtered.replace(/[a-zA-Z]/g, '')
    return filtered
  }

  const getDisplayValue = () => {
    if (type === 'select' && options) {
      if (value && typeof value === 'string' && value.trim() !== '') {
        const option = options.find((opt) => opt.value === value)
        return option?.label || placeholder
      }
      return placeholder
    }
    return value || placeholder
  }

  const displayValue = getDisplayValue()

  if (type === 'select' && options) {
    return (
      <div
        style={{
          padding: 12,
          borderRadius: 8,
          background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
          border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.2)'}`,
          cursor: 'pointer',
          position: 'relative'
        }}
        onClick={() => !isEditing && setIsEditing(true)}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: isDark ? '#444559' : '#4E3B7B',
            opacity: 0.7,
            marginBottom: 4,
            textTransform: 'uppercase',
            letterSpacing: 0.5
          }}
        >
          {label}
        </div>
        {isEditing ? (
          <div>
            <select
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={handleSave}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave()
                if (e.key === 'Escape') handleCancel()
              }}
              autoFocus
              style={{
                width: '100%',
                padding: '6px 8px',
                fontSize: 14,
                fontWeight: 600,
                color: isDark ? '#444559' : '#4E3B7B',
                background: isDark ? 'rgba(255,255,255,0.9)' : '#fff',
                border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.3)'}`,
                borderRadius: 6,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="">{placeholder}</option>
              {options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: isDark ? '#444559' : '#4E3B7B',
              minHeight: 20
            }}
          >
            {displayValue}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      style={{
        padding: 12,
        borderRadius: 8,
        background: isDark ? 'rgba(68,69,89,0.1)' : 'rgba(200,179,253,0.1)',
        border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.2)'}`,
        cursor: 'pointer',
        position: 'relative'
      }}
      onClick={() => !isEditing && setIsEditing(true)}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: isDark ? '#444559' : '#4E3B7B',
          opacity: 0.7,
          marginBottom: 4,
          textTransform: 'uppercase',
          letterSpacing: 0.5
        }}
      >
        {label}
      </div>
      {isEditing ? (
        <input
          type="text"
          value={editValue}
          onChange={(e) => {
            const validatedValue =
              fieldName === 'size'
                ? validateSizeInput(e.target.value)
                : validateTextInput(e.target.value)
            setEditValue(validatedValue)
          }}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave()
            if (e.key === 'Escape') handleCancel()

            if (fieldName === 'size') {
              if (e.key.length === 1) {
                const char = e.key
                if (!/[0-9]/.test(char)) {
                  e.preventDefault()
                } else if (editValue.length >= 3 && e.key !== 'Backspace' && e.key !== 'Delete') {
                  e.preventDefault()
                }
              }
            } else {
              if (e.key.length === 1) {
                const char = e.key
                if (/[0-9a-zA-Z]/.test(char)) {
                  e.preventDefault()
                }
              }
            }
          }}
          autoFocus
          style={{
            width: '100%',
            padding: '6px 8px',
            fontSize: 14,
            fontWeight: 600,
            color: isDark ? '#444559' : '#4E3B7B',
            background: isDark ? 'rgba(255,255,255,0.9)' : '#fff',
            border: `1px solid ${isDark ? '#D0D0D0' : 'rgba(78,59,123,0.3)'}`,
            borderRadius: 6,
            outline: 'none'
          }}
        />
      ) : (
        <div
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: isDark ? '#444559' : '#4E3B7B',
            minHeight: 20
          }}
        >
          {displayValue}
        </div>
      )}
    </div>
  )
}
