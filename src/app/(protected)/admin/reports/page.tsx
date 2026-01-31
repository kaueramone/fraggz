import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Card, CardTitle, Button } from '@/components/ui'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

async function deletePost(postId: string) {
    'use server'
    const supabase = await createClient()
    await supabase.from('posts').delete().eq('id', postId)
}

async function banUser(userId: string, reason: string) {
    'use server'
    const supabase = await createClient()
    const { data: { user: currentUser } } = await supabase.auth.getUser()

    await supabase
        .from('profiles')
        .update({
            is_banned: true,
            banned_at: new Date().toISOString(),
            banned_by: currentUser?.id,
            ban_reason: reason
        })
        .eq('id', userId)
}

async function updateReportStatus(reportId: string, status: 'resolved' | 'dismissed') {
    'use server'
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    await supabase
        .from('reports')
        .update({
            status,
            resolved_by: user?.id,
            resolved_at: new Date().toISOString()
        })
        .eq('id', reportId)
}

export default async function ReportsPage() {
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

    // Fetch pending reports with joined data
    const { data: reports } = await supabase
        .from('reports')
        .select(`
            *,
            reporter:profiles!reports_reporter_id_fkey(id, nickname, avatar_url)
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })

    return (
        <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2">📋 Denúncias Pendentes</h1>
                    <p className="text-gray-400">{reports?.length || 0} denúncias aguardando revisão</p>
                </div>
                <Link href="/admin">
                    <Button variant="secondary">← Voltar ao Dashboard</Button>
                </Link>
            </div>

            {/* Reports List */}
            <div className="space-y-4">
                {reports && reports.length > 0 ? (
                    reports.map((report) => (
                        <Card key={report.id} className="p-6">
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <span className="text-2xl">🚨</span>
                                        <div>
                                            <p className="font-medium text-white">
                                                {report.target_type === 'post' && 'Post Reportado'}
                                                {report.target_type === 'user' && 'Usuário Reportado'}
                                                {report.target_type === 'comment' && 'Comentário Reportado'}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                Por: {report.reporter?.nickname || 'Usuário'} · {new Date(report.created_at).toLocaleDateString('pt-BR')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="bg-white/5 p-4 rounded-lg mb-3">
                                        <p className="text-sm text-gray-400 mb-1">Motivo:</p>
                                        <p className="text-white font-medium">{report.reason}</p>
                                        {report.description && (
                                            <>
                                                <p className="text-sm text-gray-400 mt-3 mb-1">Detalhes:</p>
                                                <p className="text-gray-300 text-sm">{report.description}</p>
                                            </>
                                        )}
                                    </div>

                                    <div className="flex gap-2 text-xs">
                                        <span className="px-2 py-1 bg-blue-600/20 text-blue-300 rounded">
                                            ID: {report.target_id.substring(0, 8)}...
                                        </span>
                                        <span className="px-2 py-1 bg-purple-600/20 text-purple-300 rounded">
                                            {report.target_type}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2 pt-4 border-t border-white/10">
                                <form action={async () => {
                                    'use server'
                                    await updateReportStatus(report.id, 'dismissed')
                                }}>
                                    <Button type="submit" variant="ghost" size="sm">
                                        Ignorar
                                    </Button>
                                </form>

                                {report.target_type === 'post' && (
                                    <form action={async () => {
                                        'use server'
                                        await deletePost(report.target_id)
                                        await updateReportStatus(report.id, 'resolved')
                                    }}>
                                        <Button type="submit" variant="danger" size="sm">
                                            Deletar Post
                                        </Button>
                                    </form>
                                )}

                                {report.target_type === 'user' && (
                                    <form action={async () => {
                                        'use server'
                                        await banUser(report.target_id, report.reason)
                                        await updateReportStatus(report.id, 'resolved')
                                    }}>
                                        <Button type="submit" variant="danger" size="sm">
                                            Banir Usuário
                                        </Button>
                                    </form>
                                )}

                                <form action={async () => {
                                    'use server'
                                    await updateReportStatus(report.id, 'resolved')
                                }}>
                                    <Button type="submit" size="sm">
                                        Marcar como Resolvido
                                    </Button>
                                </form>
                            </div>
                        </Card>
                    ))
                ) : (
                    <Card className="p-12 text-center">
                        <p className="text-4xl mb-4">✅</p>
                        <p className="text-gray-400">Nenhuma denúncia pendente no momento.</p>
                    </Card>
                )}
            </div>
        </div>
    )
}
