import { useState } from 'react'
import { BookOpen, Check, Clock, Eye, ShieldAlert } from 'lucide-react'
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
  const me = publicState.players.find((p) => p.playerId === myPlayerId)
  const confirmed = Boolean(me?.roleConfirmed)
  const confirmedCount = publicState.players.filter((p) => p.roleConfirmed).length

  const startHold = () => setHolding(true)
  const endHold = () => setHolding(false)

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-[18px] pb-[28px] pt-[18px]">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-[10px]">
        <div className="figma-rim-gold rounded-full bg-[#121116]/90 px-[14px] py-[7px]">
          <span className="text-[12.5px] font-bold text-[#fde68a]">
            توزيع الأدوار السرية
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenRulebook}
          aria-label="قواعد اللعبة"
          className="figma-rim flex size-[38px] items-center justify-center rounded-full bg-white/[0.06] text-white transition hover:bg-white/[0.12]"
        >
          <BookOpen className="h-[17px] w-[17px]" />
        </button>
      </div>

      {/* Center Stage */}
      <div className="my-auto flex flex-col items-center py-[16px]">
        {/* Warning Pill */}
        <div className="mb-[16px] flex items-center gap-[8px] rounded-full border border-[#f59e0b4d] bg-[#1a140bd9] px-[14px] py-[7px]">
          <ShieldAlert className="h-[15px] w-[15px] shrink-0 text-[#fbbf24]" />
          <span className="text-[11.5px] font-semibold text-[#fde68a]">
            تأكد أن لا أحد ينظر إلى شاشتك
          </span>
        </div>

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
          {/* Ambient glow matching revealed role */}
          <div
            className="pointer-events-none absolute -inset-[14px] rounded-[28px] opacity-80 blur-[22px] transition-colors duration-200"
            style={{
              background: !holding
                ? 'radial-gradient(circle, rgba(245,184,65,0.22) 0%, rgba(0,0,0,0) 70%)'
                : secretState.myParty === 'liberal'
                  ? 'radial-gradient(circle, rgba(56,189,248,0.34) 0%, rgba(0,0,0,0) 72%)'
                  : 'radial-gradient(circle, rgba(239,68,68,0.36) 0%, rgba(0,0,0,0) 72%)',
            }}
          />

          <div className="figma-rim-gold relative aspect-[2/3] w-full overflow-hidden rounded-[22px] bg-[#0e0e13] shadow-[0_24px_48px_rgba(0,0,0,0.85)]">
            <img
              src={holding ? HITLER_ROLE_CARDS[secretState.myRole] : HITLER_ROLE_BACK}
              alt={holding ? ROLE_TITLES[secretState.myRole] : 'هوية سرية'}
              draggable={false}
              className="h-full w-full select-none object-cover pointer-events-none"
            />
          </div>
        </div>

        {/* Hold Instruction Pill */}
        <div className="mt-[16px] flex items-center gap-[7px] rounded-full border border-white/12 bg-white/[0.05] px-[14px] py-[7px]">
          <Eye className="h-[14px] w-[14px] text-[#f5b841]" />
          <span className="text-[11.5px] font-medium text-[#d1d5db]">
            اضغط مطولاً على البطاقة لكشف دورك
          </span>
        </div>

        {/* Revealed Secret Details (only visible while holding) */}
        <div className="mt-[12px] min-h-[68px] w-full max-w-[340px]">
          {holding ? (
            <div
              className={`rounded-[16px] border px-[14px] py-[10px] text-center ${
                secretState.myParty === 'liberal'
                  ? 'border-[#38bdf84d] bg-[#0c1b28e6]'
                  : 'border-[#ef44444d] bg-[#220c0ee6]'
              }`}
            >
              <p className="text-[13px] font-bold text-white">
                دورك: {ROLE_TITLES[secretState.myRole]} (
                {secretState.myParty === 'liberal' ? 'حزب الليبراليين' : 'حزب الفاشيين'})
              </p>

              {secretState.myRole === 'liberal' && (
                <p className="mt-[3px] text-[11px] text-[#bae6fd]">
                  هدفك تمرير 5 قوانين ليبرالية أو إعدام الفوهر.
                </p>
              )}

              {secretState.myRole === 'fascist' && (
                <p className="mt-[3px] text-[11px] text-[#fecaca]">
                  {secretState.knownFascists.length > 0
                    ? `حلفاؤك: ${secretState.knownFascists
                        .map((f) => `${f.nickname}${f.role === 'fuhrer' ? ' (الفوهر)' : ''}`)
                        .join('، ')}`
                    : 'تعاون مع الفوهر لتمرير 6 قوانين فاشية.'}
                </p>
              )}

              {secretState.myRole === 'fuhrer' && (
                <p className="mt-[3px] text-[11px] text-[#fecaca]">
                  {secretState.knownFascists.length > 0
                    ? `الفاشي الحليف: ${secretState.knownFascists
                        .map((f) => f.nickname)
                        .join('، ')}`
                    : 'أنت الفوهر — في 7 إلى 10 لاعبين لا تعرف هوية الفاشيين.'}
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-[6px]">
              {publicState.players.map((p) => (
                <span
                  key={p.playerId}
                  className={`inline-flex items-center gap-[4px] rounded-full border px-[9px] py-[4px] text-[10.5px] font-medium ${
                    p.roleConfirmed
                      ? 'border-[#10b9814d] bg-[#0d2219b3] text-[#6ee7b7]'
                      : 'border-white/10 bg-white/[0.04] text-[#9ca3af]'
                  }`}
                >
                  {p.roleConfirmed ? (
                    <Check className="h-[11px] w-[11px]" />
                  ) : (
                    <Clock className="h-[11px] w-[11px]" />
                  )}
                  {p.nickname}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="pt-[8px]">
        {!confirmed ? (
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirmRole}
            className="btn-gold-3d w-full rounded-full py-[14px] text-[14.5px] font-extrabold text-[#110d05] disabled:opacity-60"
          >
            فهمت، اخفِ البطاقة وابدأ
          </button>
        ) : (
          <div className="figma-rim rounded-[18px] bg-[#0e0e13f2] px-[16px] py-[13px] text-center">
            <p className="tabular-nums text-[13px] font-bold text-[#6ee7b7]">
              تم التأكيد ({confirmedCount} / {publicState.players.length})
            </p>
            <p className="mt-[2px] text-[11px] text-[#9ca3af]">
              في انتظار تأكيد بقية اللاعبين لبدء الجلسة...
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
