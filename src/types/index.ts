// Database types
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
    recommendations_count: number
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

// XP Actions
export type XpAction =
    | 'create_post'
    | 'create_comment'
    | 'complete_profile'
    | 'connect_steam'
    | 'receive_recommendation'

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
