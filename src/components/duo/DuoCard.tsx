'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Avatar, Card, Button, Textarea } from '@/components/ui'
import { formatDate } from '@/lib/utils/helpers'
import type { DuoPost, DuoComment } from '@/types'

interface DuoCardProps {
    duoPost: DuoPost
    currentUserId: string
    onUpdate?: () => void
}

export function DuoCard({ duoPost, currentUserId, onUpdate }: DuoCardProps) {
    const supabase = createClient()
    const [showComments, setShowComments] = useState(false)
    const [comments, setComments] = useState<DuoComment[]>([])
    const [newComment, setNewComment] = useState('')
    const [isLoadingComments, setIsLoadingComments] = useState(false)
    const [isSubmittingComment, setIsSubmittingComment] = useState(false)

    const loadComments = async () => {
        if (!showComments) {
            setIsLoadingComments(true)
            const { data } = await supabase
                .from('duo_comments')
                .select('*, profile:profiles(*)')
                .eq('duo_post_id', duoPost.id)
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
            .from('duo_comments')
            .insert({
                duo_post_id: duoPost.id,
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

    return (
        <Card className="mb-4" hover>
            {/* Header */}
            <div className="flex items-start gap-3 mb-3">
                <Link href={`/u/${duoPost.profile?.nickname}`} className="cursor-pointer">
                    <Avatar
                        src={duoPost.profile?.avatar_url}
                        alt={duoPost.profile?.nickname || 'User'}
                        size="md"
                    />
                </Link>
                <div className="flex-1 min-w-0">
                    <Link href={`/u/${duoPost.profile?.nickname}`} className="hover:underline cursor-pointer">
                        <p className="font-medium text-white truncate">
                            {duoPost.profile?.nickname || 'Gamer Anônimo'}
                        </p>
                    </Link>
                    <p className="text-xs text-gray-500">
                        {formatDate(duoPost.created_at)} · Nível {duoPost.profile?.level || 0}
                    </p>
                </div>
                {!duoPost.is_active && (
                    <span className="px-2 py-1 bg-gray-700 text-gray-400 text-xs rounded">
                        Fechado
                    </span>
                )}
            </div>

            {/* Game Badge */}
            <div className="flex flex-wrap gap-2 mb-3">
                <span className="px-3 py-1 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-full text-sm text-purple-300">
                    🎮 {duoPost.game}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm ${duoPost.match_type === 'ranked'
                    ? 'bg-orange-600/20 border border-orange-500/30 text-orange-300'
                    : 'bg-green-600/20 border border-green-500/30 text-green-300'
                    }`}>
                    {duoPost.match_type === 'ranked' ? '🏆 Ranked' : '🎯 Casual'}
                </span>
                {duoPost.has_mic && (
                    <span className="px-3 py-1 bg-blue-600/20 border border-blue-500/30 rounded-full text-sm text-blue-300">
                        🎤 Mic
                    </span>
                )}
            </div>

            {/* Schedule */}
            <p className="text-white mb-2">
                <span className="text-gray-400">⏰ Horário:</span> {duoPost.schedule}
            </p>

            {/* Description */}
            {duoPost.description && (
                <p className="text-gray-300 text-sm">{duoPost.description}</p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-4 mt-4 pt-3 border-t border-gray-700/50">
                <button
                    onClick={loadComments}
                    className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-purple-400 transition-colors"
                >
                    <span>💬</span>
                    <span>{duoPost.comments_count} comentários</span>
                </button>
            </div>

            {/* Comments Section */}
            {showComments && (
                <div className="mt-4 pt-4 border-t border-gray-700/50">
                    {isLoadingComments ? (
                        <p className="text-gray-500 text-sm">Carregando comentários...</p>
                    ) : (
                        <>
                            <div className="space-y-3 mb-4">
                                {comments.length === 0 ? (
                                    <p className="text-gray-500 text-sm">Seja o primeiro a comentar!</p>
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

                            <form onSubmit={handleSubmitComment} className="flex gap-2">
                                <Textarea
                                    placeholder="Deixe seu contato ou comentário..."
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
        </Card>
    )
}
