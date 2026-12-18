import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, ArrowLeft, CameraOff, Loader2, QrCode, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { IS_DEBUG, withDebug } from '../lib/debugMode'
import { joinRoomByCode } from '../lib/roomActions'

interface QrScannerModalProps {
  open: boolean
  onClose: () => void
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>
}

type BarcodeDetectorConstructor = new (options: {
  formats: string[]
}) => BarcodeDetectorLike

function extractSixDigitCode(raw: string): string | null {
  const lobbyMatch = raw.match(/\/lobby\/(\d{6})/)
  if (lobbyMatch?.[1]) return lobbyMatch[1]
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 6) return digits
  return null
}

export function QrScannerModal({ open, onClose }: QrScannerModalProps) {
  const { user } = useAuth()
  const navigate = useNavigate()

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)

  const [cameraState, setCameraState] = useState<
    'starting' | 'scanning' | 'unsupported' | 'denied'
  >('starting')
  const [manualCode, setManualCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const handleClose = useCallback(() => {
    stopCamera()
    setError(null)
    setManualCode('')
    onClose()
  }, [onClose, stopCamera])

  const attemptJoin = useCallback(
    async (rawCode: string) => {
      if (IS_DEBUG) {
        const clean = rawCode.replace(/\D/g, '').slice(0, 6)
        if (clean.length === 6) {
          stopCamera()
          onClose()
          navigate(withDebug(`/lobby/${clean}`))
        }
        return
      }
      if (!user || joining) return
      setJoining(true)
      setError(null)
      const res = await joinRoomByCode(user.id, rawCode)
      setJoining(false)
      if (!res.ok) {
        setError(res.error)
        return
      }
      stopCamera()
      onClose()
      navigate(`/lobby/${res.code}`)
    },
    [joining, navigate, onClose, stopCamera, user]
  )

  useEffect(() => {
    if (!open) {
      stopCamera()
      return
    }

    let cancelled = false

    async function startScanner() {
      setError(null)
      const Detector = (
        window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }
      ).BarcodeDetector

      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) setCameraState('unsupported')
        return
      }

      setCameraState('starting')

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        })
        if (cancelled) {
          for (const track of stream.getTracks()) track.stop()
          return
        }

        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }

        if (!Detector) {
          setCameraState('unsupported')
          return
        }

        setCameraState('scanning')
        const detector = new Detector({ formats: ['qr_code'] })

        const scanFrame = async () => {
          if (cancelled || !videoRef.current || videoRef.current.readyState < 2) {
            if (!cancelled) {
              rafRef.current = window.requestAnimationFrame(scanFrame)
            }
            return
          }

          try {
            const barcodes = await detector.detect(videoRef.current)
            for (const codeItem of barcodes) {
              const parsed = codeItem.rawValue
                ? extractSixDigitCode(codeItem.rawValue)
                : null
              if (parsed) {
                stopCamera()
                await attemptJoin(parsed)
                return
              }
            }
          } catch {
            // Ignore transient frame decode errors
          }

          if (!cancelled) {
            rafRef.current = window.requestAnimationFrame(scanFrame)
          }
        }

        rafRef.current = window.requestAnimationFrame(scanFrame)
      } catch {
        if (!cancelled) setCameraState('denied')
      }
    }

    startScanner()

    return () => {
      cancelled = true
      stopCamera()
    }
  }, [attemptJoin, open, stopCamera])

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault()
    await attemptJoin(manualCode)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507d6] px-[8px] backdrop-blur-[7px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="مسح رمز الغرفة (QR)"
            className="figma-rim-gold relative flex w-full max-w-[374px] flex-col gap-[16px] rounded-[26px] bg-[#0d0d12f0] p-[20px] text-right shadow-[0_24px_24px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(253,230,138,0.22)] backdrop-blur-[12px]"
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
                <h2 className="text-[18px] font-bold leading-normal text-white">
                  مسح رمز الغرفة (QR)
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

            {/* Camera Viewfinder */}
            <div className="relative flex h-[310px] w-full items-center justify-center overflow-hidden rounded-[20px] border border-[#22d3ee4d] bg-[#050507]">
              <video
                ref={videoRef}
                muted
                playsInline
                className={`h-full w-full object-cover ${
                  cameraState === 'scanning' ? 'opacity-100' : 'opacity-20'
                }`}
              />

              {cameraState === 'starting' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-[8px] text-xs text-[#a1a1aa]">
                  <Loader2 className="h-6 w-6 animate-spin text-[#22D3EE]" />
                  <span>جارٍ تشغيل الكاميرا...</span>
                </div>
              )}

              {/* Strict 1:1 Square Scan Box with Corner Brackets (only while scanning) */}
              {cameraState === 'scanning' && (
                <div className="pointer-events-none absolute flex items-center justify-center">
                  <div className="relative aspect-square h-[220px] w-[220px] shrink-0 rounded-[18px] border border-[#22D3EE]/35">
                    <span className="absolute -left-[2px] -top-[2px] h-[22px] w-[22px] rounded-tl-[14px] border-l-[3px] border-t-[3px] border-[#22D3EE]" />
                    <span className="absolute -right-[2px] -top-[2px] h-[22px] w-[22px] rounded-tr-[14px] border-r-[3px] border-t-[3px] border-[#22D3EE]" />
                    <span className="absolute -bottom-[2px] -left-[2px] h-[22px] w-[22px] rounded-bl-[14px] border-b-[3px] border-l-[3px] border-[#22D3EE]" />
                    <span className="absolute -bottom-[2px] -right-[2px] h-[22px] w-[22px] rounded-br-[14px] border-b-[3px] border-r-[3px] border-[#22D3EE]" />
                  </div>
                </div>
              )}

              {(cameraState === 'denied' || cameraState === 'unsupported') && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-[8px] px-[20px] text-center">
                  <CameraOff className="h-[26px] w-[26px] text-[#a1a1aa]" />
                  <p className="text-[12px] font-semibold text-white">
                    {cameraState === 'denied'
                      ? 'تم رفض صلاحية الكاميرا'
                      : 'المسح المباشر غير مدعوم في هذا المتصفح'}
                  </p>
                  <p className="text-[11px] text-[#a1a1aa]">
                    يمكنك إدخال رمز الغرفة المكوّن من 6 أرقام يدوياً أدناه.
                  </p>
                </div>
              )}
            </div>

            {/* Fallback Manual 6-Digit Entry */}
            <form onSubmit={handleManualSubmit} className="flex flex-col gap-[10px]">
              <div className="flex items-center gap-[8px]">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  dir="ltr"
                  value={manualCode}
                  onChange={(e) => {
                    setManualCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    if (error) setError(null)
                  }}
                  placeholder="000000"
                  className="tabular-nums h-[46px] w-full rounded-[14px] border border-[#ffffff1f] bg-[#050507b8] px-[14px] text-center text-[16px] font-bold tracking-[0.25em] text-white placeholder:text-[#52525b] focus:border-[#f59e0b80] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={joining || manualCode.length < 6}
                  className="btn-gold-3d flex h-[46px] shrink-0 items-center justify-center gap-[6px] !rounded-[14px] px-[16px] text-[13px] disabled:opacity-50"
                >
                  {joining ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span>دخول</span>
                      <ArrowLeft className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>

              {error && (
                <p className="flex items-center gap-[6px] text-[11px] font-medium text-[#fca5a5]">
                  <AlertCircle className="h-[13px] w-[13px] shrink-0 text-[#ef4444]" />
                  <span>{error}</span>
                </p>
              )}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
