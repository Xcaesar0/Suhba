import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, Share, X } from 'lucide-react'
import { usePwaInstall } from '../hooks/usePwaInstall'

const DISMISS_KEY = 'suhba_pwa_dismissed'

export function PwaInstallPrompt() {
  const { isStandalone, canPromptInstall, isIosSafari, triggerInstall } =
    usePwaInstall()
  const [dismissed, setDismissed] = useState(
    () => typeof window !== 'undefined' && window.localStorage.getItem(DISMISS_KEY) === 'true'
  )

  if (isStandalone || dismissed) return null
  if (!canPromptInstall && !isIosSafari) return null

  const handleDismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, 'true')
    setDismissed(true)
  }

  const handleInstall = async () => {
    const outcome = await triggerInstall()
    if (outcome === 'accepted') {
      setDismissed(true)
    }
  }

  return (
    <AnimatePresence>
      <motion.aside
        dir="rtl"
        role="dialog"
        aria-modal="false"
        aria-label="تثبيت تطبيق صُحْبَة"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.2 }}
        className="fixed bottom-[98px] inset-x-0 z-30 mx-auto w-[calc(100%-32px)] max-w-[358px] md:bottom-[104px] md:max-w-[560px]"
      >
        <div
          className="figma-rim-gold relative flex items-center justify-between gap-[10px] rounded-[20px] px-[14px] py-[11px] shadow-[0_14px_28px_rgba(0,0,0,0.85)] backdrop-blur-[14px]"
          style={{ backgroundColor: 'rgba(14, 14, 19, 0.96)' }}
        >
          <div className="flex min-w-0 items-center gap-[10px]">
            <div className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[11px] border border-[#f3da9959] bg-[#f59e0b1f] text-[#fde047]">
              {canPromptInstall ? (
                <Download className="h-[17px] w-[17px]" />
              ) : (
                <Share className="h-[17px] w-[17px]" />
              )}
            </div>

            <div className="min-w-0">
              <p className="text-[12px] font-bold leading-tight text-white">
                {canPromptInstall
                  ? 'تثبيت صُحْبَة على جهازك'
                  : 'أضف صُحْبَة للشاشة الرئيسية'}
              </p>
              <p className="mt-[2px] text-[10.5px] leading-snug text-[#a1a1aa]">
                {canPromptInstall
                  ? 'تشغيل أسرع بملء الشاشة كتطبيق مستقل'
                  : 'اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية»'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-[6px]">
            {canPromptInstall && (
              <button
                type="button"
                onClick={() => void handleInstall()}
                className="btn-gold-3d px-[12px] py-[6px] text-[11px] font-extrabold leading-normal"
              >
                تثبيت
              </button>
            )}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="لاحقاً"
              className="flex h-[28px] w-[28px] items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#cbd5e1] transition hover:bg-white/12"
            >
              <X className="h-[13px] w-[13px]" />
            </button>
          </div>
        </div>
      </motion.aside>
    </AnimatePresence>
  )
}
