'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils/helpers'

const navItems = [
    { href: '/feed', label: 'Feed', icon: '📰' },
    { href: '/duo', label: 'Duo/Squad', icon: '🎮' },
    { href: '/achievements', label: 'Conquistas', icon: '🏆' },
    { href: '/profile', label: 'Perfil', icon: '👤' },
    { href: '/settings', label: 'Config', icon: '⚙️' },
]

export function Sidebar() {
    const pathname = usePathname()

    return (
        <>
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex flex-col fixed left-0 top-16 bottom-0 w-64 bg-black/95 backdrop-blur-xl border-r border-white/10 p-4 z-40">
                <nav className="space-y-2">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer',
                                pathname === item.href
                                    ? 'bg-blue-600/20 text-blue-400 border border-blue-600/20'
                                    : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                            )}
                        >
                            <span className="text-xl">{item.icon}</span>
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className="mt-auto p-4 border-t border-white/10">
                    <div className="text-xs text-center text-gray-600">
                        FRAGGZ &copy; 2026
                    </div>
                </div>
            </aside>

            {/* Mobile Bottom Nav */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-black/95 backdrop-blur-xl border-t border-white/10 px-2 py-1 safe-area-inset-bottom z-50">
                <div className="flex justify-around">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                'flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-all duration-200 cursor-pointer',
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
        </>
    )
}
