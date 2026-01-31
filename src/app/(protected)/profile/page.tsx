'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, Button, Input, Textarea } from '@/components/ui'
import { XPBar, AvatarUpload } from '@/components/profile'
import { SocialLinks } from '@/components/social'
import { ProfileTags } from '@/components/profile'
import type { Profile, SteamGame, SocialLink, Tag } from '@/types'

export default function ProfilePage() {
    const supabase = createClient()
    const [profile, setProfile] = useState<Profile | null>(null)
    const [steamGames, setSteamGames] = useState<SteamGame[]>([])
    const [isEditing, setIsEditing] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [currentGame, setCurrentGame] = useState<string | null>(null)
    const [totalGames, setTotalGames] = useState(0)
    const [totalHours, setTotalHours] = useState(0)
    const [socialLinks, setSocialLinks] = useState<SocialLink[]>([])
    const [tags, setTags] = useState<Tag[]>([])

    const [editForm, setEditForm] = useState({
        nickname: '',
        bio: '',
        platform: '' as Profile['platform'],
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
            })
            // Use first favorite game as current game
            if (profileData.favorite_games?.length > 0) {
                setCurrentGame(profileData.favorite_games[0])
            }
        }

        // Fetch Steam games (top 20 for display)
        const { data: gamesData } = await supabase
            .from('steam_games')
            .select('*')
            .eq('user_id', user.id)
            .order('playtime_hours', { ascending: false })
            .limit(20)

        if (gamesData) {
            setSteamGames(gamesData)
            // Use stats from profile (includes ALL games, not just saved 20)
            setTotalHours(profileData?.steam_hours || gamesData.reduce((sum, g) => sum + (g.playtime_hours || 0), 0))
            setTotalGames(profileData?.steam_game_count || gamesData.length)
        }

        // Fetch social links
        const { data: links } = await supabase
            .from('user_social_links')
            .select('*')
            .eq('user_id', user.id)
        if (links) setSocialLinks(links)

        // Fetch user tags
        const { data: userTags } = await supabase
            .from('user_tags')
            .select('*, tag:tags(*)')
            .eq('user_id', user.id)

        if (userTags) {
            // @ts-ignore
            setTags(userTags.map(ut => ut.tag).filter(Boolean))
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

    const setAsCurrentGame = async (gameName: string) => {
        if (!profile) return

        // Set as first favorite (current game)
        const newFavorites = [gameName, ...(profile.favorite_games || []).filter(g => g !== gameName)].slice(0, 5)

        await supabase
            .from('profiles')
            .update({ favorite_games: newFavorites })
            .eq('id', profile.id)

        setProfile(prev => prev ? { ...prev, favorite_games: newFavorites } : null)
        setCurrentGame(gameName)
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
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
        <div className="max-w-2xl mx-auto space-y-4 pb-20">
            <h1 className="text-xl md:text-2xl font-bold text-white">Meu Perfil</h1>

            {/* Profile Card - Compact on mobile */}
            <Card className="p-4 md:p-6">
                <div className="flex flex-col sm:flex-row gap-4 md:gap-6">
                    {/* Avatar Section - Smaller on mobile */}
                    <div className="flex-shrink-0 flex justify-center sm:justify-start">
                        <AvatarUpload
                            currentAvatar={profile.avatar_url}
                            userId={profile.id}
                            onUpload={(url) => setProfile(prev => prev ? { ...prev, avatar_url: url } : null)}
                        />
                    </div>

                    {/* Info Section */}
                    <div className="flex-1 min-w-0">
                        {isEditing ? (
                            <div className="space-y-3">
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
                                    rows={2}
                                />

                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                                        Plataforma Principal
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {(['PC', 'PlayStation', 'Xbox'] as const).map((platform) => (
                                            <button
                                                key={platform}
                                                onClick={() => setEditForm(prev => ({ ...prev, platform }))}
                                                className={`px-3 py-1.5 rounded-lg border text-sm transition-all ${editForm.platform === platform
                                                    ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                                                    : 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20'
                                                    }`}
                                            >
                                                {platform}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex gap-2">
                                    <Button onClick={handleSave} isLoading={isSaving} size="sm">
                                        Salvar
                                    </Button>
                                    <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
                                        Cancelar
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-start justify-between gap-2 mb-2">
                                    <div className="min-w-0">
                                        <h2 className="text-xl md:text-2xl font-bold text-white truncate">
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
                                    <p className="text-gray-300 text-sm mb-3 line-clamp-2">{profile.bio}</p>
                                )}

                                <ProfileTags tags={tags} className="mb-3" />
                                <SocialLinks links={socialLinks} className="mb-4" />

                                {/* Current Game Badge */}
                                {currentGame && (
                                    <div className="mb-3 inline-flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full">
                                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                        <span className="text-xs md:text-sm text-green-400 truncate max-w-[150px] md:max-w-none">Jogando: {currentGame}</span>
                                    </div>
                                )}

                                {/* Stats - Compact grid */}
                                {/* Stats - Compact grid */}
                                <div className="grid grid-cols-5 gap-2">
                                    <div className="text-center p-2 bg-white/5 rounded-lg">
                                        <p className="text-lg md:text-xl font-bold text-white">{profile.xp.toLocaleString()}</p>
                                        <p className="text-[10px] md:text-xs text-gray-400">XP</p>
                                    </div>
                                    <div className="text-center p-2 bg-white/5 rounded-lg">
                                        <p className="text-lg md:text-xl font-bold text-white">{profile.level}</p>
                                        <p className="text-[10px] md:text-xs text-gray-400">Nível</p>
                                    </div>
                                    <div className="text-center p-2 bg-white/5 rounded-lg">
                                        <p className="text-lg md:text-xl font-bold text-white">{profile.followers_count || 0}</p>
                                        <p className="text-[10px] md:text-xs text-gray-400">Seguidores</p>
                                    </div>
                                    <div className="text-center p-2 bg-white/5 rounded-lg">
                                        <p className="text-lg md:text-xl font-bold text-white">{profile.following_count || 0}</p>
                                        <p className="text-[10px] md:text-xs text-gray-400">Seguindo</p>
                                    </div>
                                    <div className="text-center p-2 bg-white/5 rounded-lg">
                                        <p className="text-lg md:text-xl font-bold text-yellow-400">⭐{profile.recommendations_count}</p>
                                        <p className="text-[10px] md:text-xs text-gray-400">Recms</p>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* XP Bar - More compact */}
                <div className="mt-4 pt-4 border-t border-white/10">
                    <XPBar xp={profile.xp} level={profile.level} />
                </div>
            </Card>

            {/* Favorite Games from Steam */}
            <Card className="p-4 md:p-6">
                <h3 className="text-base md:text-lg font-semibold text-white mb-2">
                    🎮 Jogos Favoritos
                </h3>
                <p className="text-xs md:text-sm text-gray-500 mb-3">
                    {steamGames.length > 0
                        ? 'Toque em um jogo para definir como "jogando agora"'
                        : 'Conecte sua Steam nas Configurações'
                    }
                </p>

                {steamGames.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {steamGames.slice(0, 12).map((game) => (
                            <button
                                key={game.id}
                                onClick={() => setAsCurrentGame(game.name)}
                                className={`relative group overflow-hidden rounded-lg border transition-all cursor-pointer ${currentGame === game.name
                                    ? 'border-green-500 ring-2 ring-green-500/30'
                                    : 'border-white/10 hover:border-white/30'
                                    }`}
                            >
                                {game.img_url && (
                                    <img
                                        src={game.img_url}
                                        alt={game.name}
                                        className="w-full h-14 md:h-20 object-cover"
                                    />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                                <div className="absolute bottom-0 left-0 right-0 p-1.5">
                                    <p className="text-[10px] md:text-xs text-white truncate font-medium">{game.name}</p>
                                    <p className="text-[8px] md:text-[10px] text-gray-400">{game.playtime_hours}h</p>
                                </div>
                                {currentGame === game.name && (
                                    <div className="absolute top-1 right-1 w-2 h-2 bg-green-500 rounded-full" />
                                )}
                            </button>
                        ))}
                    </div>
                ) : (
                    <a
                        href="/settings"
                        className="block text-center p-6 border-2 border-dashed border-white/10 rounded-lg hover:border-blue-500/50 transition-colors"
                    >
                        <span className="text-3xl block mb-2">🎮</span>
                        <span className="text-blue-400 text-sm">Conectar Steam →</span>
                    </a>
                )}
            </Card>

            {/* Steam Stats - Compact */}
            {steamGames.length > 0 && (
                <Card className="p-4 md:p-6">
                    <h3 className="text-base md:text-lg font-semibold text-white mb-3">
                        📊 Estatísticas Steam
                    </h3>

                    <div className="grid grid-cols-3 gap-2">
                        <div className="text-center p-3 bg-white/5 rounded-lg">
                            <p className="text-lg md:text-2xl font-bold text-white">{totalGames}</p>
                            <p className="text-[10px] md:text-xs text-gray-400">Jogos</p>
                        </div>
                        <div className="text-center p-3 bg-white/5 rounded-lg">
                            <p className="text-lg md:text-2xl font-bold text-blue-400 truncate">
                                {totalHours >= 1000 ? `${(totalHours / 1000).toFixed(1)}k` : totalHours}h
                            </p>
                            <p className="text-[10px] md:text-xs text-gray-400">Total</p>
                        </div>
                        <div className="text-center p-3 bg-white/5 rounded-lg">
                            <p className="text-lg md:text-2xl font-bold text-purple-400 truncate">
                                +{totalHours >= 1000 ? `${(totalHours / 1000).toFixed(1)}k` : totalHours}
                            </p>
                            <p className="text-[10px] md:text-xs text-gray-400">XP</p>
                        </div>
                    </div>

                    {profile.steam_id && (
                        <p className="text-[10px] md:text-xs text-gray-500 text-center mt-3">
                            Steam ID: {profile.steam_id}
                        </p>
                    )}
                </Card>
            )}
        </div>
    )
}
