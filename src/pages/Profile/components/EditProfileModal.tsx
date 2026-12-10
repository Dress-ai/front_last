import { useState, type FormEvent } from 'react'
import Card from '../../../components/ui/Card'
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

  if (!open) return null

  const handleFileChange = async (file: File) => {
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

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1001,
        padding: 20
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <Card
        className="profile-modal-content"
        style={{
          maxWidth: 600,
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          position: 'relative'
        }}
      >
        <div style={{ padding: 24 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 24
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: 24,
                fontWeight: 700,
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
              }}
            >
              Редактировать профиль
            </h2>
            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                fontSize: 24,
                cursor: 'pointer',
                color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)',
                padding: '4px 8px',
                lineHeight: 1
              }}
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Avatar picker */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 120,
                  height: 120,
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: `4px solid ${isDark ? '#5D5D72' : '#C8B3FD'}`
                }}
              >
                {avatarPreview || (!shouldDeleteAvatar && (formData.avatar || user?.profile?.avatar)) ? (
                  <img
                    src={avatarPreview || formData.avatar || user?.profile?.avatar}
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
                      background: isDark ? '#5D5D72' : '#C8B3FD',
                      color: isDark ? '#fff' : '#4E3B7B',
                      fontSize: 48,
                      fontWeight: 700
                    }}
                  >
                    {(formData.name || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <label
                  style={{
                    padding: '8px 16px',
                    borderRadius: 8,
                    background: isDark ? 'rgba(93,93,114,0.3)' : 'rgba(200,179,253,0.3)',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: 600,
                    color: isDark ? '#fff' : 'var(--color-accent)'
                  }}
                >
                  Выбрать фото
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) handleFileChange(f)
                    }}
                  />
                </label>

                {(formData.avatar || avatarPreview) && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setAvatarPreview('')
                      setAvatarBlob(null)
                      setShouldDeleteAvatar(true)
                    }}
                    style={{ color: '#e74c3c' }}
                  >
                    Удалить
                  </Button>
                )}
              </div>
            </div>

            {/* Name & Email */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 700 }}>Имя</label>
                <input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: isDark ? 'transparent' : 'var(--color-surface)',
                    color: 'inherit'
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 700 }}>Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: isDark ? 'transparent' : 'var(--color-surface)',
                    color: 'inherit'
                  }}
                />
              </div>
            </div>

            {/* Sizes */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 700 }}>Размер одежды</label>
                <select
                  value={formData.clothingSize}
                  onChange={(e) => setFormData({ ...formData, clothingSize: e.target.value })}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: isDark ? '#323A4A' : 'var(--color-surface)',
                    color: 'inherit'
                  }}
                >
                  {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 700 }}>Размер обуви</label>
                <input
                  type="number"
                  min={30}
                  max={50}
                  value={formData.shoeSize || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, shoeSize: parseInt(e.target.value) || 0 })
                  }
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: isDark ? 'transparent' : 'var(--color-surface)',
                    color: 'inherit'
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 700 }}>Рост (см)</label>
                <input
                  type="number"
                  min={100}
                  max={250}
                  value={formData.height || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, height: parseInt(e.target.value) || 0 })
                  }
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: isDark ? 'transparent' : 'var(--color-surface)',
                    color: 'inherit'
                  }}
                />
              </div>
            </div>

            {/* Region & Religion with autocompletion */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {/* Region */}
              <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 700 }}>Регион</label>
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
                  onBlur={() => setTimeout(() => setShowRegionSuggestions(false), 200)}
                  placeholder="Город / Страна"
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: isDark ? 'transparent' : 'var(--color-surface)',
                    color: 'inherit'
                  }}
                />
                {showRegionSuggestions && regionSuggestions.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 10,
                      background: isDark ? '#323A4A' : '#fff',
                      border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                      borderRadius: 8,
                      marginTop: 4,
                      maxHeight: 180,
                      overflowY: 'auto',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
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
                          borderBottom: `1px solid ${isDark ? '#444' : '#eee'}`
                        }}
                      >
                        {s}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Religion */}
              <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 700 }}>Религиозная принадлежность</label>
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
                  onBlur={() => setTimeout(() => setShowReligionSuggestions(false), 200)}
                  placeholder="Религия"
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                    background: isDark ? 'transparent' : 'var(--color-surface)',
                    color: 'inherit'
                  }}
                />
                {showReligionSuggestions && religionSuggestions.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 10,
                      background: isDark ? '#323A4A' : '#fff',
                      border: `1px solid ${isDark ? '#5D5D72' : 'rgba(78,59,123,0.25)'}`,
                      borderRadius: 8,
                      marginTop: 4,
                      maxHeight: 180,
                      overflowY: 'auto',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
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
                          borderBottom: `1px solid ${isDark ? '#444' : '#eee'}`
                        }}
                      >
                        {s}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 12 }}>
              <Button variant="ghost" onClick={onClose}>
                Отмена
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Сохранение...' : 'Сохранить'}
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  )
}
