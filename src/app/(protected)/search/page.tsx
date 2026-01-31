'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Card, Avatar } from '@/components/ui'
import { PostCard } from '@/components/feed'
import { SearchBar } from '@/components/search'
import type { Profile, Post } from '@/types'

function SearchContent() {
    const searchParams = useSearchParams()
    const query = searchParams.get('q') || ''
    const supabase = createClient()

    const [activeTab, setActiveTab] = useState<'users' | 'posts'>('users')
    const [profiles, setProfiles] = useState<Profile[]>([])
    const [posts, setPosts] = useState<Post[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)

    useEffect(() => {
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) setCurrentUserId(user.id)
        }
        getUser()
    }, [supabase])

    useEffect(() => {
        const performSearch = async () => {
            if (!query.trim()) return

            setIsLoading(true)

            // Search Profiles
            const { data: profilesData } = await supabase
                .from('profiles')
                .select('*')
                .ilike('nickname', `%${query}%`)
                .limit(20)

            if (profilesData) setProfiles(profilesData)

            // Search Posts
            const { data: postsData } = await supabase
                .from('posts')
                .select('*, profile:profiles(*)')
                .ilike('content', `%${query}%`)
                .order('created_at', { ascending: false })
                .limit(20)

            if (postsData && currentUserId) {
                // Check likes
                const { data: userLikes } = await supabase
                    .from('likes')
                    .select('post_id')
                    .eq('user_id', currentUserId)

                const likedPostIds = new Set(userLikes?.map(l => l.post_id) || [])

                const postsWithLikes = postsData.map(post => ({
                    ...post,
                    profile: post.profile,
                    user_has_liked: likedPostIds.has(post.id)
                }))
                setPosts(postsWithLikes)
            } else if (postsData) {
                setPosts(postsData.map(post => ({ ...post, profile: post.profile })))
            }

            setIsLoading(false)
        }

        performSearch()
    }, [query, supabase, currentUserId])

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            <h1 className="text-2xl font-bold text-white mb-6">Resultados para: "{query}"</h1>

            {/* Mobile Search Bar (visible only given layout usually hides it) */}
            <div className="md:hidden mb-6">
                <SearchBar />
            </div>

            {/* Tabs */}
            <div className="flex gap-4 border-b border-gray-800 mb-6">
                <button
                    onClick={() => setActiveTab('users')}
                    className={`pb-3 px-4 text-sm font-medium transition-colors ${activeTab === 'users'
                        ? 'text-blue-400 border-b-2 border-blue-400'
                        : 'text-gray-400 hover:text-white'
                        }`}
                >
                    Usuários ({profiles.length})
                </button>
                <button
                    onClick={() => setActiveTab('posts')}
                    className={`pb-3 px-4 text-sm font-medium transition-colors ${activeTab === 'posts'
                        ? 'text-blue-400 border-b-2 border-blue-400'
                        : 'text-gray-400 hover:text-white'
                        }`}
                >
                    Posts ({posts.length})
                </button>
            </div>

            {/* Content */}
            {isLoading ? (
                <div className="flex justify-center py-12">
                    <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
            ) : (
                <div className="space-y-4">
                    {/* Users Tab */}
                    {activeTab === 'users' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {profiles.length > 0 ? (
                                profiles.map((profile) => (
                                    <Link key={profile.id} href={`/u/${profile.nickname}`}>
                                        <Card className="p-4 flex items-center gap-3 hover:bg-gray-800/50 transition-colors cursor-pointer">
                                            <Avatar
                                                src={profile.avatar_url}
                                                alt={profile.nickname || 'User'}
                                                size="md"
                                            />
                                            <div className="min-w-0">
                                                <p className="font-medium text-white truncate">
                                                    {profile.nickname}
                                                </p>
                                                <p className="text-sm text-gray-500 truncate">
                                                    {profile.bio || 'Sem bio'}
                                                </p>
                                            </div>
                                        </Card>
                                    </Link>
                                ))
                            ) : (
                                <p className="text-gray-500 col-span-2 text-center py-8">
                                    Nenhum usuário encontrado.
                                </p>
                            )}
                        </div>
                    )}

                    {/* Posts Tab */}
                    {activeTab === 'posts' && (
                        <div>
                            {posts.length > 0 ? (
                                posts.map((post) => (
                                    <PostCard
                                        key={post.id}
                                        post={post}
                                        currentUserId={currentUserId || ''}
                                    />
                                ))
                            ) : (
                                <p className="text-gray-500 text-center py-8">
                                    Nenhum post encontrado.
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default function SearchPage() {
    return (
        <Suspense fallback={<div className="text-center py-20 text-gray-500">Carregando busca...</div>}>
            <SearchContent />
        </Suspense>
    )
}
