import { Crown, UserPlus, UserRound, UserX } from 'lucide-react'
import { useEffect, useRef } from 'react'

interface PlayerContextMenuProps {
  open: boolean
  isHost: boolean
  isSelf: boolean
  isTargetHost: boolean
  isFriend?: boolean
  openUpward?: boolean
  onClose: () => void
  onAddFriend: () => void
  onViewProfile?: () => void
  onTransferHost: () => void
  onKickPlayer: () => void
}

export function PlayerContextMenu({
  open,
  isHost,
  isSelf,
  isTargetHost,
  isFriend = false,
  openUpward = false,
  onClose,
  onAddFriend,
  onViewProfile,
  onTransferHost,
  onKickPlayer,
}: PlayerContextMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [onClose, open])

  if (!open) return null

  const showHostActions = isHost && !isSelf && !isTargetHost

  return (
    <div
      ref={menuRef}
      className={`absolute ${
        openUpward ? 'bottom-[46px]' : 'top-[46px]'
      } left-0 z-50 flex w-[184px] flex-col rounded-[16px] border border-[#ffffff5c] bg-[#121217f5] px-[6px] py-[4px] shadow-[0_12px_14px_rgba(0,0,0,0.85)] backdrop-blur-[12px]`}
    >
      {!isSelf && (
        isFriend ? (
          <button
            type="button"
            onClick={() => {
              onViewProfile?.()
              onClose()
            }}
            className="flex w-full items-center gap-[10px] rounded-[10px] p-[10px] text-right text-[11.5px] font-semibold leading-normal text-[#f4f4f5] transition hover:bg-white/8"
          >
            <UserRound className="h-[15px] w-[15px] shrink-0 text-[#f4f4f5]" />
            <span>عرض الملف الشخصي</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onAddFriend()
              onClose()
            }}
            className="flex w-full items-center gap-[10px] rounded-[10px] p-[10px] text-right text-[11.5px] font-semibold leading-normal text-[#f4f4f5] transition hover:bg-white/8"
          >
            <UserPlus className="h-[15px] w-[15px] shrink-0 text-[#f4f4f5]" />
            <span>إضافة صديق</span>
          </button>
        )
      )}

      {showHostActions && (
        <>
          <div className="h-px w-full bg-[#ffffff14]" />
          <button
            type="button"
            onClick={() => {
              onTransferHost()
              onClose()
            }}
            className="flex w-full items-center gap-[10px] rounded-[10px] p-[10px] text-right text-[11.5px] font-semibold leading-normal text-[#fde68a] transition hover:bg-[#f59e0b1a]"
          >
            <Crown className="h-[15px] w-[15px] shrink-0 text-[#FBBF24]" />
            <span>تعيين كمضيف</span>
          </button>

          <div className="h-px w-full bg-[#ffffff14]" />
          <button
            type="button"
            onClick={() => {
              onKickPlayer()
              onClose()
            }}
            className="flex w-full items-center gap-[10px] rounded-[10px] p-[10px] text-right text-[11.5px] font-semibold leading-normal text-[#fca5a5] transition hover:bg-[#ef44441a]"
          >
            <UserX className="h-[15px] w-[15px] shrink-0 text-[#fca5a5]" />
            <span>طرد من الغرفة</span>
          </button>
        </>
      )}

      {isSelf && (
        <p className="p-[10px] text-center text-[11px] text-[#a1a1aa]">
          هذا حسابك الحالي
        </p>
      )}
    </div>
  )
}
