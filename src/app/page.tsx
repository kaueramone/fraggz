import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/feed')
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 bg-pattern">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-600/20 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 text-center max-w-2xl mx-auto">
        {/* Logo */}
        <h1 className="text-6xl md:text-8xl font-black gradient-text mb-4 animate-float">
          FRAGGZ
        </h1>

        <p className="text-xl md:text-2xl text-gray-300 mb-2">
          O Ecossistema Social do Gamer
        </p>

        <p className="text-gray-500 mb-12 max-w-lg mx-auto">
          Unifique sua presença, encontre seu duo/squad, compartilhe conquistas e construa sua reputação gamer.
        </p>

        {/* Features */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {[
            { icon: '🎮', label: 'Steam Connect' },
            { icon: '👥', label: 'Duo/Squad' },
            { icon: '🏆', label: 'Gamificação' },
            { icon: '⭐', label: 'Reputação' },
          ].map((feature) => (
            <div
              key={feature.label}
              className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-4 hover:border-purple-500/50 transition-all duration-300"
            >
              <span className="text-3xl mb-2 block">{feature.icon}</span>
              <span className="text-sm text-gray-400">{feature.label}</span>
            </div>
          ))}
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/register"
            className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold rounded-xl shadow-lg shadow-purple-500/25 transition-all duration-300 hover:scale-105"
          >
            Criar Conta
          </Link>
          <Link
            href="/login"
            className="px-8 py-4 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-xl border border-gray-700 transition-all duration-300"
          >
            Entrar
          </Link>
        </div>
      </div>
    </main>
  )
}
