import { useEffect, useState } from 'react'
import { ChevronDown, Clock, Fingerprint, X } from 'lucide-react'
import type { HitlerPublicState, HitlerSecretState } from '../../lib/secretHitler/types'
import { SwipeablePolicyCard } from './SwipeablePolicyCard'

interface LegislativePresidentModalProps {
  open: boolean
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  submitting: boolean
  onDiscard: (index: number) => void
  onClose?: () => void
}

const ROLE_AR: Record<HitlerSecretState['myRole'], string> = {
  liberal: 'ليبرالي',
  fascist: 'فاشي',
  fuhrer: 'الفوهر',
}

export function LegislativePresidentModal({
  open,
  publicState,
  secretState,
  myPlayerId,
  submitting,
  onDiscard,
  onClose,
}: LegislativePresidentModalProps) {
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
  const isMePresident = president?.playerId === myPlayerId
  const cards = secretState.legislativeCards

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الجلسة التشريعية — الرئيس"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050507]/[0.86] px-[16px] backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Centered radial ambient glow (no top ray cone) */}
      <div
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(245,184,65,0.12) 0%, rgba(5,5,7,0) 70%)',
        }}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="figma-rim-gold relative z-10 w-full max-w-[366px] overflow-visible rounded-[26px] bg-[#0e0e13] p-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-[10px]">
          <div>
            <span className="inline-block rounded-full border border-[#f5b8414d] bg-[#1a140bd9] px-[11px] py-[3px] text-[10.5px] font-bold text-[#fde68a]">
              الجلسة التشريعية • الرئيس
            </span>
            <h2 className="mt-[8px] text-[17.5px] font-extrabold text-white">
              {isMePresident
                ? 'اختر سياسة واحدة للتخلص منها'
                : 'مراجعة السياسات السرية'}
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

        {isMePresident && cards.length === 3 ? (
          <>
            <p className="mt-[4px] text-[11.5px] text-[#9ca3af]">
              ستُمرّر البطاقتان المتبقيتان سراً إلى المستشار.
            </p>

            {/* 3 Interactive Swipeable Policy Cards */}
            <div className="mt-[16px] grid grid-cols-3 gap-[10px] overflow-visible">
              {cards.map((policy, idx) => (
                <SwipeablePolicyCard
                  key={`${publicState.round}-${idx}`}
                  policy={policy}
                  index={idx}
                  isSelected={selectedIndex === idx}
                  disabled={submitting}
                  badgeLabel="تخلّص"
                  badgeClassName="bg-[#dc2626]"
                  selectedBorderClassName="border-[#ef4444] shadow-[0_0_22px_rgba(239,68,68,0.45)]"
                  tiltDeg={idx === 0 ? -3 : idx === 2 ? 3 : 0}
                  onSelect={setSelectedIndex}
                  onSwipeCommit={onDiscard}
                  onThresholdChange={setDropActive}
                />
              ))}
            </div>

            {/* Downward Swipe Hint / Glowing Drop Zone */}
            <div
              className={`mt-[12px] flex items-center justify-center gap-[6px] rounded-[12px] border py-[6px] transition-colors ${
                dropActive
                  ? 'border-[#ef4444] bg-[#2a0f12] text-[#fecaca] shadow-[0_0_18px_rgba(239,68,68,0.35)]'
                  : 'border-dashed border-white/12 bg-white/[0.02] text-[#9ca3af]'
              }`}
            >
              <ChevronDown
                className={`h-[14px] w-[14px] ${
                  dropActive ? 'text-[#f87171]' : 'animate-bounce text-[#f5b841]'
                }`}
              />
              <span className="text-[10.5px] font-bold">
                {dropActive
                  ? 'أفلت البطاقة للتخلص منها على الطاولة'
                  : 'اسحب البطاقة للأسفل لوضعها على الطاولة'}
              </span>
            </div>

            <button
              type="button"
              disabled={selectedIndex === null || submitting}
              onClick={() => {
                if (selectedIndex === null) return
                onDiscard(selectedIndex)
              }}
              className="btn-gold-3d mt-[12px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05] disabled:opacity-45"
            >
              تأكيد التخلص وتمرير البطاقتين
            </button>
          </>
        ) : (
          <div className="mt-[18px] flex flex-col items-center rounded-[18px] border border-white/10 bg-[#14141a] px-[16px] py-[22px] text-center">
            <div className="flex size-[44px] items-center justify-center rounded-full border border-[#f5b8414d] bg-[#1a140b]">
              <Clock className="h-[20px] w-[20px] text-[#f5b841]" />
            </div>
            <p className="mt-[12px] text-[13.5px] font-bold text-white">
              الرئيس {president?.nickname ?? ''} يراجع 3 سياسات سراً...
            </p>
            <p className="mt-[4px] text-[11.5px] text-[#9ca3af]">
              سيتخلص من سياسة واحدة ويمرّر الاثنتين المتبقيتين للمستشار.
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
