import { UserRound } from 'lucide-react'

interface AvatarProps {
  avatarId?: string
  size?: 'sm' | 'md' | 'lg'
  online?: boolean
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-9 w-9',
  md: 'h-12 w-12',
  lg: 'h-16 w-16',
}

const ICON_SIZES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
}

export function Avatar({
  avatarId = 'default',
  size = 'md',
  online,
}: AvatarProps) {
  return (
    <div
      data-avatar={avatarId}
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-b from-[#1D1D28] to-[#0D0D12] text-[#E5C158] shadow-inner ${SIZE_CLASSES[size]}`}
    >
      <UserRound className={ICON_SIZES[size]} strokeWidth={1.8} />
      {online !== undefined && (
        <span
          className={`absolute -bottom-0.5 -left-0.5 h-3 w-3 rounded-full border-2 border-[#050507] ${
            online ? 'bg-emerald-500' : 'bg-slate-600'
          }`}
        />
      )}
    </div>
  )
}
