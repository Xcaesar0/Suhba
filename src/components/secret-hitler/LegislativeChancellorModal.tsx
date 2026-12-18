import { useEffect, useState } from 'react'
import { Ban, Check, ChevronDown, Clock, Fingerprint, X } from 'lucide-react'
import type { HitlerPublicState, HitlerSecretState } from '../../lib/secretHitler/types'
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
  onClose?: () => void
}

const ROLE_AR: Record<HitlerSecretState['myRole'], string> = {
  liberal: 'ليبرالي',
  fascist: 'فاشي',
  fuhrer: 'الفوهر',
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الجلسة التشريعية — المستشار"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050507]/[0.86] px-[16px] backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Centered radial ambient glow (no top ray cone) */}
      <div
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.12) 0%, rgba(5,5,7,0) 70%)',
        }}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="figma-rim-gold relative z-10 w-full max-w-[366px] overflow-visible rounded-[26px] bg-[#0e0e13] p-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-[10px]">
          <div>
            <span className="inline-block rounded-full border border-[#38bdf84d] bg-[#0b1926] px-[11px] py-[3px] text-[10.5px] font-bold text-[#7dd3fc]">
              الجلسة التشريعية • المستشار
            </span>
            <h2 className="mt-[8px] text-[17.5px] font-extrabold text-white">
              {publicState.vetoRequested && isMePresident
                ? 'طلب حق النقض (فيتو)'
                : isMeChancellor && !publicState.vetoRequested
                  ? 'اختر السياسة التي تريد تمريرها'
                  : 'قرار المستشار النهائي'}
            </h2>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white transition hover:bg-white/[0.12]"
            >
              <X className="h-[15px] w-[15px]" />
            </button>
          )}
        </div>

        {/* President responding to Veto */}
        {publicState.vetoRequested && isMePresident ? (
          <div className="mt-[14px]">
            <p className="text-[12px] leading-[1.6] text-[#cbd5e1]">
              المستشار {chancellor?.nickname ?? ''} يطلب نقض البطاقتين المتبقيتين.
              الموافقة تستبعد البطاقتين وترفع مؤشر الفوضى بمقدار 1.
            </p>
            <div className="mt-[16px] grid grid-cols-2 gap-[10px]">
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
        ) : isMeChancellor && !publicState.vetoRequested && cards.length === 2 ? (
          <>
            <p className="mt-[4px] text-[11.5px] text-[#9ca3af]">
              ستُقرّ السياسة المختارة أمام المجلس وتُستبعد الأخرى سراً.
            </p>

            {/* 2 Interactive Swipeable Policy Cards */}
            <div className="mx-auto mt-[16px] grid max-w-[260px] grid-cols-2 gap-[12px] overflow-visible">
              {cards.map((policy, idx) => (
                <SwipeablePolicyCard
                  key={`${publicState.round}-${idx}`}
                  policy={policy}
                  index={idx}
                  isSelected={selectedIndex === idx}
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
              ))}
            </div>

            {/* Downward Swipe Hint / Glowing Drop Zone */}
            <div
              className={`mt-[12px] flex items-center justify-center gap-[6px] rounded-[12px] border py-[6px] transition-colors ${
                dropActive
                  ? 'border-[#f5b841] bg-[#21190b] text-[#fde68a] shadow-[0_0_18px_rgba(245,184,65,0.35)]'
                  : 'border-dashed border-white/12 bg-white/[0.02] text-[#9ca3af]'
              }`}
            >
              <ChevronDown
                className={`h-[14px] w-[14px] ${
                  dropActive ? 'text-[#fbbf24]' : 'animate-bounce text-[#f5b841]'
                }`}
              />
              <span className="text-[10.5px] font-bold">
                {dropActive
                  ? 'أفلت البطاقة لإقرارها على الطاولة'
                  : 'اسحب البطاقة للأسفل لوضعها على الطاولة'}
              </span>
            </div>

            <button
              type="button"
              disabled={selectedIndex === null || submitting}
              onClick={() => {
                if (selectedIndex === null) return
                onEnact(selectedIndex)
              }}
              className="btn-gold-3d mt-[12px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05] disabled:opacity-45"
            >
              إقرار السياسة المختارة
            </button>

            {canVeto && (
              <button
                type="button"
                disabled={submitting}
                onClick={onRequestVeto}
                className="mt-[10px] flex w-full items-center justify-center gap-[6px] rounded-full border border-[#ef444466] bg-[#240d10] py-[11px] text-[12.5px] font-bold text-[#fecaca] transition hover:bg-[#331216] disabled:opacity-50"
              >
                <Ban className="h-[14px] w-[14px]" />
                طلب حق النقض (فيتو)
              </button>
            )}
          </>
        ) : (
          <div className="mt-[18px] flex flex-col items-center rounded-[18px] border border-white/10 bg-[#14141a] px-[16px] py-[22px] text-center">
            <div className="flex size-[44px] items-center justify-center rounded-full border border-[#38bdf84d] bg-[#0b1926]">
              <Clock className="h-[20px] w-[20px] text-[#7dd3fc]" />
            </div>
            <p className="mt-[12px] text-[13.5px] font-bold text-white">
              {publicState.vetoRequested
                ? `بانتظار قرار الرئيس ${president?.nickname ?? ''} بشأن النقض...`
                : `المستشار ${chancellor?.nickname ?? ''} يختار السياسة النهائية...`}
            </p>
            <p className="mt-[4px] text-[11.5px] text-[#9ca3af]">
              ستُكشف السياسة المُقرّة لجميع أعضاء المجلس فور تأكيدها.
            </p>
          </div>
        )}
      </div>

      {/* Bottom Secret Role Quick-Peek */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 mt-[14px] flex flex-col items-center"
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
                    .map((f) => `${f.nickname}${f.role === 'fuhrer' ? ' (الفوهر)' : ''}`)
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
          className="flex select-none touch-none items-center gap-[8px] rounded-full border border-white/25 bg-[#121217]/95 px-[18px] py-[9px] shadow-[0_8px_20px_rgba(0,0,0,0.75)] transition active:scale-95"
        >
          <Fingerprint className="h-[15px] w-[15px] text-[#f5b841]" />
          <span className="text-[11.5px] font-bold text-white">هويتك السرية</span>
          <span className="text-[10px] font-medium text-[#fbbf24]">
            (اضغط مطولاً)
          </span>
        </button>
      </div>
    </div>
  )
}
