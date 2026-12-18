import { useState } from 'react'
import { CheckCircle2, Loader2, Trash2 } from 'lucide-react'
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

  const handleRemove = async () => {
    if (!friend) return
    setRemoving(true)
    await removeFriendship(friend.friendshipId)
    setRemoving(false)
    onRemoved()
    onClose()
  }

  return (
    <Modal open={friend !== null} onClose={onClose} title="ملف الصديق">
      {friend && (
        <div className="space-y-5">
          <div className="flex items-center gap-3.5">
            <Avatar
              avatarId={friend.profile.avatar_id}
              size="lg"
              online={online}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-base font-bold text-white">
                  {friend.profile.nickname}
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>صديق</span>
                </span>
              </div>
              <code className="tabular-nums mt-0.5 block text-xs text-[#E5C158]">
                {friend.profile.tag}
              </code>
              <p className="tabular-nums mt-1 text-xs text-slate-400">
                المستوى {friend.profile.level} • {friend.profile.xp} XP
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="glass-card rounded-2xl p-3">
              <p className="tabular-nums text-base font-bold text-white">
                {friend.profile.games_played}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">المباريات</p>
            </div>
            <div className="glass-card rounded-2xl p-3">
              <p className="tabular-nums text-base font-bold text-emerald-400">
                {friend.profile.wins}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">الانتصارات</p>
            </div>
            <div className="glass-card rounded-2xl p-3">
              <p className="truncate text-xs font-bold text-[#E5C158]">
                {getArabicGameName(friend.profile.favorite_game)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">المفضلة</p>
            </div>
          </div>

          <button
            type="button"
            disabled={removing}
            onClick={handleRemove}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
          >
            {removing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                <span>إزالة من الأصدقاء</span>
              </>
            )}
          </button>
        </div>
      )}
    </Modal>
  )
}
