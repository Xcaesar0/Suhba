import { Check, X } from 'lucide-react'
import type { HitlerPublicState, VoteChoice } from '../../lib/secretHitler/types'

interface VotingBallotModalProps {
  open: boolean
  publicState: HitlerPublicState
  myPlayerId: string
  submitting: boolean
  onCastVote: (vote: VoteChoice) => void
  onClose?: () => void
}

export function VotingBallotModal({
  open,
  publicState,
  myPlayerId,
  submitting,
  onCastVote,
  onClose,
}: VotingBallotModalProps) {
  if (!open) return null

  const president = publicState.players[publicState.presidentIndex]
  const candidate = publicState.players.find(
    (p) => p.playerId === publicState.chancellorCandidateId
  )
  const me = publicState.players.find((p) => p.playerId === myPlayerId)
  const votedCount = publicState.players.filter((p) => p.alive && p.hasVoted).length
  const aliveCount = publicState.players.filter((p) => p.alive).length

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[18px] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="figma-rim-gold relative w-full max-w-[360px] rounded-[26px] bg-[#0e0e13] p-[20px] shadow-[0_24px_60px_rgba(0,0,0,0.9)]"
      >
        <div className="flex items-start justify-between gap-[10px]">
          <div>
            <span className="tabular-nums inline-block rounded-full border border-[#f5b8414d] bg-[#1a140bd9] px-[10px] py-[3px] text-[10.5px] font-bold text-[#fde68a]">
              الجولة {publicState.round} • التصويت السري
            </span>
            <h2 className="mt-[8px] text-[18px] font-extrabold text-white">
              هل توافق على هذه الحكومة؟
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white"
            >
              <X className="h-[15px] w-[15px]" />
            </button>
          )}
        </div>

        {/* Proposed Government */}
        <div className="mt-[14px] grid grid-cols-2 gap-[10px]">
          <div className="rounded-[16px] border border-[#f5b84140] bg-[#17130ce6] px-[12px] py-[10px]">
            <span className="text-[10.5px] font-semibold text-[#fde68a]">الرئيس</span>
            <p className="mt-[3px] truncate text-[14px] font-extrabold text-white">
              {president?.playerId === myPlayerId ? 'أنت' : president?.nickname}
            </p>
          </div>
          <div className="rounded-[16px] border border-[#10b98140] bg-[#0b1b15e6] px-[12px] py-[10px]">
            <span className="text-[10.5px] font-semibold text-[#6ee7b7]">
              المستشار المرشح
            </span>
            <p className="mt-[3px] truncate text-[14px] font-extrabold text-white">
              {candidate?.playerId === myPlayerId ? 'أنت' : candidate?.nickname}
            </p>
          </div>
        </div>

        {/* Vote Actions */}
        {!me?.alive ? (
          <div className="mt-[16px] rounded-[16px] border border-white/10 bg-white/[0.04] p-[14px] text-center text-[12.5px] text-[#9ca3af]">
            أنت خارج اللعبة ولا يمكنك التصويت.
          </div>
        ) : me.hasVoted ? (
          <div className="mt-[16px] rounded-[16px] border border-[#10b98140] bg-[#0b1b15e6] p-[14px] text-center">
            <p className="text-[13.5px] font-bold text-[#6ee7b7]">
              تم تسجيل صوتك سراً
            </p>
            <p className="tabular-nums mt-[4px] text-[11.5px] text-[#cbd5e1]">
              صوّت {votedCount} من {aliveCount} لاعبين...
            </p>
          </div>
        ) : (
          <div className="mt-[18px] grid grid-cols-2 gap-[12px]">
            <button
              type="button"
              disabled={submitting}
              onClick={() => onCastVote('ja')}
              className="flex flex-col items-center justify-center gap-[6px] rounded-[20px] border border-[#10b98180] bg-[linear-gradient(180deg,#10b981_0%,#059669_55%,#047857_100%)] py-[16px] text-white shadow-[0_10px_24px_rgba(16,185,129,0.28)] transition active:scale-95 disabled:opacity-60"
            >
              <Check className="h-[24px] w-[24px]" />
              <span className="text-[16px] font-extrabold">نعم (موافق)</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => onCastVote('nein')}
              className="flex flex-col items-center justify-center gap-[6px] rounded-[20px] border border-[#ef444480] bg-[linear-gradient(180deg,#ef4444_0%,#dc2626_55%,#991b1b_100%)] py-[16px] text-white shadow-[0_10px_24px_rgba(239,68,68,0.28)] transition active:scale-95 disabled:opacity-60"
            >
              <X className="h-[24px] w-[24px]" />
              <span className="text-[16px] font-extrabold">لا (أرفض)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
