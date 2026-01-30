import Link from 'next/link'
import Image from 'next/image'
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
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 text-center max-w-2xl mx-auto">
        {/* Logo with floating animation */}
        <div className="mb-6 animate-float">
          <Image
            src="/fraggz-logo.png"
            alt="FRAGGZ"
            width={320}
            height={85}
            className="mx-auto"
            priority
          />
        </div>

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
              className="bg-[#121212] backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:border-blue-500/50 transition-all duration-300"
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
            className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 transition-all duration-300 hover:scale-105"
          >
            Criar Conta
          </Link>
          <Link
            href="/login"
            className="px-8 py-4 bg-white/10 hover:bg-white/15 text-white font-semibold rounded-xl border border-white/10 transition-all duration-300"
          >
            Entrar
          </Link>
        </div>
      </div>
    </main>
  )
}
