import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SectionHeader from '../../components/ui/SectionHeader'
import Card from '../../components/ui/Card'
import Snackbar from '../../components/ui/Snackbar'
import LinkedAccounts from '../../components/profile/LinkedAccounts'
import { triggerOnboardingCourse } from '../../components/OnboardingModal'
import { BookOpen } from 'lucide-react'
import { useTheme } from '../../theme/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useWishlist } from '../../hooks/useWishlist'
import { USER_ENDPOINTS, WARDROBE_ENDPOINTS, apiRequest } from '../../config/api'
import { useProfile } from './hooks/useProfile'
import ProfileHeaderCard, { type ProfileStats } from './components/ProfileHeaderCard'
import SubscriptionBannerCard from './components/SubscriptionBannerCard'
import PreferencesCard from './components/PreferencesCard'
import ColorAnalysisCard from './components/ColorAnalysisCard'
import VtonAvatarCard from './components/VtonAvatarCard'
import PrivacyConsentsCard from './components/PrivacyConsentsCard'
import FavoriteOutfitsCard from './components/FavoriteOutfitsCard'
import OutfitDetailModal from './components/OutfitDetailModal'
import EditProfileModal from './components/EditProfileModal'
import EditPreferencesModal from './components/EditPreferencesModal'

export default function Profile() {
  const { theme } = useTheme()
  const { user, isAuthenticated, isLoading, logout, refreshUser } = useAuth()
  const navigate = useNavigate()
  const isDark = theme === 'dark'
  const { wishlist } = useWishlist()
  const [wardrobeStats, setWardrobeStats] = useState<{
    wardrobeCount: number
    categoriesCount: number
    totalValueRub: number
    hasColorProfile: boolean
  }>({
    wardrobeCount: 0,
    categoriesCount: 0,
    totalValueRub: 0,
    hasColorProfile: false,
  })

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

  // Load live KPI stats (wardrobe analytics + color profile presence)
  useEffect(() => {
    if (!isAuthenticated) return
    let mounted = true
    const loadStats = async () => {
      try {
        const [wRes, pRes] = await Promise.all([
          apiRequest(WARDROBE_ENDPOINTS.analytics, { method: 'GET' }).catch(() => null),
          apiRequest(USER_ENDPOINTS.profileList, { method: 'GET' }).catch(() => null),
        ])
        let wCount = 0
        let cCount = 0
        let totalVal = 0
        let hasColor = false
        if (wRes && wRes.ok) {
          const wData = await wRes.json().catch(() => ({}))
          wCount = Number(wData.total_items || 0)
          cCount = Array.isArray(wData.categories) ? wData.categories.length : 0
          totalVal = Number(wData.total_value_rub || 0)
        }
        if (pRes && pRes.ok) {
          const pData = await pRes.json().catch(() => ({}))
          const prof = Array.isArray(pData) ? pData[0] : (pData.results?.[0] || pData)
          hasColor = Boolean(prof?.color_profile?.season_type)
        }
        if (mounted) {
          setWardrobeStats({
            wardrobeCount: wCount,
            categoriesCount: cCount,
            totalValueRub: totalVal,
            hasColorProfile: hasColor,
          })
        }
      } catch {
        // ignore
      }
    }
    loadStats()
    return () => {
      mounted = false
    }
  }, [isAuthenticated])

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

  const profileStats: ProfileStats = {
    wardrobeCount: wardrobeStats.wardrobeCount,
    categoriesCount: wardrobeStats.categoriesCount,
    totalValueRub: wardrobeStats.totalValueRub,
    favoritesCount: favoriteOutfits.length,
    wishlistCount: wishlist.length,
    hasColorProfile: wardrobeStats.hasColorProfile,
  }

  return (
    <section
      style={{
        maxWidth: 1120,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        paddingBottom: 48,
      }}
    >
      {/* Hero Style Passport */}
      <ProfileHeaderCard
        user={user}
        profileData={profileData}
        isDark={isDark}
        loading={loading}
        justSaved={justSaved}
        avatarJustUploaded={avatarJustUploaded}
        avatarUpdateKey={avatarUpdateKey}
        stats={profileStats}
        onEditClick={() => setIsEditModalOpen(true)}
        onLogout={logout}
      />

      {/* Subscription & VTON Credits Banner */}
      <SubscriptionBannerCard />

      {/* Interactive Onboarding Course Replay Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          padding: '14px 20px',
          borderRadius: 18,
          background: isDark ? 'var(--color-surface)' : '#FFFFFF',
          border: '1px solid rgba(200, 122, 134, 0.22)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'rgba(200, 122, 134, 0.14)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <BookOpen size={18} color="#C87A86" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>
              Ознакомительный курс DressAI
            </div>
            <div style={{ fontSize: 12.5, opacity: 0.72 }}>
              Интерактивный гид: добавьте первые вещи и протестируйте AI-стилиста за 2 минуты
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => triggerOnboardingCourse()}
          style={{
            padding: '9px 16px',
            borderRadius: 12,
            border: '1.5px solid rgba(200, 122, 134, 0.4)',
            background: isDark ? 'rgba(200, 122, 134, 0.16)' : '#FAF6F7',
            color: isDark ? '#F5F0F2' : '#1D1A1C',
            fontWeight: 700,
            fontSize: 13.5,
            cursor: 'pointer',
          }}
        >
          Пройти обучение
        </button>
      </div>

      {/* 2-Column Responsive Bento Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 20,
          alignItems: 'start',
        }}
      >
        {/* Left Bento Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <ColorAnalysisCard isDark={isDark} />
          {isAuthenticated && (
            <FavoriteOutfitsCard
              favoriteOutfits={favoriteOutfits}
              loading={favoriteOutfitsLoading}
              isDark={isDark}
              onSelectOutfit={setSelectedOutfit}
            />
          )}
        </div>

        {/* Right Bento Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <PreferencesCard
            profileData={profileData}
            isDark={isDark}
            onEditClick={() => setIsPreferencesModalOpen(true)}
          />
          <VtonAvatarCard isDark={isDark} />
        </div>
      </div>

      {/* Full-width Linked Social Accounts */}
      <LinkedAccounts />

      {/* Full-width Privacy, Consents & Account Deletion (152-FZ) */}
      <PrivacyConsentsCard isDark={isDark} onLogoutLocal={logout} />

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
