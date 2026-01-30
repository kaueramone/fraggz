'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button, Input, Card, CardTitle } from '@/components/ui'
import type { Profile, RECOMMENDATION_REASONS } from '@/types'

interface RecommendModalProps {
    targetUser: Profile
    currentUserId: string
    onClose: () => void
    onSuccess?: () => void
}

const REASONS = [
    'Ótimo jogador de equipe',
    'Comunicação excelente',
    'Ajuda novatos',
    'Jogador habilidoso',
    'Divertido de jogar junto',
    'Sempre pontual',
    'Estrategista',
    'Calmo sob pressão',
]

export function RecommendModal({ targetUser, currentUserId, onClose, onSuccess }: RecommendModalProps) {
    const supabase = createClient()
    const [selectedReason, setSelectedReason] = useState<string>('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async () => {
        if (!selectedReason) {
            setError('Selecione um motivo')
            return
        }

        setIsLoading(true)
        setError('')

        try {
            const { error: insertError } = await supabase
                .from('recommendations')
                .insert({
                    from_user_id: currentUserId,
                    to_user_id: targetUser.id,
                    reason: selectedReason
                })

            if (insertError) {
                if (insertError.code === '23505') {
                    setError('Você já recomendou este jogador.')
                } else {
                    setError('Erro ao enviar recomendação.')
                }
                return
            }

            onSuccess?.()
            onClose()
        } catch {
            setError('Erro ao enviar recomendação.')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <Card className="w-full max-w-md p-6">
                <CardTitle className="mb-4">
                    ⭐ Recomendar {targetUser.nickname}
                </CardTitle>

                <p className="text-gray-400 text-sm mb-4">
                    Selecione o motivo da recomendação:
                </p>

                <div className="grid grid-cols-2 gap-2 mb-4">
                    {REASONS.map((reason) => (
                        <button
                            key={reason}
                            onClick={() => setSelectedReason(reason)}
                            className={`p-2 text-sm rounded-lg border transition-all ${selectedReason === reason
                                    ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                                    : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                                }`}
                        >
                            {reason}
                        </button>
                    ))}
                </div>

                {error && (
                    <p className="text-red-400 text-sm mb-4">{error}</p>
                )}

                <div className="flex gap-3">
                    <Button onClick={handleSubmit} isLoading={isLoading} disabled={!selectedReason}>
                        Enviar Recomendação
                    </Button>
                    <Button variant="ghost" onClick={onClose}>
                        Cancelar
                    </Button>
                </div>
            </Card>
        </div>
    )
}
