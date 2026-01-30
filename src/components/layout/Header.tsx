'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Avatar } from '@/components/ui'
import { cn } from '@/lib/utils/helpers'
import { useEffect, useState } from 'react'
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
        <header className="fixed top-0 left-0 right-0 z-50 bg-gray-900/80 backdrop-blur-xl border-b border-gray-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link href="/feed" className="flex items-center gap-2">
                        <span className="text-2xl font-bold gradient-text">FRAGGZ</span>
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
                                        ? 'bg-purple-600/20 text-purple-400'
                                        : 'text-gray-400 hover:text-white hover:bg-gray-800'
                                )}
                            >
                                <span className="mr-2">{item.icon}</span>
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {/* User Menu */}
                    <div className="flex items-center gap-4">
                        {profile && (
                            <div className="flex items-center gap-3">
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
                                    size="md"
                                />
                            </div>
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

            {/* Mobile Navigation */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur-xl border-t border-gray-800 px-4 py-2">
                <div className="flex justify-around">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                'flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all duration-200',
                                pathname === item.href
                                    ? 'text-purple-400'
                                    : 'text-gray-500 hover:text-white'
                            )}
                        >
                            <span className="text-xl">{item.icon}</span>
                            <span className="text-xs">{item.label}</span>
                        </Link>
                    ))}
                </div>
            </nav>
        </header>
    )
}
