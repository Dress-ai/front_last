import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FEED_ENDPOINTS, apiRequest } from '../../../config/api'
import { useAuth } from '../../../context/AuthContext'
import { normalizeMediaUrl } from '../../../utils/mediaUrl'

interface FeedCommentItem {
  id: string
  post_id: string
  author_id: string
  author: { id: string; username: string; avatar_url: string }
  text: string
  is_own: boolean
  can_delete: boolean
  created_at: string
}

interface PostCommentsSectionProps {
  postId: string
  isDark: boolean
  maxHeight?: number
  onCountChange?: (count: number) => void
}

export default function PostCommentsSection({
  postId,
  isDark,
  maxHeight = 240,
  onCountChange,
}: PostCommentsSectionProps) {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [comments, setComments] = useState<FeedCommentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    apiRequest(FEED_ENDPOINTS.postComments(postId), { method: 'GET' })
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled) {
          setComments(data.results || [])
          if (typeof data.count === 'number') onCountChange?.(data.count)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    const trimmed = text.trim()
    if (!trimmed || submitting) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await apiRequest(FEED_ENDPOINTS.postComments(postId), {
        method: 'POST',
        body: JSON.stringify({ text: trimmed }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось отправить комментарий')
      }
      if (data.comment) {
        setComments((prev) => [...prev, data.comment])
      }
      if (typeof data.comments_count === 'number') {
        onCountChange?.(data.comments_count)
      }
      setText('')
    } catch (err: any) {
      setError(err?.message || 'Ошибка отправки')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (commentId: string) => {
    try {
      const res = await apiRequest(FEED_ENDPOINTS.deleteComment(postId), {
        method: 'POST',
        body: JSON.stringify({ comment_id: commentId }),
      })
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        setComments((prev) => prev.filter((c) => c.id !== commentId))
        if (typeof data.comments_count === 'number') {
          onCountChange?.(data.comments_count)
        }
      }
    } catch {
      // ignore
    }
  }

  const borderCol = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(121,69,255,0.14)'
  const cardBg = isDark ? 'rgba(255,255,255,0.04)' : '#f8f7fc'
  const textMain = isDark ? '#f8fafc' : '#1e1b4b'
  const textMuted = isDark ? '#cbd5e1' : '#5b5675'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          maxHeight,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          paddingRight: 2,
        }}
      >
        {loading ? (
          <div style={{ fontSize: 12.5, color: textMuted, padding: '6px 0' }}>Загрузка комментариев...</div>
        ) : comments.length === 0 ? (
          <div style={{ fontSize: 12.5, color: textMuted, padding: '6px 0' }}>
            Пока нет комментариев — напишите первым!
          </div>
        ) : (
          comments.map((c) => {
            const av = normalizeMediaUrl(c.author?.avatar_url)
            const initial = (c.author?.username || 'U').slice(0, 1).toUpperCase()
            return (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 12,
                  background: cardBg,
                  border: `1px solid ${borderCol}`,
                }}
              >
                <div style={{ display: 'flex', gap: 8, minWidth: 0, flex: 1 }}>
                  <button
                    type="button"
                    onClick={() => navigate(`/u/${c.author_id}`)}
                    style={{ padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', flexShrink: 0 }}
                  >
                    {av ? (
                      <img src={av} alt={c.author.username} style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #7945ff, #ec4899)',
                          color: '#fff',
                          fontSize: 12,
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {initial}
                      </div>
                    )}
                  </button>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => navigate(`/u/${c.author_id}`)}
                        style={{
                          padding: 0,
                          border: 'none',
                          background: 'transparent',
                          color: textMain,
                          fontWeight: 800,
                          fontSize: 12.5,
                          cursor: 'pointer',
                        }}
                      >
                        @{c.author?.username || 'user'}
                      </button>
                      <span style={{ fontSize: 11, color: textMuted }}>
                        {new Date(c.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, lineHeight: 1.4, color: textMain, marginTop: 2, wordBreak: 'break-word' }}>
                      {c.text}
                    </div>
                  </div>
                </div>

                {c.can_delete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    title="Удалить комментарий"
                    style={{
                      padding: '2px 6px',
                      border: 'none',
                      background: 'transparent',
                      color: textMuted,
                      fontSize: 13,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    🗑
                  </button>
                )}
              </div>
            )
          })
        )}
      </div>

      {error && (
        <div style={{ fontSize: 12, color: isDark ? '#fca5a5' : '#b91c1c', fontWeight: 600 }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder="Добавить комментарий..."
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: 12,
            border: `1px solid ${borderCol}`,
            background: cardBg,
            color: textMain,
            fontSize: 13,
          }}
        />
        <button
          type="submit"
          disabled={submitting || !text.trim()}
          style={{
            padding: '8px 14px',
            borderRadius: 12,
            border: 'none',
            background: text.trim() ? 'linear-gradient(135deg, #7945ff, #9333ea)' : cardBg,
            color: text.trim() ? '#fff' : textMuted,
            fontWeight: 700,
            fontSize: 12.5,
            cursor: submitting || !text.trim() ? 'default' : 'pointer',
          }}
        >
          {submitting ? '...' : 'Отправить'}
        </button>
      </form>
    </div>
  )
}
