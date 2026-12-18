import { useEffect, useState } from 'react'
import { agreeVerb } from '../../lib/arabicGrammar'
import {
  Ban,
  BookOpen,
  Check,
  ChevronDown,
  EyeOff,
  Fingerprint,
  Lock,
  Shield,
  User,
  X,
} from 'lucide-react'
import type { HitlerPublicState, HitlerSecretState } from '../../lib/secretHitler/types'
import { playSfx } from '../../lib/sfx'
import { SwipeablePolicyCard } from './SwipeablePolicyCard'

interface LegislativeChancellorModalProps {
  open: boolean
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  submitting: boolean
  onEnact: (index: number) => void
  onRequestVeto: () => void
  onRespondVeto: (accept: boolean) => void
  onOpenRulebook?: () => void
  onClose?: () => void
}

const ROLE_AR: Record<HitlerSecretState['myRole'], string> = {
  liberal: 'ليبرالي',
  fascist: 'فاشي',
  fuhrer: 'الفوهرر',
}

export function LegislativeChancellorModal({
  open,
  publicState,
  secretState,
  myPlayerId,
  submitting,
  onEnact,
  onRequestVeto,
  onRespondVeto,
  onOpenRulebook,
  onClose,
}: LegislativeChancellorModalProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [peeking, setPeeking] = useState(false)
  const [dropActive, setDropActive] = useState(false)

  useEffect(() => {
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
  const isMeChancellor = publicState.chancellorId === myPlayerId
  const cards = secretState.legislativeCards
  const canVeto = publicState.fascistPolicies >= 5 || publicState.vetoUnlocked

  // President responding to Veto request
  if (publicState.vetoRequested && isMePresident) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="طلب حق النقض — الرئيس"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507cc] px-[16px] backdrop-blur-[7px]"
      >
        <div className="figma-rim-gold w-full max-w-[358px] rounded-[26px] bg-[#0e0e13] p-[22px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.92)]">
          <div className="mx-auto flex size-[48px] items-center justify-center rounded-full border border-[#f5b8414d] bg-[#1a140b]">
            <Ban className="h-[22px] w-[22px] text-[#fbbf24]" />
          </div>
          <h2 className="mt-[12px] text-[18px] font-extrabold text-white">
            طلب حق النقض (فيتو)
          </h2>
          <p className="mt-[6px] text-[12px] leading-[1.6] text-[#cbd5e1]">
            المستشار {chancellor?.nickname ?? ''} يطلب نقض القانونين المتبقيين.
            الموافقة تستبعدهما وترفع مؤشر الفوضى بمقدار 1.
          </p>

          <div className="mt-[18px] grid grid-cols-2 gap-[10px]">
            <button
              type="button"
              disabled={submitting}
              onClick={() => onRespondVeto(true)}
              className="btn-gold-3d flex items-center justify-center gap-[6px] rounded-full py-[12px] text-[13px] font-extrabold text-[#110d05]"
            >
              <Check className="h-[15px] w-[15px]" />
              الموافقة على النقض
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => onRespondVeto(false)}
              className="btn-crimson-3d flex items-center justify-center gap-[6px] rounded-full py-[12px] text-[13px] font-extrabold text-white"
            >
              <X className="h-[15px] w-[15px]" />
              رفض النقض
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 08E_Waiting_Chancellor_Legislative (107:2)
  if (!isMeChancellor || publicState.vetoRequested || cards.length !== 2) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="في انتظار المستشار في الجلسة التشريعية"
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
            <span className="tabular-nums inline-flex items-center gap-[6px] rounded-full border border-[#38bdf88c] bg-[#0b1926cc] px-[12px] py-[5px] text-[11px] font-bold text-[#7dd3fc]">
              <Lock className="h-[11px] w-[11px]" />
              جلسة تشريع سرية • الخطوة 2 / 2
            </span>

            {/* Avatar_Chancellor_Active */}
            <div className="flex flex-col items-center">
              <div className="-mb-[10px] flex size-[58px] items-center justify-center rounded-full border-2 border-[#38bdf8f2] bg-[#121217f5] drop-shadow-[0_0_9px_rgba(56,189,248,0.5)]">
                <User className="h-[24px] w-[24px] text-[#7dd3fc]" />
              </div>
              <span className="relative z-10 rounded-full border border-[#38bdf8d9] bg-[#0b2333f2] px-[10px] py-[2px] text-[10px] font-bold text-[#bae6fd]">
                المستشار
              </span>
            </div>

            <h2 className="text-[19px] font-bold text-white">
              {publicState.vetoRequested
                ? `بانتظار رد الرئيس ${president?.nickname ?? ''}...`
                : `المستشار ${chancellor?.nickname ?? ''} ${agreeVerb(chancellor?.nickname, 'يختار', 'تختار')} القانون...`}
            </h2>
            <p className="text-[12px] leading-[1.55] text-[#c4c9d4]">
              {publicState.vetoRequested
                ? 'طلب المستشار حق النقض لإلغاء القانونين، وبانتظار موافقة الرئيس.'
                : `${agreeVerb(chancellor?.nickname, 'استلم', 'استلمت')} قانونين من الرئيس ${president?.nickname ?? ''} ${agreeVerb(chancellor?.nickname, 'ويقرر', 'وتقرر')} الآن أي قانون سيُقرّ أمام المجلس.`}
            </p>
          </div>

          {/* Fan_2_Cards (08E) */}
          <div className="flex flex-col items-center gap-[12px]">
            <div className="flex items-center justify-center gap-[10px]">
              <div className="h-[112px] w-[78px] -rotate-3 overflow-hidden rounded-[10px] border border-[#38bdf88c] shadow-[0_8px_16px_rgba(0,0,0,0.75)]">
                <img
                  src="/assets/secret-hitler/policy-back.png"
                  alt=""
                  className="size-full object-cover"
                />
              </div>
              <div className="h-[112px] w-[78px] rotate-3 overflow-hidden rounded-[10px] border border-[#38bdf88c] shadow-[0_8px_16px_rgba(0,0,0,0.75)]">
                <img
                  src="/assets/secret-hitler/policy-back.png"
                  alt=""
                  className="size-full object-cover"
                />
              </div>
            </div>

            <div className="inline-flex items-center gap-[8px] rounded-full border border-[#38bdf859] bg-[#0b1520b8] px-[12px] py-[5px]">
              <span className="flex items-center gap-[3px]">
                <span className="size-[4px] animate-pulse rounded-full bg-[#38bdf8]" />
                <span className="size-[4px] animate-pulse rounded-full bg-[#38bdf8]" />
                <span className="size-[4px] animate-pulse rounded-full bg-[#38bdf8]" />
              </span>
              <span className="text-[11px] font-medium text-[#bae6fd]">
                بانتظار إقرار القانون النهائي
              </span>
            </div>
          </div>

          {/* Tracker_2Step_Legislative */}
          <div className="flex h-[52px] w-full items-center justify-between rounded-[14px] border border-[#ffffff24] bg-[#121319b8] px-[12px]">
            <div className="flex items-center gap-[5px]">
              <Check className="h-[12px] w-[12px] text-[#34d399]" />
              <span className="text-[10.5px] font-bold text-[#6ee7b7]">
                دور الرئيس (تم)
              </span>
            </div>
            <span className="text-[12px] font-bold text-[#9ca3af]">←</span>
            <div className="flex items-center gap-[6px]">
              <span className="size-[7px] rounded-full bg-[#38bdf8] shadow-[0_0_8px_#38bdf8]" />
              <span className="text-[10.5px] font-bold text-[#7dd3fc]">
                دور المستشار (ورقتان)
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Secret Identity Peek Bar */}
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

  // 08C_Chancellor_Enact (92:2)
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="اختيار قانون لإقراره — المستشار"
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

      <div className="relative z-10 flex h-full w-full max-w-[354px] flex-col justify-between md:max-w-[440px]">
        {/* Header */}
        <div>
          <div className="flex items-center justify-between gap-[8px]">
            <span className="rounded-full border border-[#38bdf84d] bg-[#0b1926] px-[12px] py-[5px] text-[10.5px] font-bold text-[#7dd3fc]">
              الجلسة التشريعية • قرار المستشار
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
              اختر قانوناً واحداً لإقراره
            </h2>
            <p className="mt-[4px] text-[12px] leading-[1.55] text-[#c4c9d4]">
              مرّر لك الرئيس {president?.nickname ?? ''} هذين القانونين سراً —
              سيتم إقرار اختيارك أمام المجلس.
            </p>
          </div>
        </div>

        {/* 2 Swipeable Policy Cards (08C) */}
        <div className="my-auto py-[12px]">
          <div className="mx-auto grid max-w-[280px] grid-cols-2 gap-[14px] overflow-visible">
            {cards.map((policy, idx) => {
              const isSelected = selectedIndex === idx
              return (
                <div
                  key={`${publicState.round}-${idx}`}
                  className="flex flex-col items-center gap-[7px] overflow-visible"
                >
                  <div className="min-h-[22px]">
                    {isSelected && (
                      <span
                        className={`inline-flex items-center gap-[3px] whitespace-nowrap rounded-full border px-[9px] py-[2px] text-[9.5px] font-extrabold ${
                          policy === 'liberal'
                            ? 'border-[#38bdf866] bg-[#0b2538] text-[#7dd3fc]'
                            : 'border-[#f5b84166] bg-[#2a1d0b] text-[#fde68a]'
                        }`}
                      >
                        ✓ سيُقرّ أمام المجلس
                      </span>
                    )}
                  </div>

                  <div className="w-full overflow-visible">
                    <SwipeablePolicyCard
                      policy={policy}
                      index={idx}
                      isSelected={isSelected}
                      disabled={submitting}
                      badgeLabel="إقرار"
                      badgeClassName={policy === 'liberal' ? 'bg-[#0284c7]' : 'bg-[#d97706]'}
                      selectedBorderClassName={
                        policy === 'liberal'
                          ? 'border-[#38bdf8] shadow-[0_0_22px_rgba(56,189,248,0.45)]'
                          : 'border-[#f5b841] shadow-[0_0_22px_rgba(245,184,65,0.45)]'
                      }
                      tiltDeg={idx === 0 ? -3 : 3}
                      onSelect={setSelectedIndex}
                      onSwipeCommit={onEnact}
                      onThresholdChange={setDropActive}
                    />
                  </div>

                  <div className="min-h-[22px]">
                    {selectedIndex !== null && !isSelected && (
                      <span className="inline-flex items-center whitespace-nowrap rounded-full border border-[#ef444433] bg-[#1e0d10] px-[8px] py-[2px] text-[9px] font-bold text-[#fca5a5]">
                        يُستبعد تلقائياً ✕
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
                ? 'border-[#f5b841] bg-[#21190b] text-[#fde68a] shadow-[0_0_18px_rgba(245,184,65,0.35)]'
                : 'border-dashed border-white/15 bg-white/[0.03] text-[#c4c9d4]'
            }`}
          >
            <ChevronDown
              className={`h-[14px] w-[14px] ${
                dropActive ? 'text-[#fbbf24]' : 'animate-bounce text-[#f5b841]'
              }`}
            />
            <span className="text-[10.5px] font-bold">
              {dropActive
                ? 'أفلت البطاقة لإقرارها أمام المجلس'
                : 'اسحب البطاقة للأسفل للإقرار أو اضغط للاختيار'}
            </span>
          </div>
        </div>

        {/* Bottom CTA + Veto Bar (08C) */}
        <div className="space-y-[10px]">
          <button
            type="button"
            disabled={selectedIndex === null || submitting}
            onClick={() => {
              if (selectedIndex === null) return
              playSfx('card-swipe')
              onEnact(selectedIndex)
            }}
            className="btn-gold-3d w-full rounded-full py-[14px] text-[14.5px] font-extrabold text-[#110d05] disabled:opacity-45"
          >
            إقرار القانون المختار ✓
          </button>

          <button
            type="button"
            disabled={!canVeto || submitting}
            onClick={onRequestVeto}
            className={`flex w-full items-center justify-between rounded-full border px-[14px] py-[10px] text-[11px] font-bold transition ${
              canVeto
                ? 'border-[#ef444466] bg-[#240d10] text-[#fecaca] hover:bg-[#331216]'
                : 'border-dashed border-[#ef444433] bg-[#120b0d] text-[#9ca3af] opacity-80'
            }`}
          >
            <span className="inline-flex items-center gap-[6px]">
              <Shield className="h-[14px] w-[14px] text-[#f5b841]" />
              طلب حق النقض (إلغاء القانونين)
            </span>
            <span className="inline-flex items-center gap-[4px] rounded-full border border-[#f5b84140] bg-[#1f170b] px-[9px] py-[2px] text-[9.5px] text-[#fde68a]">
              {canVeto ? (
                'مُفعّل الآن'
              ) : (
                <>
                  <Lock className="h-[10px] w-[10px]" />
                  يُفعّل عند 5 قوانين فاشية
                </>
              )}
            </span>
          </button>

          <p className="flex items-center justify-center gap-[5px] text-center text-[10.5px] text-[#9ca3af]">
            <EyeOff className="h-[12px] w-[12px]" />
            سيُكشف القانون المُقرّ للجميع فور التأكيد، ويُستبعد الآخر سراً.
          </p>
        </div>
      </div>
    </div>
  )
}
