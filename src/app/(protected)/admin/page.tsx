import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Card, CardTitle } from '@/components/ui'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    // Check if user is admin or mod
    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

    if (!profile || (profile.role !== 'admin' && profile.role !== 'mod')) {
        redirect('/feed')
    }

    // Fetch stats
    const { count: pendingReports } = await supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending')

    const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })

    const { count: bannedUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('is_banned', true)

    return (
        <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white mb-2">🛡️ Painel de Administração</h1>
                <p className="text-gray-400">Bem-vindo, {profile.role === 'admin' ? 'Administrador' : 'Moderador'}</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <Card className="p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-400">Denúncias Pendentes</p>
                            <p className="text-3xl font-bold text-yellow-400">{pendingReports || 0}</p>
                        </div>
                        <div className="text-4xl">🚨</div>
                    </div>
                </Card>

                <Card className="p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-400">Total de Usuários</p>
                            <p className="text-3xl font-bold text-blue-400">{totalUsers || 0}</p>
                        </div>
                        <div className="text-4xl">👥</div>
                    </div>
                </Card>

                <Card className="p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-400">Usuários Banidos</p>
                            <p className="text-3xl font-bold text-red-400">{bannedUsers || 0}</p>
                        </div>
                        <div className="text-4xl">🔨</div>
                    </div>
                </Card>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link href="/admin/reports">
                    <Card className="p-6 hover:bg-white/5 transition-colors cursor-pointer">
                        <CardTitle className="mb-2">📋 Gerenciar Denúncias</CardTitle>
                        <p className="text-sm text-gray-400">
                            Revisar e moderar denúncias de usuários
                        </p>
                    </Card>
                </Link>

                <Card className="p-6 opacity-50 grayscale">
                    <CardTitle className="mb-2">👥 Gerenciar Usuários (Em Breve)</CardTitle>
                    <p className="text-sm text-gray-400">
                        Visualizar, banir ou promover usuários
                    </p>
                </Card>
            </div>
        </div>
    )
}
