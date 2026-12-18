import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Clock,
  Crosshair,
  Crown,
  Eye,
  Search,
  Skull,
  User,
  X,
} from 'lucide-react'
import type {
  ExecutivePowerType,
  HitlerPublicState,
  HitlerSecretState,
} from '../../lib/secretHitler/types'

interface ExecutivePowerModalProps {
  open: boolean
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  submitting: boolean
  onUsePower: (targetId?: string) => void
  onFinishInvestigate: () => void
  onClose?: () => void
}

const POWER_NAMES_AR: Record<ExecutivePowerType, string> = {
  investigate_loyalty: 'كشف الولاء',
  special_election: 'انتخاب استثنائي',
  policy_peek: 'كشف الأوراق الثلاث',
  execution: 'إعدام',
}

export function ExecutivePowerModal({
  open,
  publicState,
  secretState,
  myPlayerId,
  submitting,
  onUsePower,
  onFinishInvestigate,
  onClose,
}: ExecutivePowerModalProps) {
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null)
  const [confirmingExecution, setConfirmingExecution] = useState(false)

  useEffect(() => {
    setSelectedTarget(null)
    setConfirmingExecution(false)
  }, [open, publicState.activePower, publicState.round])

  if (!open || !publicState.activePower) return null

  const power = publicState.activePower
  const president = publicState.players[publicState.presidentIndex]
  const isMePresident = president?.playerId === myPlayerId
  const isExecution = power === 'execution'
  const isPeek = power === 'policy_peek'

  const ambientGlow = isExecution
    ? 'radial-gradient(circle, rgba(239,68,68,0.22) 0%, rgba(5,5,7,0) 70%)'
    : isPeek
      ? 'radial-gradient(circle, rgba(56,189,248,0.16) 0%, rgba(245,184,65,0.08) 45%, rgba(5,5,7,0) 72%)'
      : 'radial-gradient(circle, rgba(245,184,65,0.16) 0%, rgba(5,5,7,0) 70%)'

  // Non-President Waiting State
  if (!isMePresident) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="الصلاحية التنفيذية للرئيس"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.86] px-[16px] backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          aria-hidden
          className="pointer-events-none fixed left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: ambientGlow }}
        />

        <div
          onClick={(e) => e.stopPropagation()}
          className="figma-rim-gold relative z-10 w-full max-w-[358px] overflow-visible rounded-[26px] bg-[#0e0e13] p-[20px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
        >
          <span className="inline-block rounded-full border border-[#f5b8414d] bg-[#1a140bd9] px-[12px] py-[4px] text-[10.5px] font-bold text-[#fde68a]">
            صلاحية تنفيذية
          </span>

          <div className="mx-auto mt-[14px] flex size-[46px] items-center justify-center rounded-full border border-[#f5b8414d] bg-[#1a140b]">
            <Clock className="h-[21px] w-[21px] text-[#f5b841]" />
          </div>

          <h2 className="mt-[12px] text-[16px] font-extrabold text-white">
            الرئيس {president?.nickname ?? ''} يستخدم الصلاحية التنفيذية:{' '}
            {POWER_NAMES_AR[power]}...
          </h2>

          <p className="mt-[6px] text-[11.5px] leading-[1.6] text-[#9ca3af]">
            تُنفّذ هذه الصلاحية الآن، وسيتم إعلان النتيجة العامة للمجلس فور انتهائه.
          </p>
        </div>
      </div>
    )
  }

  // Investigate Result Reveal (party affiliation only — never reveals الفوهرر specifically)
  if (power === 'investigate_loyalty' && secretState.investigatedTarget) {
    const res = secretState.investigatedTarget
    const isLib = res.party === 'liberal'
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="نتيجة كشف الولاء"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.86] px-[16px] backdrop-blur-sm"
      >
        <div
          aria-hidden
          className="pointer-events-none fixed left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: ambientGlow }}
        />

        <div className="figma-rim-gold relative z-10 w-full max-w-[358px] overflow-visible rounded-[26px] bg-[#0e0e13] p-[22px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.92)]">
          <span className="inline-flex items-center gap-[5px] rounded-full border border-[#f5b8414d] bg-[#1a140b] px-[12px] py-[4px] text-[10.5px] font-bold text-[#fde68a]">
            <Search className="h-[12px] w-[12px]" />
            نتيجة كشف الولاء السري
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
            <p className="text-[21px] font-extrabold text-white">
              {isLib ? 'ليبرالي' : 'فاشي'}
            </p>
            <p className="mt-[5px] text-[11.5px] text-[#cbd5e1]">
              تظهر الانتماءات الحزبية فقط (ليبرالي أو فاشي) ولا يُكشف الفوهرر تحديداً.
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

  // Policy Peek (top 3 cards)
  if (power === 'policy_peek') {
    const orderLabels = ['01 القمة', '02 التالي', '03 الثالث']
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="كشف الأوراق الثلاث"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.86] px-[16px] backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          aria-hidden
          className="pointer-events-none fixed left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: ambientGlow }}
        />

        <div
          onClick={(e) => e.stopPropagation()}
          className="figma-rim-gold relative z-10 w-full max-w-[366px] overflow-visible rounded-[26px] bg-[#0e0e13] p-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
        >
          <div className="flex items-start justify-between gap-[10px]">
            <div>
              <span className="inline-flex items-center gap-[5px] rounded-full border border-[#38bdf84d] bg-[#0b1926] px-[11px] py-[3px] text-[10.5px] font-bold text-[#7dd3fc]">
                <Eye className="h-[12px] w-[12px]" />
                صلاحية تنفيذية • كشف الأوراق الثلاث
              </span>
              <h2 className="mt-[8px] text-[17.5px] font-extrabold text-white">
                أعلى 3 سياسات في الرزمة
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

          <p className="mt-[4px] text-[11.5px] text-[#9ca3af]">
            اطّلع على ترتيب السياسات القادمة سراً؛ ستعود إلى الرزمة كما هي دون خلط.
          </p>

          <div className="mt-[16px] grid grid-cols-3 gap-[10px]">
            {secretState.peekedPolicies.map((policy, idx) => (
              <div key={idx} className="flex flex-col items-center gap-[6px]">
                <span
                  className={`tabular-nums rounded-full border px-[9px] py-[2px] text-[10px] font-bold ${
                    idx === 0
                      ? 'border-[#f5b84180] bg-[#1e1509] text-[#fde68a]'
                      : 'border-white/12 bg-[#14141a] text-[#d1d5db]'
                  }`}
                >
                  {orderLabels[idx] ?? `0${idx + 1}`}
                </span>
                <div
                  className={`aspect-[2/3] w-full overflow-hidden rounded-[13px] border-2 ${
                    policy === 'liberal'
                      ? 'border-[#38bdf8]'
                      : 'border-[#ef4444]'
                  }`}
                >
                  <img
                    src={
                      policy === 'liberal'
                        ? '/assets/secret-hitler/liberal-policy.png'
                        : '/assets/secret-hitler/fascist-policy.png'
                    }
                    alt={policy === 'liberal' ? 'سياسة ليبرالية' : 'سياسة فاشية'}
                    className="size-full object-cover"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => onUsePower()}
            className="btn-gold-3d mt-[18px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05]"
          >
            إخفاء الأوراق والمتابعة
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

  const selectedPlayer = candidates.find((c) => c.playerId === selectedTarget)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`صلاحية تنفيذية — ${POWER_NAMES_AR[power]}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.86] px-[16px] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: ambientGlow }}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className={`${
          isExecution ? 'figma-rim-crimson' : 'figma-rim-gold'
        } relative z-10 w-full max-w-[366px] overflow-visible rounded-[26px] bg-[#0e0e13] p-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]`}
      >
        <div className="flex items-start justify-between gap-[10px]">
          <div>
            <span
              className={`inline-flex items-center gap-[5px] rounded-full border px-[11px] py-[3px] text-[10.5px] font-bold ${
                isExecution
                  ? 'border-[#ef44444d] bg-[#240d10] text-[#fca5a5]'
                  : 'border-[#f5b8414d] bg-[#1a140bd9] text-[#fde68a]'
              }`}
            >
              {power === 'investigate_loyalty' && <Search className="h-[12px] w-[12px]" />}
              {power === 'special_election' && <Crown className="h-[12px] w-[12px]" />}
              {power === 'execution' && <Crosshair className="h-[12px] w-[12px]" />}
              صلاحية تنفيذية • {POWER_NAMES_AR[power]}
            </span>

            <h2 className="mt-[8px] text-[17.5px] font-extrabold text-white">
              {power === 'investigate_loyalty'
                ? 'اختر لاعباً لكشف انتمائه الحزبي'
                : power === 'special_election'
                  ? 'اختر الرئيس للجولة القادمة'
                  : 'اختر لاعباً لتنفيذ حكم الإعدام'}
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

        <p className="mt-[4px] text-[11.5px] leading-[1.55] text-[#9ca3af]">
          {power === 'investigate_loyalty'
            ? 'سيظهر لك انتماؤه (ليبرالي أو فاشي) سراً.'
            : power === 'special_election'
              ? 'يتولى اللاعب المختار الرئاسة في الجولة القادمة، ثم يعود ترتيب الدور الطبيعي بعدها.'
              : 'سيغادر اللاعب المُعدم المجلس فوراً، وتنتهي اللعبة إذا كان هو الفوهرر.'}
        </p>

        {/* Execution Crimson Confirmation Step */}
        {isExecution && confirmingExecution && selectedPlayer ? (
          <div className="mt-[16px] rounded-[18px] border border-[#ef444466] bg-[#220c0e] p-[16px] text-center">
            <div className="mx-auto flex size-[42px] items-center justify-center rounded-full border border-[#ef444480] bg-[#361115]">
              <AlertTriangle className="h-[20px] w-[20px] text-[#f87171]" />
            </div>
            <h3 className="mt-[10px] text-[15.5px] font-extrabold text-white">
              تأكيد إعدام {selectedPlayer.nickname}؟
            </h3>
            <p className="mt-[4px] text-[11.5px] text-[#fecaca]">
              هذا القرار نهائي ولا يمكن التراجع عنه بعد التنفيذ.
            </p>

            <div className="mt-[14px] grid grid-cols-2 gap-[10px]">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  const t = selectedPlayer.playerId
                  setConfirmingExecution(false)
                  setSelectedTarget(null)
                  onUsePower(t)
                }}
                className="btn-crimson-3d rounded-full py-[11px] text-[13px] font-extrabold text-white"
              >
                نعم، نفّذ الإعدام
              </button>
              <button
                type="button"
                onClick={() => setConfirmingExecution(false)}
                className="rounded-full border border-white/15 bg-white/[0.06] py-[11px] text-[13px] font-bold text-[#e5e7eb]"
              >
                تراجع
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="no-scrollbar mt-[14px] max-h-[240px] space-y-[8px] overflow-y-auto pl-[2px]">
              {candidates.map((player) => {
                const active = selectedTarget === player.playerId
                return (
                  <button
                    key={player.playerId}
                    type="button"
                    onClick={() => setSelectedTarget(player.playerId)}
                    className={`flex w-full items-center justify-between rounded-[14px] border px-[12px] py-[10px] text-right transition ${
                      active
                        ? isExecution
                          ? 'border-[#ef4444] bg-[#2a0e12]'
                          : 'border-[#f5b841] bg-[#1e170c]'
                        : 'border-white/10 bg-[#14141a] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-[9px]">
                      <span className="flex size-[30px] items-center justify-center rounded-full border border-white/12 bg-[#121216]">
                        {isExecution ? (
                          <Skull className="h-[14px] w-[14px] text-[#fca5a5]" />
                        ) : (
                          <User className="h-[14px] w-[14px] text-[#d1d5db]" />
                        )}
                      </span>
                      <span className="text-[13px] font-bold text-white">
                        {player.nickname}
                      </span>
                    </div>
                    {active && (
                      <span
                        className={`rounded-full px-[8px] py-[2px] text-[10px] font-extrabold ${
                          isExecution
                            ? 'bg-[#dc2626] text-white'
                            : 'bg-[#f5b841] text-[#110d05]'
                        }`}
                      >
                        مختار
                      </span>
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
                if (isExecution) {
                  setConfirmingExecution(true)
                } else {
                  const t = selectedTarget
                  setSelectedTarget(null)
                  onUsePower(t)
                }
              }}
              className={`mt-[16px] w-full rounded-full py-[13px] text-[14px] font-extrabold disabled:opacity-45 ${
                isExecution
                  ? 'btn-crimson-3d text-white'
                  : 'btn-gold-3d text-[#110d05]'
              }`}
            >
              {isExecution ? 'إعدام اللاعب المختار' : 'تأكيد الاختيار'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
