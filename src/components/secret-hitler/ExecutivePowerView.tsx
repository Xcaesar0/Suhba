import { useState } from 'react'
import { Crown, Eye, Search, Skull, X } from 'lucide-react'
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
  onClose?: () => void
}

export function ExecutivePowerView({
  open,
  publicState,
  secretState,
  myPlayerId,
  submitting,
  onUsePower,
  onFinishInvestigate,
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
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[18px] backdrop-blur-sm"
      >
        <div className="figma-rim-gold w-full max-w-[350px] rounded-[26px] bg-[#0e0e13] p-[22px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.9)]">
          <span className="inline-block rounded-full border border-[#f5b8414d] bg-[#1a140b] px-[12px] py-[4px] text-[11px] font-bold text-[#fde68a]">
            نتيجة التحقق السري
          </span>
          <h2 className="mt-[10px] text-[18px] font-extrabold text-white">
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
            <p className="mt-[4px] text-[11.5px] text-[#cbd5e1]">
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

  // Policy Peek state
  if (power === 'policy_peek') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[16px] backdrop-blur-sm"
      >
        <div className="figma-rim-gold w-full max-w-[372px] rounded-[26px] bg-[#0e0e13] p-[20px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.9)]">
          <div className="mx-auto flex size-[44px] items-center justify-center rounded-full border border-[#f5b8414d] bg-[#1a140b]">
            <Eye className="h-[20px] w-[20px] text-[#f5b841]" />
          </div>
          <h2 className="mt-[10px] text-[18px] font-extrabold text-white">
            الاطلاع على أعلى 3 قوانين
          </h2>
          <p className="mt-[4px] text-[11.5px] text-[#9ca3af]">
            هذه هي القوانين الثلاثة القادمة في الرزمة بالترتيب (من اليمين إلى اليسار).
          </p>

          <div className="mt-[16px] grid grid-cols-3 gap-[10px]">
            {secretState.peekedPolicies.map((policy, idx) => (
              <div
                key={idx}
                className="aspect-[2/3] overflow-hidden rounded-[13px] border border-white/20"
              >
                <img
                  src={HITLER_POLICY_CARDS[policy]}
                  alt={policy === 'liberal' ? 'ليبرالي' : 'فاشي'}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => onUsePower()}
            className="btn-gold-3d mt-[18px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05]"
          >
            فهمت، متابعة
          </button>
        </div>
      </div>
    )
  }

  // Target selection powers: investigate_loyalty, special_election, execution
  const candidates = publicState.players.filter(
    (p) =>
      p.alive &&
      p.playerId !== myPlayerId &&
      (power !== 'investigate_loyalty' ||
        !publicState.investigatedPlayerIds.includes(p.playerId))
  )

  const titleMap = {
    investigate_loyalty: 'التحقق من ولاء لاعب',
    special_election: 'انتخاب رئيس خاص',
    execution: 'تنفيذ حكم الإعدام',
  }

  const descMap = {
    investigate_loyalty: 'اختر لاعباً لكشف انتمائه الحزبي سراً.',
    special_election: 'اختر اللاعب الذي سيتولى الرئاسة في الجولة القادمة.',
    execution: 'اختر لاعباً لإعدامه وإخراجه من المجلس نهائياً.',
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[18px] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="figma-rim-gold relative w-full max-w-[366px] rounded-[26px] bg-[#0e0e13] p-[20px] shadow-[0_24px_60px_rgba(0,0,0,0.9)]"
      >
        <div className="flex items-start justify-between gap-[10px]">
          <div className="flex items-center gap-[10px]">
            <div className="flex size-[38px] shrink-0 items-center justify-center rounded-full border border-[#ef44444d] bg-[#220c0e]">
              {power === 'investigate_loyalty' && (
                <Search className="h-[18px] w-[18px] text-[#fbbf24]" />
              )}
              {power === 'special_election' && (
                <Crown className="h-[18px] w-[18px] text-[#fbbf24]" />
              )}
              {power === 'execution' && (
                <Skull className="h-[18px] w-[18px] text-[#ef4444]" />
              )}
            </div>
            <div>
              <h2 className="text-[17px] font-extrabold text-white">
                {titleMap[power]}
              </h2>
              <p className="text-[11.5px] text-[#9ca3af]">{descMap[power]}</p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white"
            >
              <X className="h-[14px] w-[14px]" />
            </button>
          )}
        </div>

        <div className="mt-[14px] max-h-[250px] space-y-[8px] overflow-y-auto pl-[2px]">
          {candidates.map((player) => {
            const active = selectedTarget === player.playerId
            return (
              <button
                key={player.playerId}
                type="button"
                onClick={() => setSelectedTarget(player.playerId)}
                className={`flex w-full items-center justify-between rounded-[14px] border px-[14px] py-[11px] text-right transition ${
                  active
                    ? power === 'execution'
                      ? 'border-[#ef4444] bg-[#2a0e12]'
                      : 'border-[#f5b841] bg-[#1e170c]'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                }`}
              >
                <span className="text-[13.5px] font-bold text-white">
                  {player.nickname}
                </span>
                {active && (
                  <span className="text-[11px] font-bold text-[#fde68a]">مختار</span>
                )}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          disabled={!selectedTarget || submitting}
          onClick={() => {
            if (!selectedTarget) return
            const t = selectedTarget
            setSelectedTarget(null)
            onUsePower(t)
          }}
          className={`mt-[16px] w-full rounded-full py-[13px] text-[14px] font-extrabold disabled:opacity-45 ${
            power === 'execution'
              ? 'btn-crimson-3d text-white'
              : 'btn-gold-3d text-[#110d05]'
          }`}
        >
          {power === 'execution' ? 'تنفيذ الإعدام' : 'تأكيد الاختيار'}
        </button>
      </div>
    </div>
  )
}
