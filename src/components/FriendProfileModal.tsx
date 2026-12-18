import { useState } from 'react'
import { Check, Loader2, UserCheck } from 'lucide-react'
import { removeFriendship, type FriendRecord } from '../lib/friendsApi'
import { getArabicGameName } from '../lib/gamesCatalog'
import { Avatar } from './Avatar'
import { Modal } from './Modal'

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
    setRemoving(true)
    await removeFriendship(friend.friendshipId)
    setRemoving(false)
    onRemoved()
    onClose()
  }

  const xp = friend?.profile.xp ?? 0
  const xpProgress = Math.min(100, xp % 100)

  return (
    <Modal open={friend !== null} onClose={onClose} title="ملف اللاعب">
      {friend && (
        <div className="space-y-4">
          {/* Hero Identity */}
          <div className="rounded-3xl border border-white/15 bg-[#08080C] p-5 text-center">
            <div className="mx-auto inline-flex">
              <Avatar
                avatarId={friend.profile.avatar_id}
                size="lg"
                online={online}
              />
            </div>

            <h3 className="mt-3 text-lg font-extrabold text-white">
              {friend.profile.nickname}
            </h3>

            <button
              type="button"
              onClick={handleCopyTag}
              className="tabular-nums mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-0.5 text-xs font-semibold text-slate-300"
            >
              <span dir="ltr">{friend.profile.tag}</span>
              <span>•</span>
              {copied ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <span>نسخ</span>
              )}
            </button>

            <div className="mt-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-semibold ${
                  online
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    online ? 'bg-emerald-400' : 'bg-slate-500'
                  }`}
                />
                <span>{online ? 'متصل الآن' : 'غير متصل'}</span>
              </span>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="tabular-nums font-bold text-[#FBBF24]">
                  المستوى {friend.profile.level}
                </span>
                <span dir="ltr" className="tabular-nums text-[11px] text-slate-400">
                  {xpProgress} / 100 XP
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#FDE047] to-[#F59E0B]"
                  style={{ width: `${xpProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* 3-Column Stats Bento */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl border border-white/12 bg-[#08080C] p-3">
              <p className="tabular-nums text-base font-extrabold text-white">
                {friend.profile.games_played}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">المباريات</p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-[#08080C] p-3">
              <p className="tabular-nums text-base font-extrabold text-[#FBBF24]">
                {friend.profile.wins}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">الانتصارات</p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-[#08080C] p-3">
              <p className="truncate text-xs font-extrabold text-emerald-400">
                {getArabicGameName(friend.profile.favorite_game)}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">اللعبة المفضلة</p>
            </div>
          </div>

          <div className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 py-2.5 text-xs font-bold text-emerald-300">
            <UserCheck className="h-4 w-4" />
            <span>صديق</span>
          </div>

          <button
            type="button"
            disabled={removing}
            onClick={handleRemove}
            className="flex w-full items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/10 py-3 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
          >
            {removing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'إزالة من الأصدقاء'
            )}
          </button>
        </div>
      )}
    </Modal>
  )
}
