'use client'

import { xpProgress, xpForLevel, getLevelColor, getLevelTitle } from '@/lib/utils/xp'
import { cn } from '@/lib/utils/helpers'

interface XPBarProps {
    xp: number
    level: number
    showDetails?: boolean
}

export function XPBar({ xp, level, showDetails = true }: XPBarProps) {
    const progress = xpProgress(xp)
    const nextLevelXp = xpForLevel(level + 1)
    const currentLevelXp = xpForLevel(level)
    const levelColor = getLevelColor(level)
    const levelTitle = getLevelTitle(level)

    return (
        <div className="w-full">
            {/* Level Badge */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <div className={cn(
                        'px-3 py-1 rounded-full text-sm font-bold bg-gradient-to-r text-white',
                        levelColor
                    )}>
                        Nível {level}
                    </div>
                    <span className="text-sm text-gray-400">{levelTitle}</span>
                </div>
                {showDetails && (
                    <span className="text-sm text-gray-500">
                        {xp} / {nextLevelXp} XP
                    </span>
                )}
            </div>

            {/* Progress Bar */}
            <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
                <div
                    className={cn(
                        'h-full rounded-full transition-all duration-500 bg-gradient-to-r',
                        levelColor
                    )}
                    style={{ width: `${progress}%` }}
                />
            </div>

            {showDetails && (
                <p className="text-xs text-gray-500 mt-1">
                    {nextLevelXp - xp} XP para o próximo nível
                </p>
            )}
        </div>
    )
}
