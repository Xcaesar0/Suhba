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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507d6] px-[16px] backdrop-blur-[7px]">
      {/* Ambient_Light_Pool */}
      <div
        className="pointer-events-none fixed top-1/2 left-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(245, 158, 11, 0.14) 0%, rgba(245, 158, 11, 0.03) 45%, transparent 72%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="figma-rim-gold relative max-h-[90dvh] w-full max-w-[358px] overflow-y-auto rounded-[26px] bg-[#0d0d12f0] px-[22px] py-[24px] text-center shadow-[0_24px_24px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(253,230,138,0.22)] backdrop-blur-[12px] md:max-w-[440px]"
      >
        {/* Header_Welcome */}
        <div className="flex flex-col items-center gap-[10px]">
          <div className="flex h-[64px] w-[64px] items-center justify-center rounded-full border border-[#f59e0b73] bg-[#f59e0b1a] text-[#FBBF24] shadow-[0_0_24px_rgba(245,158,11,0.25)]">
            <UserPlus className="h-[26px] w-[26px]" />
          </div>

          <div className="inline-flex items-center rounded-full border border-[#f59e0b61] bg-[#f59e0b24] px-[12px] py-[5px] text-[11px] font-bold leading-normal text-[#fcd34d]">
            مرحباً بك في صُحْبَة
          </div>

          <h2 className="text-[22px] font-bold leading-normal text-white">
            اختر اسمك للّعب
          </h2>

          <p className="text-[12px] font-normal leading-[20px] text-[#a1a1aa]">
            سيظهر هذا الاسم لأصدقائك داخل الغرف والطاولة. يمكنك تغييره لاحقاً من حسابك.
          </p>
        </div>

        {/* Section_NicknameInput */}
        <form onSubmit={handleSubmit} className="mt-[16px] flex flex-col gap-[16px]">
          <div className="flex flex-col gap-[7px] text-right">
            <label
              htmlFor="welcome-nickname"
              className="text-[12px] font-medium leading-normal text-[#a1a1aa]"
            >
              الاسم المستعار
            </label>

            <div className="flex h-[52px] items-center justify-between gap-[8px] rounded-[14px] border border-[#f59e0b73] bg-[#050507b8] px-[16px] focus-within:border-[#FBBF24]">
              <div className="flex flex-1 items-center gap-[8px]">
                <UserRound className="h-[16px] w-[16px] shrink-0 text-[#FBBF24]" />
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
                  className="w-full bg-transparent text-[14px] font-normal leading-normal text-white placeholder:text-[#a1a1aa] focus:outline-none"
                />
              </div>
              <span
                dir="ltr"
                className="tabular-nums shrink-0 text-[11px] font-medium leading-normal text-[#71717a]"
              >
                {nickname.length} / 16
              </span>
            </div>

            {error ? (
              <p className="text-[11px] font-medium leading-normal text-rose-400">
                {error}
              </p>
            ) : (
              <p className="text-[10px] font-normal leading-normal text-[#71717a]">
                بين 2 و 16 حرفاً بدون رموز خاصة
              </p>
            )}
          </div>

          {/* Section_Action */}
          <div className="flex flex-col items-center gap-[10px]">
            <button
              type="submit"
              disabled={submitting}
              className="btn-gold-3d flex h-[52px] w-full items-center justify-center gap-[8px] !rounded-[16px] text-[15px] font-bold leading-normal disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>ابدأ اللعب</span>
                  <ArrowLeft className="h-[16px] w-[16px]" />
                </>
              )}
            </button>

            <p className="text-center text-[10px] font-normal leading-normal text-[#71717a]">
              لا يلزم إنشاء حساب للبدء — يمكنك ربط حسابك لاحقاً
            </p>
          </div>
        </form>
      </motion.div>
    </div>
  )
}
