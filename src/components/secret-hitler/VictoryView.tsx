import { Crown, RotateCcw, Shield, Skull } from 'lucide-react'
import type { HitlerPublicState, HitlerRole } from '../../lib/secretHitler/types'

interface VictoryViewProps {
  publicState: HitlerPublicState
  allRoles: Record<string, HitlerRole>
  myPlayerId: string
  onPlayAgain: () => void
  onExitLobby: () => void
}

const ROLE_AR: Record<HitlerRole, string> = {
  liberal: 'ليبرالي',
  fascist: 'فاشي',
  fuhrer: 'الفوهر',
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
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-[18px] pb-[28px] pt-[28px]">
      <div className="text-center">
        <div
          className={`mx-auto flex size-[64px] items-center justify-center rounded-full border ${
            isLiberalWin
              ? 'border-[#38bdf866] bg-[#091b2a] text-[#38bdf8] shadow-[0_0_32px_rgba(56,189,248,0.35)]'
              : 'border-[#ef444466] bg-[#220c0e] text-[#ef4444] shadow-[0_0_32px_rgba(239,68,68,0.35)]'
          }`}
        >
          {isLiberalWin ? (
            <Shield className="h-[30px] w-[30px]" />
          ) : (
            <Crown className="h-[30px] w-[30px]" />
          )}
        </div>

        <span
          className={`mt-[14px] inline-block rounded-full border px-[12px] py-[4px] text-[11px] font-bold ${
            isLiberalWin
              ? 'border-[#38bdf84d] bg-[#091b2a] text-[#7dd3fc]'
              : 'border-[#ef44444d] bg-[#220c0e] text-[#fca5a5]'
          }`}
        >
          نهاية المباراة
        </span>

        <h1 className="mt-[8px] text-[24px] font-extrabold text-white">
          {isLiberalWin ? 'انتصر الليبراليون!' : 'انتصر الفاشيون!'}
        </h1>

        {publicState.winReason && (
          <p className="mt-[6px] text-[13px] leading-[1.6] text-[#cbd5e1]">
            {publicState.winReason}
          </p>
        )}

        <div className="mt-[12px] flex items-center justify-center gap-[12px]">
          <span className="tabular-nums rounded-full border border-[#38bdf833] bg-[#091b2a] px-[12px] py-[5px] text-[11.5px] font-bold text-[#7dd3fc]">
            ليبرالي: {publicState.liberalPolicies} / 5
          </span>
          <span className="tabular-nums rounded-full border border-[#ef444433] bg-[#220c0e] px-[12px] py-[5px] text-[11.5px] font-bold text-[#fca5a5]">
            فاشي: {publicState.fascistPolicies} / 6
          </span>
        </div>
      </div>

      {/* Reveal All Roles */}
      <div className="figma-rim my-[18px] rounded-[22px] bg-[#0e0e13f2] p-[16px]">
        <h2 className="mb-[10px] text-[13px] font-bold text-[#fde68a]">
          كشف جميع الهويات
        </h2>
        <div className="max-h-[300px] space-y-[8px] overflow-y-auto pl-[2px]">
          {publicState.players.map((player) => {
            const role = allRoles[player.playerId] ?? 'liberal'
            const isMe = player.playerId === myPlayerId
            return (
              <div
                key={player.playerId}
                className="flex items-center justify-between rounded-[13px] border border-white/8 bg-white/[0.03] px-[12px] py-[9px]"
              >
                <div className="flex items-center gap-[8px]">
                  {!player.alive && <Skull className="h-[14px] w-[14px] text-[#ef4444]" />}
                  <span className="text-[13px] font-bold text-white">
                    {isMe ? `${player.nickname} (أنت)` : player.nickname}
                  </span>
                </div>

                <span
                  className={`rounded-full px-[10px] py-[3px] text-[11px] font-extrabold ${
                    role === 'liberal'
                      ? 'bg-[#38bdf826] text-[#7dd3fc]'
                      : role === 'fuhrer'
                        ? 'bg-[#f59e0b2e] text-[#fde68a]'
                        : 'bg-[#ef444426] text-[#fca5a5]'
                  }`}
                >
                  {ROLE_AR[role]}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-[10px]">
        <button
          type="button"
          onClick={onPlayAgain}
          className="btn-gold-3d flex w-full items-center justify-center gap-[8px] rounded-full py-[14px] text-[14.5px] font-extrabold text-[#110d05]"
        >
          <RotateCcw className="h-[16px] w-[16px]" />
          لعب جولة جديدة
        </button>
        <button
          type="button"
          onClick={onExitLobby}
          className="figma-rim w-full rounded-full bg-white/[0.05] py-[13px] text-[13.5px] font-bold text-[#e5e7eb] transition hover:bg-white/[0.1]"
        >
          العودة إلى اللوبي
        </button>
      </div>
    </div>
  )
}
