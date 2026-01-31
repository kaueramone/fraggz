'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Avatar, Card, Button, Textarea } from '@/components/ui'
import { formatDate, getYouTubeEmbedUrl, getTwitchEmbedUrl } from '@/lib/utils/helpers'
import { ReportModal } from '@/components/moderation'
import type { Post, Comment } from '@/types'

interface PostCardProps {
    post: Post
    currentUserId: string
    onUpdate?: () => void
}

export function PostCard({ post, currentUserId, onUpdate }: PostCardProps) {
    const supabase = createClient()
    const [showComments, setShowComments] = useState(false)
    const [comments, setComments] = useState<Comment[]>([])
    const [newComment, setNewComment] = useState('')
    const [isLiked, setIsLiked] = useState(post.user_has_liked || false)
    const [likesCount, setLikesCount] = useState(post.likes_count)
    const [isLoadingComments, setIsLoadingComments] = useState(false)
    const [isSubmittingComment, setIsSubmittingComment] = useState(false)
    const [showReportModal, setShowReportModal] = useState(false)

    const handleLike = async () => {
        if (isLiked) {
            // Unlike
            setIsLiked(false)
            setLikesCount(prev => prev - 1)
            await supabase.from('likes').delete().match({
                post_id: post.id,
                user_id: currentUserId
            })
        } else {
            // Like
            setIsLiked(true)
            setLikesCount(prev => prev + 1)
            await supabase.from('likes').insert({
                post_id: post.id,
                user_id: currentUserId
            })
        }
        onUpdate?.()
    }

    const loadComments = async () => {
        if (!showComments) {
            setIsLoadingComments(true)
            const { data } = await supabase
                .from('comments')
                .select('*, profile:profiles(*)')
                .eq('post_id', post.id)
                .order('created_at', { ascending: true })

            if (data) {
                setComments(data.map(c => ({ ...c, profile: c.profile })))
            }
            setIsLoadingComments(false)
        }
        setShowComments(!showComments)
    }

    const handleSubmitComment = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newComment.trim()) return

        setIsSubmittingComment(true)

        const { data, error } = await supabase
            .from('comments')
            .insert({
                post_id: post.id,
                user_id: currentUserId,
                content: newComment.trim()
            })
            .select('*, profile:profiles(*)')
            .single()

        if (!error && data) {
            setComments(prev => [...prev, { ...data, profile: data.profile }])
            setNewComment('')
            onUpdate?.()
        }

        setIsSubmittingComment(false)
    }

    const handleDelete = async () => {
        if (!confirm('Tem certeza que deseja deletar este post?')) return

        const { error } = await supabase
            .from('posts')
            .delete()
            .eq('id', post.id)
            .eq('user_id', currentUserId) // Safety check

        if (error) {
            console.error('Error deleting post:', error)
            alert('Erro ao deletar post')
        } else {
            onUpdate?.()
        }
    }

    // Render embedded media
    const renderMedia = () => {
        if (!post.link_url) return null

        if (post.link_type === 'youtube') {
            const embedUrl = getYouTubeEmbedUrl(post.link_url)
            if (embedUrl) {
                return (
                    <div className="mt-3 aspect-video rounded-lg overflow-hidden">
                        <iframe
                            src={embedUrl}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        />
                    </div>
                )
            }
        }

        if (post.link_type === 'twitch') {
            const embedUrl = getTwitchEmbedUrl(post.link_url)
            if (embedUrl) {
                return (
                    <div className="mt-3 aspect-video rounded-lg overflow-hidden">
                        <iframe
                            src={embedUrl}
                            className="w-full h-full"
                            allowFullScreen
                        />
                    </div>
                )
            }
        }

        // Generic link
        return (
            <a
                href={post.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 block p-3 bg-gray-800/50 rounded-lg border border-gray-700 hover:border-purple-500/50 transition-colors"
            >
                <span className="text-purple-400 text-sm break-all">🔗 {post.link_url}</span>
            </a>
        )
    }

    return (
        <Card className="mb-4" hover>
            {/* Header */}
            <div className="flex items-start gap-3 mb-3">
                <Link href={`/u/${post.profile?.nickname}`} className="cursor-pointer">
                    <Avatar
                        src={post.profile?.avatar_url}
                        alt={post.profile?.nickname || 'User'}
                        size="md"
                    />
                </Link>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <Link href={`/u/${post.profile?.nickname}`} className="hover:underline cursor-pointer">
                            <p className="font-medium text-white truncate">
                                {post.profile?.nickname || 'Gamer Anônimo'}
                            </p>
                        </Link>
                        {post.is_pinned && (
                            <span className="text-xs bg-purple-600/20 text-purple-300 border border-purple-600/50 px-2 py-0.5 rounded-full flex items-center gap-1">
                                📌 Fixado
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-gray-500">
                        {formatDate(post.created_at)} · Nível {post.profile?.level || 0}
                    </p>
                </div>
                <div className="flex gap-2">
                    {currentUserId === post.user_id && (
                        <button
                            onClick={handleDelete}
                            className="text-gray-500 hover:text-red-500 transition-colors px-2 py-1 cursor-pointer"
                            title="Deletar post"
                        >
                            🗑️
                        </button>
                    )}
                    {currentUserId !== post.user_id && (
                        <button
                            onClick={() => setShowReportModal(true)}
                            className="text-gray-500 hover:text-yellow-500 transition-colors px-2 py-1 cursor-pointer"
                            title="Reportar post"
                        >
                            🚨
                        </button>
                    )}
                </div>
            </div>

            {/* Content */}
            <p className="text-gray-200 whitespace-pre-wrap break-words">{post.content}</p>

            {/* Media */}
            {renderMedia()}

            {/* Actions */}
            <div className="flex items-center gap-4 mt-4 pt-3 border-t border-gray-700/50">
                <button
                    onClick={handleLike}
                    className={`flex items-center gap-1.5 text-sm transition-colors cursor-pointer ${isLiked ? 'text-pink-500' : 'text-gray-400 hover:text-pink-500'
                        }`}
                >
                    <span>{isLiked ? '❤️' : '🤍'}</span>
                    <span>{likesCount}</span>
                </button>

                <button
                    onClick={loadComments}
                    className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-purple-400 transition-colors cursor-pointer"
                >
                    <span>💬</span>
                    <span>{post.comments_count}</span>
                </button>
            </div>

            {/* Comments Section */}
            {showComments && (
                <div className="mt-4 pt-4 border-t border-gray-700/50">
                    {isLoadingComments ? (
                        <p className="text-gray-500 text-sm">Carregando comentários...</p>
                    ) : (
                        <>
                            {/* Comment List */}
                            <div className="space-y-3 mb-4">
                                {comments.length === 0 ? (
                                    <p className="text-gray-500 text-sm">Nenhum comentário ainda.</p>
                                ) : (
                                    comments.map((comment) => (
                                        <div key={comment.id} className="flex gap-2">
                                            <Avatar
                                                src={comment.profile?.avatar_url}
                                                alt={comment.profile?.nickname || 'User'}
                                                size="sm"
                                            />
                                            <div className="flex-1 bg-gray-800/50 rounded-lg p-2">
                                                <p className="text-sm font-medium text-white">
                                                    {comment.profile?.nickname || 'Gamer'}
                                                </p>
                                                <p className="text-sm text-gray-300">{comment.content}</p>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {formatDate(comment.created_at)}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* New Comment Form */}
                            <form onSubmit={handleSubmitComment} className="flex gap-2">
                                <Textarea
                                    placeholder="Escreva um comentário..."
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    rows={1}
                                    className="flex-1"
                                />
                                <Button
                                    type="submit"
                                    size="sm"
                                    isLoading={isSubmittingComment}
                                    disabled={!newComment.trim()}
                                >
                                    Enviar
                                </Button>
                            </form>
                        </>
                    )}
                </div>
            )}

            {/* Report Modal */}
            {showReportModal && (
                <ReportModal
                    targetType="post"
                    targetId={post.id}
                    targetName={post.content.substring(0, 100)}
                    onClose={() => setShowReportModal(false)}
                    onSuccess={() => {
                        setShowReportModal(false)
                        alert('Denúncia enviada com sucesso!')
                    }}
                />
            )}
        </Card>
    )
}
