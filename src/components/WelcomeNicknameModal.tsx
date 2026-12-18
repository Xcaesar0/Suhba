import { useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react'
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="glass-overlay w-full max-w-md rounded-3xl p-6 text-right"
      >
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#E5C158]/30 bg-[#E5C158]/10 px-3 py-1 text-xs font-semibold text-[#E5C158]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>مرحباً بك في صُحْبَة</span>
        </div>

        <h2 className="text-2xl font-bold text-white">اختر اسمك للّعب</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
          سيظهر هذا الاسم لأصدقائك داخل الغرف، ويمكنك تغييره لاحقاً من ملفك الشخصي.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="welcome-nickname" className="font-medium text-slate-300">
                الاسم المستعار
              </label>
              <span className="tabular-nums text-slate-400">
                {nickname.length} / 16
              </span>
            </div>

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
              placeholder="مثال: أبو فهد"
              className="w-full rounded-2xl border border-white/12 bg-[#08080C] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#E5C158]/60 focus:outline-none"
            />

            {error && (
              <p className="mt-2 text-xs font-medium text-rose-400">{error}</p>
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

        <p className="mt-4 text-center text-[11px] text-slate-400">
          لا يلزم إنشاء حساب للبدء — يمكنك ربط حسابك لاحقاً
        </p>
      </motion.div>
    </div>
  )
}
