import { useEffect, useState } from 'react'
import { Check, Clock, Fingerprint, Lock, User, Vote, X } from 'lucide-react'
import type {
  HitlerPublicState,
  HitlerSecretState,
  VoteChoice,
} from '../../lib/secretHitler/types'

interface VotingBallotModalProps {
  open: boolean
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  submitting: boolean
  onCastVote: (vote: VoteChoice) => void
  onClose?: () => void
}

const ROLE_AR: Record<HitlerSecretState['myRole'], string> = {
  liberal: 'ليبرالي',
  fascist: 'فاشي',
  fuhrer: 'الفوهرر',
}

export function VotingBallotModal({
  open,
  publicState,
  secretState,
  myPlayerId,
  submitting,
  onCastVote,
  onClose,
}: VotingBallotModalProps) {
  const [selectedVote, setSelectedVote] = useState<VoteChoice>('ja')
  const [peeking, setPeeking] = useState(false)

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
  const candidate = publicState.players.find(
    (p) => p.playerId === publicState.chancellorCandidateId
  )
  const me = publicState.players.find((p) => p.playerId === myPlayerId)
  const alivePlayers = publicState.players.filter((p) => p.alive)
  const votedCount = alivePlayers.filter((p) => p.hasVoted).length

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="التصويت على الحكومة المقترحة"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050507]/[0.84] px-[16px] backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Soft centered radial ambient glow behind modal (NO top ray cone) */}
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
        className="figma-rim-gold relative z-10 w-full max-w-[358px] overflow-visible rounded-[26px] bg-[#0e0e13] p-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-[10px]">
          <div>
            <span className="inline-block rounded-full border border-[#f5b8414d] bg-[#1a140bd9] px-[11px] py-[3px] text-[10.5px] font-bold text-[#fde68a]">
              تصويت المجلس • سري
            </span>
            <h2 className="mt-[8px] text-[17.5px] font-extrabold text-white">
              التصويت على الحكومة المقترحة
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

        {/* Government Summary Row (RTL) */}
        <div className="mt-[14px] flex items-center justify-between gap-[8px] rounded-[16px] border border-white/10 bg-[#14141af2] px-[12px] py-[10px]">
          <div className="flex min-w-0 flex-1 items-center gap-[8px]">
            <span className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-[#f5b84166] bg-[#1a140b]">
              <User className="h-[14px] w-[14px] text-[#fde68a]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-extrabold text-white">
                {president?.playerId === myPlayerId ? 'أنت' : president?.nickname}
              </p>
              <span className="inline-block rounded-full border border-[#f5b8414d] bg-[#2a1f0a] px-[7px] py-[1px] text-[9.5px] font-bold text-[#fde68a]">
                الرئيس
              </span>
            </div>
          </div>

          <div className="flex size-[26px] shrink-0 items-center justify-center rounded-full border border-[#f5b84133] bg-[#0d0d12]">
            <Vote className="h-[12px] w-[12px] text-[#f5b841]" />
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-end gap-[8px] text-left">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-extrabold text-white">
                {candidate?.playerId === myPlayerId ? 'أنت' : candidate?.nickname}
              </p>
              <span className="inline-block rounded-full border border-[#2dd4bf4d] bg-[#0b2320] px-[7px] py-[1px] text-[9.5px] font-bold text-[#5eead4]">
                المستشار المرشح
              </span>
            </div>
            <span className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-[#2dd4bf66] bg-[#0b2320]">
              <User className="h-[14px] w-[14px] text-[#5eead4]" />
            </span>
          </div>
        </div>

        {/* Ballot Actions OR Waiting State */}
        {!me?.alive ? (
          <div className="mt-[16px] rounded-[16px] border border-white/10 bg-white/[0.04] p-[14px] text-center text-[12.5px] text-[#9ca3af]">
            أنت خارج اللعبة ولا يمكنك التصويت.
          </div>
        ) : me.hasVoted ? (
          <div className="mt-[14px]">
            <div className="mb-[10px] flex items-center justify-between">
              <span className="text-[12px] font-extrabold text-white">
                حالة تصويت الأعضاء
              </span>
              <span className="tabular-nums rounded-full border border-[#10b9814d] bg-[#0b1b15] px-[10px] py-[2px] text-[10.5px] font-bold text-[#6ee7b7]">
                {votedCount} / {alivePlayers.length} صوّتوا
              </span>
            </div>

            <div className="grid max-h-[200px] grid-cols-2 gap-[7px] overflow-y-auto pl-[2px]">
              {alivePlayers.map((p) => (
                <div
                  key={p.playerId}
                  className={`flex items-center justify-between gap-[6px] rounded-[12px] border px-[9px] py-[8px] ${
                    p.hasVoted
                      ? 'border-[#10b98140] bg-[#0a1a15]'
                      : 'border-white/10 bg-[#131318]'
                  }`}
                >
                  <span className="truncate text-[11.5px] font-bold text-white">
                    {p.playerId === myPlayerId ? 'أنت' : p.nickname}
                  </span>
                  {p.hasVoted ? (
                    <span className="inline-flex shrink-0 items-center gap-[3px] rounded-full bg-[#10b9812e] px-[7px] py-[2px] text-[9.5px] font-extrabold text-[#6ee7b7]">
                      صوّت ✓
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-[3px] rounded-full bg-white/[0.06] px-[7px] py-[2px] text-[9.5px] font-semibold text-[#9ca3af]">
                      <Clock className="h-[9px] w-[9px]" />
                      يفكّر...
                    </span>
                  )}
                </div>
              ))}
            </div>

            <p className="mt-[10px] text-center text-[10.5px] text-[#9ca3af]">
              تُكشف جميع الأصوات معاً فور انتهاء الجميع
            </p>
          </div>
        ) : (
          <>
            <div className="mt-[14px] grid grid-cols-2 gap-[12px]">
              {/* نعم Card */}
              <button
                type="button"
                onClick={() => setSelectedVote('ja')}
                className={`flex h-[150px] flex-col items-center justify-center rounded-[20px] border-2 px-[10px] transition ${
                  selectedVote === 'ja'
                    ? 'border-[#10b981] bg-[linear-gradient(180deg,#0e3a29_0%,#09271c_100%)] shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                    : 'border-white/12 bg-[#14141a] opacity-80 hover:opacity-100'
                }`}
              >
                <span
                  className={`flex size-[42px] items-center justify-center rounded-full ${
                    selectedVote === 'ja'
                      ? 'bg-[#22c55e] text-[#052e16]'
                      : 'bg-[#1f2937] text-[#9ca3af]'
                  }`}
                >
                  <Check className="h-[21px] w-[21px] stroke-[2.75]" />
                </span>
                <span className="mt-[10px] text-[22px] font-extrabold leading-none text-white">
                  نعم
                </span>
                <span className="mt-[6px] text-[10.5px] font-semibold text-[#d1fae5]">
                  ✓ موافق على الحكومة
                </span>
              </button>

              {/* لا Card */}
              <button
                type="button"
                onClick={() => setSelectedVote('nein')}
                className={`flex h-[150px] flex-col items-center justify-center rounded-[20px] border-2 px-[10px] transition ${
                  selectedVote === 'nein'
                    ? 'border-[#ef4444] bg-[linear-gradient(180deg,#3b1216_0%,#240b0e_100%)] shadow-[0_0_24px_rgba(239,68,68,0.28)]'
                    : 'border-[#ef444433] bg-[#161215] opacity-85 hover:opacity-100'
                }`}
              >
                <span
                  className={`flex size-[42px] items-center justify-center rounded-full ${
                    selectedVote === 'nein'
                      ? 'bg-[#ef4444] text-white'
                      : 'bg-[#3b1519] text-[#fca5a5]'
                  }`}
                >
                  <X className="h-[21px] w-[21px] stroke-[2.75]" />
                </span>
                <span className="mt-[10px] text-[22px] font-extrabold leading-none text-white">
                  لا
                </span>
                <span className="mt-[6px] text-[10.5px] font-semibold text-[#fecaca]">
                  ✕ رفض الحكومة
                </span>
              </button>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => onCastVote(selectedVote)}
              className="btn-gold-3d mt-[14px] flex w-full items-center justify-center gap-[8px] rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05] disabled:opacity-60"
            >
              <Lock className="h-[15px] w-[15px]" />
              تأكيد تصويتي السري
            </button>

            <p className="mt-[8px] text-center text-[10.5px] text-[#9ca3af]">
              تُكشف جميع الأصوات معاً بعد انتهاء الجميع
            </p>
          </>
        )}
      </div>

      {/* Bottom Secret Role Quick-Peek (strict press-and-hold) */}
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
