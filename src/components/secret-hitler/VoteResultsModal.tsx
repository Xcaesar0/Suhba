import { Check, X } from 'lucide-react'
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[18px] backdrop-blur-sm"
    >
      <div className="figma-rim-gold relative w-full max-w-[366px] rounded-[26px] bg-[#0e0e13] p-[20px] shadow-[0_24px_60px_rgba(0,0,0,0.9)]">
        <div className="text-center">
          <span
            className={`inline-block rounded-full border px-[12px] py-[4px] text-[11px] font-bold ${
              passed
                ? 'border-[#10b9814d] bg-[#0b1b15] text-[#6ee7b7]'
                : 'border-[#ef44444d] bg-[#220c0e] text-[#fca5a5]'
            }`}
          >
            {passed ? 'تمت الموافقة على الحكومة' : 'فشل التصويت'}
          </span>

          <h2 className="mt-[8px] text-[19px] font-extrabold text-white">
            نتائج التصويت
          </h2>

          <div className="mt-[12px] flex items-center justify-center gap-[16px]">
            <div className="flex items-center gap-[6px] rounded-full border border-[#10b98140] bg-[#0b1b15] px-[14px] py-[6px]">
              <Check className="h-[15px] w-[15px] text-[#10b981]" />
              <span className="tabular-nums text-[14px] font-extrabold text-[#6ee7b7]">
                نعم: {jaCount}
              </span>
            </div>
            <div className="flex items-center gap-[6px] rounded-full border border-[#ef444440] bg-[#220c0e] px-[14px] py-[6px]">
              <X className="h-[15px] w-[15px] text-[#ef4444]" />
              <span className="tabular-nums text-[14px] font-extrabold text-[#fca5a5]">
                لا: {neinCount}
              </span>
            </div>
          </div>
        </div>

        {/* Individual Votes */}
        <div className="mt-[16px] max-h-[240px] space-y-[7px] overflow-y-auto pl-[2px]">
          {alivePlayers.map((player) => {
            const isJa = player.lastVote === 'ja'
            return (
              <div
                key={player.playerId}
                className="flex items-center justify-between rounded-[13px] border border-white/8 bg-white/[0.03] px-[12px] py-[8px]"
              >
                <span className="text-[13px] font-bold text-white">
                  {player.playerId === myPlayerId ? 'أنت' : player.nickname}
                </span>
                <span
                  className={`inline-flex items-center gap-[4px] rounded-full px-[10px] py-[3px] text-[11px] font-bold ${
                    isJa
                      ? 'bg-[#10b98126] text-[#6ee7b7]'
                      : 'bg-[#ef444426] text-[#fca5a5]'
                  }`}
                >
                  {isJa ? <Check className="h-[12px] w-[12px]" /> : <X className="h-[12px] w-[12px]" />}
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
          className="btn-gold-3d mt-[16px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05] disabled:opacity-60"
        >
          متابعة
        </button>
      </div>
    </div>
  )
}
