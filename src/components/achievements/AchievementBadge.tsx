'use client'

import { Card } from '@/components/ui'
import type { Achievement } from '@/types'

interface AchievementBadgeProps {
    achievement: Achievement
    isUnlocked: boolean
    unlockedAt?: string
}

export function AchievementBadge({ achievement, isUnlocked, unlockedAt }: AchievementBadgeProps) {
    return (
        <Card className={`p-4 flex flex-col items-center text-center transition-all duration-300 ${isUnlocked ? 'bg-purple-900/10 border-purple-500/50' : 'bg-gray-900/20 border-gray-800 opacity-60 grayscale'
            }`}>
            <div className={`text-4xl mb-3 ${isUnlocked ? 'scale-110 drop-shadow-[0_0_10px_rgba(168,85,247,0.5)]' : ''}`}>
                {achievement.icon}
            </div>
            <h3 className={`font-bold mb-1 ${isUnlocked ? 'text-white' : 'text-gray-500'}`}>
                {achievement.name}
            </h3>
            <p className="text-xs text-gray-400 mb-2 min-h-[32px]">
                {achievement.description}
            </p>
            <div className="mt-auto">
                {isUnlocked ? (
                    <span className="text-xs text-green-400 bg-green-900/20 px-2 py-1 rounded-full border border-green-500/20">
                        Desbloqueado
                    </span>
                ) : (
                    <span className="text-xs text-yellow-400/50 flex items-center gap-1 justify-center">
                        <span className="text-[10px]">🔒</span> {achievement.xp_reward} XP
                    </span>
                )}
            </div>
        </Card>
    )
}
