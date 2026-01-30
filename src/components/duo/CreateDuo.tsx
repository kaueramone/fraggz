'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button, Input, Textarea, Card, CardTitle } from '@/components/ui'
import { POPULAR_GAMES } from '@/types'

interface CreateDuoProps {
    onCreated?: () => void
}

export function CreateDuo({ onCreated }: CreateDuoProps) {
    const supabase = createClient()
    const [isOpen, setIsOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [form, setForm] = useState({
        game: '',
        matchType: 'casual' as 'casual' | 'ranked',
        schedule: '',
        hasMic: false,
        description: ''
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!form.game || !form.schedule) return

        setIsLoading(true)

        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const { error } = await supabase.from('duo_posts').insert({
                user_id: user.id,
                game: form.game,
                match_type: form.matchType,
                schedule: form.schedule,
                has_mic: form.hasMic,
                description: form.description || null
            })

            if (!error) {
                setForm({
                    game: '',
                    matchType: 'casual',
                    schedule: '',
                    hasMic: false,
                    description: ''
                })
                setIsOpen(false)
                onCreated?.()
            }
        } catch (error) {
            console.error('Error creating duo post:', error)
        } finally {
            setIsLoading(false)
        }
    }

    if (!isOpen) {
        return (
            <Button onClick={() => setIsOpen(true)} className="mb-6 w-full">
                + Criar Anúncio de Duo/Squad
            </Button>
        )
    }

    return (
        <Card className="mb-6">
            <CardTitle className="mb-4">Criar Anúncio de Duo/Squad</CardTitle>

            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Game Select */}
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                        Jogo *
                    </label>
                    <select
                        value={form.game}
                        onChange={(e) => setForm(prev => ({ ...prev, game: e.target.value }))}
                        className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required
                    >
                        <option value="">Selecione um jogo</option>
                        {POPULAR_GAMES.map((game) => (
                            <option key={game} value={game}>{game}</option>
                        ))}
                        <option value="Outro">Outro</option>
                    </select>
                </div>

                {/* Match Type */}
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                        Tipo de Partida
                    </label>
                    <div className="flex gap-3">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="matchType"
                                value="casual"
                                checked={form.matchType === 'casual'}
                                onChange={() => setForm(prev => ({ ...prev, matchType: 'casual' }))}
                                className="text-purple-500 focus:ring-purple-500"
                            />
                            <span className="text-gray-300">Casual</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="matchType"
                                value="ranked"
                                checked={form.matchType === 'ranked'}
                                onChange={() => setForm(prev => ({ ...prev, matchType: 'ranked' }))}
                                className="text-purple-500 focus:ring-purple-500"
                            />
                            <span className="text-gray-300">Ranked</span>
                        </label>
                    </div>
                </div>

                {/* Schedule */}
                <Input
                    label="Horário *"
                    placeholder="Ex: Noites, após 20h"
                    value={form.schedule}
                    onChange={(e) => setForm(prev => ({ ...prev, schedule: e.target.value }))}
                    required
                />

                {/* Mic */}
                <label className="flex items-center gap-2 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={form.hasMic}
                        onChange={(e) => setForm(prev => ({ ...prev, hasMic: e.target.checked }))}
                        className="w-4 h-4 text-purple-500 focus:ring-purple-500 rounded"
                    />
                    <span className="text-gray-300">Tenho microfone 🎤</span>
                </label>

                {/* Description */}
                <Textarea
                    label="Descrição (opcional)"
                    placeholder="Fale um pouco sobre você e o que procura..."
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                />

                <div className="flex gap-3">
                    <Button type="submit" isLoading={isLoading}>
                        Publicar Anúncio
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>
                        Cancelar
                    </Button>
                </div>
            </form>
        </Card>
    )
}
