import { ReactNode } from 'react'
import { cn } from '@/lib/utils/helpers'

interface CardProps {
    children: ReactNode
    className?: string
    hover?: boolean
}

export function Card({ children, className, hover = false }: CardProps) {
    return (
        <div
            className={cn(
                'bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-4',
                hover && 'transition-all duration-200 hover:border-gray-600 hover:bg-gray-800/70',
                className
            )}
        >
            {children}
        </div>
    )
}

interface CardHeaderProps {
    children: ReactNode
    className?: string
}

export function CardHeader({ children, className }: CardHeaderProps) {
    return (
        <div className={cn('border-b border-gray-700/50 pb-3 mb-3', className)}>
            {children}
        </div>
    )
}

interface CardTitleProps {
    children: ReactNode
    className?: string
}

export function CardTitle({ children, className }: CardTitleProps) {
    return (
        <h3 className={cn('text-lg font-semibold text-white', className)}>
            {children}
        </h3>
    )
}
