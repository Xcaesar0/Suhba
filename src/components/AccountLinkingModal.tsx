import { useState } from 'react'
import { CheckCircle2, ChevronLeft, Loader2, Lock, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Modal } from './Modal'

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
    <Modal open={open} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#FBBF24]" />
          <h2 className="text-lg font-extrabold text-white">ربط الحساب</h2>
        </div>

        <p className="text-xs leading-relaxed text-slate-400">
          اربط حسابك لحفظ مستواك، أصدقائك، ورصيدك واللعب من أي جهاز.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleGoogleLink}
            disabled={loading || isGoogleLinked}
            className="flex w-full items-center justify-between gap-2 rounded-2xl border border-white/20 bg-[#14141C] px-3.5 py-3 text-xs font-bold text-white transition hover:border-white/40 disabled:opacity-75"
          >
            <span className="flex items-center gap-2.5 whitespace-nowrap">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-black">
                G
              </span>
              <span>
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
              <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            disabled
            className="flex w-full cursor-not-allowed items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0B0B10] px-3.5 py-3 text-xs font-semibold text-slate-400 opacity-[0.58]"
          >
            <span className="flex items-center gap-2.5 whitespace-nowrap">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1877F2]/30 text-xs font-extrabold text-blue-300">
                f
              </span>
              <span>المتابعة باستخدام Facebook</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#FCD34D]">
              <Lock className="h-2.5 w-2.5" />
              <span>قريباً</span>
            </span>
          </button>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <div className="border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-full border border-white/15 bg-[#08080C] py-3 text-xs font-bold text-slate-200 transition hover:border-white/30"
          >
            المتابعة كضيف حالياً
          </button>
          <p className="mt-2.5 text-center text-[10px] text-slate-500">
            لن ننشر أي شيء على حسابك • بياناتك محفوظة بأمان
          </p>
        </div>
      </div>
    </Modal>
  )
}
