import { useEffect, useState } from 'react'
import { ArrowDown, BookOpen, ChevronDown, EyeOff, Fingerprint, Lock, User, X } from 'lucide-react'
import type { HitlerPublicState, HitlerSecretState } from '../../lib/secretHitler/types'
import { playSfx } from '../../lib/sfx'
import { SwipeablePolicyCard } from './SwipeablePolicyCard'

interface LegislativePresidentModalProps {
  open: boolean
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  submitting: boolean
  onDiscard: (index: number) => void
  onOpenRulebook?: () => void
  onClose?: () => void
}

const ROLE_AR: Record<HitlerSecretState['myRole'], string> = {
  liberal: 'ليبرالي',
  fascist: 'فاشي',
  fuhrer: 'الفوهرر',
}

export function LegislativePresidentModal({
  open,
  publicState,
  secretState,
  myPlayerId,
  submitting,
  onDiscard,
  onOpenRulebook,
  onClose,
}: LegislativePresidentModalProps) {
  const [drawnCount, setDrawnCount] = useState(0)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [peeking, setPeeking] = useState(false)
  const [dropActive, setDropActive] = useState(false)

  useEffect(() => {
    setDrawnCount(0)
    setSelectedIndex(null)
    setDropActive(false)
  }, [open, publicState.round, publicState.phase])

  useEffect(() => {
    if (!peeking) return
    const hide = () => setPeeking(false)
    window.addEventListener('pointerup', hide)
    window.addEventListener('pointercancel', hide)
    window.addEventListener('blur', hide)
    return () => {
      window.removeEventListener('pointerup', hide)
      window.removeEventListener('pointercancel', hide)
      window.removeEventListener('blur', hide)
    }
  }, [peeking])

  if (!open) return null

  const president = publicState.players[publicState.presidentIndex]
  const chancellor = publicState.players.find(
    (p) => p.playerId === publicState.chancellorId
  )
  const isMePresident = president?.playerId === myPlayerId
  const cards = secretState.legislativeCards

  // 08D_Waiting_President_Legislative (106:2)
  if (!isMePresident) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="في انتظار الرئيس في الجلسة التشريعية"
        className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#050507cc] px-[16px] py-[22px] backdrop-blur-[7px]"
        onClick={onClose}
      >
        <div className="h-[10px]" />

        <div
          onClick={(e) => e.stopPropagation()}
          className="figma-rim-gold relative z-10 flex w-full max-w-[358px] flex-col items-center gap-[18px] overflow-visible rounded-[26px] bg-[#0d0d12e6] p-[20px] shadow-[0_18px_20px_rgba(0,0,0,0.88)] backdrop-blur-[13px]"
        >
          {/* Header_Status */}
          <div className="flex w-full flex-col items-center gap-[10px] text-center">
            <span className="tabular-nums inline-flex items-center gap-[6px] rounded-full border border-[#f59e0b8c] bg-[#22180acc] px-[12px] py-[5px] text-[11px] font-bold text-[#fde68a]">
              <Lock className="h-[11px] w-[11px]" />
              جلسة تشريع سرية • الخطوة 1 / 2
            </span>

            {/* Avatar_President_Active */}
            <div className="flex flex-col items-center">
              <div className="-mb-[10px] flex size-[58px] items-center justify-center rounded-full border-2 border-[#fbbf24f2] bg-[#121217f5] drop-shadow-[0_0_9px_rgba(245,158,11,0.55)]">
                <User className="h-[24px] w-[24px] text-[#fde68a]" />
              </div>
              <span className="relative z-10 rounded-full border border-[#fbbf24d9] bg-[#2a1c08f2] px-[10px] py-[2px] text-[10px] font-bold text-[#fde68a]">
                الرئيس
              </span>
            </div>

            <h2 className="text-[19px] font-bold text-white">
              الرئيس {president?.nickname ?? ''} يراجع القوانين...
            </h2>
            <p className="text-[12px] leading-[1.55] text-[#c4c9d4]">
              يسحب الرئيس 3 قوانين ويستبعد واحداً سراً قبل تمرير الباقي إلى
              المستشار {chancellor?.nickname ?? ''}.
            </p>
          </div>

          {/* Fan_3_Cards (08D 106:130) */}
          <div className="flex flex-col items-center gap-[12px]">
            <div className="flex items-center justify-center gap-[8px]">
              <div className="h-[110px] w-[76px] -rotate-6 overflow-hidden rounded-[10px] border border-[#f59e0b8c] shadow-[0_8px_16px_rgba(0,0,0,0.75)]">
                <img
                  src="/assets/secret-hitler/policy-back.png"
                  alt=""
                  className="size-full object-cover"
                />
              </div>
              <div className="h-[110px] w-[76px] overflow-hidden rounded-[10px] border border-[#f59e0b8c] shadow-[0_8px_16px_rgba(0,0,0,0.75)]">
                <img
                  src="/assets/secret-hitler/policy-back.png"
                  alt=""
                  className="size-full object-cover"
                />
              </div>
              <div className="h-[110px] w-[76px] rotate-6 overflow-hidden rounded-[10px] border border-[#f59e0b8c] shadow-[0_8px_16px_rgba(0,0,0,0.75)]">
                <img
                  src="/assets/secret-hitler/policy-back.png"
                  alt=""
                  className="size-full object-cover"
                />
              </div>
            </div>

            <div className="inline-flex items-center gap-[8px] rounded-full border border-[#f59e0b59] bg-[#18140eb8] px-[12px] py-[5px]">
              <span className="flex items-center gap-[3px]">
                <span className="size-[4px] animate-pulse rounded-full bg-[#fbbf24]" />
                <span className="size-[4px] animate-pulse rounded-full bg-[#fbbf24]" />
                <span className="size-[4px] animate-pulse rounded-full bg-[#fbbf24]" />
              </span>
              <span className="text-[11px] font-medium text-[#fde68a]">
                جاري اختيار قانون للاستبعاد
              </span>
            </div>
          </div>

          {/* Tracker_2Step_Legislative */}
          <div className="flex h-[52px] w-full items-center justify-between rounded-[14px] border border-[#ffffff24] bg-[#121319b8] px-[12px]">
            <div className="flex items-center gap-[6px]">
              <span className="size-[7px] rounded-full bg-[#fbbf24] shadow-[0_0_8px_#fbbf24]" />
              <span className="text-[10.5px] font-bold text-[#fde68a]">
                دور الرئيس (3 أوراق)
              </span>
            </div>
            <span className="text-[12px] font-bold text-[#9ca3af]">←</span>
            <div className="flex items-center gap-[6px]">
              <span className="size-[7px] rounded-full bg-white/25" />
              <span className="text-[10.5px] font-medium text-[#9ca3af]">
                دور المستشار (ورقتان)
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Secret Identity Peek Bar (106:148) */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 flex w-full max-w-[358px] flex-col items-center"
        >
          {peeking && (
            <div className="pointer-events-none absolute bottom-full mb-[10px] w-max max-w-[320px]">
              <div className="figma-rim-gold rounded-[16px] bg-[#0e0e13f5] px-[14px] py-[9px] text-center shadow-[0_14px_30px_rgba(0,0,0,0.9)]">
                <p className="text-[12.5px] font-extrabold text-white">
                  دورك: {ROLE_AR[secretState.myRole]} (
                  {secretState.myParty === 'liberal' ? 'ليبرالي' : 'فاشي'})
                </p>
                {secretState.knownFascists.length > 0 && (
                  <p className="mt-[2px] text-[10.5px] font-semibold text-[#fca5a5]">
                    الحلفاء:{' '}
                    {secretState.knownFascists
                      .map((f) => `${f.nickname}${f.role === 'fuhrer' ? ' (الفوهرر)' : ''}`)
                      .join('، ')}
                  </p>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onPointerDown={() => setPeeking(true)}
            onPointerUp={() => setPeeking(false)}
            onPointerLeave={() => setPeeking(false)}
            onPointerCancel={() => setPeeking(false)}
            onContextMenu={(e) => e.preventDefault()}
            className="flex h-[48px] w-full select-none touch-none items-center justify-center gap-[8px] rounded-[14px] border border-[#ffffff2e] bg-[#101116d1] text-[12.5px] font-semibold text-[#e5e7eb] transition active:scale-[0.98]"
          >
            <Fingerprint className="h-[15px] w-[15px] text-[#f5b841]" />
            هويتك السرية — اضغط مطوّلاً
          </button>
        </div>
      </div>
    )
  }

  // 08A_President_Draw (83:15) -> transitions to 08B_President_Discard once drawnCount === 3
  if (drawnCount < 3 && cards.length === 3) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="سحب 3 قوانين من رزمة المجلس"
        className="fixed inset-0 z-50 flex flex-col items-center bg-[#050507] px-[20px] py-[24px]"
      >
        {/* Wood Tabletop + Vignette */}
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
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(ellipse 56% 56% at 50% 53%, rgba(5,5,7,0.05) 0%, rgba(5,5,7,0.35) 48%, rgba(5,5,7,0.88) 100%)',
          }}
        />

        <div className="relative z-10 flex h-full w-full max-w-[350px] flex-col items-center justify-between md:max-w-[440px]">
          {/* Top_HUD_Header */}
          <div className="w-full space-y-[14px]">
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-[#f5c45273] bg-[#f5c45224] px-[14px] py-[7px] text-[11px] font-bold text-[#fde68a] drop-shadow-[0_6px_7px_rgba(0,0,0,0.5)]">
                الجلسة التشريعية • دور الرئيس
              </span>
              <div className="flex items-center gap-[6px]">
                {onOpenRulebook && (
                  <button
                    type="button"
                    onClick={onOpenRulebook}
                    aria-label="قواعد اللعبة"
                    className="flex size-[36px] items-center justify-center rounded-full border border-[#ffffff57] bg-[#0a0a0dcc] text-white"
                  >
                    <BookOpen className="h-[15px] w-[15px]" />
                  </button>
                )}
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="إغلاق"
                    className="flex size-[36px] items-center justify-center rounded-full border border-[#ffffff57] bg-[#0a0a0dcc] text-white"
                  >
                    <X className="h-[15px] w-[15px]" />
                  </button>
                )}
              </div>
            </div>

            <div className="text-center">
              <h2 className="text-[22px] font-extrabold text-white">
                اسحب 3 قوانين من رزمة المجلس
              </h2>
              <p className="mt-[4px] inline-flex items-center gap-[5px] text-[12px] text-[#c4c9d4]">
                <EyeOff className="h-[13px] w-[13px] text-[#f5b841]" />
                تأكد أن لا أحد ينظر إلى شاشتك
              </p>
            </div>
          </div>

          {/* Central Deck */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => {
                playSfx('card-flip')
                setDrawnCount((c) => Math.min(3, c + 1))
              }}
              className="group relative w-[166px] transition-transform active:scale-95"
            >
              <div className="figma-rim-gold aspect-[2/3] w-full overflow-hidden rounded-[18px] bg-[#0e0e13] shadow-[0_20px_42px_rgba(0,0,0,0.88)]">
                <img
                  src="/assets/secret-hitler/policy-back.png"
                  alt="قانون سري"
                  className="size-full object-cover"
                />
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                playSfx('card-flip')
                setDrawnCount((c) => Math.min(3, c + 1))
              }}
              className="figma-rim mt-[16px] inline-flex items-center gap-[8px] rounded-full bg-[#14141a] px-[20px] py-[10px] text-[13px] font-extrabold text-white shadow-lg transition active:scale-95"
            >
              <ArrowDown className="h-[15px] w-[15px] text-[#f5b841]" />
              <span className="tabular-nums">اضغط للسحب ({drawnCount} / 3)</span>
            </button>
          </div>

          {/* 3 Drawn Slots */}
          <div className="w-full">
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
                        src={
                          policy === 'liberal'
                            ? '/assets/secret-hitler/liberal-policy.png'
                            : '/assets/secret-hitler/fascist-policy.png'
                        }
                        alt={policy === 'liberal' ? 'قانون ليبرالي' : 'قانون فاشي'}
                        className="size-full object-cover"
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

  // 08B_President_Discard (85:2)
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="اختيار قانون لاستبعاده — الرئيس"
      className="fixed inset-0 z-50 flex flex-col items-center bg-[#050507] px-[18px] py-[22px]"
    >
      {/* Wood Tabletop + Vignette */}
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
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 56% 56% at 50% 53%, rgba(5,5,7,0.05) 0%, rgba(5,5,7,0.35) 48%, rgba(5,5,7,0.88) 100%)',
        }}
      />

      <div className="relative z-10 flex h-full w-full max-w-[354px] flex-col justify-between md:max-w-[460px]">
        {/* Header */}
        <div>
          <div className="flex items-center justify-between gap-[6px]">
            <span className="tabular-nums whitespace-nowrap rounded-full border border-white/12 bg-[#121216] px-[10px] py-[5px] text-[10.5px] font-bold text-[#d1d5db]">
              الخطوة 2 / 2
            </span>
            <span className="whitespace-nowrap rounded-full border border-[#f5c45273] bg-[#f5c45224] px-[12px] py-[5px] text-[10.5px] font-bold text-[#fde68a]">
              الجلسة التشريعية • قرار الرئيس
            </span>
            <div className="flex items-center gap-[5px]">
              {onOpenRulebook && (
                <button
                  type="button"
                  onClick={onOpenRulebook}
                  aria-label="قواعد اللعبة"
                  className="flex size-[34px] items-center justify-center rounded-full border border-[#ffffff57] bg-[#0a0a0dcc] text-white"
                >
                  <BookOpen className="h-[15px] w-[15px]" />
                </button>
              )}
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق"
                  className="flex size-[34px] items-center justify-center rounded-full border border-[#ffffff57] bg-[#0a0a0dcc] text-white"
                >
                  <X className="h-[15px] w-[15px]" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-[14px] text-center">
            <h2 className="text-[21px] font-extrabold text-white">
              اختر قانوناً واحداً لاستبعاده
            </h2>
            <p className="mt-[4px] text-[12px] text-[#c4c9d4]">
              سيتم تمرير القانونين المتبقيين سراً إلى المستشار{' '}
              {chancellor?.nickname ?? ''}
            </p>
          </div>
        </div>

        {/* 3 Swipeable Policy Cards (08B) */}
        <div className="my-auto py-[12px]">
          <div className="grid grid-cols-3 gap-[10px] overflow-visible">
            {cards.map((policy, idx) => {
              const isSelected = selectedIndex === idx
              return (
                <div key={`${publicState.round}-${idx}`} className="flex flex-col items-center gap-[7px] overflow-visible">
                  <div className="min-h-[22px]">
                    {isSelected && (
                      <span className="inline-flex items-center gap-[3px] whitespace-nowrap rounded-full border border-[#ef444466] bg-[#3b1216] px-[8px] py-[2px] text-[9.5px] font-extrabold text-[#fecaca]">
                        ✕ سيُستبعد سراً
                      </span>
                    )}
                  </div>

                  <div className="w-full overflow-visible">
                    <SwipeablePolicyCard
                      policy={policy}
                      index={idx}
                      isSelected={isSelected}
                      disabled={submitting}
                      badgeLabel="استبعاد"
                      badgeClassName="bg-[#dc2626]"
                      selectedBorderClassName="border-[#ef4444] shadow-[0_0_22px_rgba(239,68,68,0.45)]"
                      tiltDeg={idx === 0 ? -3 : idx === 2 ? 3 : 0}
                      onSelect={setSelectedIndex}
                      onSwipeCommit={onDiscard}
                      onThresholdChange={setDropActive}
                    />
                  </div>

                  <div className="min-h-[22px]">
                    {selectedIndex !== null && !isSelected && (
                      <span className="inline-flex items-center whitespace-nowrap rounded-full border border-white/12 bg-[#14141a] px-[7px] py-[2px] text-[9px] font-bold text-[#d1d5db]">
                        يُمرّر للمستشار ←
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Downward Swipe Hint / Drop Zone */}
          <div
            className={`mt-[12px] flex items-center justify-center gap-[6px] rounded-[12px] border py-[6px] transition-colors ${
              dropActive
                ? 'border-[#ef4444] bg-[#2a0f12] text-[#fecaca] shadow-[0_0_18px_rgba(239,68,68,0.35)]'
                : 'border-dashed border-white/15 bg-white/[0.03] text-[#c4c9d4]'
            }`}
          >
            <ChevronDown
              className={`h-[14px] w-[14px] ${
                dropActive ? 'text-[#f87171]' : 'animate-bounce text-[#f5b841]'
              }`}
            />
            <span className="text-[10.5px] font-bold">
              {dropActive
                ? 'أفلت البطاقة لاستبعادها سراً'
                : 'اسحب البطاقة للأسفل للاستبعاد أو اضغط للاختيار'}
            </span>
          </div>
        </div>

        {/* Bottom CTA + Secret Peek */}
        <div className="space-y-[10px]">
          <button
            type="button"
            disabled={selectedIndex === null || submitting}
            onClick={() => {
              if (selectedIndex === null) return
              playSfx('card-swipe')
              onDiscard(selectedIndex)
            }}
            className="btn-gold-3d w-full rounded-full py-[14px] text-[14px] font-extrabold text-[#110d05] disabled:opacity-45"
          >
            استبعاد القانون وتمرير الباقي (2) ←
          </button>

          <p className="flex items-center justify-center gap-[5px] text-center text-[10.5px] text-[#9ca3af]">
            <EyeOff className="h-[12px] w-[12px]" />
            لن يعرف باقي اللاعبين ما هي القوانين التي سحبتها أو استبعدتها
          </p>
        </div>
      </div>
    </div>
  )
}
