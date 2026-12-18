import { useState } from 'react'
import { motion, useMotionValue, useTransform } from 'framer-motion'
import type { PolicyType } from '../../lib/secretHitler/types'
import { playSfx } from '../../lib/sfx'

interface SwipeablePolicyCardProps {
  policy: PolicyType
  index: number
  isSelected: boolean
  disabled?: boolean
  badgeLabel: string
  badgeClassName: string
  selectedBorderClassName: string
  tiltDeg?: number
  onSelect: (index: number) => void
  onSwipeCommit: (index: number) => void
  onThresholdChange?: (active: boolean) => void
}

const SWIPE_THRESHOLD_PX = 90

export function SwipeablePolicyCard({
  policy,
  index,
  isSelected,
  disabled,
  badgeLabel,
  badgeClassName,
  selectedBorderClassName,
  tiltDeg = -2.5,
  onSelect,
  onSwipeCommit,
  onThresholdChange,
}: SwipeablePolicyCardProps) {
  const [throwing, setThrowing] = useState(false)
  const y = useMotionValue(0)
  const scale = useTransform(y, [0, 90, 260], [1, 0.88, 0.65])
  const rotate = useTransform(y, [0, 90, 260], [0, tiltDeg, tiltDeg * 1.4])

  return (
    <motion.div
      drag={disabled || throwing ? false : 'y'}
      dragConstraints={{ top: 0, bottom: 260 }}
      dragElastic={0.18}
      dragSnapToOrigin={!throwing}
      dragMomentum={false}
      style={{ y, scale, rotate }}
      animate={
        throwing
          ? { y: 280, scale: 0.45, opacity: 0 }
          : { opacity: 1 }
      }
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      onDrag={(_, info) => {
        onThresholdChange?.(info.offset.y >= SWIPE_THRESHOLD_PX)
      }}
      onDragEnd={(_, info) => {
        onThresholdChange?.(false)
        if (
          !disabled &&
          !throwing &&
          (info.offset.y >= SWIPE_THRESHOLD_PX || info.velocity.y >= 420)
        ) {
          playSfx('card-swipe')
          setThrowing(true)
          window.setTimeout(() => {
            onSwipeCommit(index)
          }, 210)
        }
      }}
      onTap={() => {
        if (!disabled && !throwing) {
          playSfx('ui-tap')
          onSelect(index)
        }
      }}
      whileTap={throwing ? undefined : { scale: 0.98 }}
      className={`relative aspect-[2/3] cursor-grab select-none touch-none overflow-hidden rounded-[14px] border-2 active:cursor-grabbing ${
        isSelected
          ? selectedBorderClassName
          : 'border-white/15 opacity-90 hover:opacity-100'
      }`}
    >
      <img
        src={
          policy === 'liberal'
            ? '/assets/secret-hitler/liberal-policy.png'
            : '/assets/secret-hitler/fascist-policy.png'
        }
        alt={policy === 'liberal' ? 'سياسة ليبرالية' : 'سياسة فاشية'}
        draggable={false}
        className="pointer-events-none size-full select-none object-cover"
      />
      {isSelected && (
        <span
          className={`pointer-events-none absolute inset-x-[5px] bottom-[6px] rounded-full py-[3px] text-center text-[9.5px] font-extrabold text-white shadow ${badgeClassName}`}
        >
          {badgeLabel}
        </span>
      )}
    </motion.div>
  )
}
