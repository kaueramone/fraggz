'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { CreateDuo, DuoCard } from '@/components/duo'
import { POPULAR_GAMES } from '@/types'
import type { DuoPost } from '@/types'

export default function DuoPage() {
    const supabase = createClient()
    const [duoPosts, setDuoPosts] = useState<DuoPost[]>([])
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [gameFilter, setGameFilter] = useState<string>('')

    const fetchDuoPosts = useCallback(async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
            setCurrentUserId(user.id)
        }

        let query = supabase
            .from('duo_posts')
            .select('*, profile:profiles(*)')
            .eq('is_active', true)
            .order('created_at', { ascending: false })

        if (gameFilter) {
            query = query.eq('game', gameFilter)
        }

        const { data } = await query.limit(50)

        if (data) {
            setDuoPosts(data.map(post => ({
                ...post,
                profile: post.profile
            })))
        }

        setIsLoading(false)
    }, [supabase, gameFilter])

    useEffect(() => {
        fetchDuoPosts()
    }, [fetchDuoPosts])

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-400">Carregando anúncios...</p>
                </div>
            </div>
        )
    }

    return (
        <div>
            <h1 className="text-2xl font-bold text-white mb-6">Encontrar Duo/Squad</h1>

            {/* Create Duo */}
            {currentUserId && <CreateDuo onCreated={fetchDuoPosts} />}

            {/* Game Filter */}
            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                    Filtrar por jogo
                </label>
                <select
                    value={gameFilter}
                    onChange={(e) => setGameFilter(e.target.value)}
                    className="w-full md:w-64 px-4 py-2.5 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                    <option value="">Todos os jogos</option>
                    {POPULAR_GAMES.map((game) => (
                        <option key={game} value={game}>{game}</option>
                    ))}
                </select>
            </div>

            {/* Duo Posts List */}
            {duoPosts.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-4xl mb-4">🎮</p>
                    <p className="text-gray-400">
                        {gameFilter
                            ? `Nenhum anúncio para ${gameFilter}. Crie o primeiro!`
                            : 'Nenhum anúncio ainda. Crie o primeiro!'}
                    </p>
                </div>
            ) : (
                <div>
                    {duoPosts.map((duoPost) => (
                        <DuoCard
                            key={duoPost.id}
                            duoPost={duoPost}
                            currentUserId={currentUserId || ''}
                            onUpdate={fetchDuoPosts}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
