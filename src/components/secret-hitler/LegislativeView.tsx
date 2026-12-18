import { useEffect, useState } from 'react'
import { ArrowDown, Ban, BookOpen, Check, EyeOff, Lock, Shield, X } from 'lucide-react'
import type { HitlerPublicState, HitlerSecretState } from '../../lib/secretHitler/types'
import { HITLER_POLICY_BACK, HITLER_POLICY_CARDS } from './hitlerAssets'

interface LegislativeViewProps {
  open: boolean
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  submitting: boolean
  onPresidentDiscard: (index: number) => void
  onChancellorEnact: (index: number) => void
  onRequestVeto: () => void
  onRespondVeto: (accept: boolean) => void
  onOpenRulebook?: () => void
  onClose?: () => void
}

export function LegislativeView({
  open,
  publicState,
  secretState,
  myPlayerId,
  submitting,
  onPresidentDiscard,
  onChancellorEnact,
  onRequestVeto,
  onRespondVeto,
  onOpenRulebook,
  onClose,
}: LegislativeViewProps) {
  const [drawnCount, setDrawnCount] = useState(0)
  const [selectedIndex, setSelectedIndex] = useState<number>(0)

  const isPresidentPhase = publicState.phase === 'legislative_president'
  const isChancellorPhase = publicState.phase === 'legislative_chancellor'

  useEffect(() => {
    if (isPresidentPhase) {
      setDrawnCount(0)
      setSelectedIndex(0)
    } else if (isChancellorPhase) {
      setSelectedIndex(0)
    }
  }, [isPresidentPhase, isChancellorPhase, publicState.round])

  if (!open) return null

  const president = publicState.players[publicState.presidentIndex]
  const chancellor = publicState.players.find(
    (p) => p.playerId === publicState.chancellorId
  )
  const isMePresident = president?.playerId === myPlayerId
  const isMeChancellor = publicState.chancellorId === myPlayerId

  // President responding to Veto request
  if (isChancellorPhase && publicState.vetoRequested && isMePresident) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.92] px-[18px] backdrop-blur-sm"
      >
        <div className="figma-rim-gold w-full max-w-[358px] rounded-[26px] bg-[#0e0e13] p-[22px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.92)]">
          <div className="mx-auto flex size-[48px] items-center justify-center rounded-full border border-[#f5b8414d] bg-[#1a140b]">
            <Ban className="h-[22px] w-[22px] text-[#fbbf24]" />
          </div>
          <h2 className="mt-[12px] text-[18px] font-extrabold text-white">
            طلب حق النقض (الفيتو)
          </h2>
          <p className="mt-[6px] text-[12.5px] leading-[1.6] text-[#cbd5e1]">
            المستشار {chancellor?.nickname ?? ''} يطلب نقض البطاقتين المتبقيتين.
            إذا وافقت، تُستبعد البطاقتان ويرتفع مؤشر الفوضى بمقدار 1.
          </p>

          <div className="mt-[18px] grid grid-cols-2 gap-[10px]">
            <button
              type="button"
              disabled={submitting}
              onClick={() => onRespondVeto(true)}
              className="btn-gold-3d flex items-center justify-center gap-[6px] rounded-full py-[12px] text-[13.5px] font-extrabold text-[#110d05]"
            >
              <Check className="h-[15px] w-[15px]" />
              موافقة
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => onRespondVeto(false)}
              className="btn-crimson-3d flex items-center justify-center gap-[6px] rounded-full py-[12px] text-[13.5px] font-extrabold text-white"
            >
              <X className="h-[15px] w-[15px]" />
              رفض النقض
            </button>
          </div>
        </div>
      </div>
    )
  }

  const cards = secretState.legislativeCards
  const showCards =
    (isPresidentPhase && isMePresident && cards.length === 3) ||
    (isChancellorPhase && isMeChancellor && !publicState.vetoRequested && cards.length === 2)

  if (!showCards) return null

  // 08A_President_Draw interactive stage (until all 3 cards are drawn)
  if (isPresidentPhase && drawnCount < 3) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex flex-col items-center bg-[#050507] px-[18px] pb-[24px] pt-[18px]"
      >
        <div
          className="pointer-events-none fixed inset-x-0 top-0 h-[340px]"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255,255,255,0.08) 0%, rgba(5,5,7,0) 100%)',
          }}
        />

        <div className="relative z-10 flex w-full max-w-[390px] flex-1 flex-col justify-between">
          {/* Header */}
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-[#f5b8414d] bg-[#1a140bd9] px-[13px] py-[6px] text-[11.5px] font-bold text-[#fde68a]">
                الجلسة التشريعية • دور الرئيس
              </span>
              <div className="flex items-center gap-[8px]">
                {onOpenRulebook && (
                  <button
                    type="button"
                    onClick={onOpenRulebook}
                    aria-label="قواعد اللعبة"
                    className="figma-rim flex size-[36px] items-center justify-center rounded-full bg-[#121216] text-white"
                  >
                    <BookOpen className="h-[16px] w-[16px]" />
                  </button>
                )}
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="إغلاق"
                    className="figma-rim flex size-[36px] items-center justify-center rounded-full bg-[#121216] text-white"
                  >
                    <X className="h-[16px] w-[16px]" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-[14px] text-center">
              <h2 className="text-[22px] font-extrabold text-white">
                اسحب 3 قوانين من رزمة المجلس
              </h2>
              <p className="mt-[4px] inline-flex items-center gap-[5px] text-[12px] text-[#9ca3af]">
                <EyeOff className="h-[13px] w-[13px] text-[#f5b841]" />
                تأكد أن لا أحد ينظر إلى شاشتك
              </p>
            </div>
          </div>

          {/* Central Deck */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDrawnCount((c) => Math.min(3, c + 1))}
              className="group relative w-[168px] transition-transform active:scale-95"
            >
              <div className="figma-rim-gold relative aspect-[2/3] w-full overflow-hidden rounded-[18px] bg-[#0e0e13] shadow-[0_20px_44px_rgba(0,0,0,0.88)]">
                <img
                  src={HITLER_POLICY_BACK}
                  alt="قانون سري"
                  className="h-full w-full object-cover"
                />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setDrawnCount((c) => Math.min(3, c + 1))}
              className="figma-rim mt-[16px] inline-flex items-center gap-[8px] rounded-full bg-[#14141a] px-[20px] py-[10px] text-[13px] font-extrabold text-white shadow-lg transition active:scale-95"
            >
              <ArrowDown className="h-[15px] w-[15px] text-[#f5b841]" />
              <span className="tabular-nums">اضغط للسحب ({drawnCount} / 3)</span>
            </button>
          </div>

          {/* 3 Drawn Slots */}
          <div>
            <div className="grid grid-cols-3 gap-[10px]">
              {[0, 1, 2].map((slotIdx) => {
                const revealed = slotIdx < drawnCount
                const policy = cards[slotIdx]
                return (
                  <div
                    key={slotIdx}
                    className={`aspect-[2/3] overflow-hidden rounded-[14px] transition-all ${
                      revealed
                        ? policy === 'liberal'
                          ? 'border border-[#38bdf8] shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                          : 'border border-[#ef4444] shadow-[0_0_16px_rgba(239,68,68,0.28)]'
                        : 'border border-dashed border-white/15 bg-[#0c0c10]'
                    }`}
                  >
                    {revealed ? (
                      <img
                        src={HITLER_POLICY_CARDS[policy]}
                        alt={policy === 'liberal' ? 'قانون ليبرالي' : 'قانون فاشي'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-[6px] px-[6px] text-center">
                        <span className="tabular-nums flex size-[26px] items-center justify-center rounded-full bg-white/[0.08] text-[12px] font-bold text-[#cbd5e1]">
                          {slotIdx + 1}
                        </span>
                        <span className="text-[10px] text-[#6b7280]">
                          بانتظار السحب...
                        </span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            <p className="mt-[12px] text-center text-[11px] text-[#9ca3af]">
              تُعرض القوانين المسحوبة لك فقط قبل تمريرها للمستشار
            </p>
          </div>
        </div>
      </div>
    )
  }

  // 08B_President_Discard or 08C_Chancellor_Enact
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col items-center bg-[#050507] px-[16px] pb-[22px] pt-[18px]"
    >
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[340px]"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255,255,255,0.08) 0%, rgba(5,5,7,0) 100%)',
        }}
      />

      <div className="relative z-10 flex w-full max-w-[390px] flex-1 flex-col justify-between">
        {/* Top Bar */}
        <div>
          <div className="flex items-center justify-between gap-[6px]">
            <span className="tabular-nums whitespace-nowrap rounded-full border border-white/12 bg-[#121216] px-[9px] py-[4px] text-[10.5px] font-bold text-[#d1d5db]">
              {isPresidentPhase ? 'الخطوة 2 / 2' : 'قرار سري'}
            </span>

            <span
              className={`whitespace-nowrap rounded-full border px-[10px] py-[4px] text-[10.5px] font-bold ${
                isPresidentPhase
                  ? 'border-[#f5b8414d] bg-[#1a140bd9] text-[#fde68a]'
                  : 'border-[#38bdf84d] bg-[#0b1926] text-[#7dd3fc]'
              }`}
            >
              {isPresidentPhase
                ? 'الجلسة التشريعية • قرار الرئيس'
                : 'الجلسة التشريعية • قرار المستشار'}
            </span>

            <div className="flex items-center gap-[6px]">
              {onOpenRulebook && (
                <button
                  type="button"
                  onClick={onOpenRulebook}
                  aria-label="قواعد اللعبة"
                  className="figma-rim flex size-[34px] items-center justify-center rounded-full bg-[#121216] text-white"
                >
                  <BookOpen className="h-[15px] w-[15px]" />
                </button>
              )}
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق"
                  className="figma-rim flex size-[34px] items-center justify-center rounded-full bg-[#121216] text-white"
                >
                  <X className="h-[15px] w-[15px]" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-[14px] text-center">
            <h2 className="text-[21px] font-extrabold text-white">
              {isPresidentPhase
                ? 'اختر قانوناً واحداً لاستبعاده'
                : 'اختر قانوناً واحداً لإقراره'}
            </h2>
            <p className="mt-[4px] text-[12px] leading-[1.55] text-[#9ca3af]">
              {isPresidentPhase
                ? `سيتم تمرير القانونين المتبقيين سراً إلى المستشار ${chancellor?.nickname ?? ''}`
                : `مرّر لك الرئيس ${president?.nickname ?? ''} هذين القانونين سراً — سيتم إقرار اختيارك أمام المجلس.`}
            </p>
          </div>
        </div>

        {/* Cards Stage */}
        <div
          className={`my-auto grid items-center gap-[10px] py-[16px] ${
            cards.length === 3 ? 'grid-cols-3' : 'mx-auto w-full max-w-[300px] grid-cols-2'
          }`}
        >
          {cards.map((policy, idx) => {
            const isSelected = selectedIndex === idx
            return (
              <div key={idx} className="flex flex-col items-center gap-[8px]">
                {/* Top Status Pill */}
                <div className="min-h-[24px]">
                  {isSelected && (
                    <span
                      className={`inline-flex items-center gap-[4px] rounded-full px-[10px] py-[3px] text-[10px] font-extrabold ${
                        isPresidentPhase
                          ? 'border border-[#ef444466] bg-[#3b1216] text-[#fecaca]'
                          : policy === 'liberal'
                            ? 'border border-[#38bdf866] bg-[#0b2538] text-[#7dd3fc]'
                            : 'border border-[#ef444466] bg-[#3b1216] text-[#fecaca]'
                      }`}
                    >
                      {isPresidentPhase ? '✕ سيُستبعد سراً' : '✓ سيُقرّ أمام المجلس'}
                    </span>
                  )}
                </div>

                {/* Card */}
                <button
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`relative aspect-[2/3] w-full overflow-hidden rounded-[14px] border-2 transition-all ${
                    isSelected
                      ? isPresidentPhase
                        ? 'translate-y-[4px] border-[#ef4444] shadow-[0_0_24px_rgba(239,68,68,0.45)]'
                        : policy === 'liberal'
                          ? 'scale-[1.03] border-[#38bdf8] shadow-[0_0_24px_rgba(56,189,248,0.45)]'
                          : 'scale-[1.03] border-[#f5b841] shadow-[0_0_24px_rgba(245,184,65,0.45)]'
                      : 'border-white/15 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={HITLER_POLICY_CARDS[policy]}
                    alt={policy === 'liberal' ? 'قانون ليبرالي' : 'قانون فاشي'}
                    className="h-full w-full object-cover"
                  />
                </button>

                {/* Bottom Status Pill */}
                <div className="min-h-[24px]">
                  {!isSelected && (
                    <span
                      className={`inline-flex items-center gap-[4px] rounded-full border px-[9px] py-[3px] text-[9.5px] font-bold ${
                        isPresidentPhase
                          ? 'border-white/12 bg-[#14141a] text-[#d1d5db]'
                          : 'border-[#ef444433] bg-[#1e0d10] text-[#fca5a5]'
                      }`}
                    >
                      {isPresidentPhase ? 'يُمرّر للمستشار ←' : 'يُستبعد تلقائياً ✕'}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Bottom Actions */}
        <div className="space-y-[10px]">
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              if (isPresidentPhase) {
                onPresidentDiscard(selectedIndex)
              } else {
                onChancellorEnact(selectedIndex)
              }
            }}
            className="btn-gold-3d w-full rounded-full py-[14px] text-[14.5px] font-extrabold text-[#110d05] disabled:opacity-60"
          >
            {isPresidentPhase
              ? 'استبعاد القانون وتمرير الباقي (2) ←'
              : 'إقرار القانون المختار ✓'}
          </button>

          {isChancellorPhase && (
            <button
              type="button"
              disabled={!publicState.vetoUnlocked || submitting}
              onClick={onRequestVeto}
              className={`flex w-full items-center justify-between rounded-full border px-[14px] py-[10px] text-[11.5px] font-bold transition ${
                publicState.vetoUnlocked
                  ? 'border-[#ef444466] bg-[#240d10] text-[#fecaca] hover:bg-[#331216]'
                  : 'border-dashed border-[#ef444433] bg-[#120b0d] text-[#9ca3af] opacity-80'
              }`}
            >
              <span className="inline-flex items-center gap-[6px]">
                <Shield className="h-[14px] w-[14px] text-[#f5b841]" />
                طلب حق النقض (إلغاء القانونين)
              </span>
              <span className="inline-flex items-center gap-[4px] rounded-full border border-[#f5b84140] bg-[#1f170b] px-[9px] py-[2px] text-[10px] text-[#fde68a]">
                {publicState.vetoUnlocked ? (
                  'مُفعّل الآن'
                ) : (
                  <>
                    <Lock className="h-[10px] w-[10px]" />
                    يُفعّل عند 5 قوانين فاشية
                  </>
                )}
              </span>
            </button>
          )}

          <p className="flex items-center justify-center gap-[5px] text-center text-[10.5px] text-[#9ca3af]">
            <EyeOff className="h-[12px] w-[12px]" />
            {isPresidentPhase
              ? 'لن يعرف باقي اللاعبين ما هي القوانين التي سحبتها أو استبعدتها'
              : 'سيُكشف القانون المُقرّ للجميع فور التأكيد، ويُستبعد الآخر سراً.'}
          </p>
        </div>
      </div>
    </div>
  )
}
