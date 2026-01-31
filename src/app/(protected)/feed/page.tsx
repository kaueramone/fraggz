'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { CreatePost, PostCard } from '@/components/feed'
import type { Post } from '@/types'

export default function FeedPage() {
    const supabase = createClient()
    const [posts, setPosts] = useState<Post[]>([])
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    const fetchPosts = useCallback(async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
            setCurrentUserId(user.id)
        }

        // Fetch posts with profile and check if user liked
        // Explicitly specifying the foreign key constraint 'posts_user_id_fkey' to resolve ambiguity
        const { data: postsData, error } = await supabase
            .from('posts')
            .select(`
        *,
        profile:profiles!posts_user_id_fkey(*)
      `)
            .order('is_pinned', { ascending: false })
            .order('created_at', { ascending: false })
            .limit(50)

        if (error) {
            console.error('Error fetching posts:', error)
        }

        if (postsData && user) {
            // Check which posts the user has liked
            const { data: userLikes } = await supabase
                .from('likes')
                .select('post_id')
                .eq('user_id', user.id)

            const likedPostIds = new Set(userLikes?.map(l => l.post_id) || [])

            const postsWithLikes = postsData.map(post => ({
                ...post,
                profile: post.profile,
                user_has_liked: likedPostIds.has(post.id)
            }))

            setPosts(postsWithLikes)
        } else if (postsData) {
            setPosts(postsData.map(post => ({
                ...post,
                profile: post.profile
            })))
        }

        setIsLoading(false)
    }, [supabase])

    useEffect(() => {
        fetchPosts()
    }, [fetchPosts])

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-400">Carregando feed...</p>
                </div>
            </div>
        )
    }

    return (
        <div>
            <h1 className="text-2xl font-bold text-white mb-6">Feed</h1>

            {currentUserId && (
                <CreatePost onPostCreated={fetchPosts} />
            )}

            {posts.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-4xl mb-4">🎮</p>
                    <p className="text-gray-400">Nenhum post ainda. Seja o primeiro!</p>
                </div>
            ) : (
                <div>
                    {posts.map((post) => (
                        <PostCard
                            key={post.id}
                            post={post}
                            currentUserId={currentUserId || ''}
                            onUpdate={fetchPosts}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
