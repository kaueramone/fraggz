'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, Avatar, Button } from '@/components/ui'
import { XPBar, RecommendModal } from '@/components/profile'
import type { Profile, SteamGame } from '@/types'

export default function PublicProfilePage() {
    const params = useParams()
    const userId = params.userId as string
    const supabase = createClient()

    const [profile, setProfile] = useState<Profile | null>(null)
    const [steamGames, setSteamGames] = useState<SteamGame[]>([])
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [showRecommendModal, setShowRecommendModal] = useState(false)

    const fetchData = useCallback(async () => {
        // Get current user
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
            setCurrentUserId(user.id)
        }

        // Fetch profile
        const { data: profileData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single()

        if (profileData) {
            setProfile(profileData)
        }

        // Fetch Steam games
        const { data: gamesData } = await supabase
            .from('steam_games')
            .select('*')
            .eq('user_id', userId)
            .order('playtime_hours', { ascending: false })
            .limit(10)

        if (gamesData) {
            setSteamGames(gamesData)
        }

        setIsLoading(false)
    }, [supabase, userId])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
            </div>
        )
    }

    if (!profile) {
        return (
            <div className="text-center py-12">
                <p className="text-4xl mb-4">😢</p>
                <p className="text-gray-400">Perfil não encontrado.</p>
            </div>
        )
    }

    const isOwnProfile = currentUserId === profile.id

    return (
        <div className="max-w-2xl mx-auto">
            {/* Profile Card */}
            <Card className="mb-6 p-6">
                <div className="flex flex-col md:flex-row gap-6">
                    {/* Avatar */}
                    <div className="flex-shrink-0 flex justify-center">
                        <Avatar
                            src={profile.avatar_url}
                            alt={profile.nickname || 'User'}
                            size="xl"
                        />
                    </div>

                    {/* Info */}
                    <div className="flex-1 text-center md:text-left">
                        <h1 className="text-3xl font-bold text-white mb-1">
                            {profile.nickname || 'Gamer'}
                        </h1>

                        {profile.platform && (
                            <p className="text-gray-400 mb-3">🎮 {profile.platform}</p>
                        )}

                        {profile.bio && (
                            <p className="text-gray-300 mb-4">{profile.bio}</p>
                        )}

                        {/* Stats */}
                        <div className="flex justify-center md:justify-start gap-6 mb-4">
                            <div className="text-center">
                                <p className="text-2xl font-bold text-white">{profile.xp}</p>
                                <p className="text-xs text-gray-400">XP</p>
                            </div>
                            <div className="text-center">
                                <p className="text-2xl font-bold text-white">{profile.level}</p>
                                <p className="text-xs text-gray-400">Nível</p>
                            </div>
                            <div className="text-center">
                                <p className="text-2xl font-bold text-yellow-400">⭐ {profile.recommendations_count}</p>
                                <p className="text-xs text-gray-400">Recomendações</p>
                            </div>
                        </div>

                        {/* Recommend Button */}
                        {!isOwnProfile && currentUserId && (
                            <Button onClick={() => setShowRecommendModal(true)}>
                                ⭐ Recomendar Jogador
                            </Button>
                        )}
                    </div>
                </div>

                {/* XP Bar */}
                <div className="mt-6 pt-6 border-t border-gray-700/50">
                    <XPBar xp={profile.xp} level={profile.level} />
                </div>
            </Card>

            {/* Favorite Games */}
            {profile.favorite_games.length > 0 && (
                <Card className="mb-6 p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">🎮 Jogos Favoritos</h3>
                    <div className="flex flex-wrap gap-2">
                        {profile.favorite_games.map((game) => (
                            <span
                                key={game}
                                className="px-3 py-1.5 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-full text-sm text-purple-300"
                            >
                                {game}
                            </span>
                        ))}
                    </div>
                </Card>
            )}

            {/* Steam Games */}
            {steamGames.length > 0 && (
                <Card className="p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">🎮 Jogos Steam</h3>
                    <div className="space-y-3">
                        {steamGames.map((game) => (
                            <div key={game.id} className="flex items-center gap-3 p-2 bg-gray-800/30 rounded-lg">
                                {game.img_url && (
                                    <img
                                        src={game.img_url}
                                        alt={game.name}
                                        className="w-16 h-8 object-cover rounded"
                                    />
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="text-white text-sm truncate">{game.name}</p>
                                </div>
                                <p className="text-gray-400 text-sm">{game.playtime_hours}h</p>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {/* Recommend Modal */}
            {showRecommendModal && currentUserId && (
                <RecommendModal
                    targetUser={profile}
                    currentUserId={currentUserId}
                    onClose={() => setShowRecommendModal(false)}
                    onSuccess={fetchData}
                />
            )}
        </div>
    )
}
