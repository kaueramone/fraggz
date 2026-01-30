'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardTitle, Button, Input } from '@/components/ui'
import type { Profile, SteamGame } from '@/types'

interface SteamApiGame {
    appId: string
    name: string
    playtimeHours: number
    imgUrl: string
}

export default function SettingsPage() {
    const supabase = createClient()
    const [profile, setProfile] = useState<Profile | null>(null)
    const [steamId, setSteamId] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [isSyncing, setIsSyncing] = useState(false)
    const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle')
    const [errorMessage, setErrorMessage] = useState('')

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
            // Fetch games from our API
            const response = await fetch(`/api/steam?steamId=${steamId}`)
            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to fetch Steam data')
            }

            // Update Steam ID in profile
            await supabase
                .from('profiles')
                .update({ steam_id: steamId })
                .eq('id', profile.id)

            // Delete existing steam games
            await supabase
                .from('steam_games')
                .delete()
                .eq('user_id', profile.id)

            // Insert new games
            const gamesToInsert = data.games.map((game: SteamApiGame) => ({
                user_id: profile.id,
                app_id: game.appId,
                name: game.name,
                img_url: game.imgUrl,
                playtime_hours: game.playtimeHours,
                synced_at: new Date().toISOString()
            }))

            await supabase.from('steam_games').insert(gamesToInsert)

            // Check if this is first time connecting Steam (for XP)
            if (!profile.steam_id) {
                await supabase
                    .from('profiles')
                    .update({
                        xp: profile.xp + 100,
                        level: Math.floor(Math.sqrt((profile.xp + 100) / 100))
                    })
                    .eq('id', profile.id)

                await supabase.from('xp_transactions').insert({
                    user_id: profile.id,
                    action: 'connect_steam',
                    xp_amount: 100
                })
            }

            setSyncStatus('success')
            setProfile(prev => prev ? { ...prev, steam_id: steamId } : null)
        } catch (error) {
            console.error('Steam sync error:', error)
            setSyncStatus('error')
            setErrorMessage(error instanceof Error ? error.message : 'Failed to sync Steam')
        } finally {
            setIsSyncing(false)
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold text-white mb-6">Configurações</h1>

            {/* Steam Integration */}
            <Card className="mb-6 p-6">
                <CardTitle className="mb-4">🎮 Integração Steam</CardTitle>

                <p className="text-gray-400 text-sm mb-4">
                    Conecte sua conta Steam para mostrar seus jogos e horas jogadas no seu perfil.
                    {profile?.steam_id && (
                        <span className="block mt-2 text-green-400">
                            ✓ Steam conectada: {profile.steam_id}
                        </span>
                    )}
                </p>

                <div className="space-y-4">
                    <Input
                        label="Steam ID (64-bit)"
                        placeholder="76561198xxxxxxxxx"
                        value={steamId}
                        onChange={(e) => setSteamId(e.target.value)}
                    />

                    <div className="bg-gray-800/50 p-3 rounded-lg">
                        <p className="text-sm text-gray-400 mb-2">Como encontrar seu Steam ID:</p>
                        <ol className="text-xs text-gray-500 list-decimal list-inside space-y-1">
                            <li>Acesse seu perfil Steam no navegador</li>
                            <li>A URL será algo como: steamcommunity.com/profiles/<strong>76561198xxxxxxxxx</strong></li>
                            <li>Copie o número de 17 dígitos</li>
                            <li>Certifique-se que o perfil está <strong>público</strong></li>
                        </ol>
                    </div>

                    {syncStatus === 'success' && (
                        <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                            <p className="text-sm text-green-400">
                                ✓ Steam sincronizada com sucesso!
                                {!profile?.steam_id && ' Você ganhou +100 XP!'}
                            </p>
                        </div>
                    )}

                    {syncStatus === 'error' && (
                        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                            <p className="text-sm text-red-400">
                                ✗ {errorMessage}
                            </p>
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

            {/* XP Actions Info */}
            <Card className="p-6">
                <CardTitle className="mb-4">🏆 Como ganhar XP</CardTitle>

                <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-gray-800/30 rounded-lg">
                        <span className="text-gray-300">Criar post</span>
                        <span className="text-purple-400 font-bold">+10 XP</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-800/30 rounded-lg">
                        <span className="text-gray-300">Comentar</span>
                        <span className="text-purple-400 font-bold">+5 XP</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-800/30 rounded-lg">
                        <span className="text-gray-300">Completar perfil</span>
                        <span className="text-purple-400 font-bold">+50 XP</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-800/30 rounded-lg">
                        <span className="text-gray-300">Conectar Steam</span>
                        <span className="text-purple-400 font-bold">+100 XP</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-800/30 rounded-lg">
                        <span className="text-gray-300">Receber recomendação</span>
                        <span className="text-purple-400 font-bold">+25 XP</span>
                    </div>
                </div>
            </Card>
        </div>
    )
}
