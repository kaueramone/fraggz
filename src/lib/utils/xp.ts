import { XpAction } from '@/types'

// XP Rewards per action
export const XP_REWARDS: Record<XpAction, number> = {
    create_post: 10,
    create_comment: 5,
    complete_profile: 50,
    connect_steam: 100,
    receive_recommendation: 25,
    steam_playtime: 1, // Base value, actual value is calculated dynamically
    achievement: 50,   // Base value, actual value depends on achievement
}

// Level calculation: level = floor(sqrt(xp / 100))
export function calculateLevel(xp: number): number {
    return Math.floor(Math.sqrt(xp / 100))
}

// XP needed for next level
export function xpForLevel(level: number): number {
    return (level * level) * 100
}

// Progress to next level (0-100)
export function xpProgress(xp: number): number {
    const currentLevel = calculateLevel(xp)
    const currentLevelXp = xpForLevel(currentLevel)
    const nextLevelXp = xpForLevel(currentLevel + 1)
    const xpInCurrentLevel = xp - currentLevelXp
    const xpNeededForNextLevel = nextLevelXp - currentLevelXp

    return Math.round((xpInCurrentLevel / xpNeededForNextLevel) * 100)
}

// Get level badge color
export function getLevelColor(level: number): string {
    if (level >= 50) return 'from-yellow-400 to-amber-600' // Legendary
    if (level >= 30) return 'from-purple-400 to-purple-600' // Epic
    if (level >= 20) return 'from-blue-400 to-blue-600' // Rare
    if (level >= 10) return 'from-green-400 to-green-600' // Uncommon
    return 'from-gray-400 to-gray-600' // Common
}

// Get level title
export function getLevelTitle(level: number): string {
    if (level >= 50) return 'Lendário'
    if (level >= 30) return 'Épico'
    if (level >= 20) return 'Raro'
    if (level >= 10) return 'Incomum'
    return 'Iniciante'
}
