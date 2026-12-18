import { useState } from 'react'
import { BookOpen, Crosshair, Crown, Eye, EyeOff, Search, Shield, Skull, User, X } from 'lucide-react'
import type { HitlerPublicState, HitlerSecretState } from '../../lib/secretHitler/types'
import { HITLER_POLICY_CARDS } from './hitlerAssets'

interface ExecutivePowerViewProps {
  open: boolean
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  submitting: boolean
  onUsePower: (targetId?: string) => void
  onFinishInvestigate: () => void
  onOpenRulebook?: () => void
  onClose?: () => void
}

function getSeatPosition(index: number, total: number): { left: string; top: string } {
  const angleRad = Math.PI / 2 + (index / total) * Math.PI * 2
  const rx = 50
  const ry = 46
  return {
    left: `${(50 + rx * Math.cos(angleRad)).toFixed(1)}%`,
    top: `${(50 + ry * Math.sin(angleRad)).toFixed(1)}%`,
  }
}

export function ExecutivePowerView({
  open,
  publicState,
  secretState,
  myPlayerId,
  submitting,
  onUsePower,
  onFinishInvestigate,
  onOpenRulebook,
  onClose,
}: ExecutivePowerViewProps) {
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null)

  if (!open || !publicState.activePower) return null
  const president = publicState.players[publicState.presidentIndex]
  if (president?.playerId !== myPlayerId) return null

  const power = publicState.activePower

  // Investigate result reveal state
  if (power === 'investigate_loyalty' && secretState.investigatedTarget) {
    const res = secretState.investigatedTarget
    const isLib = res.party === 'liberal'
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.92] px-[18px] backdrop-blur-sm"
      >
        <div className="figma-rim-gold w-full max-w-[354px] rounded-[26px] bg-[#0e0e13] p-[22px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.92)]">
          <span className="inline-flex items-center gap-[6px] rounded-full border border-[#f5b8414d] bg-[#1a140b] px-[12px] py-[4px] text-[11px] font-bold text-[#fde68a]">
            <Search className="h-[12px] w-[12px]" />
            نتيجة التحقق السري
          </span>
          <h2 className="mt-[10px] text-[19px] font-extrabold text-white">
            انتماء {res.nickname}
          </h2>

          <div
            className={`mt-[16px] rounded-[18px] border p-[18px] ${
              isLib
                ? 'border-[#38bdf866] bg-[#091b2a]'
                : 'border-[#ef444466] bg-[#220c0e]'
            }`}
          >
            <p className="text-[20px] font-extrabold text-white">
              {isLib ? 'حزب الليبراليين' : 'حزب الفاشيين'}
            </p>
            <p className="mt-[5px] text-[11.5px] text-[#cbd5e1]">
              تبقى هذه المعلومة سرية لديك ويمكنك إعلانها أو إخفاؤها.
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onFinishInvestigate}
            className="btn-gold-3d mt-[18px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05]"
          >
            فهمت، متابعة
          </button>
        </div>
      </div>
    )
  }

  // 10B_Power_Peek3
  if (power === 'policy_peek') {
    const orderLabels = ['01 القمة', '02 التالي', '03 الثالث']
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex flex-col items-center bg-[#050507] px-[16px] pb-[22px] pt-[18px]"
      >
        <div
          className="pointer-events-none fixed inset-x-0 top-0 h-[340px]"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255,255,255,0.08) 0%, rgba(5,5,7,0) 100%)',
          }}
        />

        <div className="relative z-10 flex w-full max-w-[390px] flex-1 flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-[8px]">
              <span className="inline-flex items-center gap-[5px] rounded-full border border-[#f5b8414d] bg-[#1a140bd9] px-[13px] py-[5px] text-[11px] font-bold text-[#fde68a]">
                <Eye className="h-[13px] w-[13px]" />
                صلاحية رئاسية • كشف الأوراق
              </span>
              <div className="flex items-center gap-[6px]">
                {onOpenRulebook && (
                  <button
                    type="button"
                    onClick={onOpenRulebook}
                    aria-label="قواعد اللعبة"
                    className="figma-rim flex size-[34px] items-center justify-center rounded-full bg-[#121216] text-white"
                  >
                    <BookOpen className="h-[15px] w-[15px]" />
                  </button>
                )}
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="إغلاق"
                    className="figma-rim flex size-[34px] items-center justify-center rounded-full bg-[#121216] text-white"
                  >
                    <X className="h-[15px] w-[15px]" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-[14px] text-center">
              <h2 className="text-[21px] font-extrabold text-white">
                أعلى 3 قوانين في رزمة المجلس
              </h2>
              <p className="mt-[4px] text-[12px] leading-[1.55] text-[#9ca3af]">
                اطّلع على ترتيب القوانين الثلاثة القادمة سراً دون أن يراها باقي الأعضاء.
              </p>
            </div>
          </div>

          {/* 3 Cards with 01/02/03 badges */}
          <div className="my-auto grid grid-cols-3 gap-[10px] py-[16px]">
            {secretState.peekedPolicies.map((policy, idx) => (
              <div key={idx} className="flex flex-col items-center gap-[8px]">
                <span
                  className={`tabular-nums rounded-full border px-[10px] py-[3px] text-[10.5px] font-bold ${
                    idx === 0
                      ? 'border-[#f5b84180] bg-[#1e1509] text-[#fde68a]'
                      : 'border-white/12 bg-[#14141a] text-[#d1d5db]'
                  }`}
                >
                  {orderLabels[idx] ?? `0${idx + 1}`}
                </span>
                <div
                  className={`aspect-[2/3] w-full overflow-hidden rounded-[14px] border-2 ${
                    policy === 'liberal'
                      ? 'border-[#38bdf8] shadow-[0_0_18px_rgba(56,189,248,0.28)]'
                      : 'border-[#ef4444] shadow-[0_0_18px_rgba(239,68,68,0.28)]'
                  }`}
                >
                  <img
                    src={HITLER_POLICY_CARDS[policy]}
                    alt={policy === 'liberal' ? 'ليبرالي' : 'فاشي'}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-[10px]">
            <div className="rounded-[14px] border border-white/10 bg-[#121216] px-[14px] py-[11px] text-center text-[11.5px] text-[#cbd5e1]">
              ستُعاد القوانين إلى الرزمة بنفس الترتيب تماماً دون خلط.
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => onUsePower()}
              className="btn-gold-3d w-full rounded-full py-[14px] text-[14.5px] font-extrabold text-[#110d05]"
            >
              إخفاء الأوراق والمتابعة ✓
            </button>

            <p className="flex items-center justify-center gap-[5px] text-center text-[10.5px] text-[#9ca3af]">
              <EyeOff className="h-[12px] w-[12px]" />
              تأكد من عدم رؤية باقي اللاعبين لشاشتك أثناء الاطلاع.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // 10A_Power_Execute (also used cleanly for investigate_loyalty & special_election)
  const myIdx = Math.max(
    0,
    publicState.players.findIndex((p) => p.playerId === myPlayerId)
  )
  const rotatedPlayers = [
    ...publicState.players.slice(myIdx),
    ...publicState.players.slice(0, myIdx),
  ]

  const eligibleIds = new Set(
    publicState.players
      .filter(
        (p) =>
          p.alive &&
          p.playerId !== myPlayerId &&
          (power !== 'investigate_loyalty' ||
            !publicState.investigatedPlayerIds.includes(p.playerId))
      )
      .map((p) => p.playerId)
  )

  const activeTarget = publicState.players.find((p) => p.playerId === selectedTarget)
  const isExecution = power === 'execution'

  const headerPill =
    power === 'execution'
      ? 'صلاحية رئاسية • الإعدام'
      : power === 'investigate_loyalty'
        ? 'صلاحية رئاسية • التحقق من الولاء'
        : 'صلاحية رئاسية • انتخاب خاص'

  const titleText =
    power === 'execution'
      ? 'اختر لاعباً لتنفيذ الإعدام بحقه'
      : power === 'investigate_loyalty'
        ? 'اختر لاعباً للتحقق من انتمائه'
        : 'اختر الرئيس للجولة القادمة'

  const subtitleText =
    power === 'execution'
      ? 'اللاعب المُستبعد سيغادر المجلس فوراً، وتنتهي اللعبة إن كان الفوهرر.'
      : power === 'investigate_loyalty'
        ? 'ستظهر لك بطاقة الحزب الخاصة باللاعب المختار سراً.'
        : 'سيتولى اللاعب المختار منصب الرئيس في الجولة التالية.'

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col items-center bg-[#050507] px-[16px] pb-[20px] pt-[16px]"
    >
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[340px]"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255,255,255,0.08) 0%, rgba(5,5,7,0) 100%)',
        }}
      />

      <div className="relative z-10 flex w-full max-w-[390px] flex-1 flex-col justify-between">
        {/* Header */}
        <div>
          <div className="flex items-center justify-between gap-[8px]">
            <span
              className={`inline-flex items-center gap-[5px] rounded-full border px-[12px] py-[5px] text-[11px] font-bold ${
                isExecution
                  ? 'border-[#ef44444d] bg-[#240d10] text-[#fca5a5]'
                  : 'border-[#f5b8414d] bg-[#1a140bd9] text-[#fde68a]'
              }`}
            >
              {isExecution ? (
                <Crosshair className="h-[13px] w-[13px]" />
              ) : power === 'investigate_loyalty' ? (
                <Search className="h-[13px] w-[13px]" />
              ) : (
                <Crown className="h-[13px] w-[13px]" />
              )}
              {headerPill}
            </span>

            <div className="flex items-center gap-[6px]">
              {onOpenRulebook && (
                <button
                  type="button"
                  onClick={onOpenRulebook}
                  aria-label="قواعد اللعبة"
                  className="figma-rim flex size-[34px] items-center justify-center rounded-full bg-[#121216] text-white"
                >
                  <BookOpen className="h-[15px] w-[15px]" />
                </button>
              )}
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق"
                  className="figma-rim flex size-[34px] items-center justify-center rounded-full bg-[#121216] text-white"
                >
                  <X className="h-[15px] w-[15px]" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-[12px] text-center">
            <h2 className="text-[20px] font-extrabold text-white">{titleText}</h2>
            <p className="mt-[4px] text-[11.5px] leading-[1.5] text-[#9ca3af]">
              {subtitleText}
            </p>
          </div>
        </div>

        {/* Oval Target Table (10A) */}
        <div className="relative my-auto flex min-h-[290px] items-center justify-center py-[12px]">
          <div
            className={`relative h-[256px] w-[232px] rounded-[125px] border bg-[radial-gradient(ellipse_at_center,rgba(24,20,24,0.75)_0%,rgba(10,10,14,0.95)_75%)] shadow-[0_20px_48px_rgba(0,0,0,0.85)] ${
              isExecution ? 'border-[#ef444440]' : 'border-[#f5b84140]'
            }`}
          >
            {/* Center Reticle */}
            <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-[6px]">
              <Shield className="h-[22px] w-[22px] text-[#ef444438]" />
              <span className="whitespace-nowrap rounded-full border border-[#ef444440] bg-[#160b0d]/95 px-[12px] py-[5px] text-[10.5px] font-bold text-[#fca5a5]">
                اضغط على أحد الأعضاء لتحديده
              </span>
            </div>

            {rotatedPlayers.map((player, idx) => {
              const pos = getSeatPosition(idx, rotatedPlayers.length)
              const isEligible = eligibleIds.has(player.playerId)
              const isSelected = selectedTarget === player.playerId
              const isMe = player.playerId === myPlayerId

              return (
                <button
                  key={player.playerId}
                  type="button"
                  disabled={!isEligible || submitting}
                  onClick={() => {
                    if (isEligible) setSelectedTarget(player.playerId)
                  }}
                  style={{ left: pos.left, top: pos.top }}
                  className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform ${
                    isEligible
                      ? 'z-20 cursor-pointer hover:scale-105'
                      : 'z-10 cursor-default opacity-50'
                  }`}
                >
                  <div
                    className={`relative flex size-[42px] items-center justify-center rounded-full border-2 bg-[#14141a] ${
                      isSelected
                        ? isExecution
                          ? 'border-[#ef4444] shadow-[0_0_20px_rgba(239,68,68,0.65)]'
                          : 'border-[#f5b841] shadow-[0_0_20px_rgba(245,184,65,0.65)]'
                        : isEligible
                          ? 'border-white/25'
                          : 'border-white/10'
                    }`}
                  >
                    {!player.alive ? (
                      <Skull className="h-[16px] w-[16px] text-[#ef4444]" />
                    ) : (
                      <User className="h-[16px] w-[16px] text-[#d1d5db]" />
                    )}
                    {isSelected && (
                      <span
                        className={`absolute -left-[4px] -top-[4px] flex size-[18px] items-center justify-center rounded-full text-white ${
                          isExecution ? 'bg-[#ef4444]' : 'bg-[#f5b841] text-[#110d05]'
                        }`}
                      >
                        <Crosshair className="h-[10px] w-[10px]" />
                      </span>
                    )}
                  </div>

                  <span className="mt-[2px] max-w-[78px] truncate text-[10.5px] font-bold text-white">
                    {isMe ? `${player.nickname} (أنت)` : player.nickname}
                  </span>

                  {isSelected && (
                    <span
                      className={`mt-[1px] whitespace-nowrap rounded-full px-[8px] py-[1px] text-[8.5px] font-extrabold ${
                        isExecution
                          ? 'bg-[#dc2626] text-white'
                          : 'bg-[#f5b841] text-[#110d05]'
                      }`}
                    >
                      {isExecution ? 'محدد للإعدام' : 'مختار'}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Selected Target Summary + Confirm CTA */}
        <div className="space-y-[10px]">
          <div
            className={`flex items-center justify-between rounded-[16px] border px-[14px] py-[10px] ${
              isExecution
                ? 'border-[#ef444440] bg-[#190c0e]'
                : 'border-[#f5b84140] bg-[#17130b]'
            }`}
          >
            <div className="flex items-center gap-[10px]">
              <span className="flex size-[34px] items-center justify-center rounded-full border border-white/15 bg-[#121216]">
                <User className="h-[15px] w-[15px] text-[#e5e7eb]" />
              </span>
              <div className="text-right">
                <p className="text-[10px] text-[#9ca3af]">الهدف المختار حالياً</p>
                <p className="text-[13px] font-extrabold text-white">
                  {activeTarget
                    ? isExecution
                      ? `${activeTarget.nickname} — سيتم إقصاؤه نهائياً`
                      : activeTarget.nickname
                    : 'لم يتم اختيار لاعب بعد'}
                </p>
              </div>
            </div>
            <Crosshair
              className={`h-[16px] w-[16px] ${
                isExecution ? 'text-[#ef4444]' : 'text-[#f5b841]'
              }`}
            />
          </div>

          <button
            type="button"
            disabled={!selectedTarget || submitting}
            onClick={() => {
              if (!selectedTarget) return
              const target = selectedTarget
              setSelectedTarget(null)
              onUsePower(target)
            }}
            className={`w-full rounded-full py-[14px] text-[14.5px] font-extrabold disabled:opacity-45 ${
              isExecution
                ? 'btn-crimson-3d text-white'
                : 'btn-gold-3d text-[#110d05]'
            }`}
          >
            {isExecution
              ? activeTarget
                ? `تنفيذ الإعدام بحق ${activeTarget.nickname}`
                : 'اختر لاعباً لتنفيذ الإعدام'
              : 'تأكيد الاختيار'}
          </button>
        </div>
      </div>
    </div>
  )
}
