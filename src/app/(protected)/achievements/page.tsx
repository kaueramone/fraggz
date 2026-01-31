import { createClient } from '@/lib/supabase/server'
import { AchievementBadge } from '@/components/achievements'
import { Card } from '@/components/ui'
import { XPBar } from '@/components/profile'

export const dynamic = 'force-dynamic'

export default async function AchievementsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return null

    // 1. Fetch User Profile for XP stats
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

    // 2. Fetch All Achievements
    const { data: allAchievements } = await supabase
        .from('achievements')
        .select('*')
        .order('xp_reward', { ascending: true })

    // 3. Fetch User's Unlocked Achievements
    const { data: userAchievements } = await supabase
        .from('user_achievements')
        .select('achievement_id, unlocked_at')
        .eq('user_id', user.id)

    const unlockedIds = new Set(userAchievements?.map(ua => ua.achievement_id) || [])
    const totalAchievements = allAchievements?.length || 0
    const unlockedCount = unlockedIds.size
    const progressPercentage = totalAchievements > 0 ? Math.round((unlockedCount / totalAchievements) * 100) : 0

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white mb-2">⭐ Social Hub</h1>
                <p className="text-gray-400">Complete desafios e ganhe XP para subir de nível no FRAGGZ.</p>
            </div>

            {/* Profile XP Summary */}
            <Card className="p-6 mb-8 bg-gradient-to-r from-purple-900/20 to-blue-900/20 border-white/5">
                <div className="flex flex-col md:flex-row gap-6 items-center">
                    <div className="text-center md:text-left">
                        <div className="text-4xl font-bold text-white mb-1">Nível {profile?.level}</div>
                        <div className="text-sm text-blue-400">{profile?.xp} XP Total</div>
                    </div>
                    <div className="flex-1 w-full">
                        <XPBar xp={profile?.xp || 0} level={profile?.level || 0} />
                        <div className="mt-4 flex justify-between text-xs text-gray-500">
                            <span>Conquistas: {unlockedCount}/{totalAchievements}</span>
                            <span>{progressPercentage}% Completo</span>
                        </div>
                        <div className="w-full h-2 bg-gray-800 rounded-full mt-2 overflow-hidden">
                            <div
                                className="h-full bg-green-500 transition-all duration-500"
                                style={{ width: `${progressPercentage}%` }}
                            />
                        </div>
                    </div>
                </div>
            </Card>

            {/* Achievements Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {allAchievements?.map((achievement) => (
                    <AchievementBadge
                        key={achievement.id}
                        achievement={achievement}
                        isUnlocked={unlockedIds.has(achievement.id)}
                    />
                ))}
            </div>
        </div>
    )
}
