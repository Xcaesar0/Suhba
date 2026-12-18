import { Crown, RotateCcw, Shield, Trophy, User } from 'lucide-react'
import type { HitlerPublicState, HitlerRole } from '../../lib/secretHitler/types'

interface VictoryViewProps {
  publicState: HitlerPublicState
  allRoles: Record<string, HitlerRole>
  myPlayerId: string
  onPlayAgain: () => void
  onExitLobby: () => void
}

export function VictoryView({
  publicState,
  allRoles,
  myPlayerId,
  onPlayAgain,
  onExitLobby,
}: VictoryViewProps) {
  const isLiberalWin = publicState.winner === 'liberal'

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-[18px] pb-[24px] pt-[20px]">
      {/* Header */}
      <div className="text-center">
        <span
          className={`tabular-nums inline-flex items-center gap-[6px] rounded-full border px-[13px] py-[5px] text-[11px] font-bold ${
            isLiberalWin
              ? 'border-[#10b9814d] bg-[#0a1d18] text-[#6ee7b7]'
              : 'border-[#ef44444d] bg-[#220c0e] text-[#fca5a5]'
          }`}
        >
          <Trophy className="h-[12px] w-[12px]" />
          انتهت المباراة • الجولة {publicState.round}
        </span>

        <div
          className={`mx-auto mt-[14px] flex size-[58px] items-center justify-center rounded-full border-2 ${
            isLiberalWin
              ? 'border-[#38bdf8] bg-[#0b1b2a] text-[#f5b841] shadow-[0_0_28px_rgba(56,189,248,0.35)]'
              : 'border-[#ef4444] bg-[#240d10] text-[#f5b841] shadow-[0_0_28px_rgba(239,68,68,0.35)]'
          }`}
        >
          {isLiberalWin ? (
            <Shield className="h-[26px] w-[26px]" />
          ) : (
            <Crown className="h-[26px] w-[26px]" />
          )}
        </div>

        <h1 className="mt-[10px] text-[25px] font-extrabold text-white">
          {isLiberalWin ? 'انتصر الليبراليون!' : 'انتصر الفاشيون!'}
        </h1>

        {publicState.winReason && (
          <p className="mt-[4px] text-[12px] leading-[1.5] text-[#cbd5e1]">
            {publicState.winReason}
          </p>
        )}

        {/* 3-Column Stats Bento (11A / 11B) */}
        <div className="mt-[14px] grid grid-cols-3 gap-[8px]">
          <div className="rounded-[14px] border border-white/10 bg-[#111116] py-[10px]">
            <span className="tabular-nums block text-[17px] font-extrabold text-[#38bdf8]">
              {publicState.liberalPolicies} / 5
            </span>
            <span className="mt-[2px] block text-[10px] font-semibold text-[#9ca3af]">
              قوانين ليبرالية
            </span>
          </div>
          <div className="rounded-[14px] border border-white/10 bg-[#111116] py-[10px]">
            <span className="tabular-nums block text-[17px] font-extrabold text-[#f87171]">
              {publicState.fascistPolicies} / 6
            </span>
            <span className="mt-[2px] block text-[10px] font-semibold text-[#9ca3af]">
              قوانين فاشية
            </span>
          </div>
          <div className="rounded-[14px] border border-white/10 bg-[#111116] py-[10px]">
            <span className="tabular-nums block text-[17px] font-extrabold text-[#f5b841]">
              {publicState.round}
            </span>
            <span className="mt-[2px] block text-[10px] font-semibold text-[#9ca3af]">
              عدد الجولات
            </span>
          </div>
        </div>
      </div>

      {/* Reveal All Roles List (11A / 11B) */}
      <div className="my-[14px] flex-1">
        <div className="mb-[8px] flex items-center justify-between">
          <h2 className="text-[13px] font-extrabold text-white">
            الهويات السرية للاعبين
          </h2>
          <span className="tabular-nums rounded-full border border-white/12 bg-[#14141a] px-[9px] py-[2px] text-[10.5px] font-bold text-[#9ca3af]">
            {publicState.players.length} أعضاء
          </span>
        </div>

        <div className="max-h-[290px] space-y-[7px] overflow-y-auto pl-[2px]">
          {publicState.players.map((player) => {
            const role = allRoles[player.playerId] ?? 'liberal'
            const isMe = player.playerId === myPlayerId
            const isWinner =
              (isLiberalWin && role === 'liberal') ||
              (!isLiberalWin && role !== 'liberal')

            const roleLabel =
              role === 'liberal'
                ? isWinner
                  ? 'ليبرالي • فائز'
                  : 'ليبرالي'
                : role === 'fuhrer'
                  ? isWinner
                    ? 'الفوهرر • فائز'
                    : 'الفوهرر'
                  : isWinner
                    ? 'فاشي • فائز'
                    : 'فاشي'

            return (
              <div
                key={player.playerId}
                className={`flex items-center justify-between rounded-[14px] border px-[12px] py-[8px] ${
                  role === 'liberal'
                    ? 'border-[#38bdf833] bg-[#09121a]'
                    : role === 'fuhrer'
                      ? 'border-[#f5b84140] bg-[#171209]'
                      : 'border-[#ef444433] bg-[#180c0e]'
                }`}
              >
                <div className="flex items-center gap-[9px]">
                  <span className="flex size-[30px] items-center justify-center rounded-full border border-white/15 bg-[#121216]">
                    <User className="h-[14px] w-[14px] text-[#d1d5db]" />
                  </span>
                  <span className="text-[13px] font-bold text-white">
                    {isMe ? `${player.nickname} (أنت)` : player.nickname}
                  </span>
                </div>

                <span
                  className={`rounded-full border px-[10px] py-[3px] text-[10.5px] font-extrabold ${
                    role === 'liberal'
                      ? 'border-[#38bdf84d] bg-[#0b2234] text-[#7dd3fc]'
                      : role === 'fuhrer'
                        ? 'border-[#f5b8414d] bg-[#2a1f0a] text-[#fde68a]'
                        : 'border-[#ef44444d] bg-[#2b1014] text-[#fca5a5]'
                  }`}
                >
                  {roleLabel}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="space-y-[9px]">
        <button
          type="button"
          onClick={onPlayAgain}
          className="btn-gold-3d flex w-full items-center justify-center gap-[8px] rounded-full py-[14px] text-[14.5px] font-extrabold text-[#110d05]"
        >
          <RotateCcw className="h-[16px] w-[16px]" />
          العب جولة جديدة
        </button>
        <button
          type="button"
          onClick={onExitLobby}
          className="figma-rim w-full rounded-full bg-[#131318] py-[13px] text-[13.5px] font-bold text-[#e5e7eb] transition hover:bg-white/[0.1]"
        >
          العودة إلى اللوبي
        </button>
      </div>
    </div>
  )
}
