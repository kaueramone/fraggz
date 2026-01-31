// Database types
export type UserRole = 'user' | 'mod' | 'admin'
export type ReportTargetType = 'post' | 'user' | 'comment'
export type ReportStatus = 'pending' | 'resolved' | 'dismissed'

export interface Profile {
    id: string
    nickname: string | null
    bio: string | null
    avatar_url: string | null
    platform: 'PC' | 'PlayStation' | 'Xbox' | null
    favorite_games: string[]
    xp: number
    level: number
    steam_id: string | null
    steam_game_count: number
    steam_hours: number
    recommendations_count: number
    followers_count: number
    following_count: number
    pinned_post_id: string | null
    role?: UserRole
    is_banned?: boolean
    created_at: string
    updated_at: string
}

export interface Post {
    id: string
    user_id: string
    content: string
    link_url: string | null
    link_type: 'youtube' | 'twitch' | null
    likes_count: number
    comments_count: number
    created_at: string
    // Joined fields
    profile?: Profile
    user_has_liked?: boolean
    is_pinned?: boolean
    pinned_at?: string
}

export interface DuoPost {
    id: string
    user_id: string
    game: string
    match_type: 'casual' | 'ranked'
    schedule: string
    has_mic: boolean
    description: string | null
    is_active: boolean
    comments_count: number
    created_at: string
    // Joined fields
    profile?: Profile
}

export interface Comment {
    id: string
    post_id: string
    user_id: string
    content: string
    created_at: string
    // Joined fields
    profile?: Profile
}

export interface DuoComment {
    id: string
    duo_post_id: string
    user_id: string
    content: string
    created_at: string
    // Joined fields
    profile?: Profile
}

export interface Like {
    id: string
    post_id: string
    user_id: string
    created_at: string
}

export interface Recommendation {
    id: string
    from_user_id: string
    to_user_id: string
    reason: string
    created_at: string
    // Joined fields
    from_profile?: Profile
}

export interface Report {
    id: string
    reporter_id: string
    target_type: ReportTargetType
    target_id: string
    reason: string
    description: string | null
    status: ReportStatus
    created_at: string
    updated_at: string
    resolved_by: string | null
    resolved_at: string | null
    // Joined fields
    reporter?: Profile
    resolver?: Profile
}


export interface SteamGame {
    id: string
    user_id: string
    app_id: string
    name: string
    img_url: string | null
    playtime_hours: number
    synced_at: string
}

export interface XpTransaction {
    id: string
    user_id: string
    action: XpAction
    xp_amount: number
    created_at: string
}

// MVP+ Types

export interface Follow {
    id: string
    follower_id: string
    following_id: string
    created_at: string
}

export interface Notification {
    id: string
    user_id: string
    type: NotificationType
    actor_id: string
    reference_id: string | null
    reference_type: string | null
    message: string | null
    is_read: boolean
    created_at: string
    // Joined
    actor?: Profile
}

export type NotificationType = 'follow' | 'comment' | 'recommendation' | 'duo_reply' | 'achievement'

export interface Tag {
    id: string
    name: string
    category: 'genre' | 'role' | 'style'
    icon: string | null
    created_at: string
}

export interface UserTag {
    id: string
    user_id: string
    tag_id: string
    created_at: string
    // Joined
    tag?: Tag
}

export interface Achievement {
    id: string
    slug: string
    name: string
    description: string | null
    icon: string
    xp_reward: number
    created_at: string
}

export interface UserAchievement {
    id: string
    user_id: string
    achievement_id: string
    unlocked_at: string
    // Joined
    achievement?: Achievement
}

export interface SocialLink {
    id: string
    user_id: string
    platform: SocialPlatform
    url: string
    created_at: string
    updated_at: string
}

export type SocialPlatform =
    | 'twitch'
    | 'youtube'
    | 'discord'
    | 'twitter'
    | 'instagram'
    | 'tiktok'
    | 'linkedin'
    | 'github'
    | 'artstation'
    | 'steam'


// Social platform metadata
export const SOCIAL_PLATFORMS: Record<SocialPlatform, { name: string; icon: string; placeholder: string }> = {
    twitch: { name: 'Twitch', icon: '🎥', placeholder: 'https://twitch.tv/username' },
    youtube: { name: 'YouTube', icon: '▶️', placeholder: 'https://youtube.com/@channel' },
    discord: { name: 'Discord', icon: '🎮', placeholder: 'username#0000 ou link de convite' },
    twitter: { name: 'X (Twitter)', icon: '🐦', placeholder: 'https://x.com/username' },
    instagram: { name: 'Instagram', icon: '📸', placeholder: 'https://instagram.com/username' },
    tiktok: { name: 'TikTok', icon: '🎵', placeholder: 'https://tiktok.com/@username' },
    linkedin: { name: 'LinkedIn', icon: '💼', placeholder: 'https://linkedin.com/in/username' },
    github: { name: 'GitHub', icon: '🧑‍💻', placeholder: 'https://github.com/username' },
    artstation: { name: 'ArtStation', icon: '🎨', placeholder: 'https://artstation.com/username' },
    steam: { name: 'Steam', icon: '🕹️', placeholder: 'https://steamcommunity.com/id/username' },
}

// XP Actions
export type XpAction =
    | 'create_post'
    | 'create_comment'
    | 'complete_profile'
    | 'connect_steam'
    | 'receive_recommendation'
    | 'steam_playtime'
    | 'achievement'

// Recommendation reasons
export const RECOMMENDATION_REASONS = [
    'Ótimo jogador de equipe',
    'Comunicação excelente',
    'Ajuda novatos',
    'Jogador habilidoso',
    'Divertido de jogar junto',
    'Sempre pontual',
    'Estrategista',
    'Calmo sob pressão',
] as const

export type RecommendationReason = typeof RECOMMENDATION_REASONS[number]

// Report reasons
export const REPORT_REASONS = [
    'Spam ou propaganda',
    'Conteúdo ofensivo',
    'Assédio ou bullying',
    'Perfil falso',
    'Conteúdo inadequado',
    'Trapaça/Cheating',
    'Outro',
] as const

export type ReportReason = typeof REPORT_REASONS[number]

// Popular games for filters
export const POPULAR_GAMES = [
    'Valorant',
    'League of Legends',
    'CS2',
    'Fortnite',
    'Apex Legends',
    'Overwatch 2',
    'Rocket League',
    'Dota 2',
    'PUBG',
    'Rainbow Six Siege',
    'Call of Duty: Warzone',
    'GTA V',
    'Minecraft',
    'FIFA',
] as const
