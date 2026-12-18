import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Copy, Link2, QrCode, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'

interface RoomQrModalProps {
  open: boolean
  roomCode: string
  onClose: () => void
}

function formatCode(code: string): string {
  const clean = code.trim()
  if (clean.length === 6) return `${clean.slice(0, 3)} ${clean.slice(3)}`
  return clean
}

export function RoomQrModal({ open, roomCode, onClose }: RoomQrModalProps) {
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null)

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/lobby/${roomCode}`
      : `/lobby/${roomCode}`

  const copyText = async (value: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedType(type)
      window.setTimeout(() => setCopiedType(null), 1800)
    } catch {
      // Ignore clipboard errors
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
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label="رمز QR للغرفة"
            className="figma-rim-gold relative flex max-h-[90dvh] w-full max-w-[358px] flex-col items-center gap-[16px] overflow-y-auto rounded-[26px] bg-[#0d0d12f0] p-[22px] text-center shadow-[0_24px_24px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(253,230,138,0.22)] backdrop-blur-[12px] md:max-w-[440px]"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex w-full items-center justify-between">
              <div className="flex items-center gap-[8px]">
                <QrCode className="h-[20px] w-[20px] text-[#22D3EE]" />
                <h2 className="text-[17px] font-bold text-white">
                  رمز الدعوة السريع (QR)
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-[15px] w-[15px]" />
              </button>
            </div>

            <p className="text-[12px] text-[#a1a1aa]">
              وجّه كاميرا أصحابك لمسح الرمز والانضمام مباشرة إلى الغرفة.
            </p>

            {/* Real Scannable QR Code */}
            <div className="flex items-center justify-center rounded-[20px] border-2 border-[#fbbf2480] bg-white p-[14px] shadow-[0_10px_28px_rgba(0,0,0,0.7)]">
              <QRCodeSVG
                value={inviteUrl}
                size={200}
                bgColor="#ffffff"
                fgColor="#050507"
                level="M"
              />
            </div>

            {/* Large LTR 6-digit code */}
            <div className="flex flex-col items-center gap-[2px]">
              <span className="text-[10.5px] font-medium text-[#9ca3af]">
                رمز الغرفة
              </span>
              <code
                dir="ltr"
                className="tabular-nums text-[28px] font-extrabold tracking-[0.12em] text-[#fde68a]"
              >
                {formatCode(roomCode)}
              </code>
            </div>

            {/* Copy Code / Copy Link Actions */}
            <div className="flex w-full gap-[8px]">
              <button
                type="button"
                onClick={() => void copyText(roomCode, 'code')}
                className="flex h-[44px] flex-1 items-center justify-center gap-[6px] rounded-[14px] border border-[#fbbf2473] bg-[#f59e0b24] text-[12.5px] font-bold text-[#fde68a] transition hover:bg-[#f59e0b38]"
              >
                {copiedType === 'code' ? (
                  <>
                    <Check className="h-[14px] w-[14px] text-emerald-400" />
                    <span>تم نسخ الرمز</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-[14px] w-[14px]" />
                    <span>نسخ الرمز</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void copyText(inviteUrl, 'link')}
                className="flex h-[44px] flex-1 items-center justify-center gap-[6px] rounded-[14px] border border-[#22d3ee66] bg-[#0B171B] text-[12.5px] font-bold text-[#a5f3fc] transition hover:bg-[#11242A]"
              >
                {copiedType === 'link' ? (
                  <>
                    <Check className="h-[14px] w-[14px] text-emerald-400" />
                    <span>تم نسخ الرابط</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-[14px] w-[14px]" />
                    <span>نسخ الرابط</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
