'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Avatar } from '@/components/ui'
import { NotificationBell } from '@/components/notifications'
import { SearchBar } from '@/components/search'
import { cn } from '@/lib/utils/helpers'
import { useEffect, useState, Suspense } from 'react'
import type { Profile } from '@/types'

const navItems = [
    { href: '/feed', label: 'Feed', icon: '📰' },
    { href: '/duo', label: 'Duo/Squad', icon: '🎮' },
    { href: '/profile', label: 'Perfil', icon: '👤' },
    { href: '/settings', label: 'Config', icon: '⚙️' },
]

export function Header() {
    const pathname = usePathname()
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
                    {/* Logo */}
                    <Link href="/feed" className="flex items-center gap-2">
                        <Image
                            src="/fraggz-logo.png"
                            alt="FRAGGZ"
                            width={100}
                            height={26}
                            className="h-6 md:h-8 w-auto"
                        />
                    </Link>

                    {/* Navigation */}
                    <nav className="hidden md:flex items-center gap-1">
                        {navItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                                    pathname === item.href
                                        ? 'bg-blue-600/20 text-blue-400'
                                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                                )}
                            >
                                <span className="mr-2">{item.icon}</span>
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {/* Search Bar - Hidden on very small screens, visible on md+ */}
                    <div className="hidden md:block w-64 mx-4">
                        <Suspense fallback={<div className="w-64 h-10 bg-gray-900/50 rounded-lg animate-pulse" />}>
                            <SearchBar />
                        </Suspense>
                    </div>

                    {/* User Menu */}
                    <div className="flex items-center gap-3 md:gap-4">
                        <NotificationBell />

                        {profile && (
                            <Link href="/profile" className="flex items-center gap-3">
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
                                    className="w-8 h-8 md:w-10 md:h-10"
                                />
                            </Link>
                        )}
                        <button
                            onClick={handleLogout}
                            className="text-gray-400 hover:text-white text-sm transition-colors"
                        >
                            Sair
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Navigation - Compact */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-black/95 backdrop-blur-xl border-t border-white/10 px-2 py-1 safe-area-inset-bottom">
                <div className="flex justify-around">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                'flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-all duration-200',
                                pathname === item.href
                                    ? 'text-blue-400'
                                    : 'text-gray-500 hover:text-white'
                            )}
                        >
                            <span className="text-lg">{item.icon}</span>
                            <span className="text-[10px]">{item.label}</span>
                        </Link>
                    ))}
                </div>
            </nav>
        </header>
    )
}
