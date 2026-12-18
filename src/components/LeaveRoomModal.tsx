import { useState } from 'react'
import { Loader2, LogOut } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

interface LeaveRoomModalProps {
  open: boolean
  isHost: boolean
  onStay: () => void
  onConfirmLeave: () => Promise<void>
}

export function LeaveRoomModal({
  open,
  isHost,
  onStay,
  onConfirmLeave,
}: LeaveRoomModalProps) {
  const [leaving, setLeaving] = useState(false)

  const handleConfirm = async () => {
    setLeaving(true)
    await onConfirmLeave()
    setLeaving(false)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507d6] px-[24px] backdrop-blur-[7px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onStay}
        >
          {/* Ambient_Light_Pool */}
          <div
            className="pointer-events-none fixed top-1/2 left-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(220, 38, 38, 0.16) 0%, rgba(220, 38, 38, 0.03) 45%, transparent 72%)',
            }}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="تأكيد مغادرة الغرفة"
            className="relative flex w-full max-w-[342px] flex-col items-center justify-center gap-[16px] rounded-[26px] border border-[#fca5a573] bg-[#0d0d12f0] px-[22px] py-[24px] text-center shadow-[0_24px_24px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(252,165,165,0.18)] backdrop-blur-[12px]"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Warning_Medallion (64px) */}
            <div className="flex h-[64px] w-[64px] items-center justify-center rounded-full border border-[#ef444480] bg-[#dc26261f] text-[#fca5a5] shadow-[0_0_24px_rgba(220,38,38,0.25)]">
              <LogOut className="h-[24px] w-[24px]" />
            </div>

            <h2 className="text-[20px] font-bold leading-normal text-white">
              مغادرة الغرفة؟
            </h2>

            <p className="text-[12px] font-normal leading-[20px] text-[#a1a1aa]">
              هل أنت متأكد من رغبتك في المغادرة؟ إذا كانت الجولة جارية، فلن تتمكن من متابعة اللعب حتى تنتهي.
            </p>

            {/* Pill_HostNote */}
            <div
              className={`w-full rounded-[12px] border border-[#dc26264d] bg-[#dc26261a] px-[12px] py-[8px] text-[11px] font-medium leading-normal text-[#fecaca] ${
                isHost ? 'opacity-100' : 'opacity-80'
              }`}
            >
              ملاحظة: إذا كنت المضيف، ستنتقل القيادة تلقائياً للاعب آخر.
            </div>

            {/* Actions_Stack */}
            <div className="flex w-full flex-col gap-[10px]">
              <button
                type="button"
                onClick={onStay}
                className="figma-rim-gold flex h-[50px] w-full items-center justify-center rounded-[16px] bg-[#ffffff14] text-[14px] font-bold leading-normal text-white shadow-[0_8px_8px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.18)] transition hover:brightness-110"
              >
                البقاء في الغرفة
              </button>

              <button
                type="button"
                disabled={leaving}
                onClick={handleConfirm}
                className="flex h-[48px] w-full items-center justify-center rounded-[16px] border border-[#ef44448c] bg-[#dc262624] text-[14px] font-bold leading-normal text-[#fca5a5] transition hover:bg-[#dc262638] disabled:opacity-50"
              >
                {leaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'نعم، مغادرة الغرفة'
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
