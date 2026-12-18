import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera, ChevronLeft, Loader2, X } from 'lucide-react'

interface ChangeAvatarModalProps {
  open: boolean
  isGoogleLinked: boolean
  hasGoogleAvatar: boolean
  onClose: () => void
  onUploadFile: (file: File) => Promise<{ ok: boolean; error?: string }>
  onSyncGoogle: () => Promise<{ ok: boolean; error?: string }>
  onOpenAccountLinking?: () => void
}

export function ChangeAvatarModal({
  open,
  isGoogleLinked,
  hasGoogleAvatar,
  onClose,
  onUploadFile,
  onSyncGoogle,
  onOpenAccountLinking,
}: ChangeAvatarModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [busyMode, setBusyMode] = useState<'upload' | 'google' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    setBusyMode('upload')
    const res = await onUploadFile(file)
    setBusyMode(null)
    if (!res.ok) {
      setError(res.error ?? 'تعذر تحديث الصورة.')
      return
    }
    onClose()
  }

  const handleGooglePress = async () => {
    setError(null)
    if (!isGoogleLinked) {
      if (onOpenAccountLinking) {
        onClose()
        onOpenAccountLinking()
      } else {
        setError('اربط حسابك بـ Google أولاً من قسم الحسابات المرتبطة.')
      }
      return
    }
    if (!hasGoogleAvatar) {
      setError('لا توجد صورة شخصية في حساب Google المرتبط.')
      return
    }
    setBusyMode('google')
    const res = await onSyncGoogle()
    setBusyMode(null)
    if (!res.ok) {
      setError(res.error ?? 'تعذر مزامنة صورة Google.')
      return
    }
    onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 px-[20px] backdrop-blur-[6px]"
          onClick={onClose}
        >
          {/* Ambient radial light pool */}
          <div
            className="pointer-events-none absolute h-[320px] w-[320px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(246,158,11,0.14) 0%, rgba(230,194,89,0.05) 60%, rgba(0,0,0,0) 100%)',
            }}
          />

          <motion.div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label="تغيير الصورة الشخصية"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="figma-rim-gold relative flex max-h-[90dvh] w-full max-w-[350px] flex-col gap-[16px] overflow-y-auto rounded-[24px] bg-[#0E0E13]/[0.96] p-[20px] shadow-[0_20px_44px_rgba(0,0,0,0.88)] md:max-w-[440px]"
          >
            {/* Hidden File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />

            {/* Header */}
            <div className="flex w-full items-center justify-between">
              <h2 className="text-[17px] font-bold leading-normal text-white">
                تغيير الصورة الشخصية
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.06] text-[#d1d5db] transition hover:bg-white/[0.12]"
              >
                <X className="h-[15px] w-[15px]" />
              </button>
            </div>

            {/* 2 Option Rows */}
            <div className="flex flex-col gap-[12px]">
              {/* Option 1: Upload from Device */}
              <button
                type="button"
                disabled={busyMode !== null}
                onClick={() => fileInputRef.current?.click()}
                className="figma-rim relative flex h-[68px] w-full items-center gap-[12px] overflow-visible rounded-[16px] bg-white/[0.045] px-[14px] py-[12px] text-right transition hover:bg-white/[0.08] disabled:opacity-60"
              >
                <div className="flex size-[42px] shrink-0 items-center justify-center rounded-[12px] border border-[#f3da995c] bg-[#e5c15824] text-[#f3da99]">
                  {busyMode === 'upload' ? (
                    <Loader2 className="h-[19px] w-[19px] animate-spin" />
                  ) : (
                    <Camera className="h-[19px] w-[19px]" />
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                  <span className="text-[14px] font-bold leading-tight text-white">
                    رفع صورة من الجهاز
                  </span>
                  <span className="text-[11px] font-normal leading-tight text-[#9ca3af]">
                    اختر صورة من المعرض (JPG أو PNG)
                  </span>
                </div>

                <ChevronLeft className="h-[16px] w-[16px] shrink-0 text-[#9ca3af]" />
              </button>

              {/* Option 2: Sync from Google */}
              <button
                type="button"
                disabled={busyMode !== null}
                onClick={() => void handleGooglePress()}
                className={`figma-rim relative flex h-[68px] w-full items-center gap-[10px] overflow-visible rounded-[16px] bg-white/[0.045] px-[14px] py-[12px] text-right transition ${
                  isGoogleLinked
                    ? 'hover:bg-white/[0.08]'
                    : 'opacity-70 hover:bg-white/[0.06]'
                } disabled:opacity-60`}
              >
                <div className="flex size-[42px] shrink-0 items-center justify-center rounded-[12px] border border-white/[0.14] bg-white/[0.06] text-white">
                  {busyMode === 'google' ? (
                    <Loader2 className="h-[18px] w-[18px] animate-spin" />
                  ) : (
                    <span className="text-[18px] font-extrabold leading-none">G</span>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-[4px] overflow-hidden">
                  <div className="flex min-w-0 flex-wrap items-center gap-[6px]">
                    <span className="truncate text-[11.5px] font-bold leading-tight text-white">
                      المزامنة من حساب Google
                    </span>
                    {isGoogleLinked ? (
                      <span className="shrink-0 rounded-full border border-[#34d39966] bg-[#10b98129] px-[7px] py-[2px] text-[9px] font-bold leading-none text-[#6ee7b7]">
                        متصل
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-[7px] py-[2px] text-[9px] font-bold leading-none text-[#9ca3af]">
                        غير متصل
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-normal leading-tight text-[#9ca3af]">
                    {isGoogleLinked
                      ? 'استخدم صورة حسابك المرتبط'
                      : 'اربط حسابك بـ Google أولاً'}
                  </span>
                </div>

                <ChevronLeft className="h-[16px] w-[16px] shrink-0 text-[#9ca3af]" />
              </button>
            </div>

            {error && (
              <p className="text-center text-[11.5px] font-medium text-rose-400">
                {error}
              </p>
            )}

            {/* Footer Cancel */}
            <button
              type="button"
              onClick={onClose}
              className="flex h-[46px] w-full items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.05] text-[14px] font-bold text-[#d1d5db] transition hover:bg-white/[0.09]"
            >
              إلغاء
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
