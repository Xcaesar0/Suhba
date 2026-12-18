import { User } from 'lucide-react'

interface AvatarProps {
  name?: string
  avatarId?: string
  size?: 'sm' | 'md' | 'lg'
  online?: boolean
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-16 w-16 text-lg',
}

export function Avatar({
  name,
  avatarId = 'default',
  size = 'md',
  online,
}: AvatarProps) {
  const initial = name?.trim().charAt(0)

  return (
    <div
      data-avatar={avatarId}
      className={`relative inline-flex items-center justify-center rounded-full border border-white/15 bg-gradient-to-b from-[#1B1B26] to-[#0D0D12] font-bold text-[#E5C158] ${SIZE_CLASSES[size]}`}
    >
      {initial ? <span>{initial}</span> : <User className="h-1/2 w-1/2" />}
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
