import { useState } from 'react'
import { CheckCircle2, Loader2, Lock } from 'lucide-react'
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
    <Modal open={open} onClose={onClose} title="ربط الحساب">
      <p className="mb-4 text-xs leading-relaxed text-slate-400">
        احفظ تقدمك ومستواك وأصدقاءك عبر ربط حسابك بمنصة خارجية.
      </p>

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleGoogleLink}
          disabled={loading || isGoogleLinked}
          className="glass-card flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-sm font-semibold text-white transition hover:border-[#E5C158]/40 disabled:opacity-75"
        >
          <span className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-bold text-black">
              G
            </span>
            <span>{isGoogleLinked ? 'مرتبط بحساب Google' : 'الربط عبر Google'}</span>
          </span>

          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#E5C158]" />
          ) : isGoogleLinked ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <span className="text-xs text-[#E5C158]">ربط</span>
          )}
        </button>

        <button
          type="button"
          disabled
          className="glass-card flex w-full cursor-not-allowed items-center justify-between rounded-2xl px-4 py-3.5 text-sm font-semibold text-slate-300 opacity-[0.58]"
        >
          <span className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1877F2]/30 text-xs font-bold text-blue-300">
              f
            </span>
            <span>الربط عبر Facebook</span>
          </span>

          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-300">
            <Lock className="h-3 w-3" />
            <span>قريباً</span>
          </span>
        </button>

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-1 w-full rounded-2xl border border-white/10 py-3 text-xs font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
        >
          المتابعة كضيف حالياً
        </button>
      </div>
    </Modal>
  )
}
