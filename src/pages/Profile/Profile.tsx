import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import SectionHeader from '../../components/ui/SectionHeader'
import Card from '../../components/ui/Card'
import Snackbar from '../../components/ui/Snackbar'
import LinkedAccounts from '../../components/profile/LinkedAccounts'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useProfile } from './hooks/useProfile'
import ProfileHeaderCard from './components/ProfileHeaderCard'
import PreferencesCard from './components/PreferencesCard'
import ColorAnalysisCard from './components/ColorAnalysisCard'
import FavoriteOutfitsCard from './components/FavoriteOutfitsCard'
import OutfitDetailModal from './components/OutfitDetailModal'
import EditProfileModal from './components/EditProfileModal'
import EditPreferencesModal from './components/EditPreferencesModal'

export default function Profile() {
  const { theme } = useTheme()
  const { user, isAuthenticated, isLoading, logout, refreshUser } = useAuth()
  const navigate = useNavigate()
  const isDark = theme === 'dark'

  const {
    profileData,
    loading,
    justSaved,
    avatarJustUploaded,
    avatarUpdateKey,
    isEditModalOpen,
    setIsEditModalOpen,
    isPreferencesModalOpen,
    setIsPreferencesModalOpen,
    favoriteOutfits,
    favoriteOutfitsLoading,
    selectedOutfit,
    setSelectedOutfit,
    snackbar,
    setSnackbar,
    saveProfile,
    savePreferences,
    removeFavoriteOutfit
  } = useProfile({ user, isAuthenticated, refreshUser, logout })

  // Redirect if unauthenticated
  useEffect(() => {
    if (!isLoading && !user && !isAuthenticated) {
      navigate('/login', { replace: true })
    }
  }, [isLoading, user, isAuthenticated, navigate])

  if (isLoading) {
    return (
      <section
        style={{
          maxWidth: 1000,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 20
        }}
      >
        <SectionHeader title="Профиль пользователя" subtitle="Загрузка данных..." />
        <Card>
          <div
            style={{
              padding: 40,
              textAlign: 'center',
              color: isDark ? 'var(--color-text-on-surface)' : 'var(--color-text)'
            }}
          >
            Загрузка...
          </div>
        </Card>
      </section>
    )
  }

  if (!user) {
    return null
  }

  return (
    <section
      style={{
        maxWidth: 1000,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 20
      }}
    >
      <SectionHeader
        title="Профиль пользователя"
        subtitle={
          user?.username || user?.email
            ? `Профиль ${user.username || user.email}`
            : 'Настройки профиля'
        }
      />

      {/* Main Profile Header */}
      <ProfileHeaderCard
        user={user}
        profileData={profileData}
        isDark={isDark}
        loading={loading}
        justSaved={justSaved}
        avatarJustUploaded={avatarJustUploaded}
        avatarUpdateKey={avatarUpdateKey}
        onEditClick={() => setIsEditModalOpen(true)}
        onLogout={logout}
      />

      {/* Preferences Section */}
      <PreferencesCard
        profileData={profileData}
        isDark={isDark}
        onEditClick={() => setIsPreferencesModalOpen(true)}
      />

      {/* AI Color Analysis Section */}
      <ColorAnalysisCard isDark={isDark} />

      {/* Favorite Outfits */}
      {isAuthenticated && (
        <FavoriteOutfitsCard
          favoriteOutfits={favoriteOutfits}
          loading={favoriteOutfitsLoading}
          isDark={isDark}
          onSelectOutfit={setSelectedOutfit}
        />
      )}

      {/* Social Accounts Linked */}
      <LinkedAccounts />

      {/* Modals */}
      <EditProfileModal
        open={isEditModalOpen}
        user={user}
        profileData={profileData}
        isDark={isDark}
        loading={loading}
        onClose={() => setIsEditModalOpen(false)}
        onSave={saveProfile}
      />

      <EditPreferencesModal
        open={isPreferencesModalOpen}
        currentStyles={profileData.styles}
        isDark={isDark}
        loading={loading}
        onClose={() => setIsPreferencesModalOpen(false)}
        onSave={savePreferences}
      />

      <OutfitDetailModal
        selectedOutfit={selectedOutfit}
        isDark={isDark}
        onClose={() => setSelectedOutfit(null)}
        onRemoveFavorite={removeFavoriteOutfit}
      />

      {/* Toast notifications */}
      <Snackbar
        open={snackbar.open}
        message={snackbar.message}
        type={snackbar.type}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      />
    </section>
  )
}
