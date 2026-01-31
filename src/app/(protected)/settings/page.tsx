'use client'

import { useEffect, useState, useCallback } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { Card, CardTitle, Button, Input } from '@/components/ui'
import { TagSelector } from '@/components/profile'
import { getPlatformIcon } from '@/components/social'
import type { Profile, SocialLink, SocialPlatform } from '@/types'
import { SOCIAL_PLATFORMS } from '@/types'

interface SteamApiGame {
    appId: string
    name: string
    playtimeHours: number
    imgUrl: string
}

export default function SettingsPage() {
    const supabase = createClient()
    const [profile, setProfile] = useState<Profile | null>(null)
    const [socialLinks, setSocialLinks] = useState<SocialLink[]>([])

    // Steam State
    const [steamId, setSteamId] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [isSyncing, setIsSyncing] = useState(false)
    const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle')
    const [errorMessage, setErrorMessage] = useState('')
    const [totalHours, setTotalHours] = useState(0)

    // Social Link State
    const [newLinkUrl, setNewLinkUrl] = useState('')
    const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatform>('twitch')
    const [isSavingLink, setIsSavingLink] = useState(false)

    const fetchProfile = useCallback(async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single()

        if (data) {
            setProfile(data)
            setSteamId(data.steam_id || '')
        }

        // Fetch social links
        const { data: links } = await supabase
            .from('user_social_links')
            .select('*')
            .eq('user_id', user.id)

        if (links) {
            setSocialLinks(links)
        }

        // Fetch total hours from steam games
        const { data: games } = await supabase
            .from('steam_games')
            .select('playtime_hours')
            .eq('user_id', user.id)

        if (games) {
            const hours = games.reduce((sum, g) => sum + (g.playtime_hours || 0), 0)
            setTotalHours(hours)
        }

        setIsLoading(false)
    }, [supabase])

    useEffect(() => {
        fetchProfile()
    }, [fetchProfile])

    const handleSyncSteam = async () => {
        if (!steamId.trim() || !profile) return

        setIsSyncing(true)
        setSyncStatus('idle')
        setErrorMessage('')

        try {
            const response = await fetch(`/api/steam?steamId=${encodeURIComponent(steamId)}`)
            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to fetch Steam data')
            }

            const resolvedSteamId = data.steamId || steamId
            const isFirstConnection = !profile.steam_id

            const playtimeHours = data.totalPlaytimeHours || data.games.reduce(
                (sum: number, game: SteamApiGame) => sum + game.playtimeHours, 0
            )

            await supabase
                .from('steam_games')
                .delete()
                .eq('user_id', profile.id)

            const gamesToInsert = data.games.map((game: SteamApiGame) => ({
                user_id: profile.id,
                app_id: game.appId,
                name: game.name,
                img_url: game.imgUrl,
                playtime_hours: game.playtimeHours,
                synced_at: new Date().toISOString()
            }))

            await supabase.from('steam_games').insert(gamesToInsert)

            let xpGain = playtimeHours
            if (isFirstConnection) {
                xpGain += 100
            }

            const newXp = profile.xp + xpGain
            const newLevel = Math.floor(Math.sqrt(newXp / 100))
            const gameCount = data.gameCount || data.games.length

            await supabase
                .from('profiles')
                .update({
                    steam_id: resolvedSteamId,
                    steam_game_count: gameCount,
                    steam_hours: playtimeHours,
                    xp: newXp,
                    level: newLevel
                })
                .eq('id', profile.id)

            if (isFirstConnection) {
                await supabase.from('xp_transactions').insert({
                    user_id: profile.id,
                    action: 'connect_steam',
                    xp_amount: 100
                })
            }

            if (playtimeHours > 0) {
                await supabase.from('xp_transactions').insert({
                    user_id: profile.id,
                    action: 'steam_playtime',
                    xp_amount: playtimeHours
                })
            }

            setSyncStatus('success')
            setProfile(prev => prev ? {
                ...prev,
                steam_id: resolvedSteamId,
                steam_game_count: gameCount,
                steam_hours: playtimeHours,
                xp: newXp,
                level: newLevel
            } : null)
            setSteamId(resolvedSteamId)
            setTotalHours(playtimeHours)
        } catch (error) {
            console.error('Steam sync error:', error)
            setSyncStatus('error')
            setErrorMessage(error instanceof Error ? error.message : 'Failed to sync Steam')
        } finally {
            setIsSyncing(false)
        }
    }

    const handleSaveLink = async () => {
        if (!newLinkUrl.trim() || !profile) return

        setIsSavingLink(true)
        try {
            // Check if link for this platform already exists
            const existingLink = socialLinks.find(l => l.platform === selectedPlatform)

            if (existingLink) {
                // Update
                const { error } = await supabase
                    .from('user_social_links')
                    .update({ url: newLinkUrl, updated_at: new Date().toISOString() })
                    .eq('id', existingLink.id)
                if (error) throw error
            } else {
                // Insert
                const { error } = await supabase
                    .from('user_social_links')
                    .insert({
                        user_id: profile.id,
                        platform: selectedPlatform,
                        url: newLinkUrl
                    })
                if (error) throw error
            }

            // Refresh links
            const { data: links } = await supabase
                .from('user_social_links')
                .select('*')
                .eq('user_id', profile.id)

            if (links) setSocialLinks(links)
            setNewLinkUrl('')

            // Grant Achievement: Social Hub (if 3+ links)
            if ((links?.length || 0) >= 3) {
                // Check if already has achievement
                const { data: hasAchievement } = await supabase
                    .from('user_achievements')
                    .select('id')
                    .eq('user_id', profile.id)
                    .eq('achievement_id', (await supabase.from('achievements').select('id').eq('slug', 'social_hub').single()).data?.id)
                    .single()

                if (!hasAchievement) {
                    const { data: achievement } = await supabase
                        .from('achievements')
                        .select('id, xp_reward')
                        .eq('slug', 'social_hub')
                        .single()

                    if (achievement) {
                        await supabase.from('user_achievements').insert({
                            user_id: profile.id,
                            achievement_id: achievement.id
                        })
                        // Add XP logic here if needed or rely on trigger/separate process
                    }
                }
            }

        } catch (error) {
            console.error('Error saving link:', error)
        } finally {
            setIsSavingLink(false)
        }
    }

    const handleDeleteLink = async (id: string) => {
        try {
            await supabase.from('user_social_links').delete().eq('id', id)
            setSocialLinks(prev => prev.filter(l => l.id !== id))
        } catch (error) {
            console.error('Error deleting link:', error)
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <h1 className="text-2xl font-bold text-white">Configurações</h1>

            {/* Steam Integration */}
            <Card className="p-6">
                <div className="flex items-center gap-3 mb-4">
                    <Image src="https://store.steampowered.com/favicon.ico" alt="Steam" width={24} height={24} />
                    <CardTitle>Steam</CardTitle>
                    {profile?.steam_id && (
                        <span className="ml-auto text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">
                            Conectado
                        </span>
                    )}
                </div>

                <p className="text-gray-400 text-sm mb-4">
                    Conecte sua Steam para sincronizar jogos e ganhar XP pelas suas horas jogadas.
                    {totalHours > 0 && (
                        <span className="block mt-2 text-blue-400">
                            🎮 {totalHours.toLocaleString()} horas jogadas = +{totalHours} XP
                        </span>
                    )}
                </p>

                <div className="space-y-4">
                    <Input
                        label="URL do Perfil Steam ou Username"
                        placeholder="seuusername ou steamcommunity.com/id/seuusername"
                        value={steamId}
                        onChange={(e) => setSteamId(e.target.value)}
                    />

                    <div className="bg-white/5 p-3 rounded-lg">
                        <p className="text-sm text-gray-400 mb-2">Você pode usar:</p>
                        <ul className="text-xs text-gray-500 list-disc list-inside space-y-1">
                            <li>Seu <strong>username</strong> da Steam</li>
                            <li>URL completa: steamcommunity.com/id/<strong>seuusername</strong></li>
                            <li>Steam ID 64-bit: 76561198xxxxxxxxx</li>
                        </ul>
                    </div>

                    {syncStatus === 'success' && (
                        <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                            <p className="text-sm text-green-400">
                                ✓ Steam sincronizada! {totalHours > 0 && `+${totalHours} XP pelas horas jogadas!`}
                            </p>
                        </div>
                    )}

                    {syncStatus === 'error' && (
                        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                            <p className="text-sm text-red-400">✗ {errorMessage}</p>
                        </div>
                    )}

                    <Button
                        onClick={handleSyncSteam}
                        isLoading={isSyncing}
                        disabled={!steamId.trim()}
                    >
                        {profile?.steam_id ? 'Atualizar Steam' : 'Conectar Steam'}
                    </Button>
                </div>
            </Card>

            {/* Coming Soon: Other Gaming Platforms */}
            <div className="opacity-50 pointer-events-none filter grayscale">
                <Card className="p-6">
                    <CardTitle className="mb-2">🎮 Outras Plataformas de Jogos (Em Breve)</CardTitle>
                    <p className="text-sm text-gray-500 mb-4">
                        Sincronize suas contas de outras plataformas para um perfil gamer completo.
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <p className="text-2xl mb-1">🎯</p>
                            <p className="text-xs text-gray-400">Epic Games</p>
                        </div>
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <p className="text-2xl mb-1">🎮</p>
                            <p className="text-xs text-gray-400">PlayStation</p>
                        </div>
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <p className="text-2xl mb-1">🟢</p>
                            <p className="text-xs text-gray-400">Xbox Live</p>
                        </div>
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <p className="text-2xl mb-1">🎲</p>
                            <p className="text-xs text-gray-400">Battle.net</p>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Coming Soon: Streaming Platforms */}
            <div className="opacity-50 pointer-events-none filter grayscale">
                <Card className="p-6">
                    <CardTitle className="mb-2">📺 Plataformas de Streaming (Em Breve)</CardTitle>
                    <p className="text-sm text-gray-500 mb-4">
                        Conecte suas contas de streaming para compartilhar suas lives e vídeos.
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <p className="text-2xl mb-1">🎥</p>
                            <p className="text-xs text-gray-400">Twitch</p>
                        </div>
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <p className="text-2xl mb-1">▶️</p>
                            <p className="text-xs text-gray-400">YouTube Gaming</p>
                        </div>
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <p className="text-2xl mb-1">⚡</p>
                            <p className="text-xs text-gray-400">Kick</p>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Tags & Gamer Identity */}
            <Card className="p-6">
                <CardTitle className="mb-4">🏷️ Identidade Gamer</CardTitle>
                {profile && <TagSelector userId={profile.id} />}
            </Card>

            {/* Social Links Manager */}
            <Card className="p-6">
                <CardTitle className="mb-4">🔗 Redes Sociais & Links</CardTitle>
                <p className="text-gray-500 text-sm mb-6">
                    Adicione seus perfis para criar seu hub gamer unificado.
                </p>

                {/* List Existing Links */}
                <div className="space-y-3 mb-6">
                    {socialLinks.map((link) => (
                        <div key={link.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/5">
                            <div className="flex items-center gap-3">
                                <span className="text-xl w-8 text-center flex justify-center text-gray-400">
                                    {getPlatformIcon(link.platform)}
                                </span>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-white">{SOCIAL_PLATFORMS[link.platform].name}</p>
                                    <p className="text-xs text-gray-500 truncate max-w-[200px]">{link.url}</p>
                                </div>
                            </div>
                            <Button
                                variant="danger"
                                size="sm"
                                onClick={() => handleDeleteLink(link.id)}
                            >
                                x
                            </Button>
                        </div>
                    ))}
                    {socialLinks.length === 0 && (
                        <p className="text-sm text-gray-600 italic text-center py-2">Nenhum link adicionado ainda.</p>
                    )}
                </div>

                {/* Add New Link */}
                <div className="pt-4 border-t border-white/10">
                    <h4 className="text-sm font-medium text-white mb-3">Adicionar Link</h4>
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {(Object.entries(SOCIAL_PLATFORMS) as [SocialPlatform, typeof SOCIAL_PLATFORMS[SocialPlatform]][]).map(([key, info]) => (
                                <button
                                    key={key}
                                    onClick={() => {
                                        setSelectedPlatform(key)
                                        setNewLinkUrl('')
                                    }}
                                    className={`flex flex-col items-center justify-center p-2 rounded-lg border transition-all ${selectedPlatform === key
                                        ? 'bg-blue-600/20 border-blue-500 text-white'
                                        : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'
                                        }`}
                                >
                                    <span className="mb-1 pointer-events-none">
                                        {getPlatformIcon(key)}
                                    </span>
                                    <span className="text-[10px]">{info.name}</span>
                                </button>
                            ))}
                        </div>

                        <div className="flex gap-2">
                            <div className="flex-1">
                                <Input
                                    placeholder={SOCIAL_PLATFORMS[selectedPlatform].placeholder}
                                    value={newLinkUrl}
                                    onChange={(e) => setNewLinkUrl(e.target.value)}
                                />
                            </div>
                            <Button
                                onClick={handleSaveLink}
                                disabled={!newLinkUrl.trim()}
                                isLoading={isSavingLink}
                            >
                                Adicionar
                            </Button>
                        </div>
                    </div>
                </div>
            </Card>

            {/* XP Actions Info */}
            <Card className="p-6">
                <CardTitle className="mb-4">🏆 Como ganhar XP</CardTitle>
                <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                        <span className="text-gray-300">Conectar Steam</span>
                        <span className="text-blue-400 font-bold">+100 XP</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                        <span className="text-gray-300">Adicionar 3+ redes sociais</span>
                        <span className="text-blue-400 font-bold">+50 XP</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg border border-dashed border-gray-700">
                        <span className="text-gray-400">Recomendar um jogador</span>
                        <span className="text-blue-400/70 font-bold">+20 XP</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg border border-dashed border-gray-700">
                        <span className="text-gray-400">Receber uma recomendação</span>
                        <span className="text-blue-400/70 font-bold">+50 XP</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg border border-dashed border-gray-700">
                        <span className="text-gray-400">Criar seu primeiro post</span>
                        <span className="text-blue-400/70 font-bold">+10 XP</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg border border-dashed border-gray-700">
                        <span className="text-gray-400">Horas de jogo na Steam</span>
                        <span className="text-blue-400/70 font-bold">1h = 1 XP</span>
                    </div>
                </div>
            </Card>

            {/* Coming Soon Settings */}
            <div className="opacity-50 pointer-events-none filter grayscale">
                <Card className="p-6 mb-6">
                    <CardTitle className="mb-2">🔔 Notificações (Em Breve)</CardTitle>
                    <p className="text-sm text-gray-500">
                        Gerencie quais notificações você deseja receber por e-mail e push.
                    </p>
                </Card>

                <Card className="p-6">
                    <CardTitle className="mb-2">🔒 Privacidade (Em Breve)</CardTitle>
                    <p className="text-sm text-gray-500">
                        Controle quem pode ver seu perfil, seus jogos e suas atividades.
                    </p>
                </Card>
            </div>
        </div>
    )
}
