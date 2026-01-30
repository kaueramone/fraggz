'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils/helpers'

interface AvatarUploadProps {
    currentAvatar?: string | null
    userId: string
    onUpload?: (url: string) => void
}

export function AvatarUpload({ currentAvatar, userId, onUpload }: AvatarUploadProps) {
    const supabase = createClient()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isUploading, setIsUploading] = useState(false)
    const [preview, setPreview] = useState<string | null>(currentAvatar || null)

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        // Validate file type
        if (!file.type.startsWith('image/')) {
            alert('Por favor, selecione uma imagem.')
            return
        }

        // Validate file size (max 2MB)
        if (file.size > 2 * 1024 * 1024) {
            alert('A imagem deve ter no máximo 2MB.')
            return
        }

        setIsUploading(true)

        try {
            // Create preview
            const objectUrl = URL.createObjectURL(file)
            setPreview(objectUrl)

            // Upload to Supabase Storage
            const fileExt = file.name.split('.').pop()
            const fileName = `${userId}/avatar.${fileExt}`

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(fileName, file, { upsert: true })

            if (uploadError) throw uploadError

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(fileName)

            // Update profile
            const { error: updateError } = await supabase
                .from('profiles')
                .update({ avatar_url: publicUrl })
                .eq('id', userId)

            if (updateError) throw updateError

            onUpload?.(publicUrl)
        } catch (error) {
            console.error('Error uploading avatar:', error)
            alert('Erro ao fazer upload da imagem.')
            setPreview(currentAvatar || null)
        } finally {
            setIsUploading(false)
        }
    }

    return (
        <div className="flex flex-col items-center gap-4">
            <div
                className={cn(
                    'relative w-32 h-32 rounded-full overflow-hidden ring-4 ring-gray-700 cursor-pointer hover:ring-purple-500 transition-all',
                    isUploading && 'opacity-50'
                )}
                onClick={() => fileInputRef.current?.click()}
            >
                {preview ? (
                    <Image src={preview} alt="Avatar" fill className="object-cover" />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-4xl text-white">
                        👤
                    </div>
                )}

                {isUploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
                    </div>
                )}
            </div>

            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
            />

            <Button
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
            >
                {isUploading ? 'Enviando...' : 'Trocar Avatar'}
            </Button>
        </div>
    )
}
