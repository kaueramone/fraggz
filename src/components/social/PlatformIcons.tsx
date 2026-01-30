'use client'

import React from 'react'
import {
    TwitchIcon, YouTubeIcon, DiscordIcon, TwitterIcon, InstagramIcon,
    TikTokIcon, LinkedInIcon, GitHubIcon, ArtStationIcon, SteamIcon
} from '@/components/social/Icons'
import { SocialPlatform } from '@/types'

// Map platform to icon component
export const SOCIAL_ICONS: Record<SocialPlatform, React.ReactNode> = {
    twitch: <TwitchIcon className="w-5 h-5" />,
    youtube: <YouTubeIcon className="w-5 h-5" />,
    discord: <DiscordIcon className="w-5 h-5" />,
    twitter: <TwitterIcon className="w-5 h-5" />,
    instagram: <InstagramIcon className="w-5 h-5" />,
    tiktok: <TikTokIcon className="w-5 h-5" />,
    linkedin: <LinkedInIcon className="w-5 h-5" />,
    github: <GitHubIcon className="w-5 h-5" />,
    artstation: <ArtStationIcon className="w-5 h-5" />,
    steam: <SteamIcon className="w-5 h-5" />,
}

export function getPlatformIcon(platform: SocialPlatform, className?: string) {
    const IconComponent = {
        twitch: TwitchIcon,
        youtube: YouTubeIcon,
        discord: DiscordIcon,
        twitter: TwitterIcon,
        instagram: InstagramIcon,
        tiktok: TikTokIcon,
        linkedin: LinkedInIcon,
        github: GitHubIcon,
        artstation: ArtStationIcon,
        steam: SteamIcon,
    }[platform]

    if (!IconComponent) return null

    return <IconComponent className={className || "w-5 h-5"} />
}
