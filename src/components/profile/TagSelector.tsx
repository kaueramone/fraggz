'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui'
import { Tag } from '@/types'

interface TagSelectorProps {
    userId: string
    onUpdate?: () => void
}

export function TagSelector({ userId, onUpdate }: TagSelectorProps) {
    const [availableTags, setAvailableTags] = useState<Tag[]>([])
    const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const supabase = createClient()

    useEffect(() => {
        async function fetchData() {
            // Fetch all tags
            const { data: tags } = await supabase
                .from('tags')
                .select('*')
                .order('category', { ascending: true })

            if (tags) setAvailableTags(tags)

            // Fetch user tags
            const { data: userTags } = await supabase
                .from('user_tags')
                .select('tag_id')
                .eq('user_id', userId)

            if (userTags) {
                setSelectedTagIds(userTags.map(ut => ut.tag_id))
            }

            setIsLoading(false)
        }
        fetchData()
    }, [userId, supabase])

    const toggleTag = async (tagId: string) => {
        // Optimistic update
        const isSelected = selectedTagIds.includes(tagId)
        let newSelection = [...selectedTagIds]

        if (isSelected) {
            newSelection = newSelection.filter(id => id !== tagId)
        } else {
            if (newSelection.length >= 5) return // Limit 5 tags
            newSelection.push(tagId)
        }

        setSelectedTagIds(newSelection)
        setIsSaving(true)

        try {
            if (isSelected) {
                // Remove
                await supabase
                    .from('user_tags')
                    .delete()
                    .eq('user_id', userId)
                    .eq('tag_id', tagId)
            } else {
                // Add
                await supabase
                    .from('user_tags')
                    .insert({ user_id: userId, tag_id: tagId })
            }
            onUpdate?.()
        } catch (error) {
            console.error('Error toggling tag:', error)
            // Revert on error
            setSelectedTagIds(selectedTagIds)
        } finally {
            setIsSaving(false)
        }
    }

    if (isLoading) return <div className="text-sm text-gray-500">Carregando tags...</div>

    // Group tags by category
    const groupedTags = availableTags.reduce((acc, tag) => {
        if (!acc[tag.category]) acc[tag.category] = []
        acc[tag.category].push(tag)
        return acc
    }, {} as Record<string, Tag[]>)

    const categories = {
        'genre': 'Gêneros Favoritos',
        'role': 'Função',
        'style': 'Estilo de Jogo'
    }

    return (
        <div className="space-y-4">
            {Object.entries(groupedTags).map(([category, tags]) => (
                <div key={category}>
                    <h4 className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                        {categories[category as keyof typeof categories] || category}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                        {tags.map(tag => {
                            const isSelected = selectedTagIds.includes(tag.id)
                            return (
                                <button
                                    key={tag.id}
                                    onClick={() => toggleTag(tag.id)}
                                    className={`
                                        flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer
                                        ${isSelected
                                            ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25 border border-purple-500'
                                            : 'bg-white/5 text-gray-400 border border-white/5 hover:bg-white/10 hover:border-white/20'
                                        }
                                    `}
                                >
                                    <span>{tag.icon}</span>
                                    <span>{tag.name}</span>
                                </button>
                            )
                        })}
                    </div>
                </div>
            ))}
            <p className="text-xs text-gray-500 pt-2">
                Selecione até 5 tags para destacar no seu perfil.
            </p>
        </div>
    )
}
