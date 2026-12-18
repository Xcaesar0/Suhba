import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react'
import { AlertCircle, ArrowLeft, ClipboardPaste, Loader2, LogIn, QrCode } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { joinRoomByCode } from '../lib/roomActions'
import { Modal } from './Modal'

interface JoinRoomModalProps {
  open: boolean
  onClose: () => void
}

export function JoinRoomModal({ open, onClose }: JoinRoomModalProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [chars, setChars] = useState<string[]>(['', '', '', '', '', ''])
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
    <Modal open={open} onClose={handleClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <LogIn className="h-5 w-5 text-[#FBBF24]" />
          <h2 className="text-lg font-extrabold text-white">الانضمام إلى غرفة</h2>
        </div>

        <p className="text-xs leading-relaxed text-slate-400">
          أدخل رمز الغرفة المكوّن من 6 أحرف أو أرقام للانضمام إلى أصدقائك.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div dir="ltr" className="grid grid-cols-6 gap-2">
              {chars.map((char, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el
                  }}
                  type="text"
                  inputMode="text"
                  maxLength={6}
                  value={char}
                  onChange={(e) => setCharAt(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  aria-label={`حرف ${index + 1}`}
                  className={`tabular-nums h-12 w-full rounded-xl border text-center text-lg font-extrabold uppercase text-white transition focus:outline-none ${
                    error
                      ? 'border-rose-500/80 bg-rose-500/10 ring-1 ring-rose-500/40'
                      : 'border-white/15 bg-[#08080C] focus:border-[#F59E0B]'
                  }`}
                />
              ))}
            </div>

            {error ? (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-rose-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            ) : (
              <p className="mt-2 text-[11px] text-slate-500">
                تأكد من صحة الرمز أو اطلبه من المضيف
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handlePasteButton}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#14141C] py-2.5 text-xs font-semibold text-slate-200 transition hover:border-white/25"
            >
              <ClipboardPaste className="h-4 w-4 text-[#FBBF24]" />
              <span>لصق الرمز</span>
            </button>
            <button
              type="button"
              onClick={() => setQrNotice(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#14141C] py-2.5 text-xs font-semibold text-slate-200 transition hover:border-white/25"
            >
              <QrCode className="h-4 w-4 text-[#FBBF24]" />
              <span>مسح QR</span>
            </button>
          </div>

          {qrNotice && (
            <p className="text-center text-[11px] text-slate-400">
              ماسح رمز QR سيكون متاحاً في التحديث القادم.
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || code.length < 6}
            className="btn-gold-3d flex w-full items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>انضمام إلى الغرفة</span>
                <ArrowLeft className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </Modal>
  )
}
