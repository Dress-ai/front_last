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

  const filterInput = (inputValue: string): string => {
    if (fieldName === 'size') {
      return inputValue.replace(/[^0-9a-zA-Zа-яА-Я/-]/g, '').slice(0, 8)
    }
    if (fieldName === 'price') {
      return inputValue.replace(/[^0-9]/g, '').slice(0, 8)
    }
    if (fieldName === 'brand') {
      return inputValue.slice(0, 60)
    }
    return inputValue.slice(0, 80)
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
  const isEmpty = displayValue === placeholder

  const boxBg = isDark ? 'rgba(255,255,255,0.04)' : '#f8f7fc'
  const borderCol = isEditing
    ? '#C87A86'
    : isDark
      ? 'rgba(255,255,255,0.1)'
      : 'rgba(200, 122, 134,0.15)'
  const labelColor = isDark ? '#DF9AA5' : '#C87A86'
  const textColor = isDark ? '#f8fafc' : '#1e1b4b'
  const mutedColor = isDark ? 'rgba(203,213,225,0.55)' : 'rgba(100,92,130,0.65)'

  return (
    <div
      style={{
        padding: '11px 14px',
        borderRadius: 14,
        background: boxBg,
        border: `1px solid ${borderCol}`,
        cursor: 'pointer',
        position: 'relative',
        transition: 'border-color 0.16s ease',
      }}
      onClick={() => !isEditing && setIsEditing(true)}
    >
      <div
        style={{
          fontSize: 10.5,
          fontWeight: 700,
          color: labelColor,
          marginBottom: 4,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span>{label}</span>
        {!isEditing && <span style={{ opacity: 0.5, fontSize: 11 }}>✎</span>}
      </div>

      {type === 'select' && options ? (
        isEditing ? (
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
              fontSize: 13.5,
              fontWeight: 600,
              color: textColor,
              background: isDark ? '#1e2130' : '#ffffff',
              border: '1px solid #C87A86',
              borderRadius: 8,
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
        ) : (
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: isEmpty ? mutedColor : textColor,
              minHeight: 20
            }}
          >
            {displayValue}
          </div>
        )
      ) : isEditing ? (
        <input
          type="text"
          value={editValue}
          onChange={(e) => setEditValue(filterInput(e.target.value))}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave()
            if (e.key === 'Escape') handleCancel()
          }}
          autoFocus
          style={{
            width: '100%',
            padding: '6px 8px',
            fontSize: 13.5,
            fontWeight: 600,
            color: textColor,
            background: isDark ? '#1e2130' : '#ffffff',
            border: '1px solid #C87A86',
            borderRadius: 8,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      ) : (
        <div
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: isEmpty ? mutedColor : textColor,
            minHeight: 20
          }}
        >
          {displayValue}
        </div>
      )}
    </div>
  )
}
