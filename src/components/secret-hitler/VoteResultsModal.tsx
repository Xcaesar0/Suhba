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
  const totalVotes = Math.max(1, jaCount + neinCount)
  const jaPct = Math.round((jaCount / totalVotes) * 100)
  const passed = jaCount > neinCount

  const president = publicState.players[publicState.presidentIndex]
  const candidate = publicState.players.find(
    (p) => p.playerId === publicState.chancellorCandidateId
  )
  const presLabel =
    president?.playerId === myPlayerId ? 'أنت' : president?.nickname ?? ''
  const candLabel =
    candidate?.playerId === myPlayerId ? 'أنت' : candidate?.nickname ?? ''
  const nextTracker = passed ? 0 : Math.min(3, publicState.electionTracker + 1)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="نتيجة تصويت المجلس"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.84] px-[16px] backdrop-blur-sm"
    >
      {/* Soft centered radial ambient glow behind modal */}
      <div
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background: passed
            ? 'radial-gradient(circle, rgba(16,185,129,0.14) 0%, rgba(5,5,7,0) 70%)'
            : 'radial-gradient(circle, rgba(239,68,68,0.14) 0%, rgba(5,5,7,0) 70%)',
        }}
      />

      <div className="figma-rim-gold relative z-10 w-full max-w-[358px] overflow-visible rounded-[26px] bg-[#0e0e13] p-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]">
        {/* Outcome Stamp & Government Header */}
        <div className="text-center">
          <span className="inline-block rounded-full border border-white/15 bg-[#14141a] px-[12px] py-[4px] text-[10.5px] font-bold text-[#e5e7eb]">
            نتيجة تصويت المجلس • كُشفت الأصوات
          </span>

          <h2
            className={`mt-[10px] text-[20px] font-extrabold ${
              passed ? 'text-[#6ee7b7]' : 'text-[#fca5a5]'
            }`}
          >
            {passed ? 'تمت الموافقة على الحكومة!' : 'حُجبت الثقة عن الحكومة!'}
          </h2>

          {passed ? (
            <p className="mt-[4px] text-[11.5px] leading-[1.5] text-[#cbd5e1]">
              تتولى حكومة الرئيس {presLabel} والمستشار {candLabel} الجلسة التشريعية
            </p>
          ) : (
            <div className="mt-[8px] inline-flex items-center gap-[6px] rounded-full border border-[#ef44444d] bg-[#240d10] px-[12px] py-[4px]">
              <AlertTriangle className="h-[13px] w-[13px] text-[#f87171]" />
              <span className="tabular-nums text-[11px] font-bold text-[#fecaca]">
                {nextTracker >= 3
                  ? 'اكتمل مؤشر الفوضى (3 / 3) — سيُقرّ قانون تلقائياً!'
                  : `تقدّم مؤشر الفوضى (${nextTracker} / 3)`}
              </span>
            </div>
          )}
        </div>

        {/* Tally Comparison Bar (318 x 44 px, r = 14px) */}
        <div className="mx-auto mt-[14px] flex h-[44px] w-full max-w-[318px] items-center justify-between gap-[10px] rounded-[14px] border border-white/10 bg-[#14141a] px-[12px]">
          <div className="flex shrink-0 items-center gap-[5px]">
            <span className="size-[8px] rounded-full bg-[#10B981]" />
            <span className="tabular-nums text-[11.5px] font-extrabold text-[#10B981]">
              نعم: {jaCount}
            </span>
          </div>

          <div className="flex h-[8px] flex-1 overflow-hidden rounded-full bg-[#240d10]">
            <div
              className="h-full bg-[#10B981] transition-all duration-300"
              style={{ width: `${jaPct}%` }}
            />
            <div
              className="h-full bg-[#EF4444] transition-all duration-300"
              style={{ width: `${100 - jaPct}%` }}
            />
          </div>

          <div className="flex shrink-0 items-center gap-[5px]">
            <span className="tabular-nums text-[11.5px] font-extrabold text-[#EF4444]">
              لا: {neinCount}
            </span>
            <span className="size-[8px] rounded-full bg-[#EF4444]" />
          </div>
        </div>

        {/* All Council Members' Revealed Votes Grid (2-col, 10px gap) */}
        <div className="mt-[14px] grid max-h-[230px] grid-cols-2 gap-[10px] overflow-y-auto pl-[2px]">
          {alivePlayers.map((player) => {
            const isJa = player.lastVote === 'ja'
            return (
              <div
                key={player.playerId}
                className={`flex items-center justify-between gap-[6px] rounded-[13px] border px-[9px] py-[7px] ${
                  isJa
                    ? 'border-[#10b98140] bg-[#0a1a15]'
                    : 'border-[#ef444440] bg-[#1a0c0e]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-[6px]">
                  <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#121216]">
                    <User className="h-[13px] w-[13px] text-[#d1d5db]" />
                  </span>
                  <span className="truncate text-[11.5px] font-bold text-white">
                    {player.playerId === myPlayerId ? 'أنت' : player.nickname}
                  </span>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-[3px] rounded-full px-[7px] py-[2px] text-[9.5px] font-extrabold ${
                    isJa
                      ? 'bg-[#10b9812e] text-[#6ee7b7]'
                      : 'bg-[#ef44442e] text-[#fca5a5]'
                  }`}
                >
                  {isJa ? (
                    <>
                      نعم <Check className="h-[10px] w-[10px]" />
                    </>
                  ) : (
                    <>
                      لا <X className="h-[10px] w-[10px]" />
                    </>
                  )}
                </span>
              </div>
            )
          })}
        </div>

        {/* Continue Action CTA */}
        <div className="mt-[16px]">
          <button
            type="button"
            disabled={submitting}
            onClick={onContinue}
            className={`w-full rounded-full py-[13px] text-[14px] font-extrabold transition disabled:opacity-60 ${
              passed
                ? 'btn-gold-3d text-[#110d05]'
                : 'border border-[#f5b84166] bg-[#1c160b] text-[#fde68a] hover:bg-[#281f0f]'
            }`}
          >
            {passed ? 'متابعة إلى سحب القوانين' : 'متابعة إلى الجولة التالية'}
          </button>

          {passed && (
            <p className="mt-[7px] text-center text-[10.5px] text-[#9ca3af]">
              تبدأ الجلسة التشريعية تلقائياً خلال ثوانٍ...
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
