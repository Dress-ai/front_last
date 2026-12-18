import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bookmark, Folder, Plus, Search, Share2, Sparkles, User as UserIcon, Users, X } from 'lucide-react'
import SectionHeader from '../../components/ui/SectionHeader'
import Button from '../../components/ui/Button'
import Snackbar from '../../components/ui/Snackbar'
import { EditorialEmptyState, FeedSkeleton } from '../../components/ui/Skeleton'
import { FEED_ENDPOINTS, apiRequest } from '../../config/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../theme/ThemeContext'
import { normalizeMediaUrl } from '../../utils/mediaUrl'
import CreatePostModal from './components/CreatePostModal'
import ShopLookModal from './components/ShopLookModal'
import RecreateLookModal from './components/RecreateLookModal'
import PostCommentsSection from './components/PostCommentsSection'
import type { SnackbarState } from '../../types/common'

interface FeedPostItem {
  id: string
  author_id: string
  author: { id: string; username: string; avatar_url: string; badge?: string; plan?: string }
  post_type?: 'photo_look' | 'flatlay' | 'battle'
  image_url: string
  image_b_url?: string
  caption: string
  style: string
  occasion: string
  season: string
  look_gender?: 'male' | 'female' | 'unisex'
  author_items: Array<{ title: string; wb_sku?: string; url?: string }>
  ai_detected_items: Array<{ slot: string; label: string; color?: string; x?: number; y?: number }>
  likes_count: number
  saves_count: number
  comments_count?: number
  battle_votes_a?: number
  battle_votes_b?: number
  user_battle_vote?: 'A' | 'B' | null
  user_reactions: string[]
  reaction_counts: { fire: number; heart: number; clap: number }
  is_saved: boolean
  is_own: boolean
  is_following_author?: boolean
  created_at: string
}

const STYLE_FILTERS = ['Все', 'Street', 'Casual', 'Minimal', 'Smart', 'Classic']
const SEASON_FILTERS = ['Все', 'Зима', 'Демисезон', 'Лето']

export default function Feed() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [tab, setTab] = useState<'for_you' | 'following' | 'saved' | 'mine'>('for_you')
  const [styleFilter, setStyleFilter] = useState('Все')
  const [seasonFilter, setSeasonFilter] = useState('Все')
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedCollection, setSelectedCollection] = useState('')
  const [savedCollections, setSavedCollections] = useState<Array<{ name: string; count: number }>>([])
  const [posts, setPosts] = useState<FeedPostItem[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [shopTarget, setShopTarget] = useState<{ postId: string; slot?: string | null } | null>(null)
  const [recreatePost, setRecreatePost] = useState<FeedPostItem | null>(null)
  const [shownHotspots, setShownHotspots] = useState<Record<string, boolean>>({})
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({})
  const [hoveredDot, setHoveredDot] = useState<string | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [openSaveMenuId, setOpenSaveMenuId] = useState<string | null>(null)
  const [snackbar, setSnackbar] = useState<SnackbarState>({ open: false, message: '', type: 'info' })

  const fetchPosts = useCallback(
    async (cursor: string | null = null) => {
      if (cursor) setLoadingMore(true)
      else setLoading(true)

      try {
        const params = new URLSearchParams({ tab, limit: '15' })
        if (styleFilter !== 'Все') params.set('style', styleFilter)
        if (seasonFilter !== 'Все') params.set('season', seasonFilter)
        if (genderFilter !== 'all') params.set('gender', genderFilter)
        if (debouncedQuery.trim()) params.set('q', debouncedQuery.trim())
        if (tab === 'saved' && selectedCollection) params.set('collection', selectedCollection)
        if (cursor) params.set('cursor', cursor)

        const res = await apiRequest(`${FEED_ENDPOINTS.posts}?${params.toString()}`, { method: 'GET' })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        const list: FeedPostItem[] = data.results || []
        setPosts((prev) => (cursor ? [...prev, ...list] : list))
        setNextCursor(data.next_cursor || null)
      } catch {
        if (!cursor) setPosts([])
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [tab, styleFilter, seasonFilter, genderFilter, debouncedQuery, selectedCollection]
  )

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 300)
    return () => clearTimeout(t)
  }, [searchQuery])

  useEffect(() => {
    if (tab !== 'saved' || !isAuthenticated) return
    apiRequest(`${FEED_ENDPOINTS.posts}saved-collections/`, { method: 'GET' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.collections) setSavedCollections(d.collections)
      })
      .catch(() => {})
  }, [tab, isAuthenticated])

  useEffect(() => {
    fetchPosts(null)
  }, [fetchPosts])

  // Close post actions menu when clicking anywhere outside
  useEffect(() => {
    if (!openMenuId) return
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (target && target.closest('[data-feed-menu]')) return
      setOpenMenuId(null)
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [openMenuId])

  const requireAuth = () => {
    if (!isAuthenticated) {
      navigate('/login')
      return false
    }
    return true
  }

  const handleReact = async (postId: string, reaction: 'fire' | 'heart' | 'clap') => {
    if (!requireAuth()) return
    try {
      const res = await apiRequest(FEED_ENDPOINTS.postReact(postId), {
        method: 'POST',
        body: JSON.stringify({ reaction }),
      })
      if (!res.ok) return
      const data = await res.json()
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                likes_count: data.likes_count,
                reaction_counts: data.reaction_counts,
                user_reactions: data.user_reactions,
              }
            : p
        )
      )
    } catch {
      // ignore
    }
  }

  const handleSave = async (postId: string, collectionName?: string) => {
    if (!requireAuth()) return
    setOpenSaveMenuId(null)
    try {
      const res = await apiRequest(FEED_ENDPOINTS.postSave(postId), {
        method: 'POST',
        body: JSON.stringify(collectionName ? { collection_name: collectionName } : {}),
      })
      if (!res.ok) return
      const data = await res.json()
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, is_saved: data.is_saved, saves_count: data.saves_count } : p
        )
      )
      setSnackbar({
        open: true,
        message: data.is_saved
          ? collectionName
            ? `Сохранено в папку «${collectionName}»`
            : 'Образ сохранён в закладки'
          : 'Убрано из закладок',
        type: 'success',
      })
    } catch {
      // ignore
    }
  }

  const handleSharePostLink = (post: FeedPostItem) => {
    const shareUrl = `${window.location.origin}/feed/author/${post.author_id}?post=${post.id}`
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {})
    }
    setSnackbar({ open: true, message: '🔗 Ссылка на образ скопирована!', type: 'success' })
  }

  const handleDelete = async (postId: string) => {
    if (!requireAuth()) return
    setOpenMenuId(null)
    try {
      const res = await apiRequest(FEED_ENDPOINTS.postDetail(postId), { method: 'DELETE' })
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== postId))
        setSnackbar({ open: true, message: 'Публикация удалена', type: 'success' })
      }
    } catch {
      // ignore
    }
  }

  const handleReport = async (postId: string) => {
    if (!requireAuth()) return
    setOpenMenuId(null)
    try {
      const res = await apiRequest(FEED_ENDPOINTS.postReport(postId), {
        method: 'POST',
        body: JSON.stringify({ reason: 'inappropriate' }),
      })
      if (res.ok) {
        setSnackbar({ open: true, message: 'Жалоба отправлена на модерацию', type: 'info' })
      }
    } catch {
      // ignore
    }
  }

  const handleBlockAuthor = async (authorId: string) => {
    if (!requireAuth()) return
    setOpenMenuId(null)
    try {
      const res = await apiRequest(FEED_ENDPOINTS.blockAuthor, {
        method: 'POST',
        body: JSON.stringify({ author_id: authorId }),
      })
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.author_id !== authorId))
        setSnackbar({ open: true, message: 'Посты этого автора скрыты из вашей ленты', type: 'info' })
      }
    } catch {
      // ignore
    }
  }

  const handleToggleFollow = async (authorId: string) => {
    if (!requireAuth()) return
    try {
      const res = await apiRequest(FEED_ENDPOINTS.toggleFollow, {
        method: 'POST',
        body: JSON.stringify({ author_id: authorId }),
      })
      if (res.ok) {
        const data = await res.json()
        setPosts((prev) =>
          prev.map((p) =>
            p.author_id === authorId ? { ...p, is_following_author: data.is_following } : p
          )
        )
      }
    } catch {
      // ignore
    }
  }

  const handleBattleVote = async (postId: string, choice: 'A' | 'B') => {
    if (!requireAuth()) return
    try {
      const res = await apiRequest(FEED_ENDPOINTS.postVote(postId), {
        method: 'POST',
        body: JSON.stringify({ choice }),
      })
      if (res.ok) {
        const data = await res.json()
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  battle_votes_a: data.battle_votes_a,
                  battle_votes_b: data.battle_votes_b,
                  user_battle_vote: data.choice,
                }
              : p
          )
        )
      }
    } catch {
      // ignore
    }
  }

  const surfaceBg = isDark ? 'rgba(30,33,48,0.92)' : '#ffffff'
  const cardBg = isDark ? 'rgba(255,255,255,0.04)' : '#f8f7fc'
  const borderCol = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(200, 122, 134,0.14)'
  const textMain = isDark ? '#f8fafc' : '#1e1b4b'
  const textMuted = isDark ? '#cbd5e1' : '#5b5675'

  return (
    <div style={{ width: '100%', maxWidth: 740, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 64 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
        <SectionHeader
          title="Лента образов"
          subtitle="Делитесь своими луками и находите похожие вещи с любого фото в 1 клик через AI"
        />
        <Button
          onClick={() => {
            if (requireAuth()) setShowCreateModal(true)
          }}
          style={{
            background: '#C87A86',
            fontWeight: 800,
            boxShadow: '0 8px 22px rgba(200, 122, 134,0.3)',
          }}
        >
          + Опубликовать лук
        </Button>
      </div>

      {/* Tabs + Filters */}
      <div
        style={{
          padding: 14,
          borderRadius: 18,
          background: surfaceBg,
          border: `1px solid ${borderCol}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { id: 'for_you' as const, label: 'Для вас', icon: <Sparkles size={14} /> },
            { id: 'following' as const, label: 'Подписки', icon: <Users size={14} /> },
            { id: 'saved' as const, label: 'Сохранённые', icon: <Bookmark size={14} /> },
            { id: 'mine' as const, label: 'Мои посты', icon: <UserIcon size={14} /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: '8px 15px',
                borderRadius: 12,
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: 13.5,
                background: tab === t.id ? '#C87A86' : cardBg,
                color: tab === t.id ? '#fff' : textMain,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Search input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 13, color: textMuted, pointerEvents: 'none' }}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск по ленте: стиль, повод, #теги, описание..."
            style={{
              flex: 1,
              padding: '9px 14px 9px 36px',
              borderRadius: 12,
              border: `1px solid ${borderCol}`,
              background: cardBg,
              color: textMain,
              fontSize: 13.5,
              outline: 'none',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{
                padding: '8px 10px',
                borderRadius: 10,
                border: 'none',
                background: cardBg,
                color: textMuted,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Saved collections (folders) bar */}
        {tab === 'saved' && isAuthenticated && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: textMuted }}>Папки:</span>
            {['', 'Офис', 'На выход', 'Отпуск', ...savedCollections.map((c) => c.name).filter((n) => !['Офис', 'На выход', 'Отпуск'].includes(n))].map((col) => {
              const countObj = savedCollections.find((c) => c.name === col)
              const active = selectedCollection === col
              return (
                <button
                  key={col || 'all'}
                  type="button"
                  onClick={() => setSelectedCollection(col)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: 999,
                    border: `1px solid ${active ? '#C87A86' : borderCol}`,
                    background: active ? '#C87A86' : cardBg,
                    color: active ? '#fff' : textMain,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  {col ? (
                    <>
                      <Folder size={12} />
                      <span>
                        {col}
                        {countObj ? ` (${countObj.count})` : ''}
                      </span>
                    </>
                  ) : (
                    'Все закладки'
                  )}
                </button>
              )
            })}
          </div>
        )}

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {STYLE_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStyleFilter(s)}
              style={{
                padding: '5px 11px',
                borderRadius: 999,
                border: `1px solid ${styleFilter === s ? '#C87A86' : borderCol}`,
                background: styleFilter === s ? 'rgba(200, 122, 134,0.16)' : 'transparent',
                color: textMain,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {s === 'Все' ? 'Все стили' : s}
            </button>
          ))}
          <span style={{ opacity: 0.35 }}>|</span>
          {SEASON_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeasonFilter(s)}
              style={{
                padding: '5px 11px',
                borderRadius: 999,
                border: `1px solid ${seasonFilter === s ? '#3b82f6' : borderCol}`,
                background: seasonFilter === s ? 'rgba(59,130,246,0.16)' : 'transparent',
                color: textMain,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {s === 'Все' ? 'Все сезоны' : s}
            </button>
          ))}
          <span style={{ opacity: 0.35 }}>|</span>
          {(
            [
              { id: 'all', label: 'Все образы' },
              { id: 'male', label: '👨 Мужские' },
              { id: 'female', label: '👩 Женские' },
            ] as const
          ).map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGenderFilter(g.id)}
              style={{
                padding: '5px 11px',
                borderRadius: 999,
                border: `1px solid ${genderFilter === g.id ? '#B76673' : borderCol}`,
                background: genderFilter === g.id ? 'rgba(183, 102, 115,0.16)' : 'transparent',
                color: textMain,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feed List */}
      {loading ? (
        <FeedSkeleton isDark={isDark} />
      ) : posts.length === 0 ? (
        <EditorialEmptyState
          isDark={isDark}
          icon={<Sparkles size={26} strokeWidth={1.8} />}
          title={
            tab === 'following'
              ? 'Вы пока ни на кого не подписаны'
              : tab === 'saved'
                ? 'Пока нет сохранённых луков'
                : tab === 'mine'
                  ? 'Вы ещё не публиковали образы'
                  : 'Лента ждёт первый образ'
          }
          description="Загрузите фото своего лука — AI разметит вещи, и другие пользователи смогут найти похожие на WB, Ozon и Poizon."
          action={
            <Button
              onClick={() => {
                if (requireAuth()) setShowCreateModal(true)
              }}
              style={{
                background: '#C87A86',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Plus size={16} />
              <span>Опубликовать первый лук</span>
            </Button>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {posts.map((post) => {
            const avatarUrl = normalizeMediaUrl(post.author?.avatar_url)
            const photoUrl = normalizeMediaUrl(post.image_url)
            const initials = (post.author?.username || 'U').slice(0, 1).toUpperCase()
            return (
              <article
                key={post.id}
                style={{
                  borderRadius: 22,
                  background: surfaceBg,
                  border: `1px solid ${borderCol}`,
                  boxShadow: isDark ? '0 8px 26px rgba(0,0,0,0.22)' : '0 8px 26px rgba(78,59,123,0.07)',
                  overflow: 'hidden',
                }}
              >
                {/* Author Header */}
                <div style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => navigate(`/u/${post.author_id}`)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={post.author.username}
                          style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            background: '#C87A86',
                            color: '#fff',
                            fontWeight: 800,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {initials}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 14.5, color: textMain, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span>@{post.author?.username || 'user'}</span>
                          {post.author?.badge && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                padding: '2px 8px',
                                borderRadius: 999,
                                background: '#C87A86',
                                color: '#FFFFFF',
                                fontSize: 10.5,
                                fontWeight: 800,
                                letterSpacing: '0.03em',
                              }}
                            >
                              ✦ {post.author.badge}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11.5, color: textMuted, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <span>{new Date(post.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</span>
                          {post.style && <span>· {post.style}</span>}
                          {post.season && <span>· {post.season}</span>}
                          {post.occasion && <span>· {post.occasion}</span>}
                        </div>
                      </div>
                    </button>

                    {!(post.is_own || (user?.id && String(post.author_id).toLowerCase() === String(user.id).toLowerCase())) && (
                      <button
                        type="button"
                        onClick={() => handleToggleFollow(post.author_id)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 999,
                          border: `1px solid ${post.is_following_author ? borderCol : '#C87A86'}`,
                          background: post.is_following_author ? cardBg : 'rgba(200, 122, 134,0.12)',
                          color: post.is_following_author ? textMuted : '#C87A86',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {post.is_following_author ? '✓ Подписка' : '+ Подписаться'}
                      </button>
                    )}
                  </div>

                  <div data-feed-menu="true" style={{ position: 'relative' }}>
                    <button
                      type="button"
                      onClick={() => setOpenMenuId(openMenuId === post.id ? null : post.id)}
                      aria-label="Действия"
                      style={{
                        width: 34,
                        height: 34,
                        padding: 0,
                        borderRadius: '50%',
                        border: `1px solid ${borderCol}`,
                        background: cardBg,
                        color: textMain,
                        cursor: 'pointer',
                        fontWeight: 800,
                        fontSize: 16,
                        lineHeight: 1,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      ⋯
                    </button>
                    {openMenuId === post.id && (
                      <div
                        style={{
                          position: 'absolute',
                          right: 0,
                          top: 38,
                          zIndex: 20,
                          minWidth: 190,
                          borderRadius: 14,
                          background: isDark ? '#1e2130' : '#ffffff',
                          border: `1px solid ${borderCol}`,
                          boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
                          padding: 6,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        {post.is_own ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(post.id)}
                            style={{
                              padding: '8px 12px',
                              borderRadius: 10,
                              border: 'none',
                              background: 'transparent',
                              color: '#ef4444',
                              fontWeight: 700,
                              textAlign: 'left',
                              cursor: 'pointer',
                            }}
                          >
                            🗑 Удалить публикацию
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleReport(post.id)}
                              style={{
                                padding: '8px 12px',
                                borderRadius: 10,
                                border: 'none',
                                background: 'transparent',
                                color: textMain,
                                fontWeight: 600,
                                textAlign: 'left',
                                cursor: 'pointer',
                              }}
                            >
                              🚩 Пожаловаться
                            </button>
                            <button
                              type="button"
                              onClick={() => handleBlockAuthor(post.author_id)}
                              style={{
                                padding: '8px 12px',
                                borderRadius: 10,
                                border: 'none',
                                background: 'transparent',
                                color: '#ef4444',
                                fontWeight: 600,
                                textAlign: 'left',
                                cursor: 'pointer',
                              }}
                            >
                              🚫 Скрыть автора
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Caption */}
                {post.caption && (
                  <div style={{ padding: '0 18px 12px', fontSize: 14.5, lineHeight: 1.45, color: textMain }}>
                    {post.caption}
                  </div>
                )}

                {/* Look Photo (Battle A vs B OR Single Look with Interactive AI Hotspots) */}
                {post.post_type === 'battle' && photoUrl && post.image_b_url ? (() => {
                  const photoBUrl = normalizeMediaUrl(post.image_b_url)
                  const va = post.battle_votes_a || 0
                  const vb = post.battle_votes_b || 0
                  const totalVotes = va + vb
                  const pctA = totalVotes > 0 ? Math.round((va * 100) / totalVotes) : 50
                  const pctB = totalVotes > 0 ? 100 - pctA : 50
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '0 18px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        {[
                          { side: 'A' as const, url: photoUrl, accent: '#C87A86', pct: pctA },
                          { side: 'B' as const, url: photoBUrl, accent: '#B76673', pct: pctB },
                        ].map((opt) => {
                          const voted = post.user_battle_vote === opt.side
                          return (
                            <div
                              key={opt.side}
                              style={{
                                borderRadius: 16,
                                overflow: 'hidden',
                                border: voted ? `2px solid ${opt.accent}` : `1px solid ${borderCol}`,
                                background: isDark ? '#131520' : '#f4f2fa',
                                display: 'flex',
                                flexDirection: 'column',
                              }}
                            >
                              <img
                                src={opt.url}
                                alt={`Образ ${opt.side}`}
                                style={{ width: '100%', height: 320, objectFit: 'cover', display: 'block' }}
                              />
                              <button
                                type="button"
                                onClick={() => handleBattleVote(post.id, opt.side)}
                                style={{
                                  padding: '10px 12px',
                                  border: 'none',
                                  background: voted ? opt.accent : cardBg,
                                  color: voted ? '#fff' : textMain,
                                  fontWeight: 800,
                                  fontSize: 13,
                                  cursor: 'pointer',
                                }}
                              >
                                {voted ? `✓ Голос за ${opt.side} (${opt.pct}%)` : `Голосовать за ${opt.side}`}
                              </button>
                            </div>
                          )
                        })}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: textMuted }}>
                          <span style={{ color: '#C87A86' }}>⚔️ Образ A: {pctA}% ({va})</span>
                          <span>Всего голосов: {totalVotes}</span>
                          <span style={{ color: '#B76673' }}>Образ B: {pctB}% ({vb})</span>
                        </div>
                        <div style={{ height: 8, borderRadius: 99, overflow: 'hidden', display: 'flex', background: borderCol }}>
                          <div style={{ width: `${pctA}%`, background: '#C87A86', transition: 'width 0.25s ease' }} />
                          <div style={{ width: `${pctB}%`, background: '#B76673', transition: 'width 0.25s ease' }} />
                        </div>
                      </div>
                    </div>
                  )
                })() : photoUrl && (
                  <div
                    style={{
                      position: 'relative',
                      background: isDark ? '#131520' : '#f4f2fa',
                      display: 'flex',
                      justifyContent: 'center',
                      maxHeight: 560,
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', maxHeight: 560 }}>
                      <img
                        src={photoUrl}
                        alt={post.caption || 'Образ из ленты'}
                        style={{ maxWidth: '100%', maxHeight: 560, objectFit: 'contain', display: 'block' }}
                      />
                      {shownHotspots[post.id] &&
                        Array.isArray(post.ai_detected_items) &&
                        post.ai_detected_items.map((det, idx) => {
                          if (typeof det.x !== 'number' || typeof det.y !== 'number') return null
                          const dotKey = `${post.id}-${idx}`
                          const isHovered = hoveredDot === dotKey
                          return (
                            <button
                              key={dotKey}
                              type="button"
                              onMouseEnter={() => setHoveredDot(dotKey)}
                              onMouseLeave={() => setHoveredDot(null)}
                              onClick={() => {
                                if (requireAuth()) setShopTarget({ postId: post.id, slot: det.slot })
                              }}
                              title={`Найти: ${det.label}`}
                              style={{
                                position: 'absolute',
                                left: `${det.x}%`,
                                top: `${det.y}%`,
                                transform: 'translate(-50%, -50%)',
                                width: 26,
                                height: 26,
                                minWidth: 26,
                                minHeight: 26,
                                padding: 0,
                                boxSizing: 'border-box',
                                borderRadius: '50%',
                                border: '2.5px solid #ffffff',
                                background: isHovered ? '#C87A86' : 'rgba(200, 122, 134,0.85)',
                                boxShadow: '0 0 0 4px rgba(200, 122, 134,0.28), 0 4px 12px rgba(0,0,0,0.35)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#fff',
                                fontSize: 12,
                                lineHeight: 1,
                                fontWeight: 800,
                                zIndex: isHovered ? 6 : 3,
                                transition: 'transform 0.16s ease, background 0.16s ease',
                              }}
                            >
                              •
                              {isHovered && (
                                <span
                                  style={{
                                    position: 'absolute',
                                    bottom: '135%',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    background: 'rgba(15,17,30,0.92)',
                                    color: '#fff',
                                    padding: '5px 10px',
                                    borderRadius: 10,
                                    fontSize: 12,
                                    fontWeight: 700,
                                    whiteSpace: 'nowrap',
                                    boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
                                    pointerEvents: 'none',
                                  }}
                                >
                                  🛍 {det.label}
                                </span>
                              )}
                            </button>
                          )
                        })}
                    </div>

                    {Array.isArray(post.ai_detected_items) && post.ai_detected_items.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setShownHotspots((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                        }
                        style={{
                          position: 'absolute',
                          left: 12,
                          bottom: 12,
                          padding: '6px 12px',
                          borderRadius: 999,
                          border: '1px solid rgba(255,255,255,0.25)',
                          background: 'rgba(15,17,30,0.72)',
                          backdropFilter: 'blur(6px)',
                          color: '#fff',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                          zIndex: 5,
                        }}
                      >
                        {shownHotspots[post.id]
                          ? '🏷 Скрыть точки'
                          : `🏷 Показать вещи (${post.ai_detected_items.length})`}
                      </button>
                    )}
                  </div>
                )}

                {/* Action Footer */}
                <div
                  style={{
                    padding: '14px 18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {/* Single Heart Like */}
                    {(() => {
                      const liked = post.user_reactions?.includes('heart')
                      const likeCnt = post.reaction_counts?.heart || 0
                      return (
                        <button
                          type="button"
                          onClick={() => handleReact(post.id, 'heart')}
                          aria-label="Нравится"
                          style={{
                            padding: '7px 13px',
                            borderRadius: 999,
                            border: `1px solid ${liked ? '#B76673' : borderCol}`,
                            background: liked ? 'rgba(183, 102, 115,0.14)' : cardBg,
                            color: liked ? '#B76673' : textMain,
                            fontSize: 13.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            transition: 'all 0.16s ease',
                          }}
                        >
                          <svg width="17" height="17" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                          </svg>
                          {likeCnt > 0 && <span>{likeCnt}</span>}
                        </button>
                      )
                    })()}

                    {/* Styled Comments pill */}
                    <button
                      type="button"
                      onClick={() =>
                        setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                      style={{
                        padding: '7px 14px',
                        borderRadius: 999,
                        border: `1px solid ${openComments[post.id] ? '#C87A86' : borderCol}`,
                        background: openComments[post.id] ? 'rgba(200, 122, 134,0.14)' : cardBg,
                        color: openComments[post.id] ? '#C87A86' : textMain,
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        transition: 'all 0.16s ease',
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                      </svg>
                      <span>
                        {post.comments_count ? `Комментарии (${post.comments_count})` : 'Комментировать'}
                      </span>
                    </button>

                    {/* Clean Bookmark with Folder Picker */}
                    <div style={{ position: 'relative' }}>
                      <button
                        type="button"
                        onClick={() => setOpenSaveMenuId(openSaveMenuId === post.id ? null : post.id)}
                        aria-label="Сохранить"
                        title={post.is_saved ? 'Сохранено (выбрать папку)' : 'Сохранить в папку'}
                        style={{
                          padding: '7px 11px',
                          borderRadius: 999,
                          border: `1px solid ${post.is_saved ? '#C87A86' : borderCol}`,
                          background: post.is_saved ? 'rgba(200,122,134,0.14)' : cardBg,
                          color: post.is_saved ? '#C87A86' : textMain,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.16s ease',
                        }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill={post.is_saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                        </svg>
                      </button>
                      {openSaveMenuId === post.id && (
                        <div
                          style={{
                            position: 'absolute',
                            bottom: '115%',
                            left: 0,
                            zIndex: 50,
                            minWidth: 168,
                            padding: 6,
                            borderRadius: 12,
                            background: surfaceBg,
                            border: `1px solid ${borderCol}`,
                            boxShadow: '0 10px 28px rgba(0,0,0,0.16)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                          }}
                        >
                          {['Офис', 'На выход', 'Отпуск'].map((folder) => (
                            <button
                              key={folder}
                              type="button"
                              onClick={() => handleSave(post.id, folder)}
                              style={{
                                padding: '7px 10px',
                                borderRadius: 8,
                                border: 'none',
                                background: 'transparent',
                                color: textMain,
                                textAlign: 'left',
                                fontSize: 12.5,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              📁 {folder}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => handleSave(post.id)}
                            style={{
                              padding: '7px 10px',
                              borderRadius: 8,
                              border: 'none',
                              background: 'transparent',
                              color: post.is_saved ? '#e11d48' : '#C87A86',
                              textAlign: 'left',
                              fontSize: 12.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {post.is_saved ? '✕ Убрать из закладок' : '🔖 Просто сохранить'}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Share Link */}
                    <button
                      type="button"
                      onClick={() => handleSharePostLink(post)}
                      aria-label="Поделиться"
                      title="Скопировать ссылку на образ"
                      style={{
                        padding: '7px 10px',
                        borderRadius: 999,
                        border: `1px solid ${borderCol}`,
                        background: cardBg,
                        color: textMain,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Share2 size={15} strokeWidth={2} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        if (requireAuth()) setRecreatePost(post)
                      }}
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        padding: '8px 13px',
                        borderColor: 'rgba(200, 122, 134,0.35)',
                      }}
                    >
                      ✨ Из моего шкафа
                    </Button>
                    <Button
                      onClick={() => {
                        if (requireAuth()) setShopTarget({ postId: post.id, slot: null })
                      }}
                      style={{
                        background: '#C87A86',
                        fontSize: 13,
                        fontWeight: 700,
                        padding: '8px 16px',
                      }}
                    >
                      🛍 Найти вещи с фото
                    </Button>
                  </div>
                </div>

                {openComments[post.id] && (
                  <div style={{ padding: '0 18px 16px', borderTop: `1px solid ${borderCol}`, paddingTop: 12 }}>
                    <PostCommentsSection
                      postId={post.id}
                      isDark={isDark}
                      onCountChange={(count) =>
                        setPosts((prev) =>
                          prev.map((p) => (p.id === post.id ? { ...p, comments_count: count } : p))
                        )
                      }
                    />
                  </div>
                )}
              </article>
            )
          })}

          {nextCursor && (
            <div style={{ textAlign: 'center', marginTop: 6 }}>
              <Button variant="ghost" onClick={() => fetchPosts(nextCursor)} disabled={loadingMore}>
                {loadingMore ? 'Загружаем...' : 'Показать ещё'}
              </Button>
            </div>
          )}
        </div>
      )}

      <CreatePostModal
        open={showCreateModal}
        isDark={isDark}
        onClose={() => setShowCreateModal(false)}
        onCreated={(newPost) => {
          setPosts((prev) => [newPost, ...prev])
          setSnackbar({ open: true, message: 'Лук опубликован в ленту!', type: 'success' })
        }}
      />

      <ShopLookModal
        postId={shopTarget?.postId || null}
        initialSlot={shopTarget?.slot}
        isDark={isDark}
        onClose={() => setShopTarget(null)}
        onWishlistAdded={(title) =>
          setSnackbar({ open: true, message: `«${title}» добавлено в вишлист`, type: 'success' })
        }
      />

      <RecreateLookModal
        post={recreatePost}
        isDark={isDark}
        onClose={() => setRecreatePost(null)}
      />

      <Snackbar
        open={snackbar.open}
        message={snackbar.message}
        type={snackbar.type}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}
