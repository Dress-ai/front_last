import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button'
import Snackbar from '../../components/ui/Snackbar'
import { ProfileSkeleton } from '../../components/ui/Skeleton'
import { FEED_ENDPOINTS, apiRequest } from '../../config/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../theme/ThemeContext'
import { normalizeMediaUrl } from '../../utils/mediaUrl'
import ShopLookModal from './components/ShopLookModal'
import RecreateLookModal from './components/RecreateLookModal'
import PostCommentsSection from './components/PostCommentsSection'
import type { SnackbarState } from '../../types/common'

interface AuthorPostItem {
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
  created_at: string
}

interface AuthorProfileResponse {
  author: { id: string; username: string; avatar_url: string; badge?: string; plan?: string }
  posts_count: number
  followers_count: number
  following_count: number
  is_following: boolean
  is_own: boolean
  posts: AuthorPostItem[]
}

export default function AuthorProfile() {
  const { authorId } = useParams<{ authorId: string }>()
  const [searchParams] = useSearchParams()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [data, setData] = useState<AuthorProfileResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [followLoading, setFollowLoading] = useState(false)
  const [selectedPost, setSelectedPost] = useState<AuthorPostItem | null>(null)
  const [showHotspots, setShowHotspots] = useState(false)
  const [hoveredDot, setHoveredDot] = useState<string | null>(null)
  const [shopTarget, setShopTarget] = useState<{ postId: string; slot?: string | null } | null>(null)
  const [recreatePost, setRecreatePost] = useState<AuthorPostItem | null>(null)
  const [followModalKind, setFollowModalKind] = useState<'followers' | 'following' | null>(null)
  const [followListLoading, setFollowListLoading] = useState(false)
  const [followList, setFollowList] = useState<
    Array<{ id: string; username: string; avatar_url: string; is_following: boolean; is_own: boolean }>
  >([])
  const [snackbar, setSnackbar] = useState<SnackbarState>({ open: false, message: '', type: 'info' })

  useEffect(() => {
    if (!authorId) return
    let cancelled = false
    setLoading(true)
    setFollowModalKind(null)
    setSelectedPost(null)
    apiRequest(FEED_ENDPOINTS.authorProfile(authorId), { method: 'GET' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Not found')
        const json = await res.json()
        if (!cancelled) {
          setData(json)
          const targetPostId = searchParams.get('post')
          if (targetPostId && Array.isArray(json?.posts)) {
            const found = json.posts.find((p: AuthorPostItem) => p.id === targetPostId)
            if (found) setSelectedPost(found)
          }
        }
      })
      .catch(() => {
        if (!cancelled) setData(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [authorId])

  const requireAuth = () => {
    if (!isAuthenticated) {
      navigate('/login')
      return false
    }
    return true
  }

  const updatePostInState = (postId: string, updater: (p: AuthorPostItem) => AuthorPostItem) => {
    setData((prev) => (prev ? { ...prev, posts: prev.posts.map((p) => (p.id === postId ? updater(p) : p)) } : prev))
    setSelectedPost((prev) => (prev && prev.id === postId ? updater(prev) : prev))
  }

  const handleToggleFollow = async () => {
    if (!requireAuth() || !data || followLoading) return
    setFollowLoading(true)
    try {
      const res = await apiRequest(FEED_ENDPOINTS.toggleFollow, {
        method: 'POST',
        body: JSON.stringify({ author_id: data.author.id }),
      })
      if (res.ok) {
        const json = await res.json()
        setData((prev) =>
          prev
            ? {
                ...prev,
                is_following: json.is_following,
                followers_count: json.followers_count,
              }
            : prev
        )
      }
    } finally {
      setFollowLoading(false)
    }
  }

  const openFollowModal = async (kind: 'followers' | 'following') => {
    if (!data) return
    setFollowModalKind(kind)
    setFollowListLoading(true)
    try {
      const res = await apiRequest(FEED_ENDPOINTS.followList(data.author.id, kind), { method: 'GET' })
      if (res.ok) {
        const json = await res.json()
        setFollowList(json.results || [])
      } else {
        setFollowList([])
      }
    } catch {
      setFollowList([])
    } finally {
      setFollowListLoading(false)
    }
  }

  const handleToggleFollowInList = async (targetUserId: string) => {
    if (!requireAuth()) return
    try {
      const res = await apiRequest(FEED_ENDPOINTS.toggleFollow, {
        method: 'POST',
        body: JSON.stringify({ author_id: targetUserId }),
      })
      if (res.ok) {
        const json = await res.json()
        setFollowList((prev) =>
          prev.map((u) => (u.id === targetUserId ? { ...u, is_following: json.is_following } : u))
        )
      }
    } catch {
      // ignore
    }
  }

  const handleReact = async (postId: string, reaction: 'fire' | 'heart' | 'clap') => {
    if (!requireAuth()) return
    try {
      const res = await apiRequest(FEED_ENDPOINTS.postReact(postId), {
        method: 'POST',
        body: JSON.stringify({ reaction }),
      })
      if (!res.ok) return
      const json = await res.json()
      updatePostInState(postId, (p) => ({
        ...p,
        likes_count: json.likes_count,
        reaction_counts: json.reaction_counts,
        user_reactions: json.user_reactions,
      }))
    } catch {
      // ignore
    }
  }

  const handleSave = async (postId: string) => {
    if (!requireAuth()) return
    try {
      const res = await apiRequest(FEED_ENDPOINTS.postSave(postId), { method: 'POST' })
      if (!res.ok) return
      const json = await res.json()
      updatePostInState(postId, (p) => ({
        ...p,
        is_saved: json.is_saved,
        saves_count: json.saves_count,
      }))
      setSnackbar({
        open: true,
        message: json.is_saved ? 'Образ сохранён в закладки' : 'Убрано из закладок',
        type: 'success',
      })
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
      if (!res.ok) return
      const json = await res.json()
      updatePostInState(postId, (p) => ({
        ...p,
        battle_votes_a: json.battle_votes_a,
        battle_votes_b: json.battle_votes_b,
        user_battle_vote: json.choice,
      }))
    } catch {
      // ignore
    }
  }

  const surfaceBg = isDark ? 'rgba(30,33,48,0.94)' : '#ffffff'
  const cardBg = isDark ? 'rgba(255,255,255,0.05)' : '#f8f7fc'
  const borderCol = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(200, 122, 134,0.16)'
  const textMain = isDark ? '#f8fafc' : '#1e1b4b'
  const textMuted = isDark ? '#cbd5e1' : '#5b5675'

  if (loading) {
    return (
      <div style={{ width: '100%', maxWidth: 940, margin: '0 auto', paddingBottom: 64 }}>
        <ProfileSkeleton isDark={isDark} />
      </div>
    )
  }

  if (!data) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: textMuted }}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Профиль не найден</div>
        <Button onClick={() => navigate('/feed')}>← Вернуться в ленту</Button>
      </div>
    )
  }

  const avatarUrl = normalizeMediaUrl(data.author.avatar_url)
  const initials = (data.author.username || 'U').slice(0, 1).toUpperCase()

  return (
    <div style={{ width: '100%', maxWidth: 940, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 64 }}>
      <div>
        <Button variant="ghost" onClick={() => navigate('/feed')} style={{ fontSize: 13 }}>
          ← Назад в ленту
        </Button>
      </div>

      {/* Author Header Card */}
      <div
        style={{
          padding: 24,
          borderRadius: 22,
          background: surfaceBg,
          border: `1px solid ${borderCol}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={data.author.username}
              style={{ width: 78, height: 78, borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : (
            <div
              style={{
                width: 78,
                height: 78,
                borderRadius: '50%',
                background: '#C87A86',
                color: '#fff',
                fontWeight: 800,
                fontSize: 30,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {initials}
            </div>
          )}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: textMain }}>
                @{data.author.username}
              </h1>
              {data.author.badge && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '4px 11px',
                    borderRadius: 999,
                    background: '#C87A86',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 800,
                    letterSpacing: '0.03em',
                  }}
                >
                  ✦ {data.author.badge}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 18, marginTop: 8, fontSize: 14, color: textMuted, alignItems: 'center', flexWrap: 'wrap' }}>
              <span>
                <strong style={{ color: textMain }}>{data.posts_count}</strong> луков
              </span>
              <button
                type="button"
                onClick={() => openFollowModal('followers')}
                style={{
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  color: textMuted,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                <strong style={{ color: textMain }}>{data.followers_count}</strong> подписчиков
              </button>
              <button
                type="button"
                onClick={() => openFollowModal('following')}
                style={{
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  color: textMuted,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                <strong style={{ color: textMain }}>{data.following_count}</strong> подписок
              </button>
            </div>
          </div>
        </div>

        {!data.is_own && (
          <button
            type="button"
            onClick={handleToggleFollow}
            disabled={followLoading}
            style={{
              minWidth: 165,
              padding: '11px 22px',
              borderRadius: 14,
              fontSize: 14,
              fontWeight: 800,
              cursor: followLoading ? 'wait' : 'pointer',
              transition: 'all 0.18s ease',
              background: data.is_following
                ? isDark
                  ? 'rgba(200, 122, 134,0.18)'
                  : '#f3f0ff'
                : '#C87A86',
              color: data.is_following
                ? isDark
                  ? '#e9d5ff'
                  : '#4c1d95'
                : '#ffffff',
              border: data.is_following ? '1.5px solid #C87A86' : 'none',
              boxShadow: data.is_following ? 'none' : '0 8px 20px rgba(200, 122, 134,0.3)',
            }}
          >
            {data.is_following ? '✓ Вы подписаны' : '+ Подписаться'}
          </button>
        )}
      </div>

      {/* Instagram-style 3-column Photo Grid */}
      {data.posts.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: textMuted, borderRadius: 20, background: surfaceBg, border: `1px solid ${borderCol}` }}>
          У этого автора пока нет опубликованных луков.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 10,
          }}
        >
          {data.posts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => {
                setSelectedPost(post)
                setShowHotspots(false)
              }}
              style={{
                position: 'relative',
                padding: 0,
                border: `1px solid ${borderCol}`,
                borderRadius: 14,
                overflow: 'hidden',
                aspectRatio: '4 / 5',
                background: isDark ? '#131520' : '#f4f2fa',
                cursor: 'pointer',
                display: 'block',
              }}
            >
              <img
                src={normalizeMediaUrl(post.image_url)}
                alt={post.caption || 'Лук'}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              {post.post_type === 'battle' && (
                <span
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    padding: '4px 9px',
                    borderRadius: 999,
                    background: 'rgba(15,17,30,0.75)',
                    color: '#fff',
                    fontSize: 11.5,
                    fontWeight: 800,
                  }}
                >
                  ⚔️ A/B
                </span>
              )}
              <div
                style={{
                  position: 'absolute',
                  inset: 'auto 0 0 0',
                  padding: '22px 10px 8px',
                  background: '#C87A86 100%)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <span>❤️ {post.reaction_counts?.heart || 0} · 💬 {post.comments_count || 0}</span>
                {Array.isArray(post.ai_detected_items) && post.ai_detected_items.length > 0 && (
                  <span>🏷 {post.ai_detected_items.length}</span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Instagram-style Full Post Modal */}
      {selectedPost && (
        <div
          onClick={() => setSelectedPost(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1080,
            background: 'rgba(15,17,30,0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 920,
              maxHeight: '90vh',
              overflow: 'hidden',
              borderRadius: 24,
              background: isDark ? '#1e2130' : '#ffffff',
              border: `1px solid ${borderCol}`,
              boxShadow: '0 24px 64px rgba(0,0,0,0.42)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              color: textMain,
            }}
          >
            {/* Left: Photo / Battle */}
            <div
              style={{
                position: 'relative',
                background: isDark ? '#11131d' : '#f4f2fa',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 380,
                maxHeight: '85vh',
                overflow: 'hidden',
              }}
            >
              {selectedPost.post_type === 'battle' && selectedPost.image_b_url ? (() => {
                const va = selectedPost.battle_votes_a || 0
                const vb = selectedPost.battle_votes_b || 0
                const total = va + vb
                const pctA = total > 0 ? Math.round((va * 100) / total) : 50
                const pctB = total > 0 ? 100 - pctA : 50
                return (
                  <div style={{ width: '100%', padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {[
                        { side: 'A' as const, url: normalizeMediaUrl(selectedPost.image_url), accent: '#C87A86', pct: pctA },
                        { side: 'B' as const, url: normalizeMediaUrl(selectedPost.image_b_url), accent: '#B76673', pct: pctB },
                      ].map((opt) => {
                        const voted = selectedPost.user_battle_vote === opt.side
                        return (
                          <div key={opt.side} style={{ borderRadius: 14, overflow: 'hidden', border: voted ? `2px solid ${opt.accent}` : `1px solid ${borderCol}` }}>
                            <img src={opt.url} alt={`Образ ${opt.side}`} style={{ width: '100%', height: 320, objectFit: 'cover', display: 'block' }} />
                            <button
                              type="button"
                              onClick={() => handleBattleVote(selectedPost.id, opt.side)}
                              style={{
                                width: '100%',
                                padding: '9px 8px',
                                border: 'none',
                                background: voted ? opt.accent : cardBg,
                                color: voted ? '#fff' : textMain,
                                fontWeight: 800,
                                fontSize: 12.5,
                                cursor: 'pointer',
                              }}
                            >
                              {voted ? `✓ ${opt.side} (${opt.pct}%)` : `За ${opt.side}`}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })() : (
                <>
                  <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', maxHeight: '85vh' }}>
                    <img
                      src={normalizeMediaUrl(selectedPost.image_url)}
                      alt={selectedPost.caption || 'Лук'}
                      style={{ maxWidth: '100%', maxHeight: '85vh', objectFit: 'contain', display: 'block' }}
                    />
                    {showHotspots &&
                      Array.isArray(selectedPost.ai_detected_items) &&
                      selectedPost.ai_detected_items.map((det, idx) => {
                        if (typeof det.x !== 'number' || typeof det.y !== 'number') return null
                        const key = `${selectedPost.id}-${idx}`
                        const isHov = hoveredDot === key
                        return (
                          <button
                            key={key}
                            type="button"
                            onMouseEnter={() => setHoveredDot(key)}
                            onMouseLeave={() => setHoveredDot(null)}
                            onClick={() => {
                              if (requireAuth()) setShopTarget({ postId: selectedPost.id, slot: det.slot })
                            }}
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
                              border: '2.5px solid #fff',
                              background: isHov ? '#C87A86' : 'rgba(200, 122, 134,0.85)',
                              boxShadow: '0 0 0 4px rgba(200, 122, 134,0.28), 0 4px 12px rgba(0,0,0,0.35)',
                              color: '#fff',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              zIndex: isHov ? 6 : 3,
                            }}
                          >
                            •
                            {isHov && (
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

                  {Array.isArray(selectedPost.ai_detected_items) && selectedPost.ai_detected_items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowHotspots((v) => !v)}
                      style={{
                        position: 'absolute',
                        left: 14,
                        bottom: 14,
                        padding: '6px 12px',
                        borderRadius: 999,
                        border: '1px solid rgba(255,255,255,0.25)',
                        background: 'rgba(15,17,30,0.72)',
                        color: '#fff',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {showHotspots
                        ? '🏷 Скрыть точки'
                        : `🏷 Показать вещи (${selectedPost.ai_detected_items.length})`}
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Right: Post Details & Actions */}
            <div style={{ padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16, overflowY: 'auto' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingBottom: 12, borderBottom: `1px solid ${borderCol}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={data.author.username} style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#C87A86', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {initials}
                      </div>
                    )}
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span>@{data.author.username}</span>
                        {data.author.badge && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '2px 8px',
                              borderRadius: 999,
                              background: '#C87A86',
                              color: '#FFFFFF',
                              fontSize: 10.5,
                              fontWeight: 800,
                            }}
                          >
                            ✦ {data.author.badge}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11.5, color: textMuted }}>
                        {new Date(selectedPost.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                        {selectedPost.style ? ` · ${selectedPost.style}` : ''}
                        {selectedPost.season ? ` · ${selectedPost.season}` : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPost(null)}
                    aria-label="Закрыть"
                    style={{
                      width: 34,
                      height: 34,
                      padding: 0,
                      borderRadius: '50%',
                      border: `1px solid ${borderCol}`,
                      background: cardBg,
                      color: textMain,
                      fontSize: 18,
                      lineHeight: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    ×
                  </button>
                </div>

                {selectedPost.caption && (
                  <div style={{ fontSize: 14.5, lineHeight: 1.5, color: textMain }}>
                    {selectedPost.caption}
                  </div>
                )}

                <PostCommentsSection
                  postId={selectedPost.id}
                  isDark={isDark}
                  maxHeight={280}
                  onCountChange={(count) =>
                    updatePostInState(selectedPost.id, (p) => ({ ...p, comments_count: count }))
                  }
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 12, borderTop: `1px solid ${borderCol}` }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {(() => {
                    const liked = selectedPost.user_reactions?.includes('heart')
                    const likeCnt = selectedPost.reaction_counts?.heart || 0
                    return (
                      <button
                        type="button"
                        onClick={() => handleReact(selectedPost.id, 'heart')}
                        style={{
                          padding: '7px 14px',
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
                        }}
                      >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                        <span>{likeCnt > 0 ? likeCnt : 'Нравится'}</span>
                      </button>
                    )
                  })()}
                  <button
                    type="button"
                    onClick={() => handleSave(selectedPost.id)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 999,
                      border: `1px solid ${selectedPost.is_saved ? '#f59e0b' : borderCol}`,
                      background: selectedPost.is_saved ? 'rgba(245,158,11,0.14)' : cardBg,
                      color: selectedPost.is_saved ? '#d97706' : textMain,
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill={selectedPost.is_saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                    </svg>
                    <span>{selectedPost.is_saved ? 'Сохранено' : 'Сохранить'}</span>
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      if (requireAuth()) setRecreatePost(selectedPost)
                    }}
                    style={{ flex: 1, fontSize: 13, fontWeight: 700 }}
                  >
                    ✨ Из моего шкафа
                  </Button>
                  <Button
                    onClick={() => {
                      if (requireAuth()) setShopTarget({ postId: selectedPost.id, slot: null })
                    }}
                    style={{
                      flex: 1,
                      background: '#C87A86',
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    🛍 Найти вещи с фото
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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

      {/* Instagram-style Followers / Following Modal */}
      {followModalKind && (
        <div
          onClick={() => setFollowModalKind(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1120,
            background: 'rgba(15,17,30,0.68)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 420,
              maxHeight: '78vh',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 22,
              background: isDark ? '#1e2130' : '#ffffff',
              border: `1px solid ${borderCol}`,
              boxShadow: '0 24px 64px rgba(0,0,0,0.36)',
              overflow: 'hidden',
              color: textMain,
            }}
          >
            <div style={{ padding: '14px 18px', borderBottom: `1px solid ${borderCol}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                {(
                  [
                    { id: 'followers', label: `Подписчики (${data.followers_count})` },
                    { id: 'following', label: `Подписки (${data.following_count})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => openFollowModal(t.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 10,
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: 700,
                      fontSize: 13,
                      background: followModalKind === t.id ? '#C87A86' : cardBg,
                      color: followModalKind === t.id ? '#fff' : textMain,
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setFollowModalKind(null)}
                aria-label="Закрыть"
                style={{
                  width: 32,
                  height: 32,
                  padding: 0,
                  borderRadius: '50%',
                  border: `1px solid ${borderCol}`,
                  background: cardBg,
                  color: textMain,
                  fontSize: 18,
                  lineHeight: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                ×
              </button>
            </div>

            <div style={{ padding: 14, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {followListLoading ? (
                <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: textMuted }}>Загрузка...</div>
              ) : followList.length === 0 ? (
                <div style={{ padding: 28, textAlign: 'center', fontSize: 13.5, color: textMuted }}>
                  {followModalKind === 'followers' ? 'Пока нет подписчиков' : 'Пока нет подписок'}
                </div>
              ) : (
                followList.map((u) => {
                  const uAvatar = normalizeMediaUrl(u.avatar_url)
                  const uInit = (u.username || 'U').slice(0, 1).toUpperCase()
                  return (
                    <div
                      key={u.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '8px 10px',
                        borderRadius: 14,
                        background: cardBg,
                        border: `1px solid ${borderCol}`,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFollowModalKind(null)
                          navigate(`/u/${u.id}`)
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          border: 'none',
                          background: 'transparent',
                          padding: 0,
                          cursor: 'pointer',
                          color: textMain,
                          minWidth: 0,
                          flex: 1,
                          textAlign: 'left',
                        }}
                      >
                        {uAvatar ? (
                          <img src={uAvatar} alt={u.username} style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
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
                              flexShrink: 0,
                            }}
                          >
                            {uInit}
                          </div>
                        )}
                        <span style={{ fontWeight: 800, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          @{u.username}
                        </span>
                      </button>

                      {!u.is_own && (
                        <button
                          type="button"
                          onClick={() => handleToggleFollowInList(u.id)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 10,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            flexShrink: 0,
                            background: u.is_following
                              ? isDark
                                ? 'rgba(200, 122, 134,0.18)'
                                : '#f3f0ff'
                              : '#C87A86',
                            color: u.is_following ? (isDark ? '#e9d5ff' : '#4c1d95') : '#fff',
                            border: u.is_following ? '1px solid #C87A86' : 'none',
                          }}
                        >
                          {u.is_following ? '✓ Подписка' : '+ Подписаться'}
                        </button>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}

      <Snackbar
        open={snackbar.open}
        message={snackbar.message}
        type={snackbar.type}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}
