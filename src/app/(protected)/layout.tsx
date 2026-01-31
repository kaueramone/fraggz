import { Header, Sidebar } from '@/components/layout'

export default function ProtectedLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <div className="min-h-screen bg-pattern">
            <Header />
            <Sidebar />
            <main className="pt-14 md:pt-20 pb-16 md:pb-8 md:pl-64 px-2 md:px-4 max-w-7xl mx-auto">
                <div className="max-w-4xl mx-auto">
                    {children}
                </div>
            </main>
        </div>
    )
}
