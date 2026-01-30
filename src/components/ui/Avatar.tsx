'use client'

import Image from 'next/image'
import { useState } from 'react'
import { cn } from '@/lib/utils/helpers'

interface AvatarProps {
    src?: string | null
    alt: string
    size?: 'sm' | 'md' | 'lg' | 'xl'
    className?: string
}

export function Avatar({ src, alt, size = 'md', className }: AvatarProps) {
    const [error, setError] = useState(false)

    const sizes = {
        sm: 'w-8 h-8',
        md: 'w-10 h-10',
        lg: 'w-14 h-14',
        xl: 'w-24 h-24',
    }

    const fallback = (
        <div
            className={cn(
                sizes[size],
                'rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold',
                size === 'sm' && 'text-xs',
                size === 'md' && 'text-sm',
                size === 'lg' && 'text-lg',
                size === 'xl' && 'text-2xl',
                className
            )}
        >
            {alt.charAt(0).toUpperCase()}
        </div>
    )

    if (!src || error) {
        return fallback
    }

    return (
        <div className={cn(sizes[size], 'relative rounded-full overflow-hidden ring-2 ring-gray-700', className)}>
            <Image
                src={src}
                alt={alt}
                fill
                className="object-cover"
                onError={() => setError(true)}
            />
        </div>
    )
}
