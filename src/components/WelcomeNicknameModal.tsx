import { useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Loader2, UserPlus, UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function WelcomeNicknameModal() {
  const { needsOnboarding, completeGuestOnboarding } = useAuth()
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!needsOnboarding) return null

  const trimmedLength = nickname.trim().length

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (trimmedLength < 2 || trimmedLength > 16) {
      setError('يجب أن يكون الاسم بين 2 و 16 حرفاً.')
      return
    }

    setSubmitting(true)
    setError(null)
    const res = await completeGuestOnboarding(nickname)
    if (!res.ok) {
      setError(res.error ?? 'حدث خطأ غير متوقع، حاول مرة أخرى.')
    }
    setSubmitting(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-[4px]">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="glass-overlay w-full max-w-[390px] rounded-[28px] border border-[#F3DA99]/30 p-6 text-center"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#F59E0B]/45 bg-[#F59E0B]/10 text-[#FBBF24] shadow-[0_0_24px_rgba(245,158,11,0.25)]">
          <UserPlus className="h-6 w-6" />
        </div>

        <div className="mt-4 inline-flex items-center rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-1 text-[11px] font-bold text-[#FCD34D]">
          مرحباً بك في صُحْبَة
        </div>

        <h2 className="mt-3 text-2xl font-extrabold text-white">اختر اسمك للّعب</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
          سيظهر هذا الاسم لأصدقائك داخل الغرف والطاولة. يمكنك تغييره لاحقاً من حسابك.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3 text-right">
          <div>
            <label
              htmlFor="welcome-nickname"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              الاسم المستعار
            </label>

            <div className="flex items-center gap-2.5 rounded-2xl border border-[#F59E0B]/45 bg-[#08080C] px-3.5 py-3 focus-within:border-[#FBBF24]">
              <UserRound className="h-4 w-4 shrink-0 text-[#FBBF24]" />
              <input
                id="welcome-nickname"
                type="text"
                maxLength={16}
                autoFocus
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value)
                  if (error) setError(null)
                }}
                placeholder="اكتب اسمك هنا..."
                className="w-full bg-transparent text-sm text-white placeholder:text-[#71717A] focus:outline-none"
              />
              <span dir="ltr" className="tabular-nums shrink-0 text-xs text-slate-400">
                {nickname.length} / 16
              </span>
            </div>

            {error ? (
              <p className="mt-1.5 text-xs font-medium text-rose-400">{error}</p>
            ) : (
              <p className="mt-1.5 text-[11px] text-slate-500">
                بين 2 و 16 حرفاً بدون رموز خاصة
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-gold-3d flex w-full items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>ابدأ اللعب</span>
                <ArrowLeft className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-4 text-center text-[11px] text-slate-500">
          لا يلزم إنشاء حساب للبدء – يمكنك ربط حسابك لاحقاً
        </p>
      </motion.div>
    </div>
  )
}
