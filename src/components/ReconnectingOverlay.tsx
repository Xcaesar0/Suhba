import { WifiOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface ReconnectingOverlayProps {
  visible: boolean
  attempt?: number
  maxAttempts?: number
}

export function ReconnectingOverlay({
  visible,
  attempt = 1,
  maxAttempts = 5,
}: ReconnectingOverlayProps) {
  const navigate = useNavigate()

  if (!visible) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507d6] px-[31px] backdrop-blur-[7px]">
      {/* Centered radial amber-crimson ambient glow (no upper spotlight cone) */}
      <div
        className="pointer-events-none fixed top-1/2 left-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(245, 158, 11, 0.16) 0%, rgba(239, 68, 68, 0.08) 45%, transparent 72%)',
        }}
      />

      {/* Modal_Reconnecting (no close button, no drag handle) */}
      <div className="figma-rim-gold relative flex w-full max-w-[328px] flex-col items-center justify-center gap-[14px] rounded-[26px] bg-[#0d0d12f0] p-[24px] text-center shadow-[0_24px_24px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(253,230,138,0.2)] backdrop-blur-[12px]">
        {/* Signal_Medallion (64px) */}
        <div className="flex h-[64px] w-[64px] items-center justify-center rounded-full border border-[#f59e0b80] bg-[#f59e0b1a] text-[#FBBF24] shadow-[0_0_24px_rgba(245,158,11,0.25)]">
          <WifiOff className="h-[26px] w-[26px]" />
        </div>

        <h2 className="text-[19px] font-bold leading-normal text-white">
          انقطع الاتصال بالخادم
        </h2>

        <p className="text-[12px] font-normal leading-[20px] text-[#a1a1aa]">
          جارٍ محاولة إعادة الاتصال بالغرفة تلقائياً… دورك ومعلوماتك محفوظة بأمان.
        </p>

        {/* Pill_ReconnectProgress */}
        <div className="tabular-nums inline-flex items-center justify-center gap-[7px] rounded-full border border-[#f59e0b66] bg-[#f59e0b1f] px-[14px] py-[6px] text-[11px] font-bold leading-normal text-[#fcd34d]">
          <span className="h-[6px] w-[6px] animate-pulse rounded-full bg-[#FBBF24]" />
          <span>
            محاولة {attempt} / {maxAttempts}
          </span>
        </div>

        {/* Btn_ReturnHome */}
        <button
          type="button"
          onClick={() => navigate('/', { replace: true })}
          className="flex h-[44px] w-full items-center justify-center rounded-[14px] border border-[#ffffff24] bg-[#0d0d128c] text-[13px] font-medium leading-normal text-[#e4e4e7] transition hover:border-white/40 hover:text-white"
        >
          العودة إلى الرئيسية
        </button>
      </div>
    </div>
  )
}
