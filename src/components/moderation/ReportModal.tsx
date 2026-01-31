'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardTitle, Button, Textarea } from '@/components/ui'
import type { ReportTargetType } from '@/types'

interface ReportModalProps {
    targetType: ReportTargetType
    targetId: string
    targetName?: string // For display (e.g. post content preview or username)
    onClose: () => void
    onSuccess?: () => void
}

const REPORT_REASONS = {
    post: [
        { value: 'spam', label: 'Spam ou propaganda' },
        { value: 'harassment', label: 'Assédio ou bullying' },
        { value: 'hate_speech', label: 'Discurso de ódio' },
        { value: 'inappropriate', label: 'Conteúdo inapropriado' },
        { value: 'other', label: 'Outro' },
    ],
    user: [
        { value: 'spam', label: 'Spam ou propaganda' },
        { value: 'harassment', label: 'Assédio ou bullying' },
        { value: 'impersonation', label: 'Personificação' },
        { value: 'inappropriate', label: 'Comportamento inapropriado' },
        { value: 'other', label: 'Outro' },
    ],
    comment: [
        { value: 'spam', label: 'Spam' },
        { value: 'harassment', label: 'Assédio' },
        { value: 'hate_speech', label: 'Discurso de ódio' },
        { value: 'inappropriate', label: 'Inapropriado' },
        { value: 'other', label: 'Outro' },
    ],
}

export function ReportModal({ targetType, targetId, targetName, onClose, onSuccess }: ReportModalProps) {
    const supabase = createClient()
    const [selectedReason, setSelectedReason] = useState('')
    const [description, setDescription] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')

    const reasons = REPORT_REASONS[targetType]

    const handleSubmit = async () => {
        if (!selectedReason) {
            setError('Por favor, selecione um motivo.')
            return
        }

        setIsLoading(true)
        setError('')

        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) {
                setError('Você precisa estar logado para reportar.')
                return
            }

            const { error: insertError } = await supabase
                .from('reports')
                .insert({
                    reporter_id: user.id,
                    target_type: targetType,
                    target_id: targetId,
                    reason: selectedReason,
                    description: description.trim() || null,
                })

            if (insertError) {
                console.error('Error creating report:', insertError)
                setError('Erro ao enviar denúncia. Tente novamente.')
                return
            }

            onSuccess?.()
            onClose()
        } catch (err) {
            console.error('Report error:', err)
            setError('Erro inesperado. Tente novamente.')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <Card className="w-full max-w-md p-6">
                <div className="flex items-center justify-between mb-4">
                    <CardTitle>🚨 Reportar {targetType === 'post' ? 'Post' : targetType === 'user' ? 'Usuário' : 'Comentário'}</CardTitle>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-white transition-colors cursor-pointer"
                    >
                        ✕
                    </button>
                </div>

                {targetName && (
                    <p className="text-sm text-gray-400 mb-4 line-clamp-2">
                        {targetName}
                    </p>
                )}

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                            Motivo da denúncia
                        </label>
                        <div className="space-y-2">
                            {reasons.map((reason) => (
                                <label
                                    key={reason.value}
                                    className="flex items-center gap-3 p-3 rounded-lg border border-gray-700 hover:bg-white/5 transition-colors cursor-pointer"
                                >
                                    <input
                                        type="radio"
                                        name="reason"
                                        value={reason.value}
                                        checked={selectedReason === reason.value}
                                        onChange={(e) => setSelectedReason(e.target.value)}
                                        className="cursor-pointer"
                                    />
                                    <span className="text-sm text-gray-300">{reason.label}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                            Detalhes adicionais (opcional)
                        </label>
                        <Textarea
                            placeholder="Forneça mais contexto sobre o problema..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                        />
                    </div>

                    {error && (
                        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                            <p className="text-sm text-red-400">{error}</p>
                        </div>
                    )}

                    <div className="flex gap-3">
                        <Button
                            variant="ghost"
                            onClick={onClose}
                            className="flex-1"
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            isLoading={isLoading}
                            disabled={!selectedReason}
                            className="flex-1"
                        >
                            Enviar Denúncia
                        </Button>
                    </div>
                </div>
            </Card>
        </div>
    )
}
