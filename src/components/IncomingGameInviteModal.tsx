import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, Loader2, UserRound, X } from 'lucide-react'
import coupIcon from '../assets/icons/coup-icon.png'
import hitlerIcon from '../assets/icons/hitler-icon.png'
import type { IncomingGameInvite } from '../lib/gameInvitesApi'

interface IncomingGameInviteModalProps {
  invite: IncomingGameInvite | null
  busy?: boolean
  onAccept: (invite: IncomingGameInvite) => Promise<void>
  onDecline: (invite: IncomingGameInvite) => Promise<void>
  onExpire: (invite: IncomingGameInvite) => Promise<void>
}

export function IncomingGameInviteModal({
  invite,
  busy = false,
  onAccept,
  onDecline,
  onExpire,
}: IncomingGameInviteModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(60)

  useEffect(() => {
    if (!invite) return
    const calcRemaining = () =>
      Math.max(
        0,
        Math.ceil((new Date(invite.expiresAt).getTime() - Date.now()) / 1000)
      )

    setSecondsLeft(calcRemaining())

    const interval = window.setInterval(() => {
      const rem = calcRemaining()
      setSecondsLeft(rem)
      if (rem <= 0) {
        window.clearInterval(interval)
        void onExpire(invite)
      }
    }, 1000)

    return () => window.clearInterval(interval)
  }, [invite, onExpire])

  const isCoup = invite?.gameType === 'coup'
  const gameTitle = isCoup ? 'انقلاب' : 'هتلر السري'
  const gameArt = isCoup ? coupIcon : hitlerIcon

  return (
    <AnimatePresence>
      {invite && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#050507]/[0.88] p-4 backdrop-blur-[8px]"
        >
          {/* Ambient radial light pool */}
          <div
            className="pointer-events-none fixed h-[340px] w-[340px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(245,158,11,0.16) 0%, rgba(230,194,89,0.05) 60%, transparent 100%)',
            }}
          />

          <motion.div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label="دعوة للعب الآن"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2 }}
            className="figma-rim-gold relative flex max-h-[90dvh] w-full max-w-[346px] flex-col items-center gap-[16px] overflow-y-auto rounded-[26px] p-[20px] shadow-[0_20px_44px_rgba(0,0,0,0.9)] md:max-w-[440px]"
            style={{ backgroundColor: '#0E0E13' }}
          >
            {/* 1. Top Eyebrow Badge & Close */}
            <div className="flex w-full items-center justify-between">
              <div className="inline-flex items-center gap-[6px] rounded-full border border-[#f3da997a] bg-[#f59e0b29] px-[11px] py-[5px]">
                <Bell className="h-[13px] w-[13px] text-[#fde047]" />
                <span className="text-[11px] font-bold leading-none text-[#fde047]">
                  دعوة للعب الآن
                </span>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void onDecline(invite)}
                aria-label="إغلاق"
                className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.06] text-[#d1d5db] transition hover:bg-white/[0.12] disabled:opacity-50"
              >
                <X className="h-[14px] w-[14px]" />
              </button>
            </div>

            {/* 2. Sender Identity */}
            <div className="flex w-full flex-col items-center gap-[8px] text-center">
              <div className="relative h-[64px] w-[64px] shrink-0 overflow-visible">
                <div className="flex h-[64px] w-[64px] items-center justify-center overflow-hidden rounded-full border-[1.5px] border-[#f3da99a6] bg-gradient-to-b from-[#1e1e26] to-[#0c0c10] text-[#a1a1aa]">
                  {invite.senderAvatarId.startsWith('http') ||
                  invite.senderAvatarId.startsWith('data:image/') ? (
                    <img
                      src={invite.senderAvatarId}
                      alt={invite.senderNickname}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound className="h-[30px] w-[30px]" strokeWidth={1.75} />
                  )}
                </div>
                <span className="absolute bottom-0 left-0 h-[14px] w-[14px] rounded-full border-2 border-[#0E0E13] bg-[#10b981]" />
              </div>

              <h2 className="text-[16px] font-bold leading-normal text-white">
                {invite.senderNickname} يدعوك للانضمام!
              </h2>
              <span
                dir="ltr"
                className="tabular-nums text-[11.5px] font-medium text-[#a1a1aa]"
              >
                {invite.senderTag}
              </span>
            </div>

            {/* 3. Target Game & Room Card */}
            <div className="figma-rim relative flex h-[76px] w-full shrink-0 items-center justify-between gap-[8px] rounded-[18px] bg-white/[0.045] px-[10px] py-[12px]">
              <div className="flex min-w-0 items-center gap-[10px]">
                <div
                  className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] border bg-[#14101e] ${
                    isCoup ? 'border-[#a855f773]' : 'border-[#ef444473]'
                  }`}
                >
                  <img
                    src={gameArt}
                    alt={gameTitle}
                    className="h-full w-full scale-[1.2] object-contain"
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-[5px]">
                  <p className="text-[15px] font-extrabold leading-tight text-white">
                    {gameTitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-[4px]">
                    <span className="tabular-nums rounded-full border border-white/10 bg-white/[0.06] px-[6px] py-[2px] text-[9px] font-semibold text-[#d1d5db]">
                      الرمز: {invite.roomCode}
                    </span>
                    <span className="tabular-nums rounded-full border border-white/10 bg-white/[0.06] px-[6px] py-[2px] text-[9px] font-semibold text-[#d1d5db]">
                      {invite.playerCount} / {invite.maxPlayers} لاعبين
                    </span>
                  </div>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-[4px] rounded-full border border-[#34d39966] bg-[#10b98124] px-[7px] py-[4px] text-[9px] font-bold text-[#6ee7b7]">
                <span className="h-[6px] w-[6px] animate-pulse rounded-full bg-[#34d399]" />
                <span>في الانتظار</span>
              </span>
            </div>

            {/* 4. Actions */}
            <div className="flex w-full flex-col gap-[10px]">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onAccept(invite)}
                className="btn-gold-3d flex h-[50px] w-full items-center justify-center gap-2 text-[15px] font-extrabold disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'قبول والانضمام'
                )}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void onDecline(invite)}
                className="flex h-[46px] w-full items-center justify-center rounded-full border border-[#ef444459] bg-[#ef44441a] text-[13.5px] font-bold text-[#fca5a5] transition hover:bg-[#ef44442b] disabled:opacity-50"
              >
                رفض الدعوة
              </button>
            </div>

            {/* 5. Expiry Caption */}
            <p className="tabular-nums text-center text-[11px] font-normal text-[#a1a1aa]/85">
              تنتهي صلاحية الدعوة خلال {secondsLeft} ثانية
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
