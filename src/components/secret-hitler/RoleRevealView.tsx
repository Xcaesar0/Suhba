import { useState } from 'react'
import { BookOpen, Check, Clock, EyeOff, Fingerprint, Shield, User } from 'lucide-react'
import type { HitlerPublicState, HitlerSecretState } from '../../lib/secretHitler/types'
import { HITLER_ROLE_BACK, HITLER_ROLE_CARDS } from './hitlerAssets'

interface RoleRevealViewProps {
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  submitting: boolean
  onConfirmRole: () => void
  onOpenRulebook: () => void
}

const ROLE_TITLES: Record<HitlerSecretState['myRole'], string> = {
  liberal: 'ليبرالي',
  fascist: 'فاشي',
  fuhrer: 'الفوهر',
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

  const startHold = () => {
    setHolding(true)
    setHasPeeked(true)
  }
  const endHold = () => setHolding(false)

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-[18px] pb-[24px] pt-[18px]">
      {/* Top Header (05A / 05B) */}
      <div className="flex items-center justify-between gap-[10px]">
        <div className="figma-rim-gold inline-flex items-center gap-[7px] rounded-full bg-[#121115]/95 px-[14px] py-[7px] shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
          <Shield className="h-[14px] w-[14px] text-[#f5b841]" />
          <span className="text-[12.5px] font-bold text-[#f3f4f6]">
            توزيع الأدوار السرية
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenRulebook}
          aria-label="قواعد اللعبة"
          className="figma-rim flex size-[38px] items-center justify-center rounded-full bg-[#121216]/90 text-[#f5b841] transition hover:bg-white/[0.1]"
        >
          <BookOpen className="h-[17px] w-[17px]" />
        </button>
      </div>

      {/* Center Stage */}
      <div className="my-auto flex flex-col items-center py-[10px]">
        {/* Warning Pill: Amber on 05A, Crimson on 05B */}
        {holding ? (
          <div className="mb-[18px] inline-flex items-center gap-[7px] rounded-full border border-[#ef444466] bg-[#1e0c0ef0] px-[15px] py-[7px]">
            <Fingerprint className="h-[14px] w-[14px] shrink-0 text-[#f87171]" />
            <span className="text-[11.5px] font-bold text-[#fecaca]">
              ارفع إصبعك لإخفاء البطاقة فوراً
            </span>
          </div>
        ) : (
          <div className="mb-[18px] inline-flex items-center gap-[7px] rounded-full border border-[#f5b8414d] bg-[#19130be6] px-[15px] py-[7px]">
            <EyeOff className="h-[14px] w-[14px] shrink-0 text-[#fbbf24]" />
            <span className="text-[11.5px] font-bold text-[#fde68a]">
              تأكد أن لا أحد ينظر إلى شاشتك
            </span>
          </div>
        )}

        {/* Hold-to-Reveal Card (2:3) */}
        <div
          role="button"
          tabIndex={0}
          aria-label="اضغط مطولاً على البطاقة لكشف دورك"
          onPointerDown={startHold}
          onPointerUp={endHold}
          onPointerLeave={endHold}
          onPointerCancel={endHold}
          onContextMenu={(e) => e.preventDefault()}
          className="group relative w-[224px] cursor-pointer select-none touch-none transition-transform duration-150 active:scale-[0.985] md:w-[246px]"
        >
          <div
            className="pointer-events-none absolute -inset-[16px] rounded-[28px] opacity-85 blur-[22px] transition-colors duration-200"
            style={{
              background: !holding
                ? 'radial-gradient(circle, rgba(245,184,65,0.22) 0%, rgba(0,0,0,0) 72%)'
                : secretState.myParty === 'liberal'
                  ? 'radial-gradient(circle, rgba(56,189,248,0.34) 0%, rgba(0,0,0,0) 72%)'
                  : 'radial-gradient(circle, rgba(239,68,68,0.38) 0%, rgba(0,0,0,0) 72%)',
            }}
          />

          <div className="figma-rim-gold relative aspect-[2/3] w-full overflow-hidden rounded-[22px] bg-[#0e0e13] shadow-[0_24px_48px_rgba(0,0,0,0.88)]">
            <img
              src={holding ? HITLER_ROLE_CARDS[secretState.myRole] : HITLER_ROLE_BACK}
              alt={holding ? ROLE_TITLES[secretState.myRole] : 'هوية سرية'}
              draggable={false}
              className="pointer-events-none h-full w-full select-none object-cover"
            />
          </div>
        </div>

        {/* Below Card: Instruction Pill (05A) OR Allies Card (05B) */}
        <div className="mt-[18px] w-full max-w-[354px]">
          {holding ? (
            <div
              className={`rounded-[18px] border px-[14px] py-[12px] ${
                secretState.myParty === 'liberal'
                  ? 'border-[#38bdf84d] bg-[#0b1520f2]'
                  : 'border-[#ef44444d] bg-[#190c0ef2]'
              }`}
            >
              <div className="mb-[8px] flex items-center justify-between">
                <span className="inline-flex items-center gap-[6px] text-[12.5px] font-extrabold text-white">
                  <Shield
                    className={`h-[14px] w-[14px] ${
                      secretState.myParty === 'liberal'
                        ? 'text-[#38bdf8]'
                        : 'text-[#f87171]'
                    }`}
                  />
                  {secretState.myRole === 'liberal'
                    ? 'دورك: ليبرالي'
                    : secretState.knownFascists.length > 0
                      ? 'حلفاؤك السريون في المجلس'
                      : 'دورك: الفوهر'}
                </span>
              </div>

              {secretState.knownFascists.length > 0 ? (
                <div className="grid grid-cols-2 gap-[8px]">
                  {secretState.knownFascists.map((ally) => (
                    <div
                      key={ally.playerId}
                      className="flex items-center justify-between gap-[6px] rounded-[12px] border border-white/10 bg-[#0e0e13]/90 px-[8px] py-[7px]"
                    >
                      <div className="flex min-w-0 items-center gap-[6px]">
                        <span className="flex size-[24px] shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06]">
                          <User className="h-[12px] w-[12px] text-[#d1d5db]" />
                        </span>
                        <span className="truncate text-[11.5px] font-bold text-white">
                          {ally.nickname}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-[7px] py-[2px] text-[9.5px] font-bold ${
                          ally.role === 'fuhrer'
                            ? 'border border-[#f5b8414d] bg-[#2a1f0a] text-[#fde68a]'
                            : 'border border-[#ef44444d] bg-[#2a0f12] text-[#fca5a5]'
                        }`}
                      >
                        {ally.role === 'fuhrer' ? 'الفوهر' : 'فاشي'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11.5px] leading-[1.55] text-[#d1d5db]">
                  {secretState.myRole === 'liberal'
                    ? 'هدفك تمرير 5 قوانين ليبرالية أو إعدام الفوهر.'
                    : 'أنت الفوهر — في الجلسات الكبيرة لا تعرف هوية الفاشيين، اكسب ثقة المجلس.'}
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-[10px]">
              <div className="figma-rim inline-flex items-center gap-[8px] rounded-full bg-[#131318f2] px-[18px] py-[10px] shadow-[0_10px_24px_rgba(0,0,0,0.6)]">
                <Fingerprint className="h-[15px] w-[15px] text-[#f5b841]" />
                <span className="text-[12.5px] font-bold text-[#f3f4f6]">
                  اضغط مطولاً على البطاقة لكشف دورك
                </span>
              </div>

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

      {/* Bottom Confirm Capsule (05A dimmed until peeked, 05B bright gold) */}
      <div className="rounded-full border border-white/10 bg-[#0d0d11]/95 p-[5px]">
        {!confirmed ? (
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirmRole}
            className={`w-full rounded-full py-[13px] text-[14.5px] font-extrabold transition ${
              hasPeeked
                ? 'btn-gold-3d text-[#110d05]'
                : 'border border-[#f5b84140] bg-[#2a1d0c] text-[#fde68a] hover:bg-[#36250f]'
            } disabled:opacity-60`}
          >
            فهمت، اخفِ البطاقة وابدأ
          </button>
        ) : (
          <div className="rounded-full bg-[#111514] py-[11px] text-center">
            <p className="tabular-nums text-[12.5px] font-bold text-[#6ee7b7]">
              تم التأكيد ({confirmedCount} / {publicState.players.length}) — بانتظار البقية...
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
