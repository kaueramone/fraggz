
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { Card, Button } from '@/components/ui'
import { FollowButton, SocialLinks } from '@/components/social'
import { XPBar, ProfileTags, RecommendButton } from '@/components/profile'
import { Metadata } from 'next'

interface Props {
    params: {
        nickname: string
    }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const supabase = await createClient()
    const { data: profile } = await supabase
        .from('profiles')
        .select('nickname, bio, avatar_url')
        .ilike('nickname', params.nickname)
        .single()

    if (!profile) return { title: 'Perfil não encontrado | FRAGGZ' }

    return {
        title: `${profile.nickname} | FRAGGZ`,
        description: profile.bio || `Confira o perfil gamer de ${profile.nickname} no FRAGGZ.`,
        openGraph: {
            images: profile.avatar_url ? [profile.avatar_url] : [],
        },
    }
}

export default async function PublicProfilePage({ params }: Props) {
    const supabase = await createClient()
    const { nickname } = await params

    // 1. Fetch Profile
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .ilike('nickname', nickname)
        .single()

    if (!profile) {
        notFound()
    }

    // 2. Fetch Current User (to check if it's me & follow status)
    const { data: { user: currentUser } } = await supabase.auth.getUser()
    const isOwner = currentUser?.id === profile.id

    // Check if following
    let isFollowing = false
    if (currentUser && !isOwner) {
        const { data: follow } = await supabase
            .from('follows')
            .select('id')
            .eq('follower_id', currentUser.id)
            .eq('following_id', profile.id)
            .single()
        isFollowing = !!follow
    }

    // 3. Fetch Top Games
    const { data: games } = await supabase
        .from('steam_games')
        .select('*')
        .eq('user_id', profile.id)
        .order('playtime_hours', { ascending: false })
        .limit(5)

    // 4. Fetch Social Links
    const { data: socialLinks } = await supabase
        .from('user_social_links')
        .select('*')
        .eq('user_id', profile.id)

    // 5. Fetch Tags
    const { data: userTags } = await supabase
        .from('user_tags')
        .select('*, tag:tags(*)')
        .eq('user_id', profile.id)

    // @ts-ignore
    const tags = userTags?.map(ut => ut.tag).filter(Boolean) || []

    const currentGame = profile.favorite_games?.[0]

    return (
        <div className="min-h-screen bg-pattern">
            {/* Simple Header for Public View */}
            <header className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-xl border-b border-white/10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <Link href="/" className="flex items-center gap-2">
                            <Image src="/fraggz-logo.png" alt="FRAGGZ" width={100} height={26} className="h-8 w-auto" />
                        </Link>
                        {!currentUser && (
                            <Link href="/login">
                                <Button variant="secondary" size="sm">Entrar</Button>
                            </Link>
                        )}
                        {currentUser && (
                            <Link href="/feed">
                                <Button variant="ghost" size="sm">Voltar ao Feed</Button>
                            </Link>
                        )}
                    </div>
                </div>
            </header>

            <main className="pt-24 pb-12 px-4 max-w-4xl mx-auto">
                <Card className="p-6 mb-6 relative overflow-hidden">
                    {/* Background decoration */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl -mr-32 -mt-32" />

                    <div className="relative z-10">
                        <div className="flex flex-col md:flex-row gap-6 items-start">
                            {/* Avatar */}
                            <div className="relative">
                                <div className="w-32 h-32 rounded-full overflow-hidden ring-4 ring-white/10 bg-gray-800">
                                    {profile.avatar_url ? (
                                        <Image
                                            src={profile.avatar_url}
                                            alt={profile.nickname || ''}
                                            fill
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-4xl">
                                            👤
                                        </div>
                                    )}
                                </div>
                                <div className="absolute -bottom-2 -right-2 bg-gray-900 rounded-full p-2 border border-white/10">
                                    <span className="text-xl">
                                        {profile.platform === 'PC' ? '💻' :
                                            profile.platform === 'PlayStation' ? '🎮' :
                                                profile.platform === 'Xbox' ? '❎' : '📱'}
                                    </span>
                                </div>
                            </div>

                            {/* Info */}
                            <div className="flex-1 w-full">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                                    <div>
                                        <h1 className="text-3xl font-bold text-white mb-1">
                                            {profile.nickname}
                                        </h1>
                                        {currentGame && (
                                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full">
                                                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                                <span className="text-sm text-green-400">Jogando: {currentGame}</span>
                                            </div>
                                        )}
                                    </div>

                                    {!isOwner && currentUser && (
                                        <div className="flex flex-col gap-2">
                                            <FollowButton
                                                targetUserId={profile.id}
                                                initialIsFollowing={isFollowing}
                                            />
                                            <RecommendButton
                                                targetUser={profile}
                                                currentUserId={currentUser.id}
                                            />
                                        </div>
                                    )}
                                </div>

                                {profile.bio && (
                                    <p className="text-gray-300 mb-4 max-w-2xl">{profile.bio}</p>
                                )}

                                <div className="space-y-4 mb-6">
                                    {tags.length > 0 && (
                                        <ProfileTags tags={tags} />
                                    )}

                                    {/* Social Links */}
                                    {socialLinks && socialLinks.length > 0 && (
                                        <SocialLinks links={socialLinks} />
                                    )}
                                </div>

                                {/* Stats Grid */}
                                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                    <div className="bg-white/5 p-3 rounded-xl text-center">
                                        <div className="text-2xl font-bold text-white">{profile.level}</div>
                                        <div className="text-xs text-gray-400 uppercase tracking-wider">Nível</div>
                                    </div>
                                    <div className="bg-white/5 p-3 rounded-xl text-center">
                                        <div className="text-2xl font-bold text-blue-400">{profile.xp.toLocaleString(undefined, { notation: 'compact' })}</div>
                                        <div className="text-xs text-gray-400 uppercase tracking-wider">XP Total</div>
                                    </div>
                                    <div className="bg-white/5 p-3 rounded-xl text-center">
                                        <div className="text-2xl font-bold text-white">{profile.followers_count || 0}</div>
                                        <div className="text-xs text-gray-400 uppercase tracking-wider">Seguidores</div>
                                    </div>
                                    <div className="bg-white/5 p-3 rounded-xl text-center">
                                        <div className="text-2xl font-bold text-white">{profile.following_count || 0}</div>
                                        <div className="text-xs text-gray-400 uppercase tracking-wider">Seguindo</div>
                                    </div>
                                    <div className="bg-white/5 p-3 rounded-xl text-center">
                                        <div className="text-2xl font-bold text-yellow-400">⭐ {profile.recommendations_count}</div>
                                        <div className="text-xs text-gray-400 uppercase tracking-wider">Reputação</div>
                                    </div>
                                </div>

                                <div className="mt-6 pt-6 border-t border-white/10">
                                    <XPBar xp={profile.xp} level={profile.level} />
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>

                {/* Top Games */}
                {games && games.length > 0 && (
                    <Card className="p-6">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            🏆 Top Jogos
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {games.map((game) => (
                                <div key={game.app_id} className="flex items-center gap-4 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                                    <div className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                                        {game.img_url ? (
                                            <Image src={game.img_url} alt={game.name} fill className="object-cover" />
                                        ) : (
                                            <div className="w-full h-full bg-gray-800 flex items-center justify-center text-xl">🎮</div>
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="text-white font-medium truncate">{game.name}</h4>
                                        <p className="text-sm text-gray-400">{Math.round(game.playtime_hours).toLocaleString()} horas</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                )}
            </main>
        </div>
    )
}
