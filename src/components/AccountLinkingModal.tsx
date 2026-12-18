import { useState } from 'react'
import { CheckCircle2, ChevronLeft, Loader2, Lock, ShieldCheck, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

interface AccountLinkingModalProps {
  open: boolean
  onClose: () => void
}

export function AccountLinkingModal({ open, onClose }: AccountLinkingModalProps) {
  const { isGoogleLinked, linkGoogleAccount } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleGoogleLink = async () => {
    setLoading(true)
    setError(null)
    const res = await linkGoogleAccount()
    setLoading(false)
    if (!res.ok) {
      setError(res.error ?? 'تعذر ربط حساب Google.')
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507d6] px-[16px] backdrop-blur-[7px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="ربط الحساب"
            className="figma-rim-gold relative flex max-h-[90dvh] w-full max-w-[358px] flex-col gap-[16px] overflow-y-auto rounded-[26px] bg-[#0d0d12f0] p-[22px] text-right shadow-[0_24px_24px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(253,230,138,0.22)] backdrop-blur-[12px] md:max-w-[440px]"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal_Header */}
            <div className="flex w-full items-center justify-between">
              <div className="flex items-center gap-[8px]">
                <ShieldCheck className="h-[22px] w-[22px] text-[#FBBF24]" />
                <h2 className="text-[20px] font-bold leading-normal text-white">
                  ربط الحساب
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[#ffffff24] bg-[#ffffff0d] text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-[15px] w-[15px]" />
              </button>
            </div>

            <p className="text-[12px] font-normal leading-[20px] text-[#a1a1aa]">
              اربط حسابك لحفظ مستواك، أصدقائك، ورصيدك واللعب من أي جهاز.
            </p>

            {/* Providers_Stack */}
            <div className="flex flex-col gap-[12px]">
              <button
                type="button"
                onClick={handleGoogleLink}
                disabled={loading || isGoogleLinked}
                className="figma-rim-gold flex h-[56px] w-full items-center justify-between rounded-[16px] bg-[#ffffff14] px-[16px] shadow-[0_0_7px_rgba(255,255,255,0.08),inset_0_1px_1px_rgba(255,255,255,0.18)] transition hover:brightness-110 disabled:opacity-75"
              >
                <span className="flex items-center gap-[10px] whitespace-nowrap">
                  <span className="inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full bg-white text-[15px] font-bold text-[#4285f4]">
                    G
                  </span>
                  <span className="text-[14px] font-bold leading-normal text-white">
                    {isGoogleLinked
                      ? 'مرتبط بحساب Google'
                      : 'المتابعة باستخدام Google'}
                  </span>
                </span>

                {loading ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#FBBF24]" />
                ) : isGoogleLinked ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <ChevronLeft className="h-[16px] w-[16px] shrink-0 text-[#a1a1aa]" />
                )}
              </button>

              <button
                type="button"
                disabled
                className="flex h-[56px] w-full cursor-not-allowed items-center justify-between rounded-[16px] border border-[#ffffff1a] bg-[#ffffff08] pr-[16px] pl-[14px] opacity-58"
              >
                <span className="flex items-center gap-[8px] whitespace-nowrap">
                  <span className="inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full bg-[#1877f2bf] text-[16px] font-bold text-white">
                    f
                  </span>
                  <span className="text-[13px] font-medium leading-normal text-[#a1a1aa]">
                    المتابعة باستخدام Facebook
                  </span>
                </span>

                <span className="inline-flex shrink-0 items-center gap-[5px] rounded-full border border-[#f59e0b73] bg-[#0a0a0ee6] px-[10px] py-[4px] text-[10px] font-bold leading-normal text-[#fcd34d]">
                  <Lock className="h-[10px] w-[10px]" />
                  <span>قريباً</span>
                </span>
              </button>
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}

            <div className="h-px w-full bg-[#ffffff14]" />

            <button
              type="button"
              onClick={onClose}
              className="flex h-[46px] w-full items-center justify-center rounded-[14px] border border-[#ffffff24] bg-[#0d0d1273] text-[13px] font-medium leading-normal text-[#a1a1aa] transition hover:border-white/35 hover:text-white"
            >
              المتابعة كضيف حالياً
            </button>

            <p className="text-center text-[10px] font-normal leading-normal text-[#71717a]">
              لن ننشر أي شيء على حسابك • بياناتك محفوظة بأمان
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
