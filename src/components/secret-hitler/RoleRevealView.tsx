import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Clock, User } from 'lucide-react'
import type { HitlerPublicState, HitlerSecretState } from '../../lib/secretHitler/types'
import { playSfx } from '../../lib/sfx'

interface RoleRevealViewProps {
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  submitting: boolean
  onConfirmRole: () => void
  onOpenRulebook: () => void
}

const ROLE_CARD_URLS: Record<HitlerSecretState['myRole'], string> = {
  liberal: '/assets/secret-hitler/liberal-role.png',
  fascist: '/assets/secret-hitler/fascist-role.png',
  fuhrer: '/assets/secret-hitler/fuhrer-role.png',
}

const ROLE_TITLES: Record<HitlerSecretState['myRole'], string> = {
  liberal: 'ليبرالي',
  fascist: 'فاشي',
  fuhrer: 'الفوهرر',
}

export function RoleRevealView({
  publicState,
  secretState,
  myPlayerId,
  submitting,
  onConfirmRole,
  onOpenRulebook,
}: RoleRevealViewProps) {
  const [holding, setHolding] = useState(false)
  const [hasPeeked, setHasPeeked] = useState(false)

  const me = publicState.players.find((p) => p.playerId === myPlayerId)
  const confirmed = Boolean(me?.roleConfirmed)
  const confirmedCount = publicState.players.filter((p) => p.roleConfirmed).length

  useEffect(() => {
    if (!holding) return
    const hide = () => setHolding(false)
    window.addEventListener('pointerup', hide)
    window.addEventListener('pointercancel', hide)
    window.addEventListener('blur', hide)
    return () => {
      window.removeEventListener('pointerup', hide)
      window.removeEventListener('pointercancel', hide)
      window.removeEventListener('blur', hide)
    }
  }, [holding])

  const startHold = () => {
    setHolding((prev) => {
      if (!prev) playSfx('card-flip')
      return true
    })
    setHasPeeked(true)
  }
  const endHold = () => {
    setHolding((prev) => {
      if (prev) playSfx('card-flip', 0.35)
      return false
    })
  }

  const isLiberal = secretState.myParty === 'liberal'

  return (
    <div
      dir="rtl"
      className="relative mx-auto flex min-h-dvh w-full max-w-[390px] flex-col justify-between overflow-x-clip bg-[#050507] px-[20px] pb-[16px] pt-[25px] md:max-w-[640px]"
    >
      {/* Rotated Wood Tabletop Background (05A 64:68) */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
        <div className="flex-none rotate-90">
          <div className="relative h-[390px] w-[844px] md:h-[640px] md:w-[1024px]">
            <img
              alt=""
              src="/assets/secret-hitler/role-wood-tabletop.svg"
              className="absolute inset-0 block size-full max-w-none object-cover opacity-85"
            />
          </div>
        </div>
      </div>

      {/* Vignette_Outer_Darkness (05A 73:21) */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 56% 56% at 50% 53%, rgba(5,5,7,0.05) 0%, rgba(5,5,7,0.35) 48%, rgba(5,5,7,0.88) 100%)',
        }}
      />

      {/* Glow_CardCentered_Spotlight (05A 73:22 / 05B 73:44) */}
      <img
        src={
          holding && !isLiberal
            ? '/assets/secret-hitler/role-spotlight-red.svg'
            : '/assets/secret-hitler/role-spotlight-amber.svg'
        }
        alt=""
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-0 h-[844px] w-[472px] -translate-x-1/2 object-cover opacity-90 transition-opacity duration-200"
      />
      {holding && isLiberal && (
        <div
          aria-hidden
          className="pointer-events-none fixed left-1/2 top-[180px] h-[380px] w-[340px] -translate-x-1/2 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(5,5,7,0) 72%)',
          }}
        />
      )}

      {/* Top Header + Privacy Banner (05A / 05B) */}
      <div className="relative z-10 flex w-full flex-col items-center gap-[16px]">
        <div className="flex h-[38px] w-full items-center justify-between">
          {/* Right in RTL: Badge_SecretDistribution (162x33) */}
          <div
            className="flex h-[33px] items-center gap-[7px] rounded-full border border-[#ffffff61] px-[14px] backdrop-blur-[9px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)]"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(245, 158, 11, 0.05) 0%, rgba(245, 158, 11, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
            }}
          >
            <img
              src="/assets/secret-hitler/icon-shield-lock.svg"
              alt=""
              className="size-[14px]"
            />
            <span className="text-[12px] font-bold text-white">
              توزيع الأدوار السرية
            </span>
          </div>

          {/* Left in RTL: Btn_Rulebook (38x38) */}
          <button
            type="button"
            onClick={onOpenRulebook}
            aria-label="قواعد اللعبة"
            className="flex size-[38px] items-center justify-center rounded-full border border-[#ffffff57] backdrop-blur-[8px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition hover:bg-white/[0.1]"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
            }}
          >
            <img
              src="/assets/secret-hitler/icon-open-book.svg"
              alt=""
              className="size-[15px]"
            />
          </button>
        </div>

        {/* Privacy Warning / Release-to-Hide Pill */}
        {holding ? (
          <div
            className="flex h-[30px] items-center gap-[8px] rounded-full border border-[#ef44448c] px-[16px] backdrop-blur-[8px]"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(239, 68, 68, 0.14) 0%, rgba(239, 68, 68, 0.14) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
            }}
          >
            <img
              src="/assets/secret-hitler/icon-fingerprint.svg"
              alt=""
              className="size-[14px]"
            />
            <span className="text-[11px] font-semibold text-[#fecaca]">
              ارفع إصبعك لإخفاء البطاقة فوراً
            </span>
          </div>
        ) : (
          <div
            className="flex h-[30px] items-center gap-[8px] rounded-full border border-[#fbbf2459] px-[16px] backdrop-blur-[8px]"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(245, 158, 11, 0.1) 0%, rgba(245, 158, 11, 0.1) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.78) 0%, rgba(10, 10, 13, 0.78) 100%)',
            }}
          >
            <img
              src="/assets/secret-hitler/icon-eye-off.svg"
              alt=""
              className="size-[14px]"
            />
            <span className="text-[11px] font-semibold text-[#fde68a]">
              تأكد أن لا أحد ينظر إلى شاشتك
            </span>
          </div>
        )}
      </div>

      {/* Stage_SecretCardCenter */}
      <div className="relative z-10 my-auto flex flex-col items-center py-[10px]">
        {/* 3D Perspective Card (246 x 358 px, r = 22px) */}
        <div
          role="button"
          tabIndex={0}
          aria-label="اضغط مطولاً على البطاقة لكشف دورك"
          onPointerDown={startHold}
          onPointerUp={endHold}
          onPointerLeave={endHold}
          onPointerCancel={endHold}
          onContextMenu={(e) => e.preventDefault()}
          className="relative h-[358px] w-[246px] cursor-pointer select-none touch-none"
          style={{ perspective: '1000px' }}
        >
          <motion.div
            animate={{ rotateY: holding ? 180 : 0, scale: holding ? 1.01 : 1 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="relative size-full"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Face-Down Back (05A) */}
            <div
              className="absolute inset-0 overflow-hidden rounded-[22px] border border-[#fde68a73] bg-[#0a0a0d]"
              style={{
                backfaceVisibility: 'hidden',
                boxShadow:
                  '0px 0px 26px 0px rgba(245,158,11,0.16), 0px 20px 38px 0px rgba(0,0,0,0.85)',
              }}
            >
              <img
                src="/assets/secret-hitler/role-back.png"
                alt="هوية سرية"
                draggable={false}
                className="pointer-events-none size-full select-none object-cover"
              />
            </div>

            {/* Revealed Role Front (05B) */}
            <div
              className={`absolute inset-0 overflow-hidden rounded-[22px] border bg-[#0a0a0d] ${
                isLiberal ? 'border-[#7dd3fc99]' : 'border-[#fca5a599]'
              }`}
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                boxShadow: isLiberal
                  ? '0px 0px 28px 0px rgba(56,189,248,0.28), 0px 20px 38px 0px rgba(0,0,0,0.85)'
                  : '0px 0px 28px 0px rgba(239,68,68,0.25), 0px 20px 38px 0px rgba(0,0,0,0.85)',
              }}
            >
              {secretState.myRole && ROLE_CARD_URLS[secretState.myRole] && (
                <img
                  src={ROLE_CARD_URLS[secretState.myRole]}
                  alt={ROLE_TITLES[secretState.myRole]}
                  draggable={false}
                  className="pointer-events-none size-full select-none object-cover"
                />
              )}
            </div>
          </motion.div>
        </div>

        {/* Below-Card Reserved Slot (96px min-height so card never jumps) */}
        <div className="mt-[18px] flex min-h-[96px] w-full max-w-[350px] flex-col items-center justify-start">
          {holding ? (
            <div
              className={`w-full rounded-[18px] border p-[14px] backdrop-blur-[10px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)] ${
                isLiberal ? 'border-[#38bdf87a]' : 'border-[#fca5a57a]'
              }`}
              style={{
                backgroundImage: isLiberal
                  ? 'linear-gradient(90deg, rgba(56, 189, 248, 0.08) 0%, rgba(56, 189, 248, 0.08) 100%), linear-gradient(90deg, rgba(10, 12, 16, 0.88) 0%, rgba(10, 12, 16, 0.88) 100%)'
                  : 'linear-gradient(90deg, rgba(239, 68, 68, 0.06) 0%, rgba(239, 68, 68, 0.06) 100%), linear-gradient(90deg, rgba(13, 10, 11, 0.86) 0%, rgba(13, 10, 11, 0.86) 100%)',
              }}
            >
              <div className="mb-[10px] flex items-center gap-[6px]">
                <img
                  src="/assets/secret-hitler/icon-secret-shield.svg"
                  alt=""
                  className="size-[13px]"
                />
                <span className="text-[11.5px] font-bold text-white">
                  {isLiberal
                    ? 'دورك: ليبرالي (حزب الليبراليين)'
                    : secretState.knownFascists.length > 0
                      ? 'حلفاؤك السريون في المجلس'
                      : 'دورك: الفوهرر (الزعيم السري)'}
                </span>
              </div>

              {secretState.knownFascists.length > 0 ? (
                <div className="grid grid-cols-2 gap-[8px]">
                  {secretState.knownFascists.map((ally) => (
                    <div
                      key={ally.playerId}
                      className={`flex h-[42px] items-center justify-between gap-[6px] rounded-[14px] border bg-[#050507a6] px-[8px] ${
                        ally.role === 'fuhrer'
                          ? 'border-[#fbbf2452]'
                          : 'border-[#ef444452]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-[6px]">
                        <span
                          className={`flex size-[28px] shrink-0 items-center justify-center rounded-full border bg-[#121217f2] ${
                            ally.role === 'fuhrer'
                              ? 'border-[#fbbf248c]'
                              : 'border-[#f871718c]'
                          }`}
                        >
                          <User className="h-[12px] w-[12px] text-[#a1a1aa]" />
                        </span>
                        <span className="truncate text-[9.5px] font-bold text-white">
                          {ally.nickname}
                        </span>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-[7px] py-[1.5px] text-[8.5px] font-bold ${
                          ally.role === 'fuhrer'
                            ? 'border-[#fbbf2480] bg-[#f59e0b33] text-[#fde68a]'
                            : 'border-[#f8717180] bg-[#ef444433] text-[#fecaca]'
                        }`}
                      >
                        {ally.role === 'fuhrer' ? 'الفوهرر' : 'فاشي'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11.5px] leading-[1.55] text-[#cbd5e1]">
                  {isLiberal
                    ? 'هدفك: إقرار 5 قوانين ليبرالية أو كشف الفوهرر.'
                    : 'أنت الفوهرر — في الجلسات الكبيرة (7–10 لاعبين) لا تعرف هوية الفاشيين.'}
                </p>
              )}
            </div>
          ) : (
            <div className="flex w-full flex-col items-center gap-[10px]">
              <button
                type="button"
                onPointerDown={startHold}
                onPointerUp={endHold}
                onPointerLeave={endHold}
                onPointerCancel={endHold}
                onContextMenu={(e) => e.preventDefault()}
                className="flex h-[44px] w-[282px] select-none touch-none items-center justify-center gap-[8px] rounded-full border border-[#ffffff66] backdrop-blur-[10px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition active:scale-95"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
                }}
              >
                <img
                  src="/assets/secret-hitler/icon-touch-hold.svg"
                  alt=""
                  className="size-[16px]"
                />
                <span className="text-[11.5px] font-bold text-white">
                  اضغط مطولاً على البطاقة لكشف دورك
                </span>
              </button>

              {confirmed && (
                <div className="flex flex-wrap items-center justify-center gap-[5px]">
                  {publicState.players.map((p) => (
                    <span
                      key={p.playerId}
                      className={`inline-flex items-center gap-[4px] rounded-full border px-[8px] py-[3px] text-[10px] font-semibold ${
                        p.roleConfirmed
                          ? 'border-[#10b9814d] bg-[#0b1b15] text-[#6ee7b7]'
                          : 'border-white/10 bg-white/[0.04] text-[#9ca3af]'
                      }`}
                    >
                      {p.roleConfirmed ? (
                        <Check className="h-[10px] w-[10px]" />
                      ) : (
                        <Clock className="h-[10px] w-[10px]" />
                      )}
                      {p.nickname}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bar_BottomConfirmSticky (05A 72:30 / 05B 72:61) */}
      <div
        className="relative z-10 flex h-[68px] w-full items-center justify-center rounded-[24px] border border-[#ffffff4d] px-[16px] py-[10px] backdrop-blur-[13px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)]"
        style={{
          backgroundImage:
            'linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.04) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
        }}
      >
        {!confirmed ? (
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              playSfx('ui-tap')
              onConfirmRole()
            }}
            className={`relative flex h-[52px] w-full items-center justify-center rounded-full px-[20px] transition ${
              hasPeeked
                ? 'border border-[#fef08abf] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)] active:scale-[0.98]'
                : 'border border-[#f59e0b73] bg-gradient-to-b from-[#78350fb3] to-[#451a03cc] opacity-70 hover:opacity-90'
            } disabled:opacity-50`}
          >
            {hasPeeked && (
              <>
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#b45309]"
                />
                <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_-2px_2px_0_rgba(120,53,15,0.65),inset_0_1px_1px_0_rgba(255,255,255,0.55)]" />
              </>
            )}
            <span
              className={`relative z-10 text-center ${
                hasPeeked
                  ? 'text-[14px] font-extrabold text-[#050507]'
                  : 'text-[13px] font-bold text-[#fde68a]'
              }`}
            >
              فهمت، اخفِ البطاقة وابدأ
            </span>
          </button>
        ) : (
          <div className="w-full rounded-full bg-[#111514] py-[11px] text-center">
            <p className="tabular-nums text-[12.5px] font-bold text-[#6ee7b7]">
              تم التأكيد ({confirmedCount} / {publicState.players.length}) — بانتظار البقية...
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
