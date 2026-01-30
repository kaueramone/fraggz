'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui'
import { useRouter } from 'next/navigation'

interface FollowButtonProps {
    targetUserId: string
    initialIsFollowing: boolean
    onToggle?: (newStatus: boolean) => void
    compact?: boolean
}

export function FollowButton({ targetUserId, initialIsFollowing, onToggle, compact = false }: FollowButtonProps) {
    const [isFollowing, setIsFollowing] = useState(initialIsFollowing)
    const [isLoading, setIsLoading] = useState(false)
    const supabase = createClient()
    const router = useRouter()

    const handleFollow = async () => {
        setIsLoading(true)

        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) {
                router.push('/login')
                return
            }

            if (isFollowing) {
                // Unfollow
                const { error } = await supabase
                    .from('follows')
                    .delete()
                    .eq('follower_id', user.id)
                    .eq('following_id', targetUserId)

                if (error) throw error
                setIsFollowing(false)
                onToggle?.(false)
            } else {
                // Follow
                const { error } = await supabase
                    .from('follows')
                    .insert({
                        follower_id: user.id,
                        following_id: targetUserId
                    })

                if (error) throw error
                setIsFollowing(true)
                onToggle?.(true)
            }

            router.refresh()
        } catch (error) {
            console.error('Error toggling follow:', error)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Button
            variant={isFollowing ? 'secondary' : 'primary'}
            size={compact ? 'sm' : 'md'}
            onClick={handleFollow}
            isLoading={isLoading}
            className={isFollowing ? 'hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/50' : ''}
        >
            {isFollowing ? 'Seguindo' : 'Seguir'}
        </Button>
    )
}
