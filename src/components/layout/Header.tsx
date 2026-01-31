'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Avatar } from '@/components/ui'
import { NotificationBell } from '@/components/notifications'
import { SearchBar } from '@/components/search'
import { cn } from '@/lib/utils/helpers'
import { useEffect, useState, Suspense } from 'react'
import type { Profile } from '@/types'

export function Header() {
    const router = useRouter()
    const supabase = createClient()
    const [profile, setProfile] = useState<Profile | null>(null)

    useEffect(() => {
        async function getProfile() {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', user.id)
                    .single()
                setProfile(data)
            }
        }
        getProfile()
    }, [supabase])

    const handleLogout = async () => {
        await supabase.auth.signOut()
        router.push('/login')
        router.refresh()
    }

    return (
        <header className="fixed top-0 left-0 right-0 z-50 bg-black/90 backdrop-blur-xl border-b border-white/10">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-12 md:h-16">
                    {/* Logo - Hide on mobile if simpler, or keep. Let's keep for now */}
                    <Link href="/feed" className="flex items-center gap-2">
                        <Image
                            src="/fraggz-logo.png"
                            alt="FRAGGZ"
                            width={100}
                            height={26}
                            className="h-6 md:h-8 w-auto"
                        />
                    </Link>

                    {/* Search Bar - Hidden on very small screens, visible on md+ */}
                    <div className="hidden md:block flex-1 max-w-xl mx-4">
                        <Suspense fallback={<div className="w-full h-10 bg-gray-900/50 rounded-lg animate-pulse" />}>
                            <SearchBar />
                        </Suspense>
                    </div>

                    {/* User Menu */}
                    <div className="flex items-center gap-3 md:gap-4">
                        <NotificationBell />

                        {profile && (
                            <Link href="/profile" className="flex items-center gap-3 cursor-pointer">
                                <div className="hidden sm:block text-right">
                                    <p className="text-sm font-medium text-white">
                                        {profile.nickname || 'Gamer'}
                                    </p>
                                    <p className="text-xs text-gray-400">
                                        Nível {profile.level}
                                    </p>
                                </div>
                                <Avatar
                                    src={profile.avatar_url}
                                    alt={profile.nickname || 'User'}
                                    size="sm"
                                    className="w-8 h-8 md:w-10 md:h-10 cursor-pointer"
                                />
                            </Link>
                        )}
                        <button
                            onClick={handleLogout}
                            className="text-gray-400 hover:text-white text-sm transition-colors cursor-pointer"
                        >
                            Sair
                        </button>
                    </div>
                </div>
            </div>
        </header>
    )
}

