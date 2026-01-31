'use client'

import { useState } from 'react'
import { RecommendModal } from '@/components/profile'
import { Button } from '@/components/ui'
import { Profile } from '@/types'

interface RecommendButtonProps {
    targetUser: Profile
    currentUserId: string
}

export function RecommendButton({ targetUser, currentUserId }: RecommendButtonProps) {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <>
            <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsOpen(true)}
                className="w-full flex items-center justify-center gap-2"
            >
                ⭐ Recomendar
            </Button>

            {isOpen && (
                <RecommendModal
                    targetUser={targetUser}
                    currentUserId={currentUserId}
                    onClose={() => setIsOpen(false)}
                    onSuccess={() => setIsOpen(false)}
                />
            )}
        </>
    )
}
