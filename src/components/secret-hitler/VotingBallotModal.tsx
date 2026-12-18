import { useState } from 'react'
import { Check, Lock, User, Vote, X } from 'lucide-react'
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
  const [selectedVote, setSelectedVote] = useState<VoteChoice>('ja')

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[16px] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="figma-rim-gold relative w-full max-w-[358px] rounded-[26px] bg-[#0e0e13] p-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-[10px]">
          <div>
            <span className="inline-block rounded-full border border-[#f5b8414d] bg-[#1a140bd9] px-[11px] py-[3px] text-[10.5px] font-bold text-[#fde68a]">
              تصويت سري • الحكومة المقترحة
            </span>
            <h2 className="mt-[8px] text-[17.5px] font-extrabold text-white">
              هل تمنح الثقة لهذه الحكومة؟
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white"
            >
              <X className="h-[15px] w-[15px]" />
            </button>
          )}
        </div>

        {/* Proposed Government Bar (07A) */}
        <div className="mt-[14px] flex items-center justify-between gap-[8px] rounded-[16px] border border-white/10 bg-[#14141af2] px-[12px] py-[10px]">
          <div className="flex min-w-0 flex-1 items-center gap-[8px]">
            <span className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-[#f5b84166] bg-[#1a140b]">
              <User className="h-[14px] w-[14px] text-[#fde68a]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-extrabold text-white">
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
              <p className="truncate text-[12.5px] font-extrabold text-white">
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

        {/* Voters Progress Strip */}
        <div className="mt-[12px] flex items-center justify-between gap-[8px]">
          <span className="tabular-nums text-[11.5px] font-bold text-[#cbd5e1]">
            المصوّتون ({votedCount} / {alivePlayers.length})
          </span>
          <div className="flex items-center gap-[5px]">
            {alivePlayers.map((p) => (
              <span
                key={p.playerId}
                title={p.nickname}
                className={`flex size-[24px] items-center justify-center rounded-full border text-[10px] ${
                  p.hasVoted
                    ? 'border-[#10b981] bg-[#0d241b] text-[#34d399]'
                    : 'border-white/15 bg-white/[0.03] text-[#6b7280]'
                }`}
              >
                {p.hasVoted ? <Check className="h-[11px] w-[11px]" /> : '•'}
              </span>
            ))}
          </div>
        </div>

        {/* Vote Cards (07A) */}
        {!me?.alive ? (
          <div className="mt-[16px] rounded-[16px] border border-white/10 bg-white/[0.04] p-[14px] text-center text-[12.5px] text-[#9ca3af]">
            أنت خارج اللعبة ولا يمكنك التصويت.
          </div>
        ) : me.hasVoted ? (
          <div className="mt-[16px] rounded-[16px] border border-[#10b9814d] bg-[#0b1b15] p-[14px] text-center">
            <p className="text-[13.5px] font-bold text-[#6ee7b7]">
              تم تسجيل تصويتك السري
            </p>
            <p className="tabular-nums mt-[4px] text-[11.5px] text-[#cbd5e1]">
              بانتظار بقية المصوّتين ({votedCount} / {alivePlayers.length})...
            </p>
          </div>
        ) : (
          <>
            <div className="mt-[14px] grid grid-cols-2 gap-[12px]">
              {/* نعم Card */}
              <button
                type="button"
                onClick={() => setSelectedVote('ja')}
                className={`flex h-[154px] flex-col items-center justify-center rounded-[20px] border-2 px-[10px] transition ${
                  selectedVote === 'ja'
                    ? 'border-[#10b981] bg-[linear-gradient(180deg,#0e3a29_0%,#09271c_100%)] shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                    : 'border-white/12 bg-[#14141a] opacity-80 hover:opacity-100'
                }`}
              >
                <span
                  className={`flex size-[44px] items-center justify-center rounded-full ${
                    selectedVote === 'ja'
                      ? 'bg-[#22c55e] text-[#052e16]'
                      : 'bg-[#1f2937] text-[#9ca3af]'
                  }`}
                >
                  <Check className="h-[22px] w-[22px] stroke-[2.75]" />
                </span>
                <span className="mt-[10px] text-[24px] font-extrabold leading-none text-white">
                  نعم
                </span>
                <span className="mt-[6px] text-[11px] font-semibold text-[#d1fae5]">
                  أوافق على الحكومة
                </span>
              </button>

              {/* لا Card */}
              <button
                type="button"
                onClick={() => setSelectedVote('nein')}
                className={`flex h-[154px] flex-col items-center justify-center rounded-[20px] border-2 px-[10px] transition ${
                  selectedVote === 'nein'
                    ? 'border-[#ef4444] bg-[linear-gradient(180deg,#3b1216_0%,#240b0e_100%)] shadow-[0_0_24px_rgba(239,68,68,0.28)]'
                    : 'border-[#ef444433] bg-[#161215] opacity-85 hover:opacity-100'
                }`}
              >
                <span
                  className={`flex size-[44px] items-center justify-center rounded-full ${
                    selectedVote === 'nein'
                      ? 'bg-[#ef4444] text-white'
                      : 'bg-[#3b1519] text-[#fca5a5]'
                  }`}
                >
                  <X className="h-[22px] w-[22px] stroke-[2.75]" />
                </span>
                <span className="mt-[10px] text-[24px] font-extrabold leading-none text-white">
                  لا
                </span>
                <span className="mt-[6px] text-[11px] font-semibold text-[#fecaca]">
                  أرفض الحكومة
                </span>
              </button>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => onCastVote(selectedVote)}
              className="btn-gold-3d mt-[16px] flex w-full items-center justify-center gap-[8px] rounded-full py-[13px] text-[14.5px] font-extrabold text-[#110d05] disabled:opacity-60"
            >
              <Lock className="h-[15px] w-[15px]" />
              تأكيد تصويتي السري
            </button>

            <p className="mt-[9px] text-center text-[10.5px] text-[#9ca3af]">
              تُكشف جميع الأصوات معاً بعد انتهاء الجميع
            </p>
          </>
        )}
      </div>
    </div>
  )
}
