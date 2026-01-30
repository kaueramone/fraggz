'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, Avatar, Button, Input, Textarea } from '@/components/ui'
import { XPBar, AvatarUpload, RecommendModal } from '@/components/profile'
import { POPULAR_GAMES } from '@/types'
import type { Profile, SteamGame } from '@/types'

export default function ProfilePage() {
    const supabase = createClient()
    const [profile, setProfile] = useState<Profile | null>(null)
    const [steamGames, setSteamGames] = useState<SteamGame[]>([])
    const [isEditing, setIsEditing] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)

    const [editForm, setEditForm] = useState({
        nickname: '',
        bio: '',
        platform: '' as Profile['platform'],
        favorite_games: [] as string[]
    })

    const fetchProfile = useCallback(async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data: profileData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single()

        if (profileData) {
            setProfile(profileData)
            setEditForm({
                nickname: profileData.nickname || '',
                bio: profileData.bio || '',
                platform: profileData.platform,
                favorite_games: profileData.favorite_games || []
            })
        }

        // Fetch Steam games
        const { data: gamesData } = await supabase
            .from('steam_games')
            .select('*')
            .eq('user_id', user.id)
            .order('playtime_hours', { ascending: false })
            .limit(10)

        if (gamesData) {
            setSteamGames(gamesData)
        }

        setIsLoading(false)
    }, [supabase])

    useEffect(() => {
        fetchProfile()
    }, [fetchProfile])

    const handleSave = async () => {
        if (!profile) return

        setIsSaving(true)

        try {
            const { error } = await supabase
                .from('profiles')
                .update({
                    nickname: editForm.nickname,
                    bio: editForm.bio,
                    platform: editForm.platform || null,
                    favorite_games: editForm.favorite_games
                })
                .eq('id', profile.id)

            if (!error) {
                setProfile(prev => prev ? { ...prev, ...editForm } : null)
                setIsEditing(false)
            }
        } catch (error) {
            console.error('Error saving profile:', error)
        } finally {
            setIsSaving(false)
        }
    }

    const toggleFavoriteGame = (game: string) => {
        setEditForm(prev => ({
            ...prev,
            favorite_games: prev.favorite_games.includes(game)
                ? prev.favorite_games.filter(g => g !== game)
                : [...prev.favorite_games, game].slice(0, 5) // Max 5 games
        }))
    }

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
                <p className="text-gray-400">Perfil não encontrado.</p>
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold text-white mb-6">Meu Perfil</h1>

            {/* Profile Card */}
            <Card className="mb-6 p-6">
                <div className="flex flex-col md:flex-row gap-6">
                    {/* Avatar Section */}
                    <div className="flex-shrink-0">
                        <AvatarUpload
                            currentAvatar={profile.avatar_url}
                            userId={profile.id}
                            onUpload={(url) => setProfile(prev => prev ? { ...prev, avatar_url: url } : null)}
                        />
                    </div>

                    {/* Info Section */}
                    <div className="flex-1">
                        {isEditing ? (
                            <div className="space-y-4">
                                <Input
                                    label="Nickname"
                                    value={editForm.nickname}
                                    onChange={(e) => setEditForm(prev => ({ ...prev, nickname: e.target.value }))}
                                    placeholder="Seu nickname"
                                />

                                <Textarea
                                    label="Bio"
                                    value={editForm.bio}
                                    onChange={(e) => setEditForm(prev => ({ ...prev, bio: e.target.value }))}
                                    placeholder="Conte um pouco sobre você..."
                                    rows={3}
                                />

                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                                        Plataforma Principal
                                    </label>
                                    <div className="flex gap-3">
                                        {(['PC', 'PlayStation', 'Xbox'] as const).map((platform) => (
                                            <button
                                                key={platform}
                                                onClick={() => setEditForm(prev => ({ ...prev, platform }))}
                                                className={`px-4 py-2 rounded-lg border transition-all ${editForm.platform === platform
                                                        ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                                                        : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                                                    }`}
                                            >
                                                {platform}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <Button onClick={handleSave} isLoading={isSaving}>
                                        Salvar
                                    </Button>
                                    <Button variant="ghost" onClick={() => setIsEditing(false)}>
                                        Cancelar
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h2 className="text-2xl font-bold text-white">
                                            {profile.nickname || 'Gamer'}
                                        </h2>
                                        {profile.platform && (
                                            <span className="text-sm text-gray-400">🎮 {profile.platform}</span>
                                        )}
                                    </div>
                                    <Button variant="secondary" size="sm" onClick={() => setIsEditing(true)}>
                                        Editar
                                    </Button>
                                </div>

                                {profile.bio && (
                                    <p className="text-gray-300 mb-4">{profile.bio}</p>
                                )}

                                {/* Stats */}
                                <div className="flex gap-4 mb-4">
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
                            </>
                        )}
                    </div>
                </div>

                {/* XP Bar */}
                <div className="mt-6 pt-6 border-t border-gray-700/50">
                    <XPBar xp={profile.xp} level={profile.level} />
                </div>
            </Card>

            {/* Favorite Games */}
            <Card className="mb-6 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">
                    🎮 Jogos Favoritos {isEditing && <span className="text-sm text-gray-400">(máx 5)</span>}
                </h3>

                {isEditing ? (
                    <div className="flex flex-wrap gap-2">
                        {POPULAR_GAMES.map((game) => (
                            <button
                                key={game}
                                onClick={() => toggleFavoriteGame(game)}
                                className={`px-3 py-1.5 rounded-full text-sm border transition-all ${editForm.favorite_games.includes(game)
                                        ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                                        : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                                    }`}
                            >
                                {game}
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {profile.favorite_games.length > 0 ? (
                            profile.favorite_games.map((game) => (
                                <span
                                    key={game}
                                    className="px-3 py-1.5 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-full text-sm text-purple-300"
                                >
                                    {game}
                                </span>
                            ))
                        ) : (
                            <p className="text-gray-500">Nenhum jogo favorito selecionado.</p>
                        )}
                    </div>
                )}
            </Card>

            {/* Steam Games */}
            {steamGames.length > 0 && (
                <Card className="mb-6 p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">
                        🎮 Jogos Steam
                    </h3>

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

                    {profile.steam_id && (
                        <p className="text-xs text-gray-500 mt-4">
                            Steam ID: {profile.steam_id}
                        </p>
                    )}
                </Card>
            )}

            {/* Steam Connect Prompt */}
            {!profile.steam_id && (
                <Card className="p-6 border-dashed border-2 border-gray-700">
                    <div className="text-center">
                        <p className="text-4xl mb-2">🎮</p>
                        <p className="text-gray-300 mb-2">Conecte sua conta Steam</p>
                        <p className="text-gray-500 text-sm mb-4">
                            Mostre seus jogos e horas jogadas no seu perfil
                        </p>
                        <a href="/settings" className="text-purple-400 hover:underline">
                            Ir para Configurações →
                        </a>
                    </div>
                </Card>
            )}
        </div>
    )
}
