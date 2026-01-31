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
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" className="text-gray-300" viewBox="0 0 16 16">
                        <path d="M.329 10.333A8.01 8.01 0 0 0 7.99 16C12.414 16 16 12.418 16 8s-3.586-8-8.009-8A8.006 8.006 0 0 0 0 7.468l.003.006 4.304 1.769A2.2 2.2 0 0 1 5.62 8.88l1.96-2.844-.001-.04a3.046 3.046 0 0 1 3.042-3.043 3.046 3.046 0 0 1 3.042 3.043 3.047 3.047 0 0 1-3.111 3.044l-2.804 2a2.223 2.223 0 0 1-3.075 2.11 2.217 2.217 0 0 1-1.312-1.568L.33 10.333Z" />
                        <path d="M4.868 12.683a1.715 1.715 0 0 0 1.318-3.165 1.705 1.705 0 0 0-1.263-.02l1.023.424a1.261 1.261 0 1 1-.97 2.33l-.99-.41a1.7 1.7 0 0 0 .882.84Zm3.726-6.687a2.03 2.03 0 0 0 2.027 2.029 2.03 2.03 0 0 0 2.027-2.029 2.03 2.03 0 0 0-2.027-2.027 2.03 2.03 0 0 0-2.027 2.027m2.03-1.527a1.524 1.524 0 1 1-.002 3.048 1.524 1.524 0 0 1 .002-3.048" />
                    </svg>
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
                        {/* Epic Games */}
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" className="mx-auto mb-2 text-gray-400" viewBox="0 0 16 16">
                                <path d="M.329 10.333A8.01 8.01 0 0 0 7.99 16C12.414 16 16 12.418 16 8s-3.586-8-8.009-8A8.006 8.006 0 0 0 0 7.468l.003.006 4.304 1.769A2.2 2.2 0 0 1 5.62 8.88l1.96-2.844-.001-.04a3.046 3.046 0 0 1 3.042-3.043 3.046 3.046 0 0 1 3.042 3.043 3.047 3.047 0 0 1-3.111 3.044l-2.804 2a2.223 2.223 0 0 1-3.075 2.11 2.217 2.217 0 0 1-1.312-1.568L.33 10.333Z" />
                            </svg>
                            <p className="text-xs text-gray-400">Epic Games</p>
                        </div>
                        {/* PlayStation */}
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" className="mx-auto mb-2 text-gray-400" viewBox="0 0 16 16">
                                <path d="M15.858 11.451c-.313.395-1.079.676-1.079.676l-5.696 2.046v-1.509l4.192-1.493c.476-.17.549-.412.162-.538-.386-.127-1.085-.09-1.56.08l-2.794.984v-1.566l.161-.054s.807-.286 1.942-.412c1.135-.125 2.525.017 3.616.43 1.23.39 1.368.962 1.056 1.356M9.625 8.883v-3.86c0-.453-.083-.87-.508-.988-.326-.105-.528.198-.528.65v9.664l-2.606-.827V2c1.108.206 2.722.692 3.59.985 2.207.757 2.955 1.7 2.955 3.825 0 2.071-1.278 2.856-2.903 2.072Zm-8.424 3.625C-.061 12.15-.271 11.41.304 10.984c.532-.394 1.436-.69 1.436-.69l3.737-1.33v1.515l-2.69.963c-.474.17-.547.411-.161.538.386.126 1.085.09 1.56-.08l1.29-.469v1.356l-.257.043a8.454 8.454 0 0 1-4.018-.323Z" />
                            </svg>
                            <p className="text-xs text-gray-400">PlayStation</p>
                        </div>
                        {/* Xbox */}
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" className="mx-auto mb-2 text-gray-400" viewBox="0 0 16 16">
                                <path d="M7.202 15.967a8 8 0 0 1-3.552-1.26c-.898-.585-1.101-.826-1.101-1.306 0-.965 1.062-2.656 2.879-4.583C6.459 7.723 7.897 6.44 8.052 6.475c.302.068 2.718 2.423 3.622 3.531 1.43 1.753 2.088 3.189 1.754 3.829-.254.486-1.83 1.437-2.987 1.802-.954.301-2.207.429-3.239.33Zm-5.866-3.57C.589 11.253.212 10.127.03 8.497c-.06-.539-.038-.846.137-1.95.218-1.377 1.002-2.97 1.945-3.95.401-.417.437-.427.926-.263.595.2 1.23.638 2.213 1.528l.574.519-.313.385C4.056 6.553 2.52 9.086 1.94 10.653c-.315.852-.442 1.707-.306 2.063.091.24.007.15-.3-.319Zm13.101.195c.074-.36-.019-1.02-.238-1.687-.473-1.443-2.055-4.128-3.508-5.953l-.457-.575.494-.454c.646-.593 1.095-.948 1.58-1.25.381-.237.927-.448 1.161-.448.145 0 .654.528 1.065 1.104a8.372 8.372 0 0 1 1.343 3.102c.153.728.166 2.286.024 3.012a9.495 9.495 0 0 1-.6 1.893c-.179.393-.624 1.156-.82 1.404-.1.128-.1.127-.043-.148ZM7.335 1.952c-.67-.34-1.704-.705-2.276-.803a4.171 4.171 0 0 0-.759-.043c-.471.024-.45 0 .306-.358A7.778 7.778 0 0 1 6.47.128c.8-.169 2.306-.17 3.094-.005.85.18 1.853.552 2.418.9l.168.103-.385-.02c-.766-.038-1.88.27-3.078.853-.361.176-.676.316-.699.312a12.246 12.246 0 0 1-.654-.319Z" />
                            </svg>
                            <p className="text-xs text-gray-400">Xbox Live</p>
                        </div>
                        {/* Battle.net */}
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" className="mx-auto mb-2 text-gray-400" viewBox="0 0 16 16">
                                <path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0M2.04 4.326c.325 1.329 2.532 2.54 3.717 3.19.48.263.793.434.743.484q-.121.12-.242.234c-.416.396-.787.749-.758 1.266.035.634.618.824 1.214 1.017.577.188 1.168.38 1.286.983.082.417-.075.988-.22 1.52-.215.782-.406 1.48.22 1.48 1.5-.5 3.798-3.186 4-5 .138-1.243-2-2-3.5-2.5-.478-.16-.755.081-.99.284-.172.15-.322.279-.51.216-.445-.148-2.5-2-1.5-2.5.78-.39.952-.171 1.227.182.078.099.163.208.273.318.609.304.662-.132.723-.633.039-.322.081-.671.277-.867.434-.434 1.265-.791 2.028-1.12.712-.306 1.365-.587 1.579-.88A7 7 0 1 1 2.04 4.327Z" />
                            </svg>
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
                        {/* Twitch */}
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" className="mx-auto mb-2 text-gray-400" viewBox="0 0 16 16">
                                <path d="M3.857 0 1 2.857v10.286h3.429V16l2.857-2.857H9.57L14.714 8V0zm9.714 7.429-2.285 2.285H9l-2 2v-2H4.429V1.143h9.142z" />
                                <path d="M11.857 3.143h-1.143V6.57h1.143zm-3.143 0H7.571V6.57h1.143z" />
                            </svg>
                            <p className="text-xs text-gray-400">Twitch</p>
                        </div>
                        {/* YouTube */}
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" className="mx-auto mb-2 text-gray-400" viewBox="0 0 16 16">
                                <path d="M8.051 1.999h.089c.822.003 4.987.033 6.11.335a2.01 2.01 0 0 1 1.415 1.42c.101.38.172.883.22 1.402l.01.104.022.26.008.104c.065.914.073 1.77.074 1.957v.075c-.001.194-.01 1.108-.082 2.06l-.008.105-.009.104c-.05.572-.124 1.14-.235 1.558a2.01 2.01 0 0 1-1.415 1.42c-1.16.312-5.569.334-6.18.335h-.142c-.309 0-1.587-.006-2.927-.052l-.17-.006-.087-.004-.171-.007-.171-.007c-1.11-.049-2.167-.128-2.654-.26a2.01 2.01 0 0 1-1.415-1.419c-.111-.417-.185-.986-.235-1.558L.09 9.82l-.008-.104A31 31 0 0 1 0 7.68v-.123c.002-.215.01-.958.064-1.778l.007-.103.003-.052.008-.104.022-.26.01-.104c.048-.519.119-1.023.22-1.402a2.01 2.01 0 0 1 1.415-1.42c.487-.13 1.544-.21 2.654-.26l.17-.007.172-.006.086-.003.171-.007A100 100 0 0 1 7.858 2zM6.4 5.209v4.818l4.157-2.408z" />
                            </svg>
                            <p className="text-xs text-gray-400">YouTube Gaming</p>
                        </div>
                        {/* Kick */}
                        <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-center">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" className="mx-auto mb-2 text-gray-400" viewBox="0 0 16 16">
                                <path d="M6.5 1A1.5 1.5 0 0 0 5 2.5V3H1.5A1.5 1.5 0 0 0 0 4.5v8A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 14.5 3H11v-.5A1.5 1.5 0 0 0 9.5 1zm0 1h3a.5.5 0 0 1 .5.5V3H6v-.5a.5.5 0 0 1 .5-.5m1.886 6.914L15 7.151V12.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5V4.5a.5.5 0 0 1 .5-.5h13a.5.5 0 0 1 .5.5v5.349l-6.614-1.763z" />
                            </svg>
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
