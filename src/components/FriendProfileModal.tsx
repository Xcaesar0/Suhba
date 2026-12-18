import { useState } from 'react'
import { Check, ChevronRight, Loader2, UserCheck, UserRound } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { removeFriendship, type FriendRecord } from '../lib/friendsApi'
import { getArabicGameName } from '../lib/gamesCatalog'

interface FriendProfileModalProps {
  friend: FriendRecord | null
  online: boolean
  onClose: () => void
  onRemoved: () => void
}

export function FriendProfileModal({
  friend,
  online,
  onClose,
  onRemoved,
}: FriendProfileModalProps) {
  const [removing, setRemoving] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopyTag = async () => {
    if (!friend?.profile.tag) return
    await navigator.clipboard.writeText(friend.profile.tag)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleRemove = async () => {
    if (!friend) return
    if (friend.friendshipId.startsWith('debug-')) {
      onRemoved()
      onClose()
      return
    }
    setRemoving(true)
    await removeFriendship(friend.friendshipId)
    setRemoving(false)
    onRemoved()
    onClose()
  }

  const xp = friend?.profile.xp ?? 0
  const xpProgress = Math.min(100, xp % 100)

  return (
    <AnimatePresence>
      {friend && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507d6] px-[16px] backdrop-blur-[7px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="الملف الشخصي للاعب"
            className="figma-rim-gold relative flex max-h-[90dvh] w-full max-w-[358px] flex-col gap-[12px] overflow-y-auto rounded-[26px] bg-[#0d0d12f0] p-[20px] text-right shadow-[0_24px_24px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(253,230,138,0.2)] backdrop-blur-[12px] md:max-w-[440px]"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex w-full items-center justify-between">
              <div className="flex items-center gap-[8px]">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق"
                  className="flex h-[36px] w-[36px] items-center justify-center rounded-full border border-[#ffffff24] bg-[#ffffff0d] text-white transition hover:bg-white/15"
                >
                  <ChevronRight className="h-[16px] w-[16px]" />
                </button>
                <h2 className="text-[18px] font-bold leading-normal text-white">
                  ملف اللاعب
                </h2>
              </div>
            </div>

            {/* Card_HeroIdentity */}
            <div className="figma-rim flex flex-col items-center justify-center gap-[12px] rounded-[22px] bg-[#0d0d12e6] px-[20px] py-[24px] text-center shadow-[0_18px_18px_rgba(0,0,0,0.7)]">
              <div className="relative flex h-[80px] w-[80px] items-center justify-center rounded-full border border-[#ffffff24] bg-[#14141c]">
                <UserRound className="h-[36px] w-[36px] text-[#A1A1AA]" strokeWidth={1.75} />
                <span
                  className={`absolute bottom-[2px] left-[2px] h-[12px] w-[12px] rounded-full border-2 border-[#0d0d12] ${
                    online ? 'bg-[#10b981]' : 'bg-[#71717a]'
                  }`}
                />
              </div>

              <h3 className="text-[20px] font-bold leading-normal text-white">
                {friend.profile.nickname}
              </h3>

              <button
                type="button"
                onClick={handleCopyTag}
                className="tabular-nums inline-flex items-center gap-[6px] rounded-full border border-[#ffffff1a] bg-[#ffffff0f] px-[12px] py-[5px] text-[11px] font-medium leading-normal text-[#a1a1aa]"
              >
                <span dir="ltr">{friend.profile.tag}</span>
                <span>•</span>
                {copied ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <span className="text-[#fbbf24]">نسخ</span>
                )}
              </button>

              <span
                className={`inline-flex items-center gap-[6px] rounded-full border px-[12px] py-[5px] text-[11px] font-bold leading-normal ${
                  online
                    ? 'border-[#10b98159] bg-[#10b9811f] text-[#6ee7b7]'
                    : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                <span
                  className={`h-[6px] w-[6px] rounded-full ${
                    online ? 'bg-[#10b981]' : 'bg-slate-500'
                  }`}
                />
                <span>{online ? 'متصل الآن' : 'غير متصل'}</span>
              </span>

              <div className="flex w-full flex-col gap-[8px] pt-[6px]">
                <div className="flex items-center justify-between">
                  <span className="tabular-nums text-[12px] font-bold leading-normal text-[#fde68a]">
                    المستوى {friend.profile.level}
                  </span>
                  <span dir="ltr" className="tabular-nums text-[11px] font-medium leading-normal text-[#a1a1aa]">
                    {xpProgress} / 100 XP
                  </span>
                </div>
                <div className="h-[8px] w-full overflow-hidden rounded-full bg-[#ffffff14]">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#fde047] to-[#f59e0b]"
                    style={{ width: `${xpProgress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Row_StatsBento */}
            <div className="grid grid-cols-3 gap-[10px] text-center">
              <div className="rounded-[18px] border border-[#ffffff1a] bg-[#0d0d12e0] px-[10px] py-[16px] shadow-[0_8px_9px_rgba(0,0,0,0.5)]">
                <p className="tabular-nums text-[20px] font-bold leading-normal text-white">
                  {friend.profile.games_played}
                </p>
                <p className="mt-[6px] text-[11px] font-normal leading-normal text-[#a1a1aa]">
                  المباريات
                </p>
              </div>

              <div className="rounded-[18px] border border-[#ffffff1a] bg-[#0d0d12e0] px-[10px] py-[16px] shadow-[0_8px_9px_rgba(0,0,0,0.5)]">
                <p className="tabular-nums text-[20px] font-bold leading-normal text-[#fcd34d]">
                  {friend.profile.wins}
                </p>
                <p className="mt-[6px] text-[11px] font-normal leading-normal text-[#a1a1aa]">
                  الانتصارات
                </p>
              </div>

              <div className="rounded-[18px] border border-[#ffffff1a] bg-[#0d0d12e0] px-[10px] py-[16px] shadow-[0_8px_9px_rgba(0,0,0,0.5)]">
                <p className="truncate text-[15px] font-bold leading-[30px] text-[#6ee7b7]">
                  {getArabicGameName(friend.profile.favorite_game)}
                </p>
                <p className="mt-[6px] text-[11px] font-normal leading-normal text-[#a1a1aa]">
                  اللعبة المفضلة
                </p>
              </div>
            </div>

            {/* Badge_FriendSince */}
            <div className="flex w-full items-center justify-center gap-[8px] rounded-[14px] border border-[#10b98147] bg-[#10b9811a] px-[14px] py-[12px] text-[12px] font-bold leading-normal text-[#6ee7b7]">
              <UserCheck className="h-[16px] w-[16px]" />
              <span>صديق</span>
            </div>

            {/* Btn_RemoveFriend */}
            <button
              type="button"
              disabled={removing}
              onClick={handleRemove}
              className="flex h-[46px] w-full items-center justify-center rounded-full border border-[#ef444473] bg-[#ef44440f] text-[13px] font-bold leading-normal text-[#fca5a5] transition hover:bg-[#ef444424] disabled:opacity-50"
            >
              {removing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'إزالة من الأصدقاء'
              )}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
