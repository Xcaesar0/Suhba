import { useEffect, useState } from 'react'
import { Loader2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import type { LobbySettings } from '../hooks/useLobbyRoom'

interface LobbySettingsDrawerProps {
  open: boolean
  gameType: 'hitler' | 'coup'
  playerCount: number
  isHost: boolean
  settings: LobbySettings
  onClose: () => void
  onSave: (next: LobbySettings) => Promise<void>
}

const DISCUSSION_STEPS = [30, 60, 90, 120] as const
const CHALLENGE_STEPS = [10, 15, 20, 30] as const
const TURN_STEPS = [30, 45, 60, 90] as const

const COUP_ROLES = [
  {
    name: 'الدوق',
    classes: 'bg-[#7e22ce29] border-[#c084fc73] text-[#f3da99]',
  },
  {
    name: 'القاتل',
    classes: 'bg-[#dc262629] border-[#ef444473] text-[#fcbfbf]',
  },
  {
    name: 'القبطان',
    classes: 'bg-[#0ea5e929] border-[#38bdf873] text-[#bae6fd]',
  },
  {
    name: 'السفير',
    classes: 'bg-[#10b98129] border-[#34d39973] text-[#a7f3d0]',
  },
  {
    name: 'الكونتيسا',
    classes: 'bg-[#ec489929] border-[#f472b673] text-[#fcc4e0]',
  },
] as const

export function getHitlerRoleDistribution(playerCount: number) {
  const count = Math.max(5, Math.min(10, playerCount))
  if (count <= 6) return { liberals: count - 2, fascists: 1, hitler: 1 }
  if (count <= 8) return { liberals: count - 3, fascists: 2, hitler: 1 }
  return { liberals: count - 4, fascists: 3, hitler: 1 }
}

function StepDots({
  steps,
  value,
}: {
  steps: readonly number[]
  value: number
}) {
  return (
    <div className="flex items-center gap-[4px]">
      {steps.map((step) => (
        <span
          key={step}
          className={`h-[6px] w-[6px] rounded-full transition ${
            step === value ? 'bg-[#FBBF24]' : 'bg-[#ffffff29]'
          }`}
        />
      ))}
    </div>
  )
}

export function LobbySettingsDrawer({
  open,
  gameType,
  playerCount,
  isHost,
  settings,
  onClose,
  onSave,
}: LobbySettingsDrawerProps) {
  const [draft, setDraft] = useState<LobbySettings>(settings)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) setDraft(settings)
  }, [open, settings])

  const stepValue = (
    key: 'discussionSeconds' | 'challengeSeconds' | 'turnSeconds',
    steps: readonly number[],
    delta: -1 | 1
  ) => {
    if (!isHost) return
    const currentIdx = steps.indexOf(draft[key])
    const baseIdx = currentIdx === -1 ? 1 : currentIdx
    const nextIdx = Math.max(0, Math.min(steps.length - 1, baseIdx + delta))
    setDraft((prev) => ({ ...prev, [key]: steps[nextIdx] }))
  }

  const handleSave = async () => {
    if (!isHost) {
      onClose()
      return
    }
    setSaving(true)
    await onSave(draft)
    setSaving(false)
    onClose()
  }

  const hitlerRoles = getHitlerRoleDistribution(playerCount)

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#000000b8]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="إعدادات اللعبة"
            className={`relative flex max-h-[90dvh] w-full max-w-[390px] flex-col gap-[16px] overflow-y-auto rounded-t-[28px] border-t border-x px-[20px] pt-[12px] pb-[28px] shadow-[0_-12px_16px_rgba(0,0,0,0.8)] backdrop-blur-[14px] md:max-w-[540px] ${
              gameType === 'coup'
                ? 'border-[#f59e0ba6] bg-[#0e0e13f5]'
                : 'border-[#ffffff61] bg-[#0e0e13f5]'
            }`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle */}
            <div className="flex w-full justify-center pb-[2px]">
              <div className="h-[4px] w-[40px] rounded-full bg-[#ffffff33]" />
            </div>

            {/* Drawer Header */}
            <div className="flex w-full items-center justify-between">
              <h2 className="text-[15px] font-extrabold leading-normal text-white">
                {gameType === 'coup'
                  ? 'إعدادات اللعبة — انقلاب'
                  : 'إعدادات اللعبة — هتلر السري'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-[32px] w-[32px] items-center justify-center rounded-full border border-[#ffffff24] bg-[#ffffff0d] text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-[14px] w-[14px]" />
              </button>
            </div>

            {/* Role Preview Section */}
            {gameType === 'hitler' ? (
              <div className="flex w-full flex-col gap-[8px]">
                <p className="tabular-nums text-[11px] font-bold leading-normal text-[#e4e4e7]">
                  توزيع الأدوار التلقائي (حسب عدد اللاعبين: {Math.max(5, playerCount)})
                </p>
                <div className="grid w-full grid-cols-3 gap-[8px]">
                  <div className="tabular-nums flex items-center justify-center rounded-full border border-[#60a5fa73] bg-[#3b82f629] px-[10px] py-[7px] text-[10.5px] font-bold text-[#bfdbfe]">
                    {hitlerRoles.liberals} ليبرالين
                  </div>
                  <div className="tabular-nums flex items-center justify-center rounded-full border border-[#f8717173] bg-[#ef444429] px-[10px] py-[7px] text-[10.5px] font-bold text-[#fecaca]">
                    {hitlerRoles.fascists} فاشي
                  </div>
                  <div className="tabular-nums flex items-center justify-center rounded-full border border-[#fbbf2473] bg-[#f59e0b29] px-[10px] py-[7px] text-[10.5px] font-bold text-[#fde68a]">
                    {hitlerRoles.hitler} الفوهر
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex w-full flex-col gap-[8px]">
                <p className="tabular-nums text-[11px] font-bold leading-normal text-[#e4e4e7]">
                  الرزمة: 15 بطاقة (2-6) • 20 بطاقة (7-8)
                </p>
                <div className="grid w-full grid-cols-5 gap-[6px]">
                  {COUP_ROLES.map((role) => (
                    <div
                      key={role.name}
                      className={`flex h-[29px] items-center justify-center rounded-[10px] border px-[4px] text-[10.5px] font-semibold ${role.classes}`}
                    >
                      {role.name}
                    </div>
                  ))}
                </div>
                <p className="tabular-nums text-[10px] font-normal leading-normal text-[#a5b0be]">
                  بدون فرق • 4 نسخ من كل شخصية عند اللعب بـ 7–8 لاعبين
                </p>
              </div>
            )}

            {/* Timers */}
            {gameType === 'hitler' ? (
              <div className="flex w-full items-center justify-between rounded-[16px] border border-[#ffffff1f] bg-[#ffffff0a] px-[14px] py-[12px]">
                <span className="text-[12px] font-bold leading-normal text-white">
                  مدة النقاش
                </span>

                <div className="flex flex-col items-center gap-[5px]">
                  <div className="flex items-center gap-[10px] rounded-full border border-[#ffffff24] bg-[#050507b3] px-[6px] py-[4px]">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => stepValue('discussionSeconds', DISCUSSION_STEPS, -1)}
                      className="flex h-[26px] w-[26px] items-center justify-center rounded-full border border-[#ffffff38] bg-gradient-to-b from-[#27272a] to-[#18181b] text-[14px] font-bold text-[#f4f4f5] disabled:opacity-45"
                    >
                      −
                    </button>
                    <span className="tabular-nums min-w-[54px] text-center text-[11.5px] font-extrabold text-[#fcd34d]">
                      {draft.discussionSeconds} ثانية
                    </span>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => stepValue('discussionSeconds', DISCUSSION_STEPS, 1)}
                      className="flex h-[26px] w-[26px] items-center justify-center rounded-full border border-[#ffffff38] bg-gradient-to-b from-[#27272a] to-[#18181b] text-[14px] font-bold text-[#f4f4f5] disabled:opacity-45"
                    >
                      +
                    </button>
                  </div>
                  <StepDots steps={DISCUSSION_STEPS} value={draft.discussionSeconds} />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-[12px]">
                <div className="flex w-full items-center justify-between rounded-[16px] border border-[#ffffff1f] bg-[#ffffff0a] px-[14px] py-[12px]">
                  <span className="text-[12px] font-bold leading-normal text-white">
                    مدة التحدّي والتصدّي
                  </span>

                  <div className="flex flex-col items-center gap-[5px]">
                    <div className="flex items-center gap-[10px] rounded-full border border-[#ffffff24] bg-[#050507b3] px-[6px] py-[4px]">
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() => stepValue('challengeSeconds', CHALLENGE_STEPS, -1)}
                        className="flex h-[26px] w-[26px] items-center justify-center rounded-full border border-[#ffffff38] bg-gradient-to-b from-[#27272a] to-[#18181b] text-[14px] font-bold text-[#f4f4f5] disabled:opacity-45"
                      >
                        −
                      </button>
                      <span className="tabular-nums min-w-[40px] text-center text-[11.5px] font-extrabold text-[#fcd34d]">
                        {draft.challengeSeconds} ث
                      </span>
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() => stepValue('challengeSeconds', CHALLENGE_STEPS, 1)}
                        className="flex h-[26px] w-[26px] items-center justify-center rounded-full border border-[#ffffff38] bg-gradient-to-b from-[#27272a] to-[#18181b] text-[14px] font-bold text-[#f4f4f5] disabled:opacity-45"
                      >
                        +
                      </button>
                    </div>
                    <StepDots steps={CHALLENGE_STEPS} value={draft.challengeSeconds} />
                  </div>
                </div>

                <div className="flex w-full items-center justify-between rounded-[16px] border border-[#ffffff1f] bg-[#ffffff0a] px-[14px] py-[12px]">
                  <span className="text-[12px] font-bold leading-normal text-white">
                    مدة اتخاذ القرار
                  </span>

                  <div className="flex flex-col items-center gap-[5px]">
                    <div className="flex items-center gap-[10px] rounded-full border border-[#ffffff24] bg-[#050507b3] px-[6px] py-[4px]">
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() => stepValue('turnSeconds', TURN_STEPS, -1)}
                        className="flex h-[26px] w-[26px] items-center justify-center rounded-full border border-[#ffffff38] bg-gradient-to-b from-[#27272a] to-[#18181b] text-[14px] font-bold text-[#f4f4f5] disabled:opacity-45"
                      >
                        −
                      </button>
                      <span className="tabular-nums min-w-[40px] text-center text-[11.5px] font-extrabold text-[#fcd34d]">
                        {draft.turnSeconds} ث
                      </span>
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() => stepValue('turnSeconds', TURN_STEPS, 1)}
                        className="flex h-[26px] w-[26px] items-center justify-center rounded-full border border-[#ffffff38] bg-gradient-to-b from-[#27272a] to-[#18181b] text-[14px] font-bold text-[#f4f4f5] disabled:opacity-45"
                      >
                        +
                      </button>
                    </div>
                    <StepDots steps={TURN_STEPS} value={draft.turnSeconds} />
                  </div>
                </div>
              </div>
            )}

            {/* Card_UniversalToggles */}
            <div className="flex w-full flex-col rounded-[16px] border border-[#ffffff1f] bg-[#ffffff0a] px-[14px] py-[2px]">
              <div className="flex h-[48px] w-full items-center justify-between">
                <span className="text-[12px] font-medium leading-normal text-[#e4e4e7]">
                  المؤثرات الصوتية
                </span>
                <button
                  type="button"
                  disabled={!isHost}
                  role="switch"
                  aria-checked={draft.sfx}
                  onClick={() => setDraft((p) => ({ ...p, sfx: !p.sfx }))}
                  className={`relative h-[22px] w-[38px] rounded-full transition disabled:opacity-60 ${
                    draft.sfx ? 'bg-emerald-500' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white transition ${
                      draft.sfx ? 'left-[2px]' : 'right-[2px]'
                    }`}
                  />
                </button>
              </div>

              {gameType === 'hitler' && (
                <>
                  <div className="h-px w-full bg-[#ffffff14]" />
                  <div className="flex h-[48px] w-full items-center justify-between">
                    <span className="text-[12px] font-medium leading-normal text-[#e4e4e7]">
                      الراوي
                    </span>
                    <button
                      type="button"
                      disabled={!isHost}
                      role="switch"
                      aria-checked={draft.narrator}
                      onClick={() =>
                        setDraft((p) => ({ ...p, narrator: !p.narrator }))
                      }
                      className={`relative h-[22px] w-[38px] rounded-full transition disabled:opacity-60 ${
                        draft.narrator ? 'bg-emerald-500' : 'bg-white/15'
                      }`}
                    >
                      <span
                        className={`absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white transition ${
                          draft.narrator ? 'left-[2px]' : 'right-[2px]'
                        }`}
                      />
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Btn_SaveSettings_3D */}
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="btn-gold-3d flex h-[52px] w-full items-center justify-center px-[20px] text-[14px] font-extrabold leading-normal disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isHost ? (
                'حفظ الإعدادات'
              ) : (
                'إغلاق'
              )}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
