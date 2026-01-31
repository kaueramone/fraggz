'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Input } from '@/components/ui'

export function SearchBar() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [query, setQuery] = useState('')

    // Initialize with URL query if present
    useEffect(() => {
        const q = searchParams.get('q')
        if (q) setQuery(q)
    }, [searchParams])

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault()
        if (!query.trim()) return

        const encodedQuery = encodeURIComponent(query.trim())
        router.push(`/search?q=${encodedQuery}`)
    }

    return (
        <form onSubmit={handleSearch} className="relative w-full max-w-md">
            <div className="relative">
                <Input
                    type="text"
                    placeholder="Buscar usuários, posts, tags..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full pl-10 bg-gray-900/50 border-gray-700 text-sm focus:bg-gray-900 transition-colors"
                />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                    🔍
                </div>
            </div>
        </form>
    )
}
