import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ChevronLeft,
  Crown,
  DoorOpen,
  Flame,
  Loader2,
  Lock,
  PlusCircle,
  Sparkles,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { CashPill } from '../components/CashPill'
import { GlassCard } from '../components/GlassCard'
import { JoinRoomModal } from '../components/JoinRoomModal'
import { useAuth } from '../context/AuthContext'
import { SUHBA_GAMES } from '../lib/gamesCatalog'
import { createRoom } from '../lib/roomActions'

export function HomePage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [selectedGame, setSelectedGame] = useState<'hitler' | 'coup'>('hitler')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [joinOpen, setJoinOpen] = useState(false)

  const handleCreateRoom = async () => {
    if (!user) return
    setCreating(true)
    setCreateError(null)
    const res = await createRoom(user.id, selectedGame)
    setCreating(false)
    if (!res.ok) {
      setCreateError(res.error)
      return
    }
    navigate(`/lobby/${res.code}`)
  }

  return (
    <div className="relative min-h-dvh pb-28">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 ambient-gold" />

      <main className="relative mx-auto flex max-w-md flex-col gap-5 px-4 pt-6">
        {/* Top Header */}
        <motion.header
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <Avatar avatarId={profile?.avatar_id} size="md" online={Boolean(user)} />
            <div>
              <p className="text-sm font-bold text-white">
                أهلاً بك، {profile?.nickname ?? 'ضيف'}
              </p>
              <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-[#E5C158]/25 bg-[#E5C158]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#E5C158]">
                <Sparkles className="h-3 w-3" />
                <span className="tabular-nums">المستوى {profile?.level ?? 1}</span>
              </div>
            </div>
          </div>

          <CashPill />
        </motion.header>

        {/* Create Room Prominent CTA */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.04 }}
        >
          <GlassCard accent="gold" className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-lg font-bold text-white">إنشاء غرفة جديدة</h1>
                <p className="mt-0.5 text-xs text-slate-400">
                  اختر اللعبة وشارك الرمز مع أصدقائك لبدء الجلسة فوراً.
                </p>
              </div>
              <PlusCircle className="h-6 w-6 shrink-0 text-[#E5C158]" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedGame('hitler')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                  selectedGame === 'hitler'
                    ? 'border-rose-400/50 bg-rose-500/15 text-white'
                    : 'border-white/10 bg-[#08080C]/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Flame className="h-4 w-4 text-rose-400" />
                <span>هتلر السري</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedGame('coup')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                  selectedGame === 'coup'
                    ? 'border-[#E5C158]/50 bg-[#E5C158]/15 text-white'
                    : 'border-white/10 bg-[#08080C]/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Crown className="h-4 w-4 text-[#E5C158]" />
                <span>انقلاب</span>
              </button>
            </div>

            {createError && (
              <p className="text-xs text-rose-400">{createError}</p>
            )}

            <button
              type="button"
              disabled={creating || !user}
              onClick={handleCreateRoom}
              className="btn-gold-3d flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-50"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>إنشاء غرفة الآن</span>
              )}
            </button>
          </GlassCard>
        </motion.section>

        {/* Quick Join Room */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.08 }}
        >
          <button
            type="button"
            onClick={() => setJoinOpen(true)}
            className="glass-card flex w-full items-center justify-between rounded-2xl p-4 text-right transition hover:border-white/20"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                <DoorOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">الانضمام برمز غرفة</p>
                <p className="text-xs text-slate-400">
                  لديك رمز مكوّن من 6 أحرف؟ أدخله للدخول مباشرة.
                </p>
              </div>
            </div>
            <ChevronLeft className="h-5 w-5 text-slate-400" />
          </button>
        </motion.section>

        {/* Games Horizontal Strip */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">الألعاب</h2>
            <Link
              to="/games"
              className="text-xs font-semibold text-[#E5C158] hover:underline"
            >
              عرض الكل
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SUHBA_GAMES.map((game) => (
              <div
                key={game.id}
                className={`glass-card relative flex w-40 shrink-0 flex-col justify-between rounded-2xl p-3.5 ${
                  game.active
                    ? game.accent === 'crimson'
                      ? 'ambient-crimson'
                      : 'ambient-gold'
                    : 'opacity-55'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  {game.active ? (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      متاحة
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                      <Lock className="h-2.5 w-2.5" />
                      <span>قريباً</span>
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <p className="text-sm font-bold text-white">{game.titleAr}</p>
                  <p className="tabular-nums mt-0.5 text-[11px] text-slate-400">
                    {game.playersLabel}
                  </p>
                </div>

                {game.active ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGame(game.id === 'coup' ? 'coup' : 'hitler')
                      handleCreateRoom()
                    }}
                    className="mt-3 w-full rounded-xl border border-[#E5C158]/30 bg-[#E5C158]/10 py-1.5 text-xs font-semibold text-[#E5C158] transition hover:bg-[#E5C158]/20"
                  >
                    العب
                  </button>
                ) : (
                  <div className="mt-3 w-full rounded-xl border border-white/5 bg-white/5 py-1.5 text-center text-[11px] text-slate-400">
                    قريباً
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>

      <JoinRoomModal open={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  )
}
