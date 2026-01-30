'use client'

import { Tag } from '@/types'

interface ProfileTagsProps {
    tags: Tag[]
    className?: string
}

export function ProfileTags({ tags, className = '' }: ProfileTagsProps) {
    if (!tags || tags.length === 0) return null

    return (
        <div className={`flex flex-wrap gap-2 ${className}`}>
            {tags.map((tag) => (
                <div
                    key={tag.id}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/5 text-xs text-gray-300"
                >
                    <span className="opacity-80">{tag.icon}</span>
                    <span>{tag.name}</span>
                </div>
            ))}
        </div>
    )
}
