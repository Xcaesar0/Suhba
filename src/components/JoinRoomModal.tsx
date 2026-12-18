import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react'
import { AlertCircle, ArrowLeft, ClipboardPaste, Loader2, LogIn, QrCode, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { joinRoomByCode } from '../lib/roomActions'

interface JoinRoomModalProps {
  open: boolean
  onClose: () => void
}

export function JoinRoomModal({ open, onClose }: JoinRoomModalProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [chars, setChars] = useState<string[]>(['', '', '', '', '', ''])
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [qrNotice, setQrNotice] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])

  const code = chars.join('')

  const handleClose = () => {
    setError(null)
    setQrNotice(false)
    onClose()
  }

  const setCharAt = (index: number, raw: string) => {
    const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (!cleaned) {
      const next = [...chars]
      next[index] = ''
      setChars(next)
      setError(null)
      return
    }

    const next = [...chars]
    let cursor = index
    for (const ch of cleaned) {
      if (cursor > 5) break
      next[cursor] = ch
      cursor += 1
    }
    setChars(next)
    setError(null)
    if (cursor <= 5) {
      inputRefs.current[cursor]?.focus()
    } else {
      inputRefs.current[5]?.focus()
    }
  }

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !chars[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pasted = e.clipboardData
      .getData('text')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6)
    if (!pasted) return
    const next = ['', '', '', '', '', '']
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i]
    }
    setChars(next)
    setError(null)
    inputRefs.current[Math.min(pasted.length, 5)]?.focus()
  }

  const handlePasteButton = async () => {
    try {
      const text = await navigator.clipboard.readText()
      const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
      if (!cleaned) return
      const next = ['', '', '', '', '', '']
      for (let i = 0; i < cleaned.length; i += 1) {
        next[i] = cleaned[i]
      }
      setChars(next)
      setError(null)
    } catch {
      setError('تعذر قراءة الحافظة. ألصق الرمز يدوياً.')
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return

    setSubmitting(true)
    setError(null)
    const res = await joinRoomByCode(user.id, code)
    setSubmitting(false)

    if (!res.ok) {
      setError(res.error)
      return
    }

    handleClose()
    navigate(`/lobby/${res.code}`)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507d6] px-[16px] backdrop-blur-[7px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            className="figma-rim-gold relative flex w-full max-w-[358px] flex-col gap-[16px] rounded-[26px] bg-[#0d0d12f0] p-[22px] text-right shadow-[0_24px_24px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(253,230,138,0.22)] backdrop-blur-[12px]"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal_Header */}
            <div className="flex w-full items-center justify-between">
              <div className="flex items-center gap-[8px]">
                <LogIn className="h-[22px] w-[22px] text-[#FBBF24]" />
                <h2 className="text-[20px] font-bold leading-normal text-white">
                  الانضمام إلى غرفة
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="إغلاق"
                className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[#ffffff24] bg-[#ffffff0d] text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-[15px] w-[15px]" />
              </button>
            </div>

            <p className="text-[12px] font-normal leading-[20px] text-[#a1a1aa]">
              أدخل رمز الغرفة المكوّن من 6 أحرف أو أرقام للانضمام إلى أصدقائك.
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-[16px]">
              <div className="flex flex-col gap-[8px]">
                <div dir="ltr" className="grid grid-cols-6 gap-[7px]">
                  {chars.map((char, index) => {
                    const isFocused = focusedIndex === index
                    return (
                      <input
                        key={index}
                        ref={(el) => {
                          inputRefs.current[index] = el
                        }}
                        type="text"
                        inputMode="text"
                        maxLength={6}
                        value={char}
                        onFocus={() => setFocusedIndex(index)}
                        onBlur={() => setFocusedIndex(null)}
                        onChange={(e) => setCharAt(index, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(index, e)}
                        onPaste={handlePaste}
                        aria-label={`حرف ${index + 1}`}
                        className={`tabular-nums h-[54px] w-full rounded-[12px] text-center text-[20px] font-bold uppercase text-white transition focus:outline-none ${
                          error
                            ? 'border-[1.5px] border-[#ef4444cc] bg-[#ef44441a]'
                            : isFocused
                              ? 'border-[1.5px] border-[#f59e0bd9] bg-[#050507b8]'
                              : 'border border-[#ffffff1f] bg-[#050507b8]'
                        }`}
                      />
                    )
                  })}
                </div>

                {error ? (
                  <p className="flex items-center gap-[6px] text-[10.5px] font-medium leading-normal text-[#fca5a5]">
                    <AlertCircle className="h-[13px] w-[13px] shrink-0 text-[#ef4444]" />
                    <span>{error}</span>
                  </p>
                ) : (
                  <p className="text-[10px] font-normal leading-normal text-[#71717a]">
                    تأكد من صحة الرمز أو اطلبه من المضيف
                  </p>
                )}
              </div>

              {/* Row_QuickActions */}
              <div className="grid grid-cols-2 gap-[10px]">
                <button
                  type="button"
                  onClick={handlePasteButton}
                  className="flex h-[42px] items-center justify-center gap-[7px] rounded-[12px] border border-[#ffffff1a] bg-[#ffffff0d] text-[12px] font-medium leading-normal text-[#a1a1aa] transition hover:border-white/25 hover:text-white"
                >
                  <ClipboardPaste className="h-[16px] w-[16px]" />
                  <span>لصق الرمز</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQrNotice(true)}
                  className="flex h-[42px] items-center justify-center gap-[7px] rounded-[12px] border border-[#ffffff1a] bg-[#ffffff0d] text-[12px] font-medium leading-normal text-[#a1a1aa] transition hover:border-white/25 hover:text-white"
                >
                  <QrCode className="h-[16px] w-[16px]" />
                  <span>مسح QR</span>
                </button>
              </div>

              {qrNotice && (
                <p className="text-center text-[11px] text-[#a1a1aa]">
                  ماسح رمز QR سيكون متاحاً في التحديث القادم.
                </p>
              )}

              {/* Btn_JoinRoom (52px, 16px radius) */}
              <button
                type="submit"
                disabled={submitting || code.length < 6}
                className="btn-gold-3d flex h-[52px] w-full items-center justify-center gap-[8px] !rounded-[16px] text-[15px] font-bold leading-normal disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>انضمام إلى الغرفة</span>
                    <ArrowLeft className="h-[16px] w-[16px]" />
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
