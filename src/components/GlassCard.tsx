import type { HTMLAttributes, ReactNode } from 'react'

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  accent?: 'none' | 'gold' | 'emerald' | 'crimson'
}

const ACCENT_MAP: Record<NonNullable<GlassCardProps['accent']>, string> = {
  none: '',
  gold: 'ambient-gold',
  emerald: 'ambient-emerald',
  crimson: 'ambient-crimson',
}

export function GlassCard({
  children,
  accent = 'none',
  className = '',
  ...props
}: GlassCardProps) {
  return (
    <div
      className={`glass-card rounded-2xl p-5 ${ACCENT_MAP[accent]} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
