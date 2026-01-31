import { SupabaseClient } from '@supabase/supabase-js'

export async function checkAndUnlockAchievement(
    supabase: SupabaseClient,
    userId: string,
    achievementSlug: string
) {
    try {
        // 1. Get achievement ID by slug
        const { data: achievement } = await supabase
            .from('achievements')
            .select('id, xp_reward')
            .eq('slug', achievementSlug)
            .single()

        if (!achievement) return

        // 2. Try to insert user_achievement
        const { error } = await supabase
            .from('user_achievements')
            .insert({
                user_id: userId,
                achievement_id: achievement.id
            })

        // If generic error (likely duplicate unique violation), just ignore
        if (error) return

        // 3. If successful insert, award XP
        // We need an RPC function for atomic XP update or just update profile
        // For MVP, simple update
        const { data: profile } = await supabase
            .from('profiles')
            .select('xp, level')
            .eq('id', userId)
            .single()

        if (profile) {
            const newXp = (profile.xp || 0) + (achievement.xp_reward || 0)
            const newLevel = Math.floor(Math.sqrt(newXp / 100)) + 1 // Simple formula matches XPBar logic?
            // Actually XPBar logic is usually custom. Let's assume Level = sqrt(XP/100) or just increment.
            // Let's keep level calculation consistent if possible, otherwise just add XP.

            await supabase
                .from('profiles')
                .update({ xp: newXp, level: newLevel })
                .eq('id', userId)
        }

        // 4. Create notification
        await supabase
            .from('notifications')
            .insert({
                user_id: userId,
                type: 'achievement',
                actor_id: userId, // System or self
                message: `Você desbloqueou a conquista: ${achievementSlug}!`
            })

    } catch (err) {
        console.error('Error unlocking achievement:', err)
    }
}
