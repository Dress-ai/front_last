import { useEffect, useState, type FormEvent, type CSSProperties } from 'react'
import Button from '../../../components/ui/Button'
import type { UserData } from '../../../types/profile'
import { REGION_DICTIONARY } from '../../../constants/regions'
import { RELIGION_DICTIONARY } from '../../../constants/religions'

interface EditProfileModalProps {
  open: boolean
  user: any
  profileData: UserData
  isDark: boolean
  loading: boolean
  onClose: () => void
  onSave: (updatedData: UserData, avatarBlob: Blob | null, shouldDeleteAvatar: boolean) => Promise<void>
}

const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const

export default function EditProfileModal({
  open,
  user,
  profileData,
  isDark,
  loading,
  onClose,
  onSave
}: EditProfileModalProps) {
  const [formData, setFormData] = useState<UserData>({ ...profileData })
  const [avatarPreview, setAvatarPreview] = useState<string>('')
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null)
  const [shouldDeleteAvatar, setShouldDeleteAvatar] = useState(false)

  // Autocomplete states
  const [regionSuggestions, setRegionSuggestions] = useState<string[]>([])
  const [showRegionSuggestions, setShowRegionSuggestions] = useState(false)
  const [religionSuggestions, setReligionSuggestions] = useState<string[]>([])
  const [showReligionSuggestions, setShowReligionSuggestions] = useState(false)

  // Hydrate form every time modal opens so fields are never stale/empty
  useEffect(() => {
    if (open) {
      setFormData({
        ...profileData,
        name: profileData.name || user?.username || user?.email?.split('@')[0] || '',
        email: profileData.email || user?.email || '',
        clothingSize: profileData.clothingSize || 'M',
        shoeSize: profileData.shoeSize || 40,
        height: profileData.height || 170,
      })
      setAvatarPreview('')
      setAvatarBlob(null)
      setShouldDeleteAvatar(false)
      setShowRegionSuggestions(false)
      setShowReligionSuggestions(false)
    }
  }, [open, profileData, user])

  // Close on Escape
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      setAvatarPreview(dataUrl)
      setShouldDeleteAvatar(false)
    }
    reader.readAsDataURL(file)
    setAvatarBlob(file)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    await onSave(formData, avatarBlob, shouldDeleteAvatar)
  }

  const resolvedAvatar =
    avatarPreview || (!shouldDeleteAvatar ? formData.avatar || user?.profile?.avatar || '' : '')
  const avatarInitial = (formData.name || user?.username || user?.email || 'U')
    .charAt(0)
    .toUpperCase()

  const textColor = isDark ? '#F3F1FF' : '#1E1B2E'
  const mutedColor = isDark ? 'rgba(243,241,255,0.62)' : 'rgba(30,27,46,0.58)'
  const surfaceBg = isDark ? '#1F2333' : '#FFFFFF'
  const sectionBg = isDark ? 'rgba(255,255,255,0.035)' : '#F8F7FC'
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(200, 122, 134,0.14)'

  const inputStyle: CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '10px 13px',
    borderRadius: 11,
    border: `1px solid ${borderColor}`,
    background: isDark ? 'rgba(15,18,28,0.55)' : '#FFFFFF',
    color: textColor,
    fontSize: 14,
    outline: 'none',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
  }

  const labelStyle: CSSProperties = {
    fontSize: 12,
    fontWeight: 700,
    color: mutedColor,
    letterSpacing: 0.2,
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 12, 28, 0.56)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1001,
        padding: 16,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="profile-modal-content"
        style={{
          maxWidth: 580,
          width: '100%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 22,
          overflow: 'hidden',
          background: surfaceBg,
          color: textColor,
          boxShadow: isDark
            ? '0 24px 64px rgba(0, 0, 0, 0.6)'
            : '0 24px 64px rgba(78, 59, 123, 0.22)',
          border: `1px solid ${borderColor}`,
        }}
      >
        {/* Header with subtle gradient accent */}
        <div
          style={{
            padding: '18px 24px',
            background: isDark
              ? 'rgba(200, 122, 134, 0.12), rgba(183, 102, 115,0.12))'
              : 'rgba(200, 122, 134, 0.12), rgba(183, 102, 115,0.06))',
            borderBottom: `1px solid ${borderColor}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: textColor }}>
              Редактировать профиль
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: mutedColor }}>
              Параметры помогают AI-стилисту точнее подбирать фасоны и размеры
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: `1px solid ${borderColor}`,
              background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.85)',
              color: textColor,
              fontSize: 18,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            flex: 1,
          }}
        >
          <div
            style={{
              padding: '20px 24px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            {/* Avatar Row */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: 14,
                borderRadius: 16,
                background: sectionBg,
                border: `1px solid ${borderColor}`,
              }}
            >
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  overflow: 'hidden',
                  flexShrink: 0,
                  border: '3px solid #C87A86',
                  boxShadow: '0 6px 16px rgba(200, 122, 134,0.2)',
                }}
              >
                {resolvedAvatar ? (
                  <img
                    src={resolvedAvatar}
                    alt="avatar"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: '#C87A86',
                      color: '#fff',
                      fontSize: 30,
                      fontWeight: 800,
                    }}
                  >
                    {avatarInitial}
                  </div>
                )}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>
                  Фотография профиля
                </div>
                <div style={{ fontSize: 12, color: mutedColor, marginBottom: 10 }}>
                  JPG или PNG, отображается в шапке паспорта стиля
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <label
                    style={{
                      padding: '6px 13px',
                      borderRadius: 9,
                      background: isDark ? 'rgba(200, 122, 134,0.28)' : 'rgba(200, 122, 134,0.12)',
                      color: isDark ? '#EADCE0' : '#A95C69',
                      cursor: 'pointer',
                      fontSize: 12.5,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    📷 Выбрать фото
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) handleFileChange(f)
                        e.target.value = ''
                      }}
                    />
                  </label>

                  {resolvedAvatar && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarPreview('')
                        setAvatarBlob(null)
                        setShouldDeleteAvatar(true)
                      }}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 9,
                        border: `1px solid rgba(239,68,68,0.28)`,
                        background: 'rgba(239,68,68,0.08)',
                        color: '#EF4444',
                        cursor: 'pointer',
                        fontSize: 12.5,
                        fontWeight: 600,
                      }}
                    >
                      Удалить
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Section 1: Basic Info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.7, color: '#C87A86' }}>
                Основные данные
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={labelStyle}>Имя</label>
                  <input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ваше имя"
                    required
                    style={inputStyle}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={labelStyle}>Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="name@example.com"
                    required
                    style={inputStyle}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Sizing & Measurements */}
            <div
              style={{
                padding: 14,
                borderRadius: 16,
                background: sectionBg,
                border: `1px solid ${borderColor}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.7, color: '#C87A86' }}>
                Параметры и размеры
              </div>

              {/* Gender Selector */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={labelStyle}>Пол (для AI-стилиста и ленты)</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {(
                    [
                      { id: 'male', label: '👨 Мужской' },
                      { id: 'female', label: '👩 Женский' },
                    ] as const
                  ).map((g) => {
                    const active = formData.gender === g.id
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, gender: g.id })}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '9px 0',
                          borderRadius: 10,
                          border: active ? '1.5px solid #C87A86' : `1px solid ${borderColor}`,
                          background: active
                            ? '#C87A86'
                            : isDark
                              ? 'rgba(15,18,28,0.45)'
                              : '#FFFFFF',
                          color: active ? '#fff' : textColor,
                          fontSize: 13.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {g.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Clothing Size Segmented Pills */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={labelStyle}>Размер одежды</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                  {CLOTHING_SIZES.map((s) => {
                    const active = formData.clothingSize === s
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setFormData({ ...formData, clothingSize: s })}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          padding: '8px 0',
                          borderRadius: 10,
                          border: active
                            ? '1.5px solid #C87A86'
                            : `1px solid ${borderColor}`,
                          background: active
                            ? '#C87A86'
                            : isDark
                              ? 'rgba(15,18,28,0.45)'
                              : '#FFFFFF',
                          color: active ? '#fff' : textColor,
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {s}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Height & Shoe Size */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={labelStyle}>Рост (см)</label>
                  <input
                    type="number"
                    min={100}
                    max={250}
                    value={formData.height || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, height: parseInt(e.target.value, 10) || 0 })
                    }
                    placeholder="170"
                    style={inputStyle}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={labelStyle}>Размер обуви (EU)</label>
                  <input
                    type="number"
                    min={30}
                    max={50}
                    value={formData.shoeSize || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, shoeSize: parseInt(e.target.value, 10) || 0 })
                    }
                    placeholder="40"
                    style={inputStyle}
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Context (Optional) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.7, color: '#C87A86' }}>
                Контекст стиля <span style={{ fontWeight: 500, opacity: 0.65, textTransform: 'none' }}>(необязательно)</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 4 }}>
                <label style={labelStyle}>✦ Бейдж в ленте (для тарифов STYLE / PRO, до 16 симв.)</label>
                <input
                  value={formData.customBadge || ''}
                  maxLength={16}
                  onChange={(e) => setFormData({ ...formData, customBadge: e.target.value })}
                  placeholder="Например: Minimal, Street, Fashion (пусто = PRO / STYLE)"
                  style={inputStyle}
                />
                <span style={{ fontSize: 11, opacity: 0.65 }}>
                  Проходит автоматическую фильтрацию: без мата, ссылок и служебных ролей.
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                {/* Region */}
                <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={labelStyle}>Город / Регион</label>
                  <input
                    value={formData.region}
                    onChange={(e) => {
                      const val = e.target.value
                      setFormData({ ...formData, region: val })
                      if (val.length > 0) {
                        const filtered = REGION_DICTIONARY.filter((r) =>
                          r.toLowerCase().startsWith(val.toLowerCase())
                        ).slice(0, 8)
                        setRegionSuggestions(filtered)
                        setShowRegionSuggestions(filtered.length > 0)
                      } else {
                        setShowRegionSuggestions(false)
                      }
                    }}
                    onFocus={() => {
                      if (formData.region) {
                        const filtered = REGION_DICTIONARY.filter((r) =>
                          r.toLowerCase().startsWith(formData.region.toLowerCase())
                        ).slice(0, 8)
                        setRegionSuggestions(filtered)
                        setShowRegionSuggestions(filtered.length > 0)
                      }
                    }}
                    onBlur={() => setTimeout(() => setShowRegionSuggestions(false), 180)}
                    placeholder="Например, Москва"
                    style={inputStyle}
                  />
                  {showRegionSuggestions && regionSuggestions.length > 0 && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 20,
                        background: isDark ? '#282E42' : '#FFFFFF',
                        border: `1px solid ${borderColor}`,
                        borderRadius: 10,
                        marginTop: 4,
                        maxHeight: 160,
                        overflowY: 'auto',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                      }}
                    >
                      {regionSuggestions.map((s) => (
                        <div
                          key={s}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData({ ...formData, region: s })
                            setShowRegionSuggestions(false)
                          }}
                          style={{
                            padding: '8px 12px',
                            cursor: 'pointer',
                            fontSize: 13,
                            borderBottom: `1px solid ${borderColor}`,
                          }}
                        >
                          {s}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Modesty / Dress-code preference */}
                <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={labelStyle}>Пожелания по закрытости / дресс-коду</label>
                  <input
                    value={formData.religion}
                    onChange={(e) => {
                      const val = e.target.value
                      setFormData({ ...formData, religion: val })
                      if (val.length > 0) {
                        const filtered = RELIGION_DICTIONARY.filter((r) =>
                          r.toLowerCase().startsWith(val.toLowerCase())
                        ).slice(0, 8)
                        setReligionSuggestions(filtered)
                        setShowReligionSuggestions(filtered.length > 0)
                      } else {
                        setShowReligionSuggestions(false)
                      }
                    }}
                    onFocus={() => {
                      if (formData.religion) {
                        const filtered = RELIGION_DICTIONARY.filter((r) =>
                          r.toLowerCase().startsWith(formData.religion.toLowerCase())
                        ).slice(0, 8)
                        setReligionSuggestions(filtered)
                        setShowReligionSuggestions(filtered.length > 0)
                      }
                    }}
                    onBlur={() => setTimeout(() => setShowReligionSuggestions(false), 180)}
                    placeholder="Не указано"
                    style={inputStyle}
                  />
                  {showReligionSuggestions && religionSuggestions.length > 0 && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 20,
                        background: isDark ? '#282E42' : '#FFFFFF',
                        border: `1px solid ${borderColor}`,
                        borderRadius: 10,
                        marginTop: 4,
                        maxHeight: 160,
                        overflowY: 'auto',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                      }}
                    >
                      {religionSuggestions.map((s) => (
                        <div
                          key={s}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData({ ...formData, religion: s })
                            setShowReligionSuggestions(false)
                          }}
                          style={{
                            padding: '8px 12px',
                            cursor: 'pointer',
                            fontSize: 13,
                            borderBottom: `1px solid ${borderColor}`,
                          }}
                        >
                          {s}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div
            style={{
              padding: '14px 24px',
              borderTop: `1px solid ${borderColor}`,
              background: isDark ? 'rgba(255,255,255,0.02)' : '#FAF9FE',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
            }}
          >
            <Button variant="ghost" onClick={onClose}>
              Отмена
            </Button>
            <Button
              type="submit"
              disabled={loading}
              style={{
                background: '#C87A86',
                border: 'none',
                color: '#fff',
                fontWeight: 700,
                padding: '10px 20px',
              }}
            >
              {loading ? 'Сохранение...' : 'Сохранить изменения'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
