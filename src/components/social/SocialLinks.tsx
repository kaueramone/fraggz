'use client'

import { SocialLink, SOCIAL_PLATFORMS } from '@/types'
import { Button } from '@/components/ui'

interface SocialLinksProps {
    links: SocialLink[]
    className?: string
}

export function SocialLinks({ links, className = '' }: SocialLinksProps) {
    if (!links || links.length === 0) return null

    return (
        <div className={`flex flex-wrap gap-2 ${className}`}>
            {links.map((link) => {
                const platform = SOCIAL_PLATFORMS[link.platform]
                if (!platform) return null

                return (
                    <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-xl transition-all hover:scale-110 hover:text-blue-400 border border-white/5 hover:border-blue-500/30"
                        title={platform.name}
                    >
                        {platform.icon}
                    </a>
                )
            })}
        </div>
    )
}
