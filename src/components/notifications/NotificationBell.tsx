'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import Image from 'next/image'
import { Notification, NotificationType } from '@/types'
import { useRouter } from 'next/navigation'

export function NotificationBell() {
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [isOpen, setIsOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const supabase = createClient()
    const router = useRouter()

    const fetchNotifications = async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data } = await supabase
            .from('notifications')
            .select('*, actor:actor_id(nickname, avatar_url)')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(10)

        if (data) {
            // @ts-ignore - Supabase type join manual handling
            setNotifications(data as Notification[])
            setUnreadCount(data.filter((n: any) => !n.is_read).length)
        }
    }

    useEffect(() => {
        fetchNotifications()

        // Realtime subscription (Optional for MVP+ but good to have)
        const channel = supabase
            .channel('notifications')
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'notifications'
            }, (payload) => {
                // Fetch again to get full joined data
                fetchNotifications()
            })
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [])

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [])

    const handleMarkAsRead = async (notificationId: string) => {
        await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('id', notificationId)

        setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n))
        setUnreadCount(prev => Math.max(0, prev - 1))
    }

    const getIcon = (type: NotificationType) => {
        switch (type) {
            case 'follow': return '👥'
            case 'comment': return '💬'
            case 'recommendation': return '⭐'
            case 'achievement': return '🏆'
            case 'duo_reply': return '🎮'
            default: return '🔔'
        }
    }

    const getLink = (notification: Notification) => {
        if (notification.type === 'follow') return `/u/${notification.actor?.nickname}` // Using nickname safely effectively
        // Add other links logic
        return '/feed'
    }

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 text-gray-400 hover:text-white transition-colors"
            >
                <span className="text-xl">🔔</span>
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center text-white border border-black">
                        {unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-xl overflow-hidden z-50">
                    <div className="p-3 border-b border-white/5 flex justify-between items-center">
                        <h3 className="text-sm font-semibold text-white">Notificações</h3>
                        {unreadCount > 0 && (
                            <button
                                onClick={async () => {
                                    const { data: { user } } = await supabase.auth.getUser()
                                    if (user) await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id)
                                    fetchNotifications()
                                }}
                                className="text-xs text-blue-400 hover:text-blue-300"
                            >
                                Marcar todas como lidas
                            </button>
                        )}
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="p-8 text-center text-gray-500 text-sm">
                                Nenhuma notificação recente
                            </div>
                        ) : (
                            notifications.map((notification) => (
                                <div
                                    key={notification.id}
                                    className={`p-3 border-b border-white/5 hover:bg-white/5 transition-colors ${!notification.is_read ? 'bg-blue-500/5' : ''}`}
                                    onClick={() => !notification.is_read && handleMarkAsRead(notification.id)}
                                >
                                    <div className="flex gap-3">
                                        <div className="relative w-8 h-8 rounded-full bg-gray-700 overflow-hidden flex-shrink-0">
                                            {notification.actor?.avatar_url ? (
                                                <Image
                                                    src={notification.actor.avatar_url}
                                                    alt=""
                                                    fill
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-xs">👤</div>
                                            )}
                                            <div className="absolute bottom-0 right-0 text-[10px] leading-none">
                                                {getIcon(notification.type)}
                                            </div>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-gray-300">
                                                <span className="font-semibold text-white">{notification.actor?.nickname}</span> {notification.message}
                                            </p>
                                            <p className="text-xs text-gray-500 mt-1">
                                                {new Date(notification.created_at).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
