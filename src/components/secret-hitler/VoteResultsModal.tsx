import { AlertTriangle, Check, User, X } from 'lucide-react'
import type { HitlerPublicState } from '../../lib/secretHitler/types'

interface VoteResultsModalProps {
  open: boolean
  publicState: HitlerPublicState
  myPlayerId: string
  submitting: boolean
  onContinue: () => void
}

export function VoteResultsModal({
  open,
  publicState,
  myPlayerId,
  submitting,
  onContinue,
}: VoteResultsModalProps) {
  if (!open) return null

  const alivePlayers = publicState.players.filter((p) => p.alive)
  const jaCount = alivePlayers.filter((p) => p.lastVote === 'ja').length
  const neinCount = alivePlayers.filter((p) => p.lastVote === 'nein').length
  const passed = jaCount > neinCount
  const president = publicState.players[publicState.presidentIndex]
  const candidate = publicState.players.find(
    (p) => p.playerId === publicState.chancellorCandidateId
  )
  const nextTracker = passed ? 0 : Math.min(3, publicState.electionTracker + 1)

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[16px] backdrop-blur-sm"
    >
      <div className="figma-rim-gold relative w-full max-w-[358px] rounded-[26px] bg-[#0e0e13] p-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]">
        <div className="text-center">
          <p className="tabular-nums text-[11px] font-semibold text-[#9ca3af]">
            نتائج التصويت • الجولة {publicState.round}
          </p>
          <h2
            className={`mt-[5px] text-[20px] font-extrabold ${
              passed ? 'text-[#34d399]' : 'text-[#f87171]'
            }`}
          >
            {passed ? 'مُنحت الثقة للحكومة!' : 'حُجبت الثقة عن الحكومة'}
          </h2>
          <p className="mt-[3px] text-[11.5px] text-[#cbd5e1]">
            الرئيس {president?.playerId === myPlayerId ? 'أنت' : president?.nickname} •{' '}
            المستشار {candidate?.playerId === myPlayerId ? 'أنت' : candidate?.nickname}
          </p>
        </div>

        {/* 2 Tally Cards (07B) */}
        <div className="mt-[14px] grid grid-cols-2 gap-[10px]">
          <div className="rounded-[16px] border border-[#10b9814d] bg-[#0b231b] py-[11px] text-center">
            <span className="tabular-nums block text-[24px] font-extrabold leading-none text-[#34d399]">
              {jaCount}
            </span>
            <span className="mt-[5px] inline-flex items-center gap-[4px] text-[12.5px] font-bold text-[#a7f3d0]">
              نعم <Check className="h-[13px] w-[13px]" />
            </span>
          </div>

          <div className="rounded-[16px] border border-[#ef44444d] bg-[#240d10] py-[11px] text-center">
            <span className="tabular-nums block text-[24px] font-extrabold leading-none text-[#f87171]">
              {neinCount}
            </span>
            <span className="mt-[5px] inline-flex items-center gap-[4px] text-[12.5px] font-bold text-[#fecaca]">
              لا <X className="h-[13px] w-[13px]" />
            </span>
          </div>
        </div>

        {/* Chaos Alert Strip if failed */}
        {!passed && (
          <div className="mt-[12px] flex items-center justify-between rounded-[13px] border border-[#f5b8414d] bg-[#1e1509] px-[12px] py-[8px]">
            <span className="tabular-nums inline-flex items-center gap-[6px] text-[11.5px] font-bold text-[#fde68a]">
              <AlertTriangle className="h-[14px] w-[14px] text-[#f5b841]" />
              تقدّم مؤشر الفوضى ({nextTracker} / 3)
            </span>
            <div className="flex items-center gap-[5px]">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className={`size-[7px] rounded-full ${
                    dot < nextTracker
                      ? 'bg-[#f87171]'
                      : 'border border-white/25 bg-transparent'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* 2-Column Voter Breakdown (07B) */}
        <p className="mt-[12px] text-[11px] font-bold text-[#cbd5e1]">
          تصويت أعضاء المجلس
        </p>
        <div className="mt-[7px] grid max-h-[210px] grid-cols-2 gap-[7px] overflow-y-auto pl-[2px]">
          {alivePlayers.map((player) => {
            const isJa = player.lastVote === 'ja'
            return (
              <div
                key={player.playerId}
                className={`flex items-center justify-between gap-[6px] rounded-[12px] border px-[9px] py-[7px] ${
                  isJa
                    ? 'border-[#10b98140] bg-[#0a1a15]'
                    : 'border-[#ef444440] bg-[#1a0c0e]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-[6px]">
                  <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.05]">
                    <User className="h-[11px] w-[11px] text-[#d1d5db]" />
                  </span>
                  <span className="truncate text-[11.5px] font-bold text-white">
                    {player.playerId === myPlayerId ? 'أنت' : player.nickname}
                  </span>
                </div>
                <span
                  className={`shrink-0 rounded-full px-[7px] py-[2px] text-[9.5px] font-extrabold ${
                    isJa
                      ? 'bg-[#10b9812e] text-[#6ee7b7]'
                      : 'bg-[#ef44442e] text-[#fca5a5]'
                  }`}
                >
                  {isJa ? 'نعم' : 'لا'}
                </span>
              </div>
            )
          })}
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={onContinue}
          className="btn-gold-3d mt-[14px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05] disabled:opacity-60"
        >
          متابعة إلى الجولة التالية
        </button>
      </div>
    </div>
  )
}
