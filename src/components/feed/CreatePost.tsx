'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button, Textarea, Card } from '@/components/ui'
import { extractLinkType } from '@/lib/utils/helpers'
import { checkAndUnlockAchievement } from '@/lib/achievements'

interface CreatePostProps {
    onPostCreated?: () => void
}

export function CreatePost({ onPostCreated }: CreatePostProps) {
    const supabase = createClient()
    const [content, setContent] = useState('')
    const [linkUrl, setLinkUrl] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [showLinkInput, setShowLinkInput] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!content.trim()) return

        setIsLoading(true)

        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const linkType = extractLinkType(linkUrl)

            const { error } = await supabase.from('posts').insert({
                user_id: user.id,
                content: content.trim(),
                link_url: linkUrl || null,
                link_type: linkType,
            })

            if (!error) {
                // Check achievement async (don't block UI)
                checkAndUnlockAchievement(supabase, user.id, 'first_post')

                setContent('')
                setLinkUrl('')
                setShowLinkInput(false)
                onPostCreated?.()
            }
        } catch (error) {
            console.error('Error creating post:', error)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Card className="mb-6">
            <form onSubmit={handleSubmit}>
                <Textarea
                    placeholder="O que está jogando hoje?"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={3}
                    className="mb-3"
                />

                {showLinkInput && (
                    <div className="mb-3">
                        <input
                            type="url"
                            placeholder="Cole o link do YouTube ou Twitch"
                            value={linkUrl}
                            onChange={(e) => setLinkUrl(e.target.value)}
                            className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                    </div>
                )}

                <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setShowLinkInput(!showLinkInput)}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                        >
                            🔗 Link
                        </button>
                    </div>

                    <Button
                        type="submit"
                        size="sm"
                        isLoading={isLoading}
                        disabled={!content.trim()}
                    >
                        Publicar
                    </Button>
                </div>
            </form>
        </Card>
    )
}
