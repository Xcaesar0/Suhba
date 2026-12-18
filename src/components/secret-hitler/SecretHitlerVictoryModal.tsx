import { Crown, RotateCcw, Shield, Skull, Trophy, User } from 'lucide-react'
import type { HitlerPublicState, HitlerRole } from '../../lib/secretHitler/types'

interface SecretHitlerVictoryModalProps {
  open: boolean
  publicState: HitlerPublicState
  allRoles: Record<string, HitlerRole>
  myPlayerId: string
  onPlayAgain: () => void
  onExitLobby: () => void
}

const ROLE_AR: Record<HitlerRole, string> = {
  liberal: 'ليبرالي',
  fascist: 'فاشي',
  fuhrer: 'الفوهرر',
}

export function SecretHitlerVictoryModal({
  open,
  publicState,
  allRoles,
  myPlayerId,
  onPlayAgain,
  onExitLobby,
}: SecretHitlerVictoryModalProps) {
  if (!open || !publicState.winner) return null

  const isLiberalWin = publicState.winner === 'liberal'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="نتيجة المباراة"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.86] px-[16px] py-[16px] backdrop-blur-sm"
    >
      {/* Faction-colored centered ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background: isLiberalWin
            ? 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(245,184,65,0.08) 45%, rgba(5,5,7,0) 72%)'
            : 'radial-gradient(circle, rgba(239,68,68,0.24) 0%, rgba(245,184,65,0.08) 45%, rgba(5,5,7,0) 72%)',
        }}
      />

      <div className="figma-rim-gold relative z-10 flex max-h-[90dvh] w-full max-w-[366px] flex-col overflow-visible rounded-[26px] bg-[#0e0e13] p-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]">
        {/* Winning Faction Banner */}
        <div className="text-center">
          <span
            className={`tabular-nums inline-flex items-center gap-[5px] rounded-full border px-[12px] py-[4px] text-[10.5px] font-bold ${
              isLiberalWin
                ? 'border-[#38bdf84d] bg-[#0a1a28] text-[#7dd3fc]'
                : 'border-[#ef44444d] bg-[#220c0e] text-[#fca5a5]'
            }`}
          >
            <Trophy className="h-[12px] w-[12px]" />
            نهاية المباراة • الجولة {publicState.round}
          </span>

          <div
            className={`mx-auto mt-[12px] flex size-[52px] items-center justify-center rounded-full border-2 ${
              isLiberalWin
                ? 'border-[#38bdf8] bg-[#0b1b2a] text-[#f5b841] shadow-[0_0_24px_rgba(56,189,248,0.35)]'
                : 'border-[#ef4444] bg-[#240d10] text-[#f5b841] shadow-[0_0_24px_rgba(239,68,68,0.35)]'
            }`}
          >
            {isLiberalWin ? (
              <Shield className="h-[24px] w-[24px]" />
            ) : (
              <Crown className="h-[24px] w-[24px]" />
            )}
          </div>

          <h2 className="mt-[8px] text-[22px] font-extrabold text-white">
            {isLiberalWin ? 'انتصر الليبراليون!' : 'انتصر الفاشيون!'}
          </h2>

          {publicState.winReason && (
            <span
              className={`mt-[6px] inline-block rounded-full border px-[12px] py-[3px] text-[11px] font-bold ${
                isLiberalWin
                  ? 'border-[#38bdf840] bg-[#091521] text-[#bae6fd]'
                  : 'border-[#ef444440] bg-[#1e0b0d] text-[#fecaca]'
              }`}
            >
              {publicState.winReason}
            </span>
          )}

          {/* 3-Column Stats */}
          <div className="mt-[12px] grid grid-cols-3 gap-[8px]">
            <div className="rounded-[12px] border border-white/10 bg-[#14141a] py-[8px]">
              <span dir="ltr" className="tabular-nums block text-[15px] font-extrabold text-[#38bdf8]">
                {publicState.liberalPolicies} / 5
              </span>
              <span className="mt-[1px] block text-[9.5px] font-semibold text-[#9ca3af]">
                ليبرالية
              </span>
            </div>
            <div className="rounded-[12px] border border-white/10 bg-[#14141a] py-[8px]">
              <span dir="ltr" className="tabular-nums block text-[15px] font-extrabold text-[#f87171]">
                {publicState.fascistPolicies} / 6
              </span>
              <span className="mt-[1px] block text-[9.5px] font-semibold text-[#9ca3af]">
                فاشية
              </span>
            </div>
            <div className="rounded-[12px] border border-white/10 bg-[#14141a] py-[8px]">
              <span className="tabular-nums block text-[15px] font-extrabold text-[#f5b841]">
                {publicState.round}
              </span>
              <span className="mt-[1px] block text-[9.5px] font-semibold text-[#9ca3af]">
                الجولات
              </span>
            </div>
          </div>
        </div>

        {/* Full Role Reveal Grid (5–10 players) */}
        <div className="mt-[14px] min-h-0 flex-1 overflow-y-auto pl-[2px]">
          <div className="mb-[7px] flex items-center justify-between">
            <span className="text-[12px] font-extrabold text-white">
              كشف جميع الأدوار
            </span>
            <span className="tabular-nums text-[10.5px] font-bold text-[#9ca3af]">
              {publicState.players.length} لاعبين
            </span>
          </div>

          <div className="grid grid-cols-2 gap-[7px]">
            {publicState.players.map((player) => {
              const role = allRoles[player.playerId] ?? 'liberal'
              const isMe = player.playerId === myPlayerId
              return (
                <div
                  key={player.playerId}
                  className={`flex items-center justify-between gap-[5px] rounded-[12px] border px-[8px] py-[7px] ${
                    role === 'liberal'
                      ? 'border-[#38bdf833] bg-[#09121a]'
                      : role === 'fuhrer'
                        ? 'border-[#f5b84140] bg-[#171209]'
                        : 'border-[#ef444433] bg-[#180c0e]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-[6px]">
                    <span className="flex size-[24px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-[#121216]">
                      {!player.alive ? (
                        <Skull className="h-[12px] w-[12px] text-[#ef4444]" />
                      ) : (
                        <User className="h-[12px] w-[12px] text-[#d1d5db]" />
                      )}
                    </span>
                    <span className="truncate text-[11px] font-bold text-white">
                      {isMe ? 'أنت' : player.nickname}
                    </span>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-[7px] py-[2px] text-[9px] font-extrabold ${
                      role === 'liberal'
                        ? 'bg-[#38bdf826] text-[#7dd3fc]'
                        : role === 'fuhrer'
                          ? 'bg-[#f5b8412e] text-[#fde68a]'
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
        <div className="mt-[14px] space-y-[8px]">
          <button
            type="button"
            onClick={onPlayAgain}
            className="btn-gold-3d flex w-full items-center justify-center gap-[7px] rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05]"
          >
            <RotateCcw className="h-[15px] w-[15px]" />
            العب جولة جديدة
          </button>
          <button
            type="button"
            onClick={onExitLobby}
            className="w-full rounded-full border border-white/15 bg-[#14141a] py-[12px] text-[13px] font-bold text-[#e5e7eb] transition hover:bg-white/[0.08]"
          >
            العودة إلى قاعة الانتظار
          </button>
        </div>
      </div>
    </div>
  )
}
