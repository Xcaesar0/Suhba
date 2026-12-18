import { useEffect, useRef, useState } from 'react'
import { Clock, Crosshair, EyeOff, Shield, UserRound, Zap } from 'lucide-react'
import { agreeVerb } from '../../lib/arabicGrammar'
import {
  COUP_ROLES,
  type CoupPublicState,
  type CoupRole,
} from '../../lib/coupEngine'
import {
  COUP_CARD_BACK,
  COUP_CARD_IMAGES,
  getCoupCardCropClass,
} from './coupAssets'

interface CoupChallengePromptProps {
  publicState: CoupPublicState
  myPlayerId: string
  myHand: CoupRole[]
  busy: boolean
  onChallenge: () => Promise<{ ok: boolean; error?: string }>
  onBlock: (role: CoupRole) => Promise<{ ok: boolean; error?: string }>
  onPass: () => Promise<{ ok: boolean; error?: string }>
}

const ACTION_VERBS_AR: Record<string, string> = {
  tax: 'الضريبة (+3)',
  assassinate: 'الاغتيال',
  steal: 'السطو',
  exchange: 'تبادل الأوراق',
  foreign_aid: 'المساعدة الخارجية',
}

export function CoupChallengePrompt({
  publicState,
  myPlayerId,
  myHand,
  busy,
  onChallenge,
  onBlock,
  onPass,
}: CoupChallengePromptProps) {
  const pending = publicState.pendingAction
  const me = publicState.players.find((p) => p.playerId === myPlayerId)
  const [peekingHand, setPeekingHand] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(10)
  const [actionError, setActionError] = useState<string | null>(null)
  const autoPassedRef = useRef<string | null>(null)

  const phaseKey = `${publicState.phase}:${publicState.round}:${pending?.actorId ?? ''}:${pending?.blockerId ?? ''}:${pending?.type ?? ''}`

  useEffect(() => {
    setSecondsLeft(10)
    setActionError(null)
    autoPassedRef.current = null
  }, [phaseKey])

  const runAction = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setActionError(null)
    const res = await fn()
    if (!res.ok && res.error) {
      setActionError(res.error)
    }
  }

  const isAlive = Boolean(me?.alive)
  const hasPassed = Boolean(pending?.passedPlayerIds.includes(myPlayerId))

  const isBlockChallenge = publicState.phase === 'block_challenge_window'
  const isBlockWindow = publicState.phase === 'block_window'
  const isChallengeWindow = publicState.phase === 'challenge_window'

  // Determine whether this player is an eligible responder in the current window
  const isActor = pending?.actorId === myPlayerId
  const isTarget = pending?.targetId === myPlayerId
  const isBlocker = pending?.blockerId === myPlayerId

  const canRespond =
    isAlive &&
    !hasPassed &&
    Boolean(pending) &&
    ((isChallengeWindow && !isActor) ||
      (isBlockChallenge && !isBlocker) ||
      (isBlockWindow &&
        (pending?.type === 'foreign_aid' ? !isActor : isTarget)))

  useEffect(() => {
    if (!canRespond) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [canRespond, phaseKey])

  useEffect(() => {
    if (canRespond && secondsLeft === 0 && autoPassedRef.current !== phaseKey) {
      autoPassedRef.current = phaseKey
      void onPass()
    }
  }, [canRespond, onPass, phaseKey, secondsLeft])

  if (!pending || !canRespond) return null

  const actor = publicState.players.find((p) => p.playerId === pending.actorId)
  const target = publicState.players.find((p) => p.playerId === pending.targetId)
  const blocker = publicState.players.find((p) => p.playerId === pending.blockerId)

  const actorName = actor?.nickname ?? 'لاعب'
  const targetName = target?.nickname ?? 'الهدف'
  const blockerName = blocker?.nickname ?? 'لاعب'

  // Variant selection matching 03B, 03C, 03D:
  const variant: 'target' | 'public' | 'block_challenge' = isBlockChallenge
    ? 'block_challenge'
    : isTarget && (pending.type === 'assassinate' || pending.type === 'steal')
      ? 'target'
      : 'public'

  const claimedRole: CoupRole = isBlockChallenge
    ? pending.blockerRole ?? 'contessa'
    : pending.claimedRole ?? (pending.type === 'foreign_aid' ? 'duke' : 'duke')

  const claimedRoleMeta = COUP_ROLES[claimedRole]
  const progressPct = Math.max(0, Math.min(100, (secondsLeft / 10) * 100))

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 mx-auto flex w-full max-w-[390px] flex-col items-center justify-center overflow-y-auto bg-[#050507d6] px-[16px] py-[16px] backdrop-blur-[7px] md:max-w-[640px]"
    >
      {/* Ambient Modal Light Pool */}
      <div
        className="pointer-events-none absolute left-[25px] top-[200px] h-[380px] w-[340px] rounded-full"
        style={{
          background:
            variant === 'target'
              ? 'radial-gradient(circle, rgba(220,38,38,0.22) 0%, rgba(245,158,11,0.08) 45%, transparent 75%)'
              : variant === 'block_challenge'
                ? 'radial-gradient(circle, rgba(244,63,94,0.22) 0%, rgba(168,85,247,0.08) 45%, transparent 75%)'
                : 'radial-gradient(circle, rgba(245,158,11,0.18) 0%, rgba(168,85,247,0.08) 45%, transparent 75%)',
        }}
      />

      {/* Main Modal Card (358px, rounded-[26px], p-[18px]) */}
      <div
        className="relative flex w-full flex-col items-center gap-[14px] rounded-[26px] border border-white/40 bg-[#0d0d12f0] p-[18px] shadow-[0_18px_20px_rgba(0,0,0,0.88)] backdrop-blur-[13px]"
      >
        {/* Modal_Header */}
        <div className="flex w-full flex-col gap-[10px]">
          <div className="flex w-full items-center justify-between">
            {variant === 'target' ? (
              <div className="flex items-center gap-[6px] rounded-full border border-[#ef444499] bg-[#2a0e14d1] px-[12px] py-[5px]">
                <Crosshair className="h-[11.5px] w-[11.5px] text-[#f87171]" />
                <span className="text-[11px] font-bold text-[#fecaca]">
                  هجوم موجه إليك
                </span>
              </div>
            ) : variant === 'block_challenge' ? (
              <div className="flex items-center rounded-full border border-[#fda4af99] bg-[#2a101cd1] px-[12px] py-[5px]">
                <span className="text-[11px] font-bold text-[#fecdd3]">
                  تصدّي قيد المراجعة
                </span>
              </div>
            ) : (
              <div className="flex items-center rounded-full border border-[#f59e0b99] bg-[#221428d1] px-[12px] py-[5px]">
                <span className="text-[11px] font-bold text-[#e9d5ff]">
                  {isBlockWindow ? 'فرصة منع بالـدوق' : 'نافذة التحدّي للجميع'}
                </span>
              </div>
            )}

            <div className="flex items-center gap-[5px] rounded-full border border-[#f59e0b8c] bg-[#20160cc7] px-[10px] py-[4px]">
              <Clock className="h-[11px] w-[11px] text-[#fbbf24]" />
              <span className="tabular-nums text-[11.5px] font-bold text-[#fde68a]">
                {secondsLeft} ث
              </span>
            </div>
          </div>

          {/* Progress_Countdown_Track */}
          <div className="h-[4px] w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full transition-all duration-1000 ease-linear"
              style={{
                width: `${progressPct}%`,
                background:
                  variant === 'target'
                    ? 'linear-gradient(90deg, #ef4444 0%, #f59e0b 100%)'
                    : variant === 'block_challenge'
                      ? '#fda4af'
                      : '#f59e0b',
                boxShadow:
                  variant === 'target' ? '0px 0px 8px rgba(239,68,68,0.65)' : undefined,
              }}
            />
          </div>
        </div>

        {/* Claim_Showcase / Claim_Row */}
        <div className="flex w-full items-center gap-[12px]">
          <div className="flex flex-1 flex-col items-start gap-[6px] text-right">
            <div className="flex items-center gap-[8px]">
              <div className="flex size-[28px] shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#16141f]">
                <UserRound className="h-[15px] w-[15px] text-white" />
              </div>
              <p className="text-[14.5px] font-bold leading-snug text-white">
                {variant === 'target'
                  ? `${actorName} ${agreeVerb(actorName, 'يستهدفك', 'تستهدفك')} بـ${pending.type === 'assassinate' ? 'الاغتيال' : 'السطو'}`
                  : variant === 'block_challenge'
                    ? `${blockerName} ${agreeVerb(blockerName, 'يدّعي', 'تدّعي')} ${claimedRoleMeta.nameAr} للتصدّي`
                    : pending.type === 'foreign_aid'
                      ? `${actorName} ${agreeVerb(actorName, 'يطلب', 'تطلب')} مساعدة خارجية (+2)`
                      : pending.targetId
                        ? `${actorName} ${agreeVerb(actorName, 'يدّعي', 'تدّعي')} ${claimedRoleMeta.nameAr} ضد ${targetName}`
                        : `${actorName} ${agreeVerb(actorName, 'يدّعي', 'تدّعي')} ${claimedRoleMeta.nameAr}`}
              </p>
            </div>

            <p className="text-[12px] font-normal leading-snug text-[#c4c9d4]">
              {variant === 'target'
                ? `${agreeVerb(actorName, 'يدّعي', 'تدّعي')} امتلاك بطاقة ${claimedRoleMeta.nameAr}${pending.type === 'assassinate' ? ` • ${agreeVerb(actorName, 'يدفع', 'تدفع')} 3 عملات` : ` • ${agreeVerb(actorName, 'يسرق', 'تسرق')} عملتين`}`
                : variant === 'block_challenge'
                  ? `الورقة لا تزال سرية ولم تُكشف. هل ${agreeVerb(blockerName, 'تصدّقه', 'تصدّقها')}؟`
                  : pending.type === 'foreign_aid'
                    ? 'يمكن لأي لاعب التصدّي بادّعاء امتلاك الدوق.'
                    : `الورقة لا تزال سرية ولم تُكشف. هل تصدّق ${agreeVerb(actorName, 'ادّعاءه', 'ادّعاءها')}؟`}
            </p>

            {variant === 'target' && pending.type === 'assassinate' && (
              <div className="rounded-full border border-[#f59e0b59] bg-[#f59e0b29] px-[8px] py-[3px]">
                <span className="text-[9.5px] font-medium text-[#fde68a]">
                  انتبه: خسارة التحدّي تعني إقصاءك فوراً
                </span>
              </div>
            )}
          </div>

          {/* Card Preview */}
          {variant === 'target' ? (
            <div className="relative h-[112px] w-[76px] shrink-0 overflow-hidden rounded-[10px] border-[1.5px] border-[#fecacae6] shadow-[0_4px_16px_rgba(220,38,38,0.35)]">
              <img
                alt={claimedRoleMeta.nameAr}
                src={COUP_CARD_IMAGES[claimedRole]}
                className={getCoupCardCropClass(claimedRole)}
              />
            </div>
          ) : (
            <div className="relative h-[100px] w-[68px] shrink-0">
              <div
                className={`relative h-[100px] w-[68px] overflow-hidden rounded-[10px] border-[1.5px] border-dashed ${
                  variant === 'block_challenge'
                    ? 'border-[#f472b6d9]'
                    : 'border-[#ef4444d9]'
                }`}
              >
                <img
                  alt={claimedRoleMeta.nameAr}
                  src={COUP_CARD_IMAGES[claimedRole]}
                  className={`${getCoupCardCropClass(claimedRole)} opacity-85`}
                />
              </div>
              <div
                className={`absolute left-[-4px] top-[-9px] flex items-center gap-[4px] rounded-full border px-[6px] py-[2px] shadow-[0_2px_3px_rgba(0,0,0,0.65)] ${
                  variant === 'block_challenge'
                    ? 'border-[#f472b6bf] bg-[#290d1af5]'
                    : 'border-[#f59e0bbf] bg-[#290a0df5]'
                }`}
              >
                <span
                  className={`flex size-[12px] items-center justify-center rounded-full text-[8px] font-bold ${
                    variant === 'block_challenge'
                      ? 'bg-[#f472b647] text-[#fcc4e0]'
                      : 'bg-[#f59e0b47] text-[#fcbfbf]'
                  }`}
                >
                  ؟
                </span>
                <span
                  className={`text-[9px] font-bold ${
                    variant === 'block_challenge' ? 'text-[#fcc4e0]' : 'text-[#fcbfbf]'
                  }`}
                >
                  ادّعاء فقط
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Decision_Stack */}
        <div className="flex w-full flex-col gap-[10px]">
          {actionError && (
            <p className="rounded-[12px] border border-rose-500/40 bg-rose-500/15 px-[12px] py-[8px] text-center text-[11px] font-semibold text-rose-200">
              {actionError}
            </p>
          )}
          {/* Challenge CTA (in challenge_window or block_challenge_window) */}
          {(isChallengeWindow || isBlockChallenge) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction(onChallenge)}
              className="relative flex h-[52px] w-full items-center justify-between rounded-[14px] border border-[#fde68abf] px-[14px] shadow-[0_5px_7px_rgba(220,38,38,0.4)] transition active:scale-[0.99] disabled:opacity-55"
              style={{
                background:
                  'linear-gradient(180deg, #ef4444 0%, #b91c1c 55%, #7f1d1d 100%)',
                boxShadow:
                  'inset 0px 1px 1px rgba(255,255,255,0.45), 0px 5px 7px rgba(220,38,38,0.4)',
              }}
            >
              <span className="flex items-center gap-[7px]">
                <Zap className="h-[13px] w-[13px] text-[#fde68a]" />
                <span className="text-[14px] font-bold text-white">
                  {isBlockChallenge ? 'تحدّي التصدّي' : 'تحدّي'}
                </span>
              </span>
              <span className="text-[10.5px] font-bold text-[#fde68a]">
                {`كذب! لا يملك ${claimedRoleMeta.nameAr}`}
              </span>
            </button>
          )}

          {/* Block options (03B target block or 03C foreign_aid Duke block) */}
          {variant === 'target' && pending.type === 'assassinate' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction(() => onBlock('contessa'))}
              className="flex h-[52px] w-full items-center justify-between rounded-[14px] border border-[#fda4afd9] px-[14px] shadow-[0_4px_6px_rgba(168,85,247,0.25)] transition active:scale-[0.99] disabled:opacity-55"
              style={{
                background:
                  'linear-gradient(180deg, rgba(64,24,56,0.92) 0%, rgba(36,16,40,0.92) 100%)',
              }}
            >
              <span className="flex items-center gap-[7px]">
                <Shield className="h-[13px] w-[13px] text-[#fda4af]" />
                <span className="text-[14px] font-bold text-[#ffe4e6]">
                  تصدّي بالكونتيسا
                </span>
              </span>
              <span className="text-[11px] font-semibold text-[#fda4af]">
                يلغي الاغتيال
              </span>
            </button>
          )}

          {variant === 'target' && pending.type === 'steal' && (
            <div className="flex w-full gap-[8px]">
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction(() => onBlock('captain'))}
                className="flex h-[50px] flex-1 items-center justify-center gap-[6px] rounded-[14px] border border-[#38bdf8b3] bg-[#0c1824eb] px-[10px] text-[12.5px] font-bold text-[#bae6fd] transition active:scale-[0.99] disabled:opacity-55"
              >
                <Shield className="h-[13px] w-[13px]" />
                <span>تصدّي بالقبطان</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction(() => onBlock('ambassador'))}
                className="flex h-[50px] flex-1 items-center justify-center gap-[6px] rounded-[14px] border border-[#10b981b3] bg-[#0c1c18eb] px-[10px] text-[12.5px] font-bold text-[#a7f3d0] transition active:scale-[0.99] disabled:opacity-55"
              >
                <Shield className="h-[13px] w-[13px]" />
                <span>تصدّي بالسفير</span>
              </button>
            </div>
          )}

          {isBlockWindow && pending.type === 'foreign_aid' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction(() => onBlock('duke'))}
              className="flex h-[52px] w-full items-center justify-between rounded-[14px] border border-[#c084fcb3] px-[14px] shadow-[0_4px_6px_rgba(168,85,247,0.25)] transition active:scale-[0.99] disabled:opacity-55"
              style={{
                background:
                  'linear-gradient(180deg, rgba(46,20,72,0.92) 0%, rgba(24,12,40,0.92) 100%)',
              }}
            >
              <span className="flex items-center gap-[7px]">
                <Shield className="h-[13px] w-[13px] text-[#c084fc]" />
                <span className="text-[14px] font-bold text-[#e9d5ff]">
                  تصدّي بالدوق
                </span>
              </span>
              <span className="text-[11px] font-semibold text-[#c084fc]">
                يمنع المساعدة
              </span>
            </button>
          )}

          {/* Secondary Pass Button */}
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction(onPass)}
            className="flex h-[48px] w-full items-center justify-between rounded-[14px] border border-white/16 bg-[#16161cb8] px-[14px] transition hover:bg-white/[0.08] disabled:opacity-55"
          >
            <span className="text-[12.5px] font-semibold text-[#e5e7eb]">
              {variant === 'target'
                ? pending.type === 'steal'
                  ? 'قبول — يسرق عملتين'
                  : 'قبول — تخسر بطاقة نفوذ'
                : variant === 'block_challenge'
                  ? `سماح — إلغاء ${ACTION_VERBS_AR[pending.type] ?? 'الحركة'}`
                  : 'سماح / تمرير'}
            </span>
            {variant === 'public' && pending.targetId && (
              <span className="text-[10.5px] font-medium text-[#9ca3af]">
                انتظار قرار {targetName}
              </span>
            )}
          </button>
        </div>

        {/* Bottom Note on 03D */}
        {variant === 'block_challenge' && (
          <div className="rounded-full border border-[#fda4af59] bg-[#f43f5e29] px-[10px] py-[5px]">
            <span className="text-[9.5px] font-medium text-[#fecdd3]">
              لو خسر {blockerName} التحدّي يفقد بطاقة التصدّي ويُنفَّذ{' '}
              {ACTION_VERBS_AR[pending.type] ?? 'الإجراء'}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Secret Hand Peek Strip */}
      <div className="mt-[18px] flex h-[52px] w-full items-center justify-between rounded-[16px] border border-[#c084fc40] bg-[#161020db] px-[12px]">
        <button
          type="button"
          onPointerDown={() => setPeekingHand(true)}
          onPointerUp={() => setPeekingHand(false)}
          onPointerLeave={() => setPeekingHand(false)}
          onPointerCancel={() => setPeekingHand(false)}
          onContextMenu={(e) => e.preventDefault()}
          className="flex items-center gap-[5px] rounded-full border border-[#fbbf2473] bg-[#f59e0b33] px-[10px] py-[5px] select-none touch-none"
        >
          <EyeOff className="h-[12px] w-[12px] text-[#fde68a]" />
          <span className="text-[10.5px] font-semibold text-[#fde68a]">
            {peekingHand ? 'مكشوف' : 'اضغط مطوّلاً'}
          </span>
        </button>

        <span className="tabular-nums text-[12px] font-semibold text-[#f3f4f6]">
          تذكّر أوراقك السرية ({myHand.length})
        </span>

        <div className="flex items-start gap-[4px]">
          {myHand.map((role, idx) => (
            <div
              key={idx}
              className="relative h-[36px] w-[24px] overflow-hidden rounded-[4px] border border-[#fde68a99]"
            >
              <img
                alt={peekingHand ? COUP_ROLES[role].nameAr : 'بطاقة'}
                src={peekingHand ? COUP_CARD_IMAGES[role] : COUP_CARD_BACK}
                className={getCoupCardCropClass(peekingHand ? role : undefined)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
