import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function formatDate(date: string): string {
    const now = new Date()
    const postDate = new Date(date)
    const diffMs = now.getTime() - postDate.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'agora'
    if (diffMins < 60) return `${diffMins}min`
    if (diffHours < 24) return `${diffHours}h`
    if (diffDays < 7) return `${diffDays}d`

    return postDate.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
    })
}

export function extractLinkType(url: string): 'youtube' | 'twitch' | null {
    if (!url) return null
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube'
    if (url.includes('twitch.tv')) return 'twitch'
    return null
}

export function getYouTubeEmbedUrl(url: string): string | null {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
    const match = url.match(regExp)
    if (match && match[2].length === 11) {
        return `https://www.youtube.com/embed/${match[2]}`
    }
    return null
}

export function getTwitchEmbedUrl(url: string): string | null {
    // Extract channel or video from Twitch URL
    const channelMatch = url.match(/twitch\.tv\/([^/?]+)/)
    if (channelMatch) {
        return `https://player.twitch.tv/?channel=${channelMatch[1]}&parent=${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}`
    }
    return null
}

export function getSteamAvatarUrl(steamId: string): string {
    return `https://avatars.akamai.steamstatic.com/${steamId}_full.jpg`
}

export function getSteamGameImageUrl(appId: string): string {
    return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg`
}
